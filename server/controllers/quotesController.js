// controllers/quotesController.js
import crypto from 'node:crypto';

import { PDFDocument } from 'pdf-lib';
import { pdflibAddPlaceholder } from '@signpdf/placeholder-pdf-lib';
import { SignPdf } from '@signpdf/signpdf';
import { P12Signer } from '@signpdf/signer-p12';
import forge from 'node-forge';
import { z } from 'zod';

import { QuotesModel } from '../models/Postgres/quotes.js';

// === HELPERS ===
const sha256Hex = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function normalizePem(envValue) {
    if (!envValue) return null;
    return (envValue.includes('\\n') ? envValue.replace(/\\n/g, '\n') : envValue).trim();
}

function getPemOrThrow() {
    const keyPem = normalizePem(process.env.PRIVATE_KEY_PEM);
    const certPem = normalizePem(process.env.CERTIFICATE_PEM);

    if (!keyPem || !certPem) {
        const missing = [!keyPem ? 'PRIVATE_KEY_PEM' : null, !certPem ? 'CERTIFICATE_PEM' : null]
            .filter(Boolean)
            .join(', ');
        throw new Error(`Config error: falta(n) ${missing}.`);
    }

    return { keyPem, certPem };
}

const quoteRef = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/);
const quoteMetadata = z.object({
    ref: quoteRef,
    total: z.coerce.number().finite().nonnegative().optional(),
    email: z.string().email().max(254).optional(),
});

// === PEM -> P12 (Buffer) ===
function pemToP12Buffer({ keyPem, certPem, password = '' }) {
    const privateKey = forge.pki.privateKeyFromPem(keyPem);
    const certificate = forge.pki.certificateFromPem(certPem);

    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(privateKey, [certificate], password, {
        generateLocalKeyId: true,
        friendlyName: 'CJM WORLDWIDE',
    });

    const der = forge.asn1.toDer(p12Asn1).getBytes();
    return Buffer.from(der, 'binary');
}

// === FIRMA PDF ===
async function signPdfBuffer(pdfBuffer) {
    const pdfDoc = await PDFDocument.load(pdfBuffer);

    // OJO: pdflibAddPlaceholder NO devuelve bytes; modifica pdfDoc
    pdflibAddPlaceholder({
        pdfDoc,
        reason: 'Documento emitido y firmado digitalmente',
        contactInfo: 'info@cjmw.eu',
        name: 'CJM WORLDWIDE S.L.',
        location: 'España',
    });

    // Esto SÍ devuelve los bytes (Uint8Array)
    const pdfWithPlaceholderBytes = await pdfDoc.save();

    const p12Password = process.env.P12_PASSWORD || '';

    let p12Buffer;
    const p12Base64 = (process.env.P12_BASE64 || '').trim();

    if (p12Base64) {
        p12Buffer = Buffer.from(p12Base64, 'base64');
    } else {
        const { keyPem, certPem } = getPemOrThrow();
        p12Buffer = pemToP12Buffer({ keyPem, certPem, password: p12Password });
    }

    const p12Signer = new P12Signer(p12Buffer, { passphrase: p12Password });

    // Importante: sign() es async en @signpdf moderno
    const signedPdf = await new SignPdf().sign(pdfWithPlaceholderBytes, p12Signer);

    // signpdf devuelve Buffer o Uint8Array según versión; devolvemos Buffer para consistencia
    return Buffer.isBuffer(signedPdf) ? signedPdf : Buffer.from(signedPdf);
}

export class QuotesController {
    /**
     * POST /api/quotes/register-and-sign
     * Espera multipart/form-data con campo 'file' (PDF), y body: { ref, total, email }
     */
    async registerAndSign(req, res) {
        try {
            const file = req.file;
            const metadata = quoteMetadata.safeParse(req.body);
            if (!metadata.success || file?.mimetype !== 'application/pdf' ||
                file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
                return res.status(400).json({ error: 'PDF o metadatos no válidos.' });
            }
            const { ref, total, email } = metadata.data;

            // 1) Firmar
            const signed = await signPdfBuffer(file.buffer);

            // 2) Hash metadata
            const sha256 = sha256Hex(signed);

            // 3) Guardar metadatos (sin guardar el PDF en servidor)
            const filename = `${ref}.pdf`;
            const registered = await QuotesModel.insertMetadata({
                ref,
                sha256,
                size: signed.byteLength,
                mime: 'application/pdf',
                blobUrl: null, // <- clave: no almacenamos el fichero
                total: total ?? null,
                email: email ?? null
            });

            if (!registered) return res.status(409).json({ error: 'La referencia ya existe.' });

            // 4) Responder PDF como attachment
            const verifyUrl = `${process.env.PUBLIC_BASE_URL || ''}/verify/${encodeURIComponent(ref)}`;
            res.setHeader('content-type', 'application/pdf');
            res.setHeader('content-disposition', `attachment; filename="${filename}"`);
            res.setHeader('x-ref', ref);
            res.setHeader('x-sha256', sha256);
            res.setHeader('x-verify-url', verifyUrl);

            return res.send(signed);
        } catch (e) {
            console.error('[QuotesController.registerAndSign] ERROR:', e.code ?? e.name);
            return res.status(500).json({ error: 'No se pudo procesar el presupuesto.' });
        }
    }

    /** GET /api/quotes/:ref -> metadatos */
    async getByRef(req, res) {
        try {
            const { ref } = req.params;
            if (!quoteRef.safeParse(ref).success) return res.status(400).json({ error: 'Referencia no válida.' });

            const row = await QuotesModel.findByRef(ref);
            if (!row) return res.status(404).json({ error: 'Not found' });

            return res.json(row);
        } catch (e) {
            console.error('[QuotesController.getByRef] ERROR:', e.code ?? e.name);
            return res.status(500).json({ error: 'No se pudo procesar el presupuesto.' });
        }
    }
}
