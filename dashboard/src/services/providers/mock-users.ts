import { ApiError } from '../../lib/api/api-errors.ts';
import type {
  AdministrativeUser,
  PaginatedResponse,
  UserListParams,
  OwnerPropertyListing,
} from '../../types/admin.ts';
import {
  archiveMockPropertiesByOwnerName,
  getMockPropertyRecords,
} from '../mocks/property-repository.ts';

const users: AdministrativeUser[] = [
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0001',
    fullName: 'Marta Alemu',
    email: 'marta.alemu@example.test',
    phone: '+251911100201',
    role: 'owner',
    isVerified: true,
    verifiedAt: '2026-12-10T10:00:00.000Z',
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-22T08:30:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0002',
    fullName: 'Samuel Bekele',
    email: 'samuel.bekele@example.test',
    phone: '+251922300112',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-21T14:20:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0003',
    fullName: 'Liya Assefa',
    email: 'liya.assefa@example.test',
    phone: null,
    role: 'owner',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-20T11:15:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0004',
    fullName: 'Meron Admin',
    email: 'meron.admin@example.test',
    phone: '+251911000001',
    role: 'admin',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-19T09:00:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0005',
    fullName: 'Hana Tadesse',
    email: 'hana.tadesse@example.test',
    phone: '+251933004221',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-18T16:45:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0006',
    fullName: 'Yared Bekele',
    email: 'yared.bekele@example.test',
    phone: '+251933452789',
    role: 'owner',
    isVerified: true,
    verifiedAt: '2026-11-28T12:30:00.000Z',
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-17T13:05:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0007',
    fullName: 'Dawit Girma',
    email: 'dawit.girma@example.test',
    phone: '+251911774455',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: '2026-12-16T10:25:00.000Z',
    removalReason: 'Requested account closure',
    createdAt: '2026-12-16T09:20:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0008',
    fullName: 'Rahel Worku',
    email: 'rahel.worku@example.test',
    phone: '+251922671234',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-15T15:40:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0009',
    fullName: 'Daniel Tesfaye',
    email: 'daniel.tesfaye@example.test',
    phone: '+251911234567',
    role: 'owner',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-14T11:15:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0010',
    fullName: 'Abel Kebede',
    email: 'abel.kebede@example.test',
    phone: null,
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-13T10:00:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0011',
    fullName: 'Selamawit Fikru',
    email: 'selamawit.fikru@example.test',
    phone: '+251933110044',
    role: 'owner',
    isVerified: true,
    verifiedAt: '2026-11-20T08:00:00.000Z',
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-12T18:10:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0012',
    fullName: 'Fikre Alemayehu',
    email: 'fikre.alemayehu@example.test',
    phone: '+251911009988',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-11T12:35:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0013',
    fullName: 'Bethlehem Solomon',
    email: 'bethlehem.solomon@example.test',
    phone: '+251922565656',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-10T07:50:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0014',
    fullName: 'Nardos Mulugeta',
    email: 'nardos.mulugeta@example.test',
    phone: '+251911890123',
    role: 'owner',
    isVerified: false,
    verifiedAt: null,
    removedAt: '2026-12-09T12:00:00.000Z',
    removalReason: 'Account closed after duplicate registration',
    createdAt: '2026-12-09T09:15:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0015',
    fullName: 'Henok Abebe',
    email: 'henok.abebe@example.test',
    phone: '+251933921002',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-08T16:30:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0016',
    fullName: 'Tigist Hailu',
    email: 'tigist.hailu@example.test',
    phone: '+251922013456',
    role: 'owner',
    isVerified: true,
    verifiedAt: '2026-11-15T10:00:00.000Z',
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-07T14:05:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0017',
    fullName: 'Biruk Solomon',
    email: null,
    phone: '+251911220033',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: '2026-12-06T11:30:00.000Z',
    removalReason: 'Requested account closure',
    createdAt: '2026-12-06T08:40:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0018',
    fullName: 'Eden Abebe',
    email: 'eden.abebe@example.test',
    phone: '+251933771122',
    role: 'owner',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-05T09:25:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0019',
    fullName: 'Mekdes Girma',
    email: 'mekdes.girma@example.test',
    phone: '+251911473829',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-04T13:20:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0020',
    fullName: 'Bereket Tadesse',
    email: 'bereket.tadesse@example.test',
    phone: '+251922345678',
    role: 'owner',
    isVerified: true,
    verifiedAt: '2026-10-30T13:00:00.000Z',
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-03T10:45:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0021',
    fullName: 'Rahel Getachew',
    email: 'rahel.getachew@example.test',
    phone: '+251911102938',
    role: 'renter',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-02T08:05:00.000Z',
  },
  {
    id: 'd6d92c15-dc96-4abc-bd8a-102f60bb0022',
    fullName: 'Abebe Worku',
    email: 'abebe.worku@example.test',
    phone: '+251933887766',
    role: 'owner',
    isVerified: false,
    verifiedAt: null,
    removedAt: null,
    removalReason: null,
    createdAt: '2026-12-01T12:15:00.000Z',
  },
];

