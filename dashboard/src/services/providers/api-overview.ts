import { apiClient } from '../../lib/api/index.ts';
import type { OverviewResponse } from '../../types/admin.ts';

export async function getApiOverview(): Promise<OverviewResponse> {
  const response = await apiClient.get<OverviewResponse>('/admin/overview', {
    authRequired: true,
  });
  return response.data;
}
