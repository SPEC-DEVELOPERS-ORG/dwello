import type { UserProfile } from '../auth/profile.js';

declare global {
  namespace Express {
    interface Request {
      /** Sent to the client as X-Request-Id and written in the logs. */
      id?: string;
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
