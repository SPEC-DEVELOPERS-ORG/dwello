import type { Request } from 'express';
import type { UserProfile } from '../auth/profile.js';
import { AppError } from '../errors/AppError.js';

/** The validated `:id` path parameter. */
export const idParam = (req: Request): string => (req.validated?.params as { id: string }).id;

/** The logged-in user (routes using this must run `requireAuth` first). */
export const currentUser = (req: Request): UserProfile => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};
