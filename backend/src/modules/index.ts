import { Router } from 'express';
import { adminRouter } from './admin/index.js';
import { authRouter } from './auth/index.js';
import { citiesRouter } from './cities/index.js';
import { favoritesRouter } from './favorites/index.js';
import { healthRouter } from './health/index.js';
import { contactRouter, inquiriesRouter, propertyInquiriesRouter } from './inquiries/index.js';
import { photosRouter } from './photos/index.js';
import { propertiesRouter } from './properties/index.js';
import { adminReportsRouter, propertyReportsRouter } from './reports/index.js';

/**
 * API v1 — every feature module is mounted here.
 * To add a module: create src/modules/<name>/ (routes, controller, service,
 * schemas, docs, index.ts) and mount its router below.
 */
export const apiV1Router = Router();

apiV1Router.use('/health', healthRouter);
apiV1Router.use('/auth', authRouter);
apiV1Router.use('/favorites', favoritesRouter);
apiV1Router.use('/cities', citiesRouter);
apiV1Router.use('/admin/reports', adminReportsRouter);
apiV1Router.use('/admin', adminRouter);
apiV1Router.use('/inquiries', inquiriesRouter);
apiV1Router.use('/properties/:id/photos', photosRouter);
apiV1Router.use('/properties/:id/contact', contactRouter);
apiV1Router.use('/properties/:id/inquiries', propertyInquiriesRouter);
apiV1Router.use('/properties/:id/reports', propertyReportsRouter);
apiV1Router.use('/properties', propertiesRouter);
