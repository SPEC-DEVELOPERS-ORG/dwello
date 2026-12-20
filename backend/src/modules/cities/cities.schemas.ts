import { z } from 'zod';
import { registry } from '../../docs/registry.js';

export const CitySchema = registry.register(
  'City',
  z.object({
    id: z.number().int().openapi({ example: 1 }),
    name: z.string().openapi({ example: 'Addis Ababa' }),
    region: z.string().openapi({ example: 'Addis Ababa' }),
  }),
);

export const CityListResponseSchema = z.object({ data: z.array(CitySchema) });

export type City = z.infer<typeof CitySchema>;
