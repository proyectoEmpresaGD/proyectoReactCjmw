import { Router } from 'express';
import { AuthModel } from '../models/Postgres/authModel.js';
import { AuthController } from '../controllers/authController.js';
import { requestLimit } from '../middlewares/requestLimits.js';

export function createAuthRouter({ pool, emailService, requireAuth }) {
  const router = Router();

  const authModel = new AuthModel({ pool });
  const authController = new AuthController({ authModel, emailService });

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  router.post('/login', requestLimit(15), authController.login);
  router.post('/logout', authController.logout);
  router.get('/me', requireAuth, authController.me);

  router.post('/register', authController.register);
  router.post('/forgot-password', requestLimit(5), authController.forgotPassword);
  router.get('/password-reset/:token', requestLimit(30), authController.passwordResetEntry);
  router.post('/reset-password', requestLimit(10), authController.resetPassword);

  return router;
}