import crypto from 'node:crypto';
import { getRegistrationFrontendUrl } from '../services/customerRegistrationEmail.js';

export class CustomerRegistrationController {
    constructor({
        customerRegistrationModel,
        passwordService,
        customerValidationService,
        emailService,
    }) {
        this.customerRegistrationModel = customerRegistrationModel;
        this.passwordService = passwordService;
        this.customerValidationService = customerValidationService;
        this.emailService = emailService;
    }

    registerRequest = async (req, res) => {
        try {
            const {
                email,
                confirmEmail,
                firstName,
                lastName,
                password,
                confirmPassword,
                phone,
                mobilePhone,
                streetAddress,
                addressLine2,
                city,
                stateProvince,
                postcode,
                country,
                codclien,
            } = req.body ?? {};

            const normalizedEmail = this.normalizeEmail(email);
            const normalizedConfirmEmail = this.normalizeEmail(confirmEmail);
            const normalizedCodclien = this.normalizeCustomerCode(codclien);

            const validationErrors = this.validateRegisterPayload({
                email: normalizedEmail,
                confirmEmail: normalizedConfirmEmail,
                firstName,
                lastName,
                password,
                confirmPassword,
                codclien: normalizedCodclien,
            });

            if (validationErrors.length > 0) {
                return res.status(400).json({
                    ok: false,
                    message: 'Datos de registro no válidos.',
                    errors: validationErrors,
                });
            }

            const existingRequest = await this.customerRegistrationModel.findRequestByEmail(normalizedEmail);
            if (existingRequest) {
                return res.status(409).json({
                    ok: false,
                    message: 'Ya existe una solicitud registrada con ese correo.',
                });
            }

            const existingAccount = await this.customerRegistrationModel.findAccountByEmail(normalizedEmail);
            if (existingAccount) {
                return res.status(409).json({
                    ok: false,
                    message: 'Ya existe una cuenta registrada con ese correo.',
                });
            }

            const customerValidationResult = await this.customerValidationService.validateCustomerCode({
                codclien: normalizedCodclien,
            });

            if (!customerValidationResult?.isValid) {
                return res.status(400).json({
                    ok: false,
                    message: 'El código de cliente no es válido.',
                });
            }

            const passwordHash = await this.passwordService.hash(password);

            const createdRequest = await this.customerRegistrationModel.createRequest({
                email: normalizedEmail,
                firstName: this.cleanRequiredText(firstName),
                lastName: this.cleanRequiredText(lastName),
                passwordHash,
                phone: this.cleanNullableText(phone),
                mobilePhone: this.cleanNullableText(mobilePhone),
                streetAddress: this.cleanNullableText(streetAddress),
                addressLine2: this.cleanNullableText(addressLine2),
                city: this.cleanNullableText(city),
                stateProvince: this.cleanNullableText(stateProvince),
                postcode: this.cleanNullableText(postcode),
                country: this.cleanNullableText(country),
                codclien: normalizedCodclien,
            });

            await this.deliverRegistrationEmail(createdRequest.id, 'review');

            return res.status(201).json({
                ok: true,
                message: 'Solicitud registrada correctamente. Queda pendiente de revisión por un administrador.',
                data: {
                    id: createdRequest.id,
                    email: createdRequest.email,
                    firstName: createdRequest.first_name,
                    lastName: createdRequest.last_name,
                    codclien: createdRequest.codclien,
                    status: createdRequest.status,
                    createdAt: createdRequest.created_at,
                },
            });
        } catch (error) {
            if (error.message === 'REQUEST_ALREADY_EXISTS' || error.code === '23505') {
                return res.status(409).json({
                    ok: false,
                    message: 'Ya existe una solicitud registrada con ese correo.',
                });
            }

            console.error('customerRegistrationController.registerRequest', error.code);

            return res.status(500).json({
                ok: false,
                message: 'No se pudo registrar la solicitud.',
            });
        }
    };

    adminListRequests = async (req, res) => {
        try {
            const { status = 'pending', limit = 50, offset = 0 } = req.query ?? {};

            const requests = await this.customerRegistrationModel.listRequests({
                status: status || null,
                limit: Number(limit) || 50,
                offset: Number(offset) || 0,
            });

            return res.status(200).json({
                ok: true,
                data: requests,
            });
        } catch (error) {
            console.error('customerRegistrationController.adminListRequests', error);

            return res.status(500).json({
                ok: false,
                message: 'No se pudieron cargar las solicitudes.',
            });
        }
    };

