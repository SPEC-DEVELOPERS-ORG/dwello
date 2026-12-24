import { Router } from 'express';
import { requireAuth, requireRole } from '../../shared/auth/middleware.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './admin.controller.js';
import {
  AdminPropertiesQuerySchema,
  AdminUsersQuerySchema,
  ApprovePropertyBodySchema,
  IdParamsSchema,
  RejectPropertyBodySchema,
  RemoveUserBodySchema,
  VerificationBodySchema,
} from './admin.schemas.js';

export const adminRouter = Router();

// Every route below is admin-only.
adminRouter.use(requireAuth, requireRole('admin'));

const params = IdParamsSchema;

adminRouter.get('/overview', controller.overview);

adminRouter.get('/properties', validate({ query: AdminPropertiesQuerySchema }), controller.listProperties);
adminRouter.get('/properties/:id', validate({ params }), controller.getProperty);
adminRouter.post('/properties/:id/approve', validate({ params, body: ApprovePropertyBodySchema }), controller.approveProperty);
adminRouter.post('/properties/:id/reject', validate({ params, body: RejectPropertyBodySchema }), controller.rejectProperty);

adminRouter.get('/users', validate({ query: AdminUsersQuerySchema }), controller.listUsers);
adminRouter.get('/users/:id', validate({ params }), controller.getUser);
adminRouter.put('/users/:id/verification', validate({ params, body: VerificationBodySchema }), controller.setVerification);
adminRouter.post('/users/:id/remove', validate({ params, body: RemoveUserBodySchema }), controller.removeUser);
