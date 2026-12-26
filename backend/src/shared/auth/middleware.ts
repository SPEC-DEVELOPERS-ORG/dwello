import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import type { RequestHandler } from 'express';
import { getSupabase } from '../../config/supabase.js';
import { AppError } from '../errors/AppError.js';
import { findProfileById, type UserRole } from './profile.js';

const readBearerToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
};

/** Verifies the token and loads the profile into req.user. */
const authenticate = async (req: Parameters<RequestHandler>[0], token: string) => {
  const { data, error } = await getSupabase().auth.getUser(token);
  // Removed accounts are also banned in Supabase Auth, which refuses the token before we see the profile.
  if (error?.code === 'user_banned') throw AppError.accountRemoved();
  // Supabase is down: a 401 would make clients log their users out.
  if (isAuthRetryableFetchError(error)) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Login is temporarily unavailable, please try again');
  }
  if (error || !data.user) throw AppError.unauthorized('Invalid or expired access token');

  const record = await findProfileById(data.user.id, data.user.email ?? null);
  if (!record) throw AppError.unauthorized('User profile not found');
  if (record.isDeleted) throw AppError.accountRemoved();

  req.user = record.profile;
  req.accessToken = token;
};

/**
 * Requires a valid Supabase access token (`Authorization: Bearer <token>`).
 * Loads the user's profile into `req.user`; removed/banned accounts are rejected.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = readBearerToken(req.headers.authorization);
  if (!token) throw AppError.unauthorized();
  await authenticate(req, token);
  next();
};

/**
 * Like requireAuth, but anonymous requests are allowed (req.user stays undefined).
 * A token that is present but invalid is still rejected, so clients notice expiry.
 */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const token = readBearerToken(req.headers.authorization);
  if (token) await authenticate(req, token);
  next();
};

/** Allows only the given roles. Use after `requireAuth`. */
export const requireRole =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.includes(req.user.role)) throw AppError.forbidden();
    next();
  };
