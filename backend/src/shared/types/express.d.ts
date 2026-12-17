declare global {
  namespace Express {
    interface Request {
      /** Parsed request data, set by the `validate` middleware. */
      validated?: { body?: unknown; query?: unknown; params?: unknown };
    }
  }
}

export {};
