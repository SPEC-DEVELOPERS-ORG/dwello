/// <reference path="./shared/types/express.d.ts" />
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { docsAuth } from './docs/docsAuth.js';
import { docsRouter } from './docs/swagger.js';
import { apiV1Router } from './modules/index.js';
import { errorHandler, notFoundHandler } from './shared/middleware/errorHandler.js';
import { noStoreForPersonalData } from './shared/middleware/noStore.js';
import { ipRateLimit } from './shared/middleware/rateLimit.js';
import { requestLogger } from './shared/middleware/requestLogger.js';

export interface AppOptions {
  /** Serve Swagger UI at /api/docs (defaults to API_DOCS_ENABLED / non-production). */
  apiDocs?: boolean;
  /** Password for the docs; empty = open (defaults to API_DOCS_PASSWORD). */
  apiDocsPassword?: string;
  /** Limit requests per IP address (defaults to off in tests). */
  rateLimits?: boolean;
}

export const createApp = ({
  apiDocs = env.apiDocsEnabled,
  apiDocsPassword = env.apiDocsPassword,
  rateLimits,
}: AppOptions = {}) => {
  const app = express();
  app.set('trust proxy', env.trustProxy);
  app.use(requestLogger);

  // Security headers (also removes X-Powered-By).
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins, credentials: true, exposedHeaders: ['X-Request-Id', 'RateLimit', 'Retry-After'] }));
  app.use(ipRateLimit(600, 5, rateLimits)); // before any parsing or database work
  app.use(express.json());

  app.use('/api/v1', noStoreForPersonalData, apiV1Router);
  if (apiDocs) app.use('/api/docs', ...(apiDocsPassword ? [docsAuth(apiDocsPassword)] : []), docsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
