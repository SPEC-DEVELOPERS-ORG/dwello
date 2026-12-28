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
  totalProperties: number | null;
  pendingPropertyCount: number | null;
  status: PropertiesStatus;
  error: ApiError | null;
  selectedProperty: AdministrativePropertyDetail | null;
  selectedLoading: boolean;
  selectedError: ApiError | null;
  mutationError: ApiError | null;
  mutationInProgress: string | null;
  source: 'mock' | 'api';
  fetchProperties: (params: AdminPropertyListParams) => Promise<void>;
  fetchProperty: (propertyId: string) => Promise<AdministrativePropertyDetail | null>;
  approveProperty: (propertyId: string) => Promise<boolean>;
  rejectProperty: (propertyId: string, reason: string) => Promise<boolean>;
  clearError: () => void;
  clearMutationError: () => void;
  clearSelected: () => void;
}

export const usePropertiesStore = create<PropertiesStoreState>((set, get) => ({
  properties: [],
  pagination: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
  totalProperties: null,
  pendingPropertyCount: null,
  status: 'idle',
  error: null,
  selectedProperty: null,
  selectedLoading: false,
  selectedError: null,
  mutationError: null,
  mutationInProgress: null,
  source: getPropertiesProviderMode(),

  fetchProperties: async (params) => {
    const requestId = ++latestListRequest;
    set({ status: 'loading', error: null });
    try {
      const result = await propertiesService.list(params);
      if (requestId !== latestListRequest) return;
      set({
        properties: result.data,
        pagination: result.pagination,
        totalProperties: result.totalProperties,
        pendingPropertyCount: result.pendingPropertyCount,
        status: 'loaded',
        error: null,
      });
    } catch (error) {
      if (requestId !== latestListRequest) return;
      set({
        status: 'error',
        error: error instanceof ApiError
          ? error
          : new ApiError(0, 'PROPERTIES_FAILED', 'Unable to load properties.'),
      });
    }
  },

  fetchProperty: async (propertyId) => {
    const requestId = ++latestDetailRequest;
    set({
      selectedProperty: null,
      selectedLoading: true,
      selectedError: null,
      mutationError: null,
    });
    let request = inFlightDetails.get(propertyId);
    if (!request) {
      request = propertiesService.get(propertyId);
      inFlightDetails.set(propertyId, request);
    }
    try {
      const property = await request;
      if (requestId !== latestDetailRequest) return null;
      set({ selectedProperty: property, selectedLoading: false });
      return property;
    } catch (error) {
      if (requestId !== latestDetailRequest) return null;
      set({
        selectedProperty: null,
        selectedLoading: false,
        selectedError: error instanceof ApiError
          ? error
          : new ApiError(404, 'NOT_FOUND', 'Property not found'),
      });
      return null;
    } finally {
      if (inFlightDetails.get(propertyId) === request) inFlightDetails.delete(propertyId);
    }
  },

  approveProperty: async (propertyId) => {
    if (get().mutationInProgress) return false;
    const property = get().selectedProperty?.id === propertyId
      ? get().selectedProperty
      : get().properties.find((item) => item.id === propertyId);
    if (!property) {
      set({
        mutationError: new ApiError(409, 'PROPERTY_VERSION_UNAVAILABLE', 'Reload the property before approving it.'),
      });
      return false;
    }
    set({ mutationInProgress: propertyId, mutationError: null });
    try {
      const updated = await propertiesService.approve(propertyId, property.updatedAt);
      set((state) => ({
        properties: state.properties.map((item) => item.id === propertyId ? updated : item),
        selectedProperty: state.selectedProperty?.id === propertyId ? updated : state.selectedProperty,
        mutationInProgress: null,
        mutationError: null,
      }));
      return true;
    } catch (error) {
      set({
        mutationInProgress: null,
        mutationError: error instanceof ApiError
          ? error
          : new ApiError(0, 'APPROVAL_FAILED', 'Unable to approve this property.'),
      });
      return false;
    }
  },

  rejectProperty: async (propertyId, reason) => {
    const trimmed = reason.trim();
    if (trimmed.length < 3 || trimmed.length > 1000) {
      set({
        mutationError: new ApiError(
          400,
          'VALIDATION_ERROR',
          'The rejection reason must be between 3 and 1000 characters.',
          'reason',
        ),
      });
      return false;
    }
    if (get().mutationInProgress) return false;
    set({ mutationInProgress: propertyId, mutationError: null });
    try {
      const property = await propertiesService.reject(propertyId, trimmed);
      set((state) => ({
        properties: state.properties.map((item) => item.id === propertyId ? property : item),
        selectedProperty: state.selectedProperty?.id === propertyId ? property : state.selectedProperty,
        mutationInProgress: null,
        mutationError: null,
      }));
      return true;
    } catch (error) {
      set({
        mutationInProgress: null,
        mutationError: error instanceof ApiError
          ? error
          : new ApiError(0, 'REJECTION_FAILED', 'Unable to reject this property.'),
      });
      return false;
    }
  },

  clearError: () => set({ error: null }),
  clearMutationError: () => set({ mutationError: null }),
  clearSelected: () => {
    latestDetailRequest += 1;
    set({
      selectedProperty: null,
      selectedLoading: false,
      selectedError: null,
      mutationError: null,
    });
  },
}));

let latestListRequest = 0;
let latestDetailRequest = 0;
const inFlightDetails = new Map<string, Promise<AdministrativePropertyDetail>>();

export const selectProperties = (state: PropertiesStoreState) => state.properties;
export const selectPropertiesPagination = (state: PropertiesStoreState) => state.pagination;
export const selectPropertiesStatus = (state: PropertiesStoreState) => state.status;
export const selectPropertiesError = (state: PropertiesStoreState) => state.error;
export const selectSelectedProperty = (state: PropertiesStoreState) => state.selectedProperty;
export const selectSelectedLoading = (state: PropertiesStoreState) => state.selectedLoading;
export const selectSelectedError = (state: PropertiesStoreState) => state.selectedError;
export const selectPropertyMutationError = (state: PropertiesStoreState) => state.mutationError;
export const selectMutationInProgress = (state: PropertiesStoreState) => state.mutationInProgress;
export const selectPropertiesSource = (state: PropertiesStoreState) => state.source;
