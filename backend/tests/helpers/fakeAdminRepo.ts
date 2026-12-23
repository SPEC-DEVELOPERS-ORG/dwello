import type { PropertyFilters, PropertyOrder, UserFilters } from '../../src/modules/admin/admin.repository.js';
import type { AdminProperty, AdminUser } from '../../src/modules/admin/admin.schemas.js';
import type { PaginationQuery } from '../../src/shared/http/pagination.js';
import { store } from './fakePropertiesRepo.js';
import { state } from './fakeSupabase.js';

/** In-memory stand-in for admin.repository. */

type Review = Pick<AdminProperty, 'submittedAt' | 'reviewedAt' | 'reviewedBy'>;
export const reviews = new Map<string, Review>();
export const removals = new Map<string, { reason: string; by: string }>();
export const banned: string[] = [];

export const resetAdmin = () => {
  reviews.clear();
  removals.clear();
  banned.length = 0;
};

const now = () => new Date().toISOString();
const paged = <T>(rows: T[], { page, pageSize }: PaginationQuery) => ({
  rows: rows.slice((page - 1) * pageSize, page * pageSize),
  total: rows.length,
});

const toAdminProperty = (id: string): AdminProperty => {
  const { ownerId: _o, ...property } = structuredClone(store.get(id)!);
  return { ...property, ...(reviews.get(id) ?? { submittedAt: null, reviewedAt: null, reviewedBy: null }) };
};
const decide = (id: string, adminId: string, values: Partial<AdminProperty>) => {
  Object.assign(store.get(id)!, values);
  const admin = state.profiles.find((p) => p.id === adminId)!;
  reviews.set(id, {
    submittedAt: reviews.get(id)?.submittedAt ?? null,
    reviewedAt: now(),
    reviewedBy: { id: adminId, fullName: admin.full_name },
  });
  return toAdminProperty(id);
};

const toUser = (id: string): AdminUser | null => {
  const p = state.profiles.find((row) => row.id === id);
  if (!p) return null;
  return {
    id,
    email: state.users.find((u) => u.id === id)!.email,
    fullName: p.full_name,
    phone: p.phone,
    role: p.role,
    isVerified: p.is_verified,
    verifiedAt: null,
    removedAt: p.deleted_at,
    removalReason: removals.get(id)?.reason ?? null,
    createdAt: p.created_at,
  };
};

export const adminRepo = {
  getOverview: async () => {
    const count = (status: string) => [...store.values()].filter((p) => p.status === status).length;
    return {
      pendingPropertyCount: count('pending_review'),
      activePropertyCount: count('active'),
      userCount: state.profiles.filter((p) => !p.deleted_at).length,
      openReportCount: 0,
    };
  },
  listProperties: async (f: PropertyFilters, order: PropertyOrder, paging: PaginationQuery) => {
    const rows = [...store.values()]
      .filter(
        (p) =>
          (!f.status || p.status === f.status) &&
          (!f.propertyType || p.propertyType === f.propertyType) &&
          (!f.cityId || p.city.id === f.cityId) &&
          (!f.ownerId || p.ownerId === f.ownerId) &&
          (!f.search || `${p.title} ${p.city.name} ${p.owner.fullName}`.toLowerCase().includes(f.search.toLowerCase())),
      )
      .map((p) => toAdminProperty(p.id))
      .sort((a, b) => {
        const [x, y] = [a[order.by] ?? '', b[order.by] ?? ''];
        return (x < y ? -1 : x > y ? 1 : 0) * (order.ascending ? 1 : -1);
      });
    return paged(rows, paging);
  },
  findProperty: async (id: string) => (store.has(id) ? toAdminProperty(id) : null),
  approveProperty: async (id: string, adminId: string, updatedAt: string) => {
    const p = store.get(id)!;
    if (p.status !== 'pending_review' || p.updatedAt !== updatedAt) return null;
    return decide(id, adminId, { status: 'active', rejectionReason: null, publishedAt: now() });
  },
  rejectProperty: async (id: string, adminId: string, reason: string) => {
    if (!['pending_review', 'active'].includes(store.get(id)!.status)) return null;
    return decide(id, adminId, { status: 'rejected', rejectionReason: reason });
  },
  listUsers: async (f: UserFilters, paging: PaginationQuery) => {
    const rows = state.profiles
      .map((p) => toUser(p.id)!)
      .filter(
        (u) =>
          (!f.role || u.role === f.role) &&
          (!f.verification || (u.role === 'owner' && u.isVerified === (f.verification === 'verified'))) &&
          (f.account === 'all' || (f.account === 'removed') === Boolean(u.removedAt)) &&
          (!f.search || `${u.fullName} ${u.email} ${u.phone}`.toLowerCase().includes(f.search.toLowerCase())),
      );
    return paged(rows, paging);
  },
  findUser: async (id: string) => toUser(id),
  setVerification: async (id: string, _adminId: string, isVerified: boolean) => {
    state.profiles.find((p) => p.id === id)!.is_verified = isVerified;
  },
  markRemoved: async (id: string, by: string, reason: string) => {
    state.profiles.find((p) => p.id === id)!.deleted_at = now();
    removals.set(id, { reason, by });
  },
  banLogin: async (id: string) => {
    banned.push(id);
    state.banned.add(id);
  },
};