const cloneUser = (user: AdministrativeUser): AdministrativeUser => ({ ...user });

export function getMockActiveUserCount(): number {
  return users.filter((user) => user.removedAt === null).length;
}

export async function listMockUsers(
  params: UserListParams,
): Promise<PaginatedResponse<AdministrativeUser>> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));

  const search = params.search?.trim().toLocaleLowerCase();
  const filtered = users
    .filter((user) => {
      if (params.role && user.role !== params.role) return false;
      if (params.verification) {
        if (user.role !== 'owner') return false;
        if (user.isVerified !== (params.verification === 'verified')) return false;
      }
      if (params.account === 'active' && user.removedAt !== null) return false;
      if (params.account === 'removed' && user.removedAt === null) return false;
      if (search) {
        const searchable = [user.fullName, user.email, user.phone]
          .filter((value): value is string => Boolean(value))
          .join(' ')
          .toLocaleLowerCase();
        if (!searchable.includes(search)) return false;
      }
      return true;
    })
    .sort((left, right) =>
      right.createdAt.localeCompare(left.createdAt) || left.id.localeCompare(right.id),
    );

  const pageSize = Math.min(Math.max(params.pageSize ?? 20, 1), 50);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(params.page ?? 1, 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    data: filtered.slice(start, start + pageSize).map(cloneUser),
    pagination: { page, pageSize, total, totalPages },
  };
}

export async function getMockUser(userId: string): Promise<AdministrativeUser> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 180));
  const user = users.find((item) => item.id === userId);
  if (!user) throw new Error('User not found');
  return cloneUser(user);
}

export async function setMockUserVerification(
  userId: string,
  isVerified: boolean,
): Promise<AdministrativeUser> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));
  const index = users.findIndex((item) => item.id === userId);
  if (index === -1) throw new Error('User not found');
  if (users[index].role !== 'owner') throw new Error('Verification is only available for owners');
  if (users[index].removedAt) throw new Error('Removed accounts cannot be verified');
  const updated = {
    ...users[index],
    isVerified,
    verifiedAt: isVerified ? new Date().toISOString() : null,
  };
  users[index] = updated;
  return cloneUser(updated);
}

export async function removeMockUser(
  userId: string,
  reason: string,
): Promise<AdministrativeUser> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));
  const trimmed = reason.trim();
  if (trimmed.length < 3 || trimmed.length > 1000) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'The removal reason must be between 3 and 1000 characters.',
      'reason',
    );
  }
  const index = users.findIndex((item) => item.id === userId);
  if (index === -1) throw new ApiError(404, 'NOT_FOUND', 'User not found.');
  if (users[index].role === 'admin') {
    throw new ApiError(403, 'FORBIDDEN', 'Admin accounts cannot be removed through the API.');
  }
  if (users[index].removedAt) {
    throw new ApiError(409, 'CONFLICT', 'This account has already been removed.');
  }
  const updated: AdministrativeUser = {
    ...users[index],
    removedAt: new Date().toISOString(),
    removalReason: trimmed,
  };
  users[index] = updated;
  if (updated.role === 'owner') {
    archiveMockPropertiesByOwnerName(updated.fullName);
  }
  return cloneUser(updated);
}

export async function listMockOwnerProperties(ownerId: string): Promise<PaginatedResponse<OwnerPropertyListing>> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));
  const owner = users.find((item) => item.id === ownerId);
  const name = owner?.fullName;
  const fixtureOwnerIds = ['Marta Alemu', 'Daniel Tesfaye', 'Yared Bekele', 'Liya Assefa'];
  const ownerRecord = fixtureOwnerIds.includes(name ?? '')
    ? getMockPropertyRecords().find((property) => property.owner.fullName === name)
    : null;

  const records = ownerRecord
    ? getMockPropertyRecords()
        .filter((property) => property.owner.fullName === name)
        .map((property): OwnerPropertyListing => ({
          id: property.id,
          title: property.title,
          subCity: property.subCity,
          area: property.area,
          city: property.city,
          monthlyRent: property.monthlyRent,
          currency: property.currency,
          status: property.status,
          photos: property.images.map((image) => ({
            id: image.id,
            url: image.url,
            position: image.position,
          })),
        }))
    : [];

  return {
    data: records,
    pagination: { page: 1, pageSize: 50, total: records.length, totalPages: records.length ? 1 : 1 },
  };
}
