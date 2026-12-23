import type {
  AdministrativePropertyDetail,
  AdminPropertyListParams,
  PropertiesPageResult,
} from '../../types/admin.ts';
import {
  approveMockProperty,
  findMockProperty,
  queryMockProperties,
  rejectMockProperty,
} from '../mocks/property-repository.ts';

const delay = () => new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));

export async function listMockProperties(params: AdminPropertyListParams): Promise<PropertiesPageResult> {
  await delay();
  return queryMockProperties(params);
}

export async function getMockProperty(propertyId: string): Promise<AdministrativePropertyDetail> {
  await delay();
  const property = findMockProperty(propertyId);
  if (!property) throw new Error('Property not found');
  return {
    ...property,
    amenities: [...property.amenities],
    images: [...property.images],
    owner: { ...property.owner },
  };
}

export async function approveMockAdministrativeProperty(propertyId: string): Promise<AdministrativePropertyDetail> {
  await delay();
  return approveMockProperty(propertyId);
}

export async function rejectMockAdministrativeProperty(propertyId: string, reason: string): Promise<AdministrativePropertyDetail> {
  await delay();
  return rejectMockProperty(propertyId, reason);
}
