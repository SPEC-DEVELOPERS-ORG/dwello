import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { requireAuth } from '../../shared/auth/middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { validate } from '../../shared/middleware/validate.js';
import * as authController from './auth.controller.js';
import { LoginBodySchema, RefreshBodySchema, RegisterBodySchema } from './auth.schemas.js';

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
