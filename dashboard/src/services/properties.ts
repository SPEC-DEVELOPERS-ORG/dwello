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
  selectPropertiesProvider,
  type PropertiesProviderMode,
} from './properties-provider-selection.ts';

const providerMode = selectPropertiesProvider(
  import.meta.env.VITE_ADMIN_DATA_MODE,
  import.meta.env.PROD,
);

export const getPropertiesProviderMode = (): PropertiesProviderMode => providerMode;

export const propertiesService = {
  list(params: AdminPropertyListParams): Promise<PropertiesPageResult> {
    return providerMode === 'mock' ? listMockProperties(params) : listApiProperties();
  },
  get(propertyId: string): Promise<AdministrativePropertyDetail> {
    return providerMode === 'mock'
      ? getMockProperty(propertyId)
      : getApiProperty(propertyId);
  },
  approve(propertyId: string): Promise<AdministrativePropertyDetail> {
    return providerMode === 'mock'
      ? approveMockAdministrativeProperty(propertyId)
      : approveApiProperty(propertyId);
  },
  reject(propertyId: string, reason: string): Promise<AdministrativePropertyDetail> {
    return providerMode === 'mock'
      ? rejectMockAdministrativeProperty(propertyId, reason)
      : rejectApiProperty(propertyId, reason);
  },
};
