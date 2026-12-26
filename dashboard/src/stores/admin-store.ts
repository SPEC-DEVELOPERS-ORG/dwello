import { create } from 'zustand';
import { ApiError } from '../lib/api/api-errors.ts';
import type {
  Property,
  Report,
} from '../types/admin.ts';

export type AdminDataStatus =
  | 'not_integrated'
  | 'loading'
  | 'loaded'
  | 'error';

interface AdminStoreState {
  properties: Property[];
  reports: Report[];
  status: AdminDataStatus;
  error: ApiError | null;
  clearError: () => void;
  resetAdminData: () => void;
}

export const useAdminStore = create<AdminStoreState>((set) => ({
  properties: [],
  reports: [],
  status: 'not_integrated',
  error: null,
  clearError: () => set({ error: null }),
  resetAdminData: () => set({
    properties: [],
    reports: [],
    status: 'not_integrated',
    error: null,
  }),
}));

export const selectProperties = (state: AdminStoreState) => state.properties;
export const selectReports = (state: AdminStoreState) => state.reports;
export const selectAdminDataStatus = (state: AdminStoreState) => state.status;
export const selectAdminError = (state: AdminStoreState) => state.error;
