import { Router } from 'express';
import { authRouter } from './auth/index.js';
import { healthRouter } from './health/index.js';

/**
 * API v1 — every feature module is mounted here.
 * To add a module: create src/modules/<name>/ (routes, controller, service,
 * schemas, docs, index.ts) and mount its router below.
 */
export const apiV1Router = Router();

apiV1Router.use('/health', healthRouter);
apiV1Router.use('/auth', authRouter);
