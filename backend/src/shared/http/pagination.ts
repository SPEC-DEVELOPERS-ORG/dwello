import { z } from 'zod';
import { registry } from '../../docs/registry.js';

export const MAX_PAGE_SIZE = 50;

/** `?page=1&pageSize=20` query params (merge into a module's query schema). */
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).openapi({ example: 1 }),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20).openapi({ example: 20 }),
});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const PaginationMetaSchema = registry.register(
  'PaginationMeta',
  z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
);

export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

/** Response shape `{ data: T[], pagination }`. */
export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({ data: z.array(item), pagination: PaginationMetaSchema });

export interface Page<T> {
  data: T[];
  pagination: PaginationMeta;
}

export const toPage = <T>(data: T[], total: number, { page, pageSize }: PaginationQuery): Page<T> => ({
  data,
  pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
});

/** Inclusive row range for PostgREST `.range(from, to)`. */
export const toRange = ({ page, pageSize }: PaginationQuery): [number, number] => [
  (page - 1) * pageSize,
  page * pageSize - 1,
];
