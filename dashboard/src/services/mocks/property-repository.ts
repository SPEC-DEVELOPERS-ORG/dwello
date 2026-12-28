import type {
  AdministrativePropertyDetail,
  AdminPropertyListParams,
  PaginationMeta,
  PropertiesPageResult,
  PropertyStatus,
  PropertyType,
} from '../../types/admin.ts';

interface OwnerFixture {
  id: string;
  fullName: string;
  isVerified: boolean;
  email: string;
  phone: string;
  createdAt: string;
}

const owners: OwnerFixture[] = [
  { id: 'usr-marta', fullName: 'Marta Alemu', isVerified: true, email: 'marta.alemu@example.test', phone: '+251911100201', createdAt: '2025-09-12T08:30:00.000Z' },
  { id: 'usr-daniel', fullName: 'Daniel Tesfaye', isVerified: false, email: 'daniel.tesfaye@example.test', phone: '+251911234567', createdAt: '2025-10-03T11:15:00.000Z' },
  { id: 'usr-yared', fullName: 'Yared Bekele', isVerified: true, email: 'yared.bekele@example.test', phone: '+251933452789', createdAt: '2025-08-21T14:20:00.000Z' },
  { id: 'usr-liya', fullName: 'Liya Assefa', isVerified: false, email: 'liya.assefa@example.test', phone: '+251922881004', createdAt: '2026-02-14T10:05:00.000Z' },
];

const owner = (ownerId: string) => {
  const fixture = owners.find((item) => item.id === ownerId)!;
  return {
    id: fixture.id,
    fullName: fixture.fullName,
    isVerified: fixture.isVerified,
    email: fixture.email,
    phone: fixture.phone,
    createdAt: fixture.createdAt,
  };
};

const property = (
  id: string,
  title: string,
  propertyType: PropertyType,
  cityName: string,
  cityId: number,
  subCity: string,
  area: string,
  rent: number,
  status: PropertyStatus,
  ownerId: string,
  createdAt: string,
  submittedAt: string | null,
  extras: Partial<AdministrativePropertyDetail> = {},
): AdministrativePropertyDetail => ({
  id,
  title,
  description: extras.description ?? `A well-proportioned ${propertyType} in ${area}, ${subCity}, with practical everyday amenities and convenient access to local services.`,
  propertyType,
  city: extras.city ?? { id: cityId, name: cityName, region: cityId === 1 ? 'Addis Ababa' : 'Oromia' },
  subCity,
  area,
  latitude: extras.latitude ?? null,
  longitude: extras.longitude ?? null,
  monthlyRent: rent,
  currency: 'ETB',
  depositAmount: extras.depositAmount ?? rent * 2,
  bedrooms: extras.bedrooms ?? (propertyType === 'studio' || propertyType === 'room' ? 1 : 2),
  bathrooms: extras.bathrooms ?? 1,
  areaSqm: extras.areaSqm ?? (propertyType === 'villa' ? 220 : propertyType === 'studio' ? 42 : 96),
  isFurnished: extras.isFurnished ?? false,
  amenities: extras.amenities ?? ['water_tank', 'parking', 'security'],
  availableFrom: extras.availableFrom ?? '2027-01-15',
  status,
  rejectionReason: extras.rejectionReason ?? null,
  publishedAt: status === 'active' ? '2026-12-10T09:00:00.000Z' : null,
  createdAt,
  updatedAt: extras.updatedAt ?? createdAt,
  owner: owner(ownerId),
  submittedAt,
  reviewedBy: extras.reviewedBy ?? null,
  reviewedAt: extras.reviewedAt ?? null,
  images: extras.images ?? [],
});

