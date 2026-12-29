import { getApiOverview } from './providers/api-overview.ts';
import { getMockOverview } from './providers/mock-overview.ts';
import {
  adminDataProviderMode,
  type AdminDataProviderMode,
} from './admin-data-provider-selection.ts';
import type { OverviewResponse } from '../types/admin.ts';

export const getOverviewProviderMode = (): AdminDataProviderMode => adminDataProviderMode;

export function getOverview(): Promise<OverviewResponse> {
  return adminDataProviderMode === 'mock' ? getMockOverview() : getApiOverview();
}
