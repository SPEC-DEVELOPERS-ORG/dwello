import { z } from 'zod';
import { registry } from '../../docs/registry.js';
import { PhotoSchema } from '../photos/photos.schemas.js';
import { paginatedSchema, PaginationQuerySchema } from '../../shared/http/pagination.js';

export const PROPERTY_TYPES = ['apartment', 'condominium', 'house', 'villa', 'studio', 'room'] as const;
export const PROPERTY_STATUSES = ['draft', 'pending_review', 'active', 'rented', 'rejected', 'archived'] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const PropertyTypeSchema = z.enum(PROPERTY_TYPES).openapi('PropertyType');
export const PropertyStatusSchema = z
  .enum(PROPERTY_STATUSES)
  .openapi('PropertyStatus', {
    description:
      'draft → pending_review (submitted) → active (approved by admin) | rejected. ' +
      'Owners can mark listings rented or archived; resubmitting sends them back to review.',
  });

// ---------------------------------------------------------------------------
// Request bodies
// ---------------------------------------------------------------------------

/** Fields an owner can set. Limits mirror the database constraints. */
const propertyFields = {
  title: z.string().trim().min(5).max(120).openapi({ example: '2 bedroom apartment near Bole Medhanialem' }),
  description: z.string().trim().max(5000).openapi({ example: 'Quiet compound, 24/7 water, close to the main road.' }),
  propertyType: PropertyTypeSchema,
  cityId: z.number().int().positive().openapi({ example: 1, description: 'From GET /cities' }),
  subCity: z.string().trim().min(1).max(80).nullable().openapi({ example: 'Bole' }),
  area: z.string().trim().min(1).max(120).nullable().openapi({ example: 'Woreda 03, near Edna Mall' }),
  latitude: z.number().min(-90).max(90).nullable().openapi({ example: 8.9958 }),
  longitude: z.number().min(-180).max(180).nullable().openapi({ example: 38.7869 }),
  monthlyRent: z.number().positive().max(10_000_000).openapi({ example: 25000, description: 'ETB per month' }),
  depositAmount: z.number().min(0).max(100_000_000).nullable().openapi({ example: 50000 }),
  bedrooms: z.number().int().min(0).max(50).openapi({ example: 2 }),
  bathrooms: z.number().int().min(0).max(50).openapi({ example: 1 }),
  areaSqm: z.number().positive().max(100_000).nullable().openapi({ example: 85 }),
  isFurnished: z.boolean(),
  amenities: z
    .array(z.string().trim().min(1).max(40))
    .max(30)
    .openapi({ example: ['water_tank', 'parking', 'security_guard'] }),
  availableFrom: z.iso.date().nullable().openapi({ example: '2027-01-01' }),
};

const latLngTogether = (v: { latitude?: number | null; longitude?: number | null }) =>
  (v.latitude === undefined) === (v.longitude === undefined) &&
  (v.latitude === null) === (v.longitude === null);
const latLngMessage = { message: 'latitude and longitude must be provided together', path: ['latitude'] };

export const CreatePropertyBodySchema = registry.register(
  'CreatePropertyRequest',
  z
    .object({
      ...propertyFields,
      description: propertyFields.description.default(''),
      subCity: propertyFields.subCity.optional(),
      area: propertyFields.area.optional(),
      latitude: propertyFields.latitude.optional(),
      longitude: propertyFields.longitude.optional(),
      depositAmount: propertyFields.depositAmount.optional(),
      bedrooms: propertyFields.bedrooms.default(0),
      bathrooms: propertyFields.bathrooms.default(0),
      areaSqm: propertyFields.areaSqm.optional(),
      isFurnished: propertyFields.isFurnished.default(false),
      amenities: propertyFields.amenities.default([]),
      availableFrom: propertyFields.availableFrom.optional(),
    })
    .refine(latLngTogether, latLngMessage),
);

export const UpdatePropertyBodySchema = registry.register(
  'UpdatePropertyRequest',
  z
    .object(propertyFields)
    .partial()
    .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' })
    .refine(latLngTogether, latLngMessage)
    .openapi({
      description:
        'Only the fields you send are changed; send null to clear an optional field. ' +
        'Changing price, location or type of an approved (active) listing sends it back to admin review.',
    }),
);

