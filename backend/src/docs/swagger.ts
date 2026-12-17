import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { getOpenApiDocument } from './openapi.js';

/** Mounted at /api/docs: Swagger UI + raw spec at /api/docs/openapi.json. */
export const docsRouter = Router();

docsRouter.get('/openapi.json', (_req, res) => {
  res.json(getOpenApiDocument());
});

docsRouter.use(
  '/',
  swaggerUi.serve,
  swaggerUi.setup(undefined, {
    customSiteTitle: 'Dwello API Docs',
    swaggerOptions: { url: '/api/docs/openapi.json', persistAuthorization: true },
  }),
);
