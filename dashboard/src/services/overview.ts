import { getApiOverview } from './providers/api-overview.ts';
import { getMockOverview } from './providers/mock-overview.ts';
import {
  selectOverviewProvider,
  type OverviewProviderMode,
} from './overview-provider-selection.ts';
import type { OverviewResponse } from '../types/admin.ts';

const providerMode = selectOverviewProvider(
  import.meta.env.VITE_DATA_PROVIDER,
  import.meta.env.PROD,
);

export const getOverviewProviderMode = (): OverviewProviderMode => providerMode;

export function getOverview(): Promise<OverviewResponse> {
  return providerMode === 'mock' ? getMockOverview() : getApiOverview();
}
