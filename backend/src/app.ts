/// <reference path="./shared/types/express.d.ts" />
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { docsRouter } from './docs/swagger.js';
import { apiV1Router } from './modules/index.js';
import { errorHandler, notFoundHandler } from './shared/middleware/errorHandler.js';

export interface AppOptions {
  /** Serve Swagger UI at /api/docs (defaults to API_DOCS_ENABLED / non-production). */
  apiDocs?: boolean;
}

export const createApp = ({ apiDocs = env.apiDocsEnabled }: AppOptions = {}) => {
  const app = express();

  // Security headers (also removes X-Powered-By).
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json());

  app.use('/api/v1', apiV1Router);
  if (apiDocs) app.use('/api/docs', docsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
