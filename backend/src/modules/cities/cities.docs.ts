import { registry } from '../../docs/registry.js';
import { CityListResponseSchema } from './cities.schemas.js';

registry.registerPath({
  method: 'get',
  path: '/cities',
  tags: ['Cities'],
  summary: 'List cities',
  description: 'Active cities, sorted by name. Use `id` as `cityId` when creating or searching listings.',
  responses: {
    200: { description: 'Cities', content: { 'application/json': { schema: CityListResponseSchema } } },
  },
});
