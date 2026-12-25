import { Router } from 'express';
import { requireAuth, requireRole } from '../../shared/auth/middleware.js';
import { userRateLimit } from '../../shared/middleware/userRateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './inquiries.controller.js';
import {
  CreateInquiryBodySchema,
  IdParamsSchema,
  ReceivedInquiriesQuerySchema,
  SentInquiriesQuerySchema,
  UpdateInquiryStatusBodySchema,
} from './inquiries.schemas.js';

const params = IdParamsSchema;
const renterOnly = [requireAuth, requireRole('renter')];
const ownerOnly = [requireAuth, requireRole('owner')];

/** Mounted at /properties/:id/contact. Limited so nobody can collect every owner's phone number. */
export const contactRouter = Router({ mergeParams: true });
contactRouter.get('/', requireAuth, userRateLimit(30), validate({ params }), controller.getContact);

/** Mounted at /properties/:id/inquiries. */
export const propertyInquiriesRouter = Router({ mergeParams: true });
propertyInquiriesRouter.post(
  '/',
  ...renterOnly,
  userRateLimit(20),
  validate({ params, body: CreateInquiryBodySchema }),
  controller.create,
);

/** Mounted at /inquiries. */
export const inquiriesRouter = Router();
inquiriesRouter.get('/sent', ...renterOnly, validate({ query: SentInquiriesQuerySchema }), controller.listSent);
inquiriesRouter.get('/received', ...ownerOnly, validate({ query: ReceivedInquiriesQuerySchema }), controller.listReceived);
inquiriesRouter.patch(
  '/:id/status',
  ...ownerOnly,
  validate({ params, body: UpdateInquiryStatusBodySchema }),
  controller.updateStatus,
);
