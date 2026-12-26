import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { requireAuth } from '../../shared/auth/middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { userRateLimit } from '../../shared/middleware/userRateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as authController from './auth.controller.js';
import {
  ChangePasswordBodySchema,
  ForgotPasswordBodySchema,
  LoginBodySchema,
  RefreshBodySchema,
  RegisterBodySchema,
  ResetPasswordBodySchema,
  UpdateProfileBodySchema,
} from './auth.schemas.js';

/** Brute-force protection for credential endpoints: 20 requests / 15 min per IP. */
const credentialsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  handler: (_req, _res, next) => next(AppError.tooManyRequests()),
});

export const authRouter = Router();

authRouter.post('/register', credentialsLimiter, validate({ body: RegisterBodySchema }), authController.register);
authRouter.post('/login', credentialsLimiter, validate({ body: LoginBodySchema }), authController.login);
authRouter.post('/refresh', validate({ body: RefreshBodySchema }), authController.refresh);
authRouter.post('/logout', requireAuth, authController.logout);
authRouter.get('/me', requireAuth, authController.me);
// Limited because the answer tells whether a phone number is already registered.
authRouter.patch('/me', requireAuth, userRateLimit(20), validate({ body: UpdateProfileBodySchema }), authController.updateMe);
authRouter.post(
  '/change-password',
  requireAuth,
  userRateLimit(10),
  validate({ body: ChangePasswordBodySchema }),
  authController.changePassword,
);
authRouter.post(
  '/forgot-password',
  credentialsLimiter,
  validate({ body: ForgotPasswordBodySchema }),
  authController.forgotPassword,
);
authRouter.post(
  '/reset-password',
  credentialsLimiter,
  validate({ body: ResetPasswordBodySchema }),
  authController.resetPassword,
);
