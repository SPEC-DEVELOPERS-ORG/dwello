import { Router } from 'express';
import { requireAuth, requireRole } from '../../shared/auth/middleware.js';
import { userRateLimit } from '../../shared/middleware/userRateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './reports.controller.js';
import {
  AdminReportsQuerySchema,
  CreateReportBodySchema,
  IdParamsSchema,
  UpdateReportStatusBodySchema,
} from './reports.schemas.js';

const params = IdParamsSchema;

/** Mounted at /properties/:id/reports. */
export const propertyReportsRouter = Router({ mergeParams: true });
propertyReportsRouter.post(
  '/',
  requireAuth,
  userRateLimit(20),
  validate({ params, body: CreateReportBodySchema }),
  controller.create,
);

/** Mounted at /admin/reports. */
export const adminReportsRouter = Router();
adminReportsRouter.use(requireAuth, requireRole('admin'));
adminReportsRouter.get('/', validate({ query: AdminReportsQuerySchema }), controller.list);
adminReportsRouter.get('/:id', validate({ params }), controller.getById);
adminReportsRouter.patch('/:id/status', validate({ params, body: UpdateReportStatusBodySchema }), controller.updateStatus);
