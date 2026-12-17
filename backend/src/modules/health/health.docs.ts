import { registry } from '../../docs/registry.js';
import { HealthResponseSchema } from './health.schemas.js';

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Health'],
  summary: 'Health check',
  description: 'Returns 200 when the API is running. Does not require authentication.',
  responses: {
    200: {
      description: 'API is healthy',
      content: { 'application/json': { schema: HealthResponseSchema } },
    },
  },
});
