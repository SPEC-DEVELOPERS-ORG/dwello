import { apiClient } from '../../lib/api/index.ts';
import type { CitySummary } from '../../types/admin.ts';

interface CityListResponse {
  data: CitySummary[];
}

export async function listApiCities(): Promise<CitySummary[]> {
  const response = await apiClient.get<CityListResponse>('/cities');
  return response.data.data;
}
