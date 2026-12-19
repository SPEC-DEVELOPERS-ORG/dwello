import type { UserProfile } from '../auth/profile.js';

declare global {
  namespace Express {
    interface Request {
      /** Parsed request data, set by the `validate` middleware. */
      validated?: { body?: unknown; query?: unknown; params?: unknown };
      /** Authenticated user, set by `requireAuth`. */
      user?: UserProfile;
      /** Raw bearer token of the authenticated user, set by `requireAuth`. */
      accessToken?: string;
    }
  }
}

export {};
