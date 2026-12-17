import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../errors/AppError.js';

type RequestPart = 'body' | 'query' | 'params';
export type RequestSchemas = Partial<Record<RequestPart, ZodType>>;

/**
 * Validates req.body / req.query / req.params against zod schemas.
 * Parsed (and coerced) values are stored on `req.validated`; `req.body` is also
 * replaced with the parsed body. Invalid input -> 400 VALIDATION_ERROR.
 *
 * Use the same schemas in the module's *.docs.ts so Swagger always matches.
 */
export const validate =
  (schemas: RequestSchemas): RequestHandler =>
  (req, _res, next) => {
    const validated: Partial<Record<RequestPart, unknown>> = {};
    const issues: { location: RequestPart; path: string; message: string }[] = [];

    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          issues.push({ location: part, path: issue.path.join('.'), message: issue.message });
        }
      }
    }

    if (issues.length > 0) throw AppError.validation(issues);

    req.validated = validated;
    if (validated.body !== undefined) req.body = validated.body;
    next();
  };
