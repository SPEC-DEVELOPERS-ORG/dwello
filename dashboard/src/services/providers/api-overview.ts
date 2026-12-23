import { apiFetch } from '../../lib/api.ts';
import type { OverviewResponse } from '../../types/admin.ts';

export function getApiOverview(): Promise<OverviewResponse> {
  return apiFetch<OverviewResponse>('/admin/overview', {
    method: 'GET',
    authenticated: true,
  });
}
