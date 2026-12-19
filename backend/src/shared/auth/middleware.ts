import type { RequestHandler } from 'express';
import { getSupabase } from '../../config/supabase.js';
import { AppError } from '../errors/AppError.js';
import { findProfileById, type UserRole } from './profile.js';

const readBearerToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
};

/**
 * Requires a valid Supabase access token (`Authorization: Bearer <token>`).
 * Loads the user's profile into `req.user`; removed/banned accounts are rejected.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = readBearerToken(req.headers.authorization);
  if (!token) throw AppError.unauthorized();

  const { data, error } = await getSupabase().auth.getUser(token);
  if (error || !data.user) throw AppError.unauthorized('Invalid or expired access token');

  const record = await findProfileById(data.user.id, data.user.email ?? null);
  if (!record) throw AppError.unauthorized('User profile not found');
  if (record.isDeleted) throw AppError.accountRemoved();

  req.user = record.profile;
  req.accessToken = token;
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