    adminGetRequest = async (req, res) => {
        const requestId = this.parseRequestId(req.params.requestId);
        if (!requestId) {
            return res.status(400).json({ ok: false, message: 'Solicitud no válida.' });
        }

        try {
            const [request] = await this.customerRegistrationModel.listRequests({
                requestId, status: null, limit: 1,
            });
            if (!request) {
                return res.status(404).json({ ok: false, message: 'La solicitud no existe.' });
            }
            return res.json({ ok: true, data: request });
        } catch (error) {
            console.error('customerRegistration.adminGetRequest', error.code);
            return res.status(500).json({ ok: false, message: 'No se pudo cargar la solicitud.' });
        }
    };

    adminRetryEmail = async (req, res) => {
        const requestId = this.parseRequestId(req.params.requestId);
        const { kind } = req.params;
        if (!requestId || !['review', 'activation'].includes(kind)) {
            return res.status(400).json({ ok: false, message: 'El envío solicitado no es válido.' });
        }

        const delivery = await this.deliverRegistrationEmail(requestId, kind);
        const messages = {
            sent: 'Correo enviado.',
            pending: 'El correo sigue pendiente. Puedes reintentar el envío desde el panel.',
            skipped: 'El correo ya no está pendiente o se está enviando.',
        };
        return res.json({ ok: true, message: messages[delivery], data: { delivery } });
    };

    async deliverRegistrationEmail(requestId, kind) {
        let delivery;
        let sent = false;
        try {
            delivery = await this.customerRegistrationModel.claimRegistrationEmail(requestId, kind);
            if (!delivery) return 'skipped';

            if (kind === 'review') {
                await this.emailService.sendRegistrationReviewEmail(delivery);
            } else {
                if (!this.isValidEmail(delivery.account_email ?? '')) {
                    throw new Error('El destinatario de activación no es válido.');
                }
                await this.emailService.sendCustomerVerificationEmail({
                    to: delivery.account_email,
                    firstName: delivery.first_name,
                    verificationUrl: this.buildVerificationUrl(delivery.email_verification_token),
                });
            }
            sent = true;
        } catch (error) {
            console.error('customerRegistration.email', { requestId, kind, code: error.code || error.name });
        }

        if (delivery) {
            try {
                await this.customerRegistrationModel.finishRegistrationEmail({
                    requestId, kind, claim: delivery.claim, sent,
                });
            } catch (error) {
                console.error('customerRegistration.emailStatus', { requestId, kind, code: error.code || error.name });
            }
        }

        return sent ? 'sent' : 'pending';
    }

    adminApproveRequest = async (req, res) => {
        try {
            const requestId = this.parseRequestId(req.params?.requestId);
            const reviewedBy = this.resolveAdminIdentity(req);

            if (!requestId) {
                return res.status(400).json({
                    ok: false,
                    message: 'El identificador de la solicitud no es válido.',
                });
            }

            const approvalResult = await this.customerRegistrationModel.createApprovedAccountFromRequest({
                requestId,
                reviewedBy,
                verificationToken: crypto.randomBytes(32).toString('hex'),
            });

            const delivery = await this.deliverRegistrationEmail(requestId, 'activation');

            return res.status(200).json({
                ok: true,
                message: delivery === 'sent'
                    ? 'Solicitud aprobada. Se ha enviado el correo de activación.'
                    : 'Solicitud aprobada. Comprueba el estado del correo de activación en el panel.',
                data: {
                    request: approvalResult.request,
                    delivery,
                    account: {
                        id: approvalResult.account.id,
                        email: approvalResult.account.email,
                        status: approvalResult.account.status,
                        emailVerified: approvalResult.account.email_verified,
                        approvedAt: approvalResult.account.approved_at,
                    },
                },
            });
        } catch (error) {
            if (error.message === 'REQUEST_NOT_FOUND') {
                return res.status(404).json({
                    ok: false,
                    message: 'La solicitud no existe.',
                });
            }

            if (error.message === 'REQUEST_NOT_PENDING') {
                return res.status(409).json({
                    ok: false,
                    message: 'La solicitud ya no está pendiente.',
                });
            }

            if (error.message === 'ACCOUNT_ALREADY_EXISTS' || error.code === '23505') {
                return res.status(409).json({
                    ok: false,
                    message: 'Ya existe una cuenta con ese correo.',
                });
            }

            console.error('customerRegistrationController.adminApproveRequest', error.code || error.name);
            return res.status(500).json({
                ok: false,
                message: 'No se pudo aprobar la solicitud.',
            });
        }
    };

    adminDenyRequest = async (req, res) => {
        try {
            const requestId = this.parseRequestId(req.params?.requestId);
            const { denialReason } = req.body ?? {};
            const reviewedBy = this.resolveAdminIdentity(req);

            if (!requestId) {
                return res.status(400).json({
                    ok: false,
                    message: 'El identificador de la solicitud no es válido.',
                });
            }

            const deniedRequest = await this.customerRegistrationModel.denyRequest({
                requestId,
                reviewedBy,
                denialReason: this.cleanNullableText(denialReason),
            });

            if (!deniedRequest) {
                return res.status(404).json({
                    ok: false,
                    message: 'La solicitud no existe o ya no está pendiente.',
                });
            }

            return res.status(200).json({
                ok: true,
                message: 'Solicitud denegada correctamente.',
                data: deniedRequest,
            });
        } catch (error) {
            console.error('customerRegistrationController.adminDenyRequest', error);

            return res.status(500).json({
                ok: false,
                message: 'No se pudo denegar la solicitud.',
            });
        }
    };

