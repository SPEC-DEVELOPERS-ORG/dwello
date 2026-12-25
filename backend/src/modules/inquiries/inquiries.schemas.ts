import { z } from 'zod';
import { registry } from '../../docs/registry.js';
import { paginatedSchema, PaginationQuerySchema } from '../../shared/http/pagination.js';
import { PropertyStatusSchema } from '../properties/properties.schemas.js';

export const INQUIRY_STATUSES = ['new', 'read', 'closed'] as const;
export const InquiryStatusSchema = z
  .enum(INQUIRY_STATUSES)
  .openapi('InquiryStatus', { description: 'new → read → closed. A closed inquiry stays closed.' });
export type InquiryStatus = z.infer<typeof InquiryStatusSchema>;

export const IdParamsSchema = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });

export const CreateInquiryBodySchema = registry.register(
  'CreateInquiryRequest',
  z.object({
    message: z.string().trim().min(1).max(2000).openapi({ example: 'Hello, is it still available? Can I visit on Saturday?' }),
  }),
);
export const UpdateInquiryStatusBodySchema = registry.register(
  'UpdateInquiryStatusRequest',
  z.object({ status: z.enum(['read', 'closed']) }),
);
export type CreateInquiryBody = z.infer<typeof CreateInquiryBodySchema>;
export type UpdateInquiryStatusBody = z.infer<typeof UpdateInquiryStatusBodySchema>;

export const SentInquiriesQuerySchema = PaginationQuerySchema.extend({ status: InquiryStatusSchema.optional() });
export const ReceivedInquiriesQuerySchema = SentInquiriesQuerySchema.extend({
  propertyId: z.uuid().optional().openapi({ description: 'Only inquiries about this listing' }),
});
export type ReceivedInquiriesQuery = z.infer<typeof ReceivedInquiriesQuerySchema>;
export type SentInquiriesQuery = z.infer<typeof SentInquiriesQuerySchema>;

export const InquirySchema = registry.register(
  'Inquiry',
  z.object({
    id: z.uuid(),
    message: z.string(),
    status: InquiryStatusSchema,
    createdAt: z.string(),
    updatedAt: z.string(),
    property: z.object({ id: z.uuid(), title: z.string(), status: PropertyStatusSchema }),
  }),
);
export const ReceivedInquirySchema = registry.register(
  'ReceivedInquiry',
  InquirySchema.extend({
    renter: z.object({
      id: z.uuid(),
      fullName: z.string(),
      phone: z.string().nullable(),
      email: z.string().nullable().openapi({ description: 'Only filled in when the renter has no phone number' }),
    }),
  }),
);
export const InquiryResponseSchema = z.object({ data: InquirySchema });
export const ReceivedInquiryResponseSchema = z.object({ data: ReceivedInquirySchema });
export const InquiryPageSchema = registry.register('InquiryPage', paginatedSchema(InquirySchema));
export const ReceivedInquiryPageSchema = registry.register('ReceivedInquiryPage', paginatedSchema(ReceivedInquirySchema));
export type Inquiry = z.infer<typeof InquirySchema>;
export type ReceivedInquiry = z.infer<typeof ReceivedInquirySchema>;

export const ContactSchema = registry.register(
  'OwnerContact',
  z.object({
    fullName: z.string(),
    phone: z.string().nullable().openapi({ description: 'null when the owner has not added a phone; use an inquiry instead' }),
    isVerified: z.boolean().openapi({ description: 'Whether an admin verified the owner’s identity' }),
  }),
);
export const ContactResponseSchema = z.object({ data: ContactSchema });
export type Contact = z.infer<typeof ContactSchema>;
