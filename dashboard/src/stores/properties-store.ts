import { create } from 'zustand';
import { ApiError } from '../lib/api/api-errors.ts';
import { propertiesService, getPropertiesProviderMode } from '../services/properties.ts';
import type {
  AdministrativePropertyDetail,
  AdminPropertyListParams,
  PaginationMeta,
} from '../types/admin.ts';

export type PropertiesStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface PropertiesStoreState {
  properties: AdministrativePropertyDetail[];
  pagination: PaginationMeta;
  totalProperties: number;
  pendingPropertyCount: number;
  status: PropertiesStatus;
  error: ApiError | null;
  selectedProperty: AdministrativePropertyDetail | null;
  selectedLoading: boolean;
  selectedError: ApiError | null;
  mutationInProgress: string | null;
  source: 'mock' | 'api';
  fetchProperties: (params: AdminPropertyListParams) => Promise<void>;
  fetchProperty: (propertyId: string) => Promise<AdministrativePropertyDetail | null>;
  approveProperty: (propertyId: string) => Promise<boolean>;
  rejectProperty: (propertyId: string, reason: string) => Promise<boolean>;
  clearError: () => void;
  clearSelected: () => void;
}

export const usePropertiesStore = create<PropertiesStoreState>((set, get) => ({
  properties: [],
  pagination: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
  totalProperties: 0,
  pendingPropertyCount: 0,
  status: 'idle',
  error: null,
  selectedProperty: null,
  selectedLoading: false,
  selectedError: null,
  mutationInProgress: null,
  source: getPropertiesProviderMode(),

  fetchProperties: async (params) => {
    set({ status: 'loading', error: null });
    try {
      const result = await propertiesService.list(params);
      set({
        properties: result.data,
        pagination: result.pagination,
        totalProperties: result.totalProperties,
        pendingPropertyCount: result.pendingPropertyCount,
        status: 'loaded',
        error: null,
      });
    } catch (error) {
      set({
        status: 'error',
        error: error instanceof ApiError
          ? error
          : new ApiError(0, 'PROPERTIES_FAILED', 'Unable to load properties.'),
      });
    }
  },

  fetchProperty: async (propertyId) => {
    set({ selectedLoading: true, selectedError: null });
    try {
      const property = await propertiesService.get(propertyId);
      set({ selectedProperty: property, selectedLoading: false });
      return property;
    } catch (error) {
      set({
        selectedProperty: null,
        selectedLoading: false,
        selectedError: error instanceof ApiError
          ? error
          : new ApiError(404, 'NOT_FOUND', 'Property not found'),
      });
      return null;
    }
  },

  approveProperty: async (propertyId) => {
    if (get().mutationInProgress) return false;
    set({ mutationInProgress: propertyId, selectedError: null });
    try {
      const property = await propertiesService.approve(propertyId);
      set((state) => ({
        properties: state.properties.map((item) => item.id === propertyId ? property : item),
        selectedProperty: state.selectedProperty?.id === propertyId ? property : state.selectedProperty,
        mutationInProgress: null,
      }));
      return true;
    } catch (error) {
      set({
        mutationInProgress: null,
        selectedError: error instanceof ApiError
          ? error
          : new ApiError(0, 'APPROVAL_FAILED', 'Unable to approve this property.'),
      });
      return false;
    }
  },

  rejectProperty: async (propertyId, reason) => {
    const trimmed = reason.trim();
    if (!trimmed) {
      set({
        selectedError: new ApiError(400, 'VALIDATION_ERROR', 'Enter a meaningful rejection reason.', 'reason'),
      });
      return false;
    }
    if (get().mutationInProgress) return false;
    set({ mutationInProgress: propertyId, selectedError: null });
    try {
      const property = await propertiesService.reject(propertyId, trimmed);
      set((state) => ({
        properties: state.properties.map((item) => item.id === propertyId ? property : item),
        selectedProperty: state.selectedProperty?.id === propertyId ? property : state.selectedProperty,
        mutationInProgress: null,
      }));
      return true;
    } catch (error) {
      set({
        mutationInProgress: null,
        selectedError: error instanceof ApiError
          ? error
          : new ApiError(0, 'REJECTION_FAILED', 'Unable to reject this property.'),
      });
      return false;
    }
  },

  clearError: () => set({ error: null }),
  clearSelected: () => set({ selectedProperty: null, selectedLoading: false, selectedError: null }),
}));

export const selectProperties = (state: PropertiesStoreState) => state.properties;
export const selectPropertiesPagination = (state: PropertiesStoreState) => state.pagination;
export const selectPropertiesStatus = (state: PropertiesStoreState) => state.status;
export const selectPropertiesError = (state: PropertiesStoreState) => state.error;
export const selectSelectedProperty = (state: PropertiesStoreState) => state.selectedProperty;
export const selectSelectedLoading = (state: PropertiesStoreState) => state.selectedLoading;
export const selectSelectedError = (state: PropertiesStoreState) => state.selectedError;
export const selectMutationInProgress = (state: PropertiesStoreState) => state.mutationInProgress;
export const selectPropertiesSource = (state: PropertiesStoreState) => state.source;
