import type { RequestHandler } from 'express';

/** Keeps sessions and personal data out of browser and proxy caches. */
export const noStoreForPersonalData: RequestHandler = (req, res, next) => {
  if (req.headers.authorization || req.path.startsWith('/auth')) res.setHeader('Cache-Control', 'no-store');
  next();
};