    async verifyEmail(req, res) {
        let verified = false;
        try {
            const token = req.query?.token;
            if (typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)) {
                const result = await this.customerRegistrationModel.verifyEmailByToken(token);
                verified = Boolean(result);
            }
        } catch (error) {
            console.error('customerRegistration.verifyEmail', error.code);
        }
        res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
        if (req.get('accept') === 'application/json') {
            return verified
                ? res.json({ ok: true, message: 'Cuenta verificada correctamente.' })
                : res.status(400).json({ ok: false, message: 'El enlace de verificación no es válido.' });
        }

        const frontendUrl = getRegistrationFrontendUrl();
        frontendUrl.hash = verified ? '/login?verified=1' : '/login?verified=0';
        return res.redirect(302, frontendUrl.href);
    }

    validateRegisterPayload({
        email,
        confirmEmail,
        firstName,
        lastName,
        password,
        confirmPassword,
        codclien,
    }) {
        const errors = [];

        if (!email) {
            errors.push({ field: 'email', message: 'El correo es obligatorio.' });
        }

        if (!confirmEmail) {
            errors.push({ field: 'confirmEmail', message: 'La confirmación del correo es obligatoria.' });
        }

        if (email && confirmEmail && email !== confirmEmail) {
            errors.push({ field: 'confirmEmail', message: 'Los correos no coinciden.' });
        }

        if (email && !this.isValidEmail(email)) {
            errors.push({ field: 'email', message: 'El correo no tiene un formato válido.' });
        }

        if (!this.cleanRequiredText(firstName)) {
            errors.push({ field: 'firstName', message: 'El nombre es obligatorio.' });
        }

        if (!this.cleanRequiredText(lastName)) {
            errors.push({ field: 'lastName', message: 'Los apellidos son obligatorios.' });
        }

        if (!password) {
            errors.push({ field: 'password', message: 'La contraseña es obligatoria.' });
        }

        if (!confirmPassword) {
            errors.push({ field: 'confirmPassword', message: 'La confirmación de contraseña es obligatoria.' });
        }

        if (password && confirmPassword && password !== confirmPassword) {
            errors.push({ field: 'confirmPassword', message: 'Las contraseñas no coinciden.' });
        }

        if (password && password.length < 8) {
            errors.push({ field: 'password', message: 'La contraseña debe tener al menos 8 caracteres.' });
        }

        if (!codclien) {
            errors.push({ field: 'codclien', message: 'El código de cliente es obligatorio.' });
        }

        return errors;
    }

    buildVerificationUrl(token) {
        const configuredUrl = process.env.CUSTOMER_VERIFY_EMAIL_URL?.trim();
        const apiBase = process.env.BACKEND_URL?.trim() || process.env.PUBLIC_API_BASE?.trim()
            || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
            || (process.env.NODE_ENV !== 'production' && `http://localhost:${process.env.PORT || 1234}`);
        const url = configuredUrl
            ? new URL(configuredUrl)
            : new URL('/api/customer-registration/verify-email', apiBase || undefined);
        if (url.hash.startsWith('#/')) {
            const hashRoute = new URL(url.hash.slice(1), url.origin);
            hashRoute.searchParams.set('token', token);
            url.hash = hashRoute.pathname + hashRoute.search;
        } else {
            url.searchParams.set('token', token);
        }
        return url.href;
    }

    parseRequestId(value) {
        if (!/^[1-9][0-9]{0,18}$/.test(value) || BigInt(value) > 9223372036854775807n) {
            return null;
        }
        return value;
    }

    resolveAdminIdentity(req) {
        return (
            req.user?.email ||
            req.user?.username ||
            req.user?.id ||
            'admin'
        );
    }

    normalizeEmail(email = '') {
        return String(email).trim().toLowerCase();
    }

    normalizeCustomerCode(codclien = '') {
        return String(codclien).trim().toUpperCase();
    }

    cleanRequiredText(value) {
        const normalizedValue = String(value ?? '').trim();
        return normalizedValue.length ? normalizedValue : '';
    }

    cleanNullableText(value) {
        const normalizedValue = String(value ?? '').trim();
        return normalizedValue.length ? normalizedValue : null;
    }

    isValidEmail(email) {
        return email.length <= 254 && /^[^\s@(),:;<>\[\]"\\]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email);
    }
}