let records: AdministrativePropertyDetail[] = [
  property(
    '4e83198b-c155-4dbd-953c-91975d0e4611',
    'Light-filled villa with a private garden',
    'villa',
    'Addis Ababa',
    1,
    'Summit',
    'Summit Road',
    78000,
    'pending_review',
    'usr-daniel',
    '2026-12-20T15:20:00.000Z',
    '2026-12-21T08:40:00.000Z',
    { bedrooms: 4, bathrooms: 3, areaSqm: 280, isFurnished: false, amenities: ['garden', 'parking', 'security', 'water_tank'], latitude: 8.9912, longitude: 38.7901, images: [
      { id: 'img-summit-1', url: null, position: 0 },
      { id: 'img-summit-2', url: null, position: 1 },
    ] },
  ),
  property(
    'a2f81dc2-c38e-47b0-9b49-4479b913f61e',
    'Quiet two-bedroom near the botanical gardens',
    'apartment',
    'Addis Ababa',
    1,
    'Yeka',
    'Kotebe',
    42000,
    'pending_review',
    'usr-marta',
    '2026-12-22T10:15:00.000Z',
    '2026-12-22T10:15:00.000Z',
    { bedrooms: 2, bathrooms: 2, areaSqm: 112, isFurnished: true, amenities: ['balcony', 'parking', 'water_heater'], images: [{ id: 'img-kotebe-1', url: null, position: 0 }] },
  ),
  property('b67b3c16-1e08-48b1-a1c7-f6a913e8ef20', 'Sunrise apartment in Bole', 'apartment', 'Addis Ababa', 1, 'Bole', 'Medhanialem', 45000, 'active', 'usr-marta', '2026-11-12T08:00:00.000Z', '2026-11-13T09:00:00.000Z', { bedrooms: 2, bathrooms: 1, areaSqm: 96, isFurnished: true, amenities: ['parking', 'balcony', 'backup_water'], publishedAt: '2026-11-14T10:00:00.000Z', images: [{ id: 'img-bole-1', url: null, position: 0 }] }),
  property('c3a84677-6f19-4bf8-8ef4-bb5a56e65e41', 'Modern Adama family house', 'house', 'Adama', 2, 'Central', 'Kebele 04', 36000, 'active', 'usr-yared', '2026-10-28T11:20:00.000Z', '2026-10-29T12:30:00.000Z', { bedrooms: 3, bathrooms: 2, areaSqm: 154, amenities: ['compound', 'parking', 'water_tank'] }),
  property('d4863f44-0c4f-4c1e-b4a2-fef0870a7e19', 'Hawassa lakeside condominium', 'condominium', 'Hawassa', 4, 'Lake Side', 'Piasa', 52000, 'rented', 'usr-liya', '2026-09-18T07:45:00.000Z', '2026-09-19T09:10:00.000Z', { bedrooms: 2, bathrooms: 2, areaSqm: 128, isFurnished: true, amenities: ['security', 'elevator', 'parking'] }),
  property('ed02de8e-1818-4a7d-b92b-78dd1fd9f8f8', 'Compact Piazza studio', 'studio', 'Addis Ababa', 1, 'Piazza', 'Arada', 22000, 'draft', 'usr-daniel', '2026-12-23T13:10:00.000Z', null, { bedrooms: 1, bathrooms: 1, areaSqm: 42, isFurnished: true, amenities: ['elevator', 'water_heater'] }),
  property('fe45cf15-5f02-4565-88a4-8f08fc9e8c29', 'Gondar restored traditional house', 'house', 'Gondar', 6, 'Azezo', 'Maraki', 28000, 'rejected', 'usr-liya', '2026-11-02T08:25:00.000Z', '2026-11-03T10:40:00.000Z', { bedrooms: 3, bathrooms: 1, areaSqm: 168, rejectionReason: 'The submitted photographs do not show the listing location or its exterior.', reviewedAt: '2026-11-05T14:20:00.000Z', reviewedBy: { id: 'usr-admin', fullName: 'Meron Admin' } }),
  property('06fcf60a-4a95-48cc-8cc7-7efc8b6d1f3c', 'Bahir Dar furnished room', 'room', 'Bahir Dar', 5, 'Tana', 'Around Kebele 14', 14500, 'archived', 'usr-yared', '2026-08-12T16:30:00.000Z', '2026-08-13T09:20:00.000Z', { bedrooms: 1, bathrooms: 1, areaSqm: 34, isFurnished: true }),
  property('116c1dcb-7241-4e0a-b07e-8d1ab68aa3ab', 'Jimma roadside townhouse', 'apartment', 'Jimma', 3, 'Mentina', 'Main Road', 31000, 'active', 'usr-daniel', '2026-10-04T09:45:00.000Z', '2026-10-05T11:00:00.000Z', { bedrooms: 3, bathrooms: 2, areaSqm: 132, amenities: ['compound', 'parking'] }),
  property('20bf82a7-f92b-49e1-b1a3-0cbb9f29bc03', 'Dire Dawa courtyard villa', 'villa', 'Dire Dawa', 7, 'Sabian', 'Gende Kore', 67000, 'active', 'usr-yared', '2026-09-01T12:10:00.000Z', '2026-09-02T10:10:00.000Z', { bedrooms: 4, bathrooms: 3, areaSqm: 260, amenities: ['courtyard', 'generator', 'parking'] }),
  property('31fd49e1-0fcd-4a18-aeaf-33efca56b8c1', 'Mekelle compact condominium', 'condominium', 'Mekelle', 8, 'Ayder', 'University Road', 39000, 'rented', 'usr-liya', '2026-07-20T14:25:00.000Z', '2026-07-21T09:50:00.000Z', { bedrooms: 2, bathrooms: 1, areaSqm: 88, isFurnished: true }),
  property('429a03c9-e8ca-48fd-a34d-6b6f2b51e0b4', 'Calm CMC unfurnished home', 'house', 'Addis Ababa', 1, 'CMC', 'Bole Bulbula', 95000, 'archived', 'usr-marta', '2026-06-08T10:10:00.000Z', '2026-06-09T12:10:00.000Z', { bedrooms: 4, bathrooms: 3, areaSqm: 240, amenities: ['staff_room', 'garden', 'parking'] }),
];

