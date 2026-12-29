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

let inFlightOverview: Promise<void> | null = null;
let refreshQueued = false;

export const useOverviewStore = create<OverviewStoreState>((set, get) => ({
  data: null,
  status: 'idle',
  error: null,
  source: getOverviewProviderMode(),

  fetchOverview: async () => {
    if (inFlightOverview) {
      refreshQueued = true;
      return inFlightOverview;
    }

    const run = async (): Promise<void> => {
      while (true) {
        refreshQueued = false;
        set({ status: 'loading', error: null });
        try {
          const data = await getOverview();
          if (refreshQueued) continue;
          set({ data, status: 'loaded', error: null });
          return;
        } catch (error) {
          if (refreshQueued) continue;
          set({
            data: null,
            status: 'error',
            error: error instanceof ApiError
              ? error
              : new ApiError(0, 'OVERVIEW_FAILED', 'Unable to load overview data.'),
          });
          return;
        }
      }
    };

    const promise = run().finally(() => {
      if (inFlightOverview === promise) inFlightOverview = null;
    });
    inFlightOverview = promise;
    return promise;
  },

  ensureOverview: async () => {
    if (get().data) return;
    if (inFlightOverview) return inFlightOverview;
    await get().fetchOverview();
  },
}));

export const selectOverviewData = (state: OverviewStoreState) => state.data;
export const selectOverviewStatus = (state: OverviewStoreState) => state.status;
export const selectOverviewError = (state: OverviewStoreState) => state.error;
export const selectOverviewSource = (state: OverviewStoreState) => state.source;
