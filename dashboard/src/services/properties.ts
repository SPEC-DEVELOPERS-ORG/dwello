import type {
  AdministrativePropertyDetail,
  AdminPropertyListParams,
  PropertiesPageResult,
} from '../types/admin.ts';
import {
  listMockProperties,
  getMockProperty,
  approveMockAdministrativeProperty,
  rejectMockAdministrativeProperty,
} from './providers/mock-properties.ts';
import {
  listApiProperties,
  getApiProperty,
  approveApiProperty,
  rejectApiProperty,
} from './providers/api-properties.ts';
import {
  adminDataProviderMode,
  type AdminDataProviderMode,
} from './admin-data-provider-selection.ts';

export const getPropertiesProviderMode = (): AdminDataProviderMode => adminDataProviderMode;

export const propertiesService = {
  list(params: AdminPropertyListParams): Promise<PropertiesPageResult> {
    return adminDataProviderMode === 'mock' ? listMockProperties(params) : listApiProperties(params);
  },
  get(propertyId: string): Promise<AdministrativePropertyDetail> {
    return adminDataProviderMode === 'mock'
      ? getMockProperty(propertyId)
      : getApiProperty(propertyId);
  },
  approve(propertyId: string, updatedAt: string): Promise<AdministrativePropertyDetail> {
    return adminDataProviderMode === 'mock'
      ? approveMockAdministrativeProperty(propertyId)
      : approveApiProperty(propertyId, updatedAt);
  },
  reject(propertyId: string, reason: string): Promise<AdministrativePropertyDetail> {
    return adminDataProviderMode === 'mock'
      ? rejectMockAdministrativeProperty(propertyId, reason)
      : rejectApiProperty(propertyId, reason);
  },
};