export type CreatePropertyBody = z.infer<typeof CreatePropertyBodySchema>;
export type UpdatePropertyBody = z.infer<typeof UpdatePropertyBodySchema>;

// ---------------------------------------------------------------------------
// Params & query
// ---------------------------------------------------------------------------

export const PropertyIdParamsSchema = z.object({
  id: z.uuid().openapi({ param: { name: 'id', in: 'path' }, example: '3f1c2b9e-8a4d-4c6e-9b1a-2d3e4f5a6b7c' }),
});

const booleanQuery = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .openapi({ type: 'boolean' });

export const PROPERTY_SORTS = ['newest', 'price_asc', 'price_desc'] as const;

export const SearchPropertiesQuerySchema = PaginationQuerySchema.extend({
  cityId: z.coerce.number().int().positive().optional(),
  subCity: z.string().trim().min(1).max(80).optional().openapi({ description: 'Partial, case-insensitive match' }),
  propertyType: PropertyTypeSchema.optional(),
  minPrice: z.coerce.number().min(0).optional().openapi({ description: 'Minimum monthly rent (ETB)' }),
  maxPrice: z.coerce.number().min(0).optional().openapi({ description: 'Maximum monthly rent (ETB)' }),
  minBedrooms: z.coerce.number().int().min(0).max(50).optional(),
  furnished: booleanQuery.optional(),
  sort: z.enum(PROPERTY_SORTS).default('newest'),
}).refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
  message: 'minPrice must be less than or equal to maxPrice',
  path: ['minPrice'],
});

export const MyPropertiesQuerySchema = PaginationQuerySchema.extend({
  status: PropertyStatusSchema.optional(),
});

export const MAX_COMPARE = 4;
export const ComparePropertiesQuerySchema = z.object({
  ids: z
    .string()
    .transform((value) => value.split(',').map((id) => id.trim()))
    .pipe(z.array(z.uuid()).min(2).max(MAX_COMPARE))
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Send each listing only once' })
    .openapi({ type: 'string', description: `2 to ${MAX_COMPARE} listing ids, separated by commas` }),
});

export type ComparePropertiesQuery = z.infer<typeof ComparePropertiesQuerySchema>;
export type SearchPropertiesQuery = z.infer<typeof SearchPropertiesQuerySchema>;
export type MyPropertiesQuery = z.infer<typeof MyPropertiesQuerySchema>;
export type PropertySort = (typeof PROPERTY_SORTS)[number];

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

export const PropertySchema = registry.register(
  'Property',
  z.object({
    id: z.uuid(),
    title: z.string(),
    description: z.string(),
    propertyType: PropertyTypeSchema,
    city: z.object({ id: z.number().int(), name: z.string() }),
    subCity: z.string().nullable(),
    area: z.string().nullable(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    monthlyRent: z.number(),
    currency: z.string().openapi({ example: 'ETB' }),
    depositAmount: z.number().nullable(),
    bedrooms: z.number().int(),
    bathrooms: z.number().int(),
    areaSqm: z.number().nullable(),
    isFurnished: z.boolean(),
    amenities: z.array(z.string()),
    availableFrom: z.string().nullable(),
    status: PropertyStatusSchema,
    rejectionReason: z.string().nullable().openapi({ description: 'Set when an admin rejected the listing' }),
    publishedAt: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
    owner: z.object({
      id: z.uuid(),
      fullName: z.string(),
      isVerified: z.boolean().openapi({ description: 'Owner identity verified by an admin' }),
    }),
    photos: z.array(PhotoSchema).openapi({ description: 'In display order; the first one is the cover photo' }),
  }),
);

export const PropertyResponseSchema = z.object({ data: PropertySchema });
export const ComparePropertiesResponseSchema = z.object({
  data: z.array(PropertySchema).openapi({ description: 'In the order of `ids`' }),
  unavailableIds: z.array(z.uuid()).openapi({ description: 'Listings that do not exist or are not public (any more)' }),
});
export const PropertyPageSchema = registry.register('PropertyPage', paginatedSchema(PropertySchema));

export type Property = z.infer<typeof PropertySchema>;
