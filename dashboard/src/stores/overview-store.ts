import { create } from 'zustand';
import { ApiError } from '../lib/api/api-errors.ts';
import { getOverview, getOverviewProviderMode } from '../services/overview.ts';
import type { OverviewResponse } from '../types/admin.ts';

export type OverviewStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface OverviewStoreState {
  data: OverviewResponse | null;
  status: OverviewStatus;
  error: ApiError | null;
  source: 'mock' | 'api';
  fetchOverview: () => Promise<void>;
  ensureOverview: () => Promise<void>;
}

export const useOverviewStore = create<OverviewStoreState>((set, get) => ({
  data: null,
  status: 'idle',
  error: null,
  source: getOverviewProviderMode(),
  
  fetchOverview: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading', error: null });
    try {
      const data = await getOverview();
      set({ data, status: 'loaded', error: null });
    } catch (error) {
      set({
        data: null,
        status: 'error',
        error: error instanceof ApiError
          ? error
          : new ApiError(0, 'OVERVIEW_FAILED', 'Unable to load overview data.'),
      });
    }
  },
  ensureOverview: async () => {
    if (get().data || get().status === 'loading') return;
    await get().fetchOverview();
  },
}));

export const selectOverviewData = (state: OverviewStoreState) => state.data;
export const selectOverviewStatus = (state: OverviewStoreState) => state.status;
export const selectOverviewError = (state: OverviewStoreState) => state.error;
export const selectOverviewSource = (state: OverviewStoreState) => state.source;
