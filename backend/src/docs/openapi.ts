import { OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { registry } from './registry.js';

type OpenAPIDocument = ReturnType<OpenApiGeneratorV31['generateDocument']>;
let cached: OpenAPIDocument | null = null;

/** Builds the OpenAPI document from everything the modules registered (built once, on first request). */
export const getOpenApiDocument = (): OpenAPIDocument => {
  cached ??= new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Dwello API',
      version: '1.0.0',
      description:
        'Shared REST API for the Dwello frontend and admin dashboard. ' +
        'Errors always use the `ErrorResponse` shape.',
    },
    servers: [{ url: '/api/v1', description: 'API v1' }],
  });
  return cached;
};