const initialRecords = getInitialPropertyRecords();

function getInitialPropertyRecords(): AdministrativePropertyDetail[] {
  return records.map((record) => ({
    ...record,
    amenities: [...record.amenities],
    images: [...record.images],
    owner: { ...record.owner },
  }));
}

export function getMockPropertyRecords(): AdministrativePropertyDetail[] {
  return records.map((record) => ({
    ...record,
    amenities: [...record.amenities],
    images: [...record.images],
    owner: { ...record.owner },
  }));
}

export function resetMockProperties(): void {
  records = initialRecords.map((record) => ({
    ...record,
    amenities: [...record.amenities],
    images: [...record.images],
    owner: { ...record.owner },
  }));
}

export function approveMockProperty(propertyId: string): AdministrativePropertyDetail {
  const record = records.find((item) => item.id === propertyId);
  if (!record) throw new Error('Property not found');
  if (record.status !== 'pending_review') throw new Error('Only pending-review properties can be approved');
  const now = new Date().toISOString();
  const updated = {
    ...record,
    status: 'active' as const,
    rejectionReason: null,
    publishedAt: now,
    updatedAt: now,
  };
  records = records.map((item) => item.id === propertyId ? updated : item);
  return { ...updated, amenities: [...updated.amenities], images: [...updated.images], owner: { ...updated.owner } };
}

export function rejectMockProperty(propertyId: string, reason: string): AdministrativePropertyDetail {
  const trimmed = reason.trim();
  if (trimmed.length < 3 || trimmed.length > 1000) {
    throw new Error('The rejection reason must be between 3 and 1000 characters.');
  }
  const record = records.find((item) => item.id === propertyId);
  if (!record) throw new Error('Property not found');
  if (record.status !== 'pending_review' && record.status !== 'active') {
    throw new Error('Only pending-review or active properties can be rejected');
  }
  const now = new Date().toISOString();
  const updated = {
    ...record,
    status: 'rejected' as const,
    rejectionReason: trimmed,
    reviewedBy: { id: 'usr-admin', fullName: 'Meron Admin' },
    reviewedAt: now,
    updatedAt: now,
  };
  records = records.map((item) => item.id === propertyId ? updated : item);
  return { ...updated, amenities: [...updated.amenities], images: [...updated.images], owner: { ...updated.owner } };
}

const ARCHIVABLE_ON_OWNER_REMOVAL = new Set<PropertyStatus>([
  'draft',
  'pending_review',
  'active',
]);

export function archiveMockPropertiesByOwnerName(ownerName: string): number {
  const now = new Date().toISOString();
  let archivedCount = 0;
  records = records.map((record) => {
    if (record.owner.fullName !== ownerName || !ARCHIVABLE_ON_OWNER_REMOVAL.has(record.status)) {
      return record;
    }
    archivedCount += 1;
    return {
      ...record,
      status: 'archived',
      updatedAt: now,
    };
  });
  return archivedCount;
}

export function findMockProperty(propertyId: string): AdministrativePropertyDetail | null {
  return records.find((item) => item.id === propertyId) ?? null;
}

export function queryMockProperties(params: AdminPropertyListParams): PropertiesPageResult {
  const search = params.search?.trim().toLowerCase();
  let rows = getMockPropertyRecords().filter((record) => {
    if (params.status && record.status !== params.status) return false;
    if (params.propertyType && record.propertyType !== params.propertyType) return false;
    if (params.cityId && record.city.id !== params.cityId) return false;
    if (search) {
      const haystack = [
        record.title,
        record.owner.fullName,
        record.city.name,
        record.subCity,
        record.area,
      ].filter(Boolean).join(' ').toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  const direction = params.sortDirection === 'asc' ? 1 : -1;
  rows = [...rows].sort((left, right) => {
    if (params.sort === 'monthlyRent') return (left.monthlyRent - right.monthlyRent) * direction;
    if (params.sort === 'createdAt') return left.createdAt.localeCompare(right.createdAt) * direction;
    if (params.sort === 'updatedAt') return left.updatedAt.localeCompare(right.updatedAt) * direction;
    if (params.sort === 'submittedAt') {
      const leftDate = left.submittedAt ?? left.createdAt;
      const rightDate = right.submittedAt ?? right.createdAt;
      return leftDate.localeCompare(rightDate) * direction;
    }
    return (left.updatedAt.localeCompare(right.updatedAt)) * -1;
  });

  const pageSize = params.pageSize ?? 10;
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(params.page ?? 1, 1), totalPages);
  const start = (page - 1) * pageSize;
  const paginated = rows.slice(start, start + pageSize);
  const pagination: PaginationMeta = {
    page,
    pageSize,
    total,
    totalPages,
  };
  const allRecords = getMockPropertyRecords();
  return {
    data: paginated,
    pagination,
    totalProperties: allRecords.length,
    pendingPropertyCount: allRecords.filter((record) => record.status === 'pending_review').length,
  };
}
