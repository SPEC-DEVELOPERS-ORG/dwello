import { apiClient } from '../../lib/api/index.ts';
import type {
  AdministrativePropertyDetail,
  AdminPropertyListParams,
  PaginationMeta,
  PropertiesPageResult,
  PropertyImage,
  PropertyOwnerSummary,
  PropertyReviewerSummary,
} from '../../types/admin.ts';

type ApiAdministrativeProperty = Omit<AdministrativePropertyDetail, 'images' | 'owner'> & {
  photos?: PropertyImage[] | null;
  owner: Pick<PropertyOwnerSummary, 'id' | 'fullName' | 'isVerified'>;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewedBy?: PropertyReviewerSummary | null;
};

function adaptProperty(property: ApiAdministrativeProperty): AdministrativePropertyDetail {
  const { photos, ...details } = property;
  return {
    ...details,
    owner: {
      ...property.owner,
      email: null,
      phone: null,
      createdAt: null,
    },
    submittedAt: property.submittedAt ?? null,
    reviewedAt: property.reviewedAt ?? null,
    reviewedBy: property.reviewedBy ?? null,
    images: (photos ?? []).map((photo) => ({
      id: photo.id,
      url: photo.url ?? null,
      position: photo.position,
    })),
  };
}

export async function listApiProperties(params: AdminPropertyListParams): Promise<PropertiesPageResult> {
  const { sort, ...query } = params;
  const response = await apiClient.get<{
    data: ApiAdministrativeProperty[];
    pagination: PaginationMeta;
  }>('/admin/properties', {
    authRequired: true,
    params: { ...query, sortBy: sort },
  });

  return {
    data: response.data.data.map(adaptProperty),
    pagination: response.data.pagination,
    totalProperties: null,
    pendingPropertyCount: null,
  };
}

export async function getApiProperty(propertyId: string): Promise<AdministrativePropertyDetail> {
  const response = await apiClient.get<{ data: ApiAdministrativeProperty }>(
    `/admin/properties/${encodeURIComponent(propertyId)}`,
    { authRequired: true },
  );
  return adaptProperty(response.data.data);
}

export async function approveApiProperty(
  propertyId: string,
  updatedAt: string,
): Promise<AdministrativePropertyDetail> {
  const response = await apiClient.post<{ data: ApiAdministrativeProperty }>(
    `/admin/properties/${encodeURIComponent(propertyId)}/approve`,
    { updatedAt },
    { authRequired: true },
  );
  return adaptProperty(response.data.data);
}

export async function rejectApiProperty(
  propertyId: string,
  reason: string,
): Promise<AdministrativePropertyDetail> {
  const response = await apiClient.post<{ data: ApiAdministrativeProperty }>(
    `/admin/properties/${encodeURIComponent(propertyId)}/reject`,
    { reason },
    { authRequired: true },
  );
  return adaptProperty(response.data.data);
}
