import { rateLimit, type Options } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { AppError } from '../errors/AppError.js';

/**
 * Counters live in memory: they restart with the server and are not shared between
 * several servers. Both limits are off in tests unless `enabled` is set.
 */
const createLimiter = (limit: number, minutes: number, enabled: boolean, options?: Partial<Options>) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => !enabled,
    handler: (_req, _res, next) => next(AppError.tooManyRequests()),
    ...options,
  });

const notInTests = env.nodeEnv !== 'test';

/** Limits requests per logged-in user and hour. Use after `requireAuth`. */
export const userRateLimit = (limit: number, enabled = notInTests) =>
  createLimiter(limit, 60, enabled, {
    keyGenerator: (req) => {
      if (!req.user) throw AppError.unauthorized();
      return req.user.id;
    },
  });

/**
 * Limits requests per IP address. Keep it generous: mobile networks put many people
 * behind one address. Needs the right TRUST_PROXY, or everyone shares the proxy's address.
 */
export const ipRateLimit = (limit: number, minutes: number, enabled = notInTests) =>
  createLimiter(limit, minutes, enabled);
