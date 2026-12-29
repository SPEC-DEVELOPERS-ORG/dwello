import { create } from 'zustand';
import { ApiError } from '../lib/api/api-errors.ts';
import { citiesService, getCitiesProviderMode } from '../services/cities.ts';
import type { CitySummary } from '../types/admin.ts';

export type CitiesStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface CitiesStoreState {
  cities: CitySummary[];
  status: CitiesStatus;
  error: ApiError | null;
  source: 'mock' | 'api';
  fetchCities: () => Promise<void>;
  ensureCities: () => Promise<void>;
}

let inFlightCitiesRequest: Promise<void> | null = null;

export const useCitiesStore = create<CitiesStoreState>((set, get) => ({
  cities: [],
  status: 'idle',
  error: null,
  source: getCitiesProviderMode(),

  fetchCities: async () => {
    if (inFlightCitiesRequest) return inFlightCitiesRequest;
    set({ status: 'loading', error: null });
    inFlightCitiesRequest = (async () => {
      try {
        const cities = await citiesService.list();
        set({ cities, status: 'loaded', error: null });
      } catch (error) {
        set({
          cities: [],
          status: 'error',
          error: error instanceof ApiError
            ? error
            : new ApiError(0, 'CITIES_FAILED', 'Unable to load cities.'),
        });
      } finally {
        inFlightCitiesRequest = null;
      }
    })();
    return inFlightCitiesRequest;
  },

  ensureCities: async () => {
    if (get().status === 'loaded' || get().status === 'loading') return;
    await get().fetchCities();
  },
}));

export const selectCities = (state: CitiesStoreState) => state.cities;
export const selectCitiesStatus = (state: CitiesStoreState) => state.status;
export const selectCitiesError = (state: CitiesStoreState) => state.error;
