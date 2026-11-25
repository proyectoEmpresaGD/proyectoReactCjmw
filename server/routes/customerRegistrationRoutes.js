import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getRegistrationFrontendUrl } from '../services/customerRegistrationEmail.js';
import { CustomerRegistrationModel } from '../models/Postgres/customerRegistrationModel.js';
import { CustomerRegistrationController } from '../controllers/customerRegistrationController.js';
import { CustomerValidationService } from '../services/customerValidationService.js';
import { PasswordService } from '../services/passwordService.js';

function requireApprovalOrigin(req, res, next) {
    const origin = req.get('origin');
    const allowedOrigins = [
        getRegistrationFrontendUrl().origin,
        'https://www.cjmw.eu',
        'https://cjmw.eu',
    ];
    if (!origin || allowedOrigins.includes(origin)) return next();

    return res.status(403).json({ ok: false, message: 'Origen no autorizado.' });
}

export function createCustomerRegistrationRoutes({
    pool,
    requireAuth,
    requireAdmin,
    emailService,
}) {
    const router = Router();

    const customerRegistrationModel = new CustomerRegistrationModel({ pool });

    const customerValidationService = new CustomerValidationService({
        pool,
        tableName: 'clientes',
    });

    const passwordService = new PasswordService();

    const customerRegistrationController = new CustomerRegistrationController({
        customerRegistrationModel,
        passwordService,
        customerValidationService,
        emailService,
    });

    router.post(
        '/register-request',
        rateLimit({
            windowMs: 15 * 60 * 1000,
            limit: 10,
            message: { ok: false, message: 'Demasiados intentos de registro. Inténtalo más tarde.' },
        }),
        customerRegistrationController.registerRequest
    );

    router.get('/verify-email', customerRegistrationController.verifyEmail.bind(customerRegistrationController));
    router.post('/verify-email', customerRegistrationController.verifyEmail.bind(customerRegistrationController));

    router.use('/admin', (_req, res, next) => {
        res.set('Cache-Control', 'no-store');
        next();
    });

    router.get(
        '/admin/requests',
        requireAuth,
        requireAdmin,
        customerRegistrationController.adminListRequests
    );

    router.get(
        '/admin/requests/:requestId',
        requireAuth,
        requireAdmin,
        customerRegistrationController.adminGetRequest
    );

    router.post(
        '/admin/requests/:requestId/email/:kind/retry',
        requireAuth,
        requireAdmin,
        requireApprovalOrigin,
        customerRegistrationController.adminRetryEmail
    );

    router.post(
        '/admin/requests/:requestId/approve',
        requireAuth,
        requireAdmin,
        requireApprovalOrigin,
        customerRegistrationController.adminApproveRequest
    );

    router.post(
        '/admin/requests/:requestId/deny',
        requireAuth,
        requireAdmin,
        customerRegistrationController.adminDenyRequest
    );

    return router;
}