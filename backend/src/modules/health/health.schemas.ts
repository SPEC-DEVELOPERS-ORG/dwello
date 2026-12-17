import { z } from 'zod';
import { registry } from '../../docs/registry.js';

export const HealthResponseSchema = registry.register(
  'HealthResponse',
  z.object({
    status: z.literal('ok'),
    service: z.string().openapi({ example: 'dwello-backend' }),
    version: z.string().openapi({ example: 'v1' }),
    uptime: z.number().openapi({ description: 'Process uptime in seconds', example: 12.34 }),
    timestamp: z.iso.datetime(),
    supabaseConfigured: z.boolean(),
  }),
);

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
