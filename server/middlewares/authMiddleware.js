import { AuthModel } from '../models/Postgres/authModel.js';
import { getAuthCookieToken, verifyCustomerToken } from '../utils/authCookies.js';

export function createSessionMiddleware({ pool }) {
  const model = new AuthModel({ pool });

  async function optionalSessionAuth(req, res, next) {
    req.user = null;
    req.customer = null;
    const token = getAuthCookieToken(req);
    if (!token) return next();

    let payload;
    try {
      payload = verifyCustomerToken(token);
    } catch {
      return next();
    }

    const { accountId = payload.sub, accountType = 'customer', iat } = payload;
    if (!accountId || !Number.isSafeInteger(iat)) return next();

    if (accountType === 'staff') {
      const staff = await model.findStaffById(accountId);
      if (!staff || new Date(staff.locked_until).getTime() > Date.now()) return next();
      req.user = { id: staff.id, email: staff.email, username: staff.username, role: staff.role || 'user', accountType };
      return next();
    }

    if (accountType !== 'customer') return next();
    const account = await model.findAccountById(accountId);
    if (!account?.is_active || !account.email_verified || account.status !== 'approved') return next();
    if (account.password_reset_used_at && new Date(account.password_reset_used_at).getTime() >= iat * 1000) {
      return next();
    }

    req.user = { id: account.id, email: account.email, role: account.role || 'customer', accountType };
    if (account.role !== 'admin' && payload.codclien) {
      const link = await model.getPrimaryCustomerLink(account.id);
      if (link?.codclien === payload.codclien) {
        req.customer = { accountId: account.id, codclien: link.codclien, nif: payload.nif ?? null };
      }
    }
    return next();
  }

  async function requireAuth(req, res, next) {
    res.set('Cache-Control', 'private, no-store');
    return optionalSessionAuth(req, res, () => {
      if (!req.user) return res.status(401).json({ ok: false, message: 'No autenticado.' });
      return next();
    });
  }

  async function requireCustomerAuth(req, res, next) {
    return requireAuth(req, res, () => {
      if (!req.customer) return res.status(401).json({ ok: false, message: 'Cliente no autenticado.' });
      return next();
    });
  }

  return { optionalSessionAuth, requireAuth, requireCustomerAuth };
}
