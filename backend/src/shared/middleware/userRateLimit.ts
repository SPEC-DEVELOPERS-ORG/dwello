import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { AppError } from '../errors/AppError.js';

/** Limits requests per logged-in user and hour. Use after `requireAuth`. Off in tests unless `enabled` is set. */
export const userRateLimit = (limit: number, enabled = env.nodeEnv !== 'test') =>
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => !enabled,
    keyGenerator: (req) => {
      if (!req.user) throw AppError.unauthorized();
      return req.user.id;
    },
    handler: (_req, _res, next) => next(AppError.tooManyRequests()),
  });
