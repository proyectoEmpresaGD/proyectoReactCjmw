import { rateLimit } from 'express-rate-limit';

export function requestLimit(limit, windowMs = 15 * 60 * 1000) {
  return rateLimit({
    limit,
    windowMs,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { ok: false, message: 'Demasiadas solicitudes. Inténtalo más tarde.' },
  });
}
