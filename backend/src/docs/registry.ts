import { extendZodWithOpenApi, OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

// Adds `.openapi()` to zod schemas (examples, descriptions, component names).
extendZodWithOpenApi(z);

/** Single OpenAPI registry. Each module registers its schemas and paths in its *.docs.ts file. */
export const registry = new OpenAPIRegistry();

/** Bearer token from Supabase Auth — used by protected endpoints (`security: [{ bearerAuth: [] }]`). */
export const bearerAuth = registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

export const ErrorResponseSchema = registry.register(
  'ErrorResponse',
  z.object({
    error: z.object({
      code: z.string().openapi({ example: 'VALIDATION_ERROR' }),
      message: z.string().openapi({ example: 'Request validation failed' }),
      details: z.unknown().optional(),
    }),
  }),
);

/** Reusable error responses for registerPath({ responses: { ...errorResponses } }). */
export const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: ErrorResponseSchema } },
});
