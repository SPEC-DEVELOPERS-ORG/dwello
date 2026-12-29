import {
  adminDataProviderMode,
  type AdminDataProviderMode,
} from './admin-data-provider-selection.ts';
import { listApiCities } from './providers/api-cities.ts';
import { listMockCities } from './providers/mock-cities.ts';
import type { CitySummary } from '../types/admin.ts';

export const getCitiesProviderMode = (): AdminDataProviderMode => adminDataProviderMode;

export const citiesService = {
  list(): Promise<CitySummary[]> {
    return adminDataProviderMode === 'mock' ? listMockCities() : listApiCities();
  },
};
