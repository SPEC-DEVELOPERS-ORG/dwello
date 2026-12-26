import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AppError } from '../shared/errors/AppError.js';

export const DOCS_USER = 'dwello';

const sha256 = (value: string) => createHash('sha256').update(value).digest();

/** Asks for a user name and password (HTTP Basic, the browser shows the form). */
export const docsAuth = (password: string): RequestHandler => {
  const expected = sha256(`${DOCS_USER}:${password}`);
  return (req, res, next) => {
    const [scheme, credentials = ''] = (req.headers.authorization ?? '').split(' ');
    const sent = scheme?.toLowerCase() === 'basic' ? Buffer.from(credentials, 'base64').toString() : '';
    if (timingSafeEqual(sha256(sent), expected)) return next();
    res.setHeader('WWW-Authenticate', 'Basic realm="Dwello API docs", charset="UTF-8"');
    next(AppError.unauthorized('The API docs need a user name and password'));
  };
};
