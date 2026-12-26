import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { logger } from '../logger.js';

/**
 * Gives every request an id (`X-Request-Id`) and logs one line when it ends. A user can
 * send us the id of a failed request and we find its log line and error.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const start = performance.now();
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);

  // Without the query string: searches can contain names, emails and phone numbers.
  const path = req.originalUrl.split('?')[0]!;
  res.on('close', () => {
    if (path === '/api/v1/health' && res.statusCode === 200) return; // uptime checks
    logger[res.statusCode >= 500 ? 'error' : 'info'](`${req.method} ${path} ${res.statusCode}`, {
      requestId: req.id,
      ms: Math.round(performance.now() - start),
      userId: req.user?.id,
      ...(!res.writableFinished && { aborted: true }),
    });
  });
  next();
};
