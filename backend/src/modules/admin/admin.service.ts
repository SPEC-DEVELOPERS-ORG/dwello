import type { UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { toPage, type Page } from '../../shared/http/pagination.js';
import { errorFields, logger } from '../../shared/logger.js';
import * as repo from './admin.repository.js';
import type { AdminPropertiesQuery, AdminProperty, AdminUser, AdminUsersQuery } from './admin.schemas.js';

export const getOverview = repo.getOverview;

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

export const listProperties = async (query: AdminPropertiesQuery): Promise<Page<AdminProperty>> => {
  const { page, pageSize, sortBy, sortDirection, ...filters } = query;
  // The review queue shows who has waited longest first; everything else newest first.
  const by = sortBy ?? (filters.status === 'pending_review' ? 'submittedAt' : 'createdAt');
  const direction = sortDirection ?? (by === 'submittedAt' ? 'asc' : 'desc');
  const { rows, total } = await repo.listProperties(filters, { by, ascending: direction === 'asc' }, { page, pageSize });
  return toPage(rows, total, { page, pageSize });
};

export const getProperty = async (id: string): Promise<AdminProperty> => {
  const property = await repo.findProperty(id);
  if (!property) throw AppError.notFound('Property not found');
  return property;
};

export const approveProperty = async (admin: UserProfile, id: string, updatedAt: string): Promise<AdminProperty> => {
  const property = await getProperty(id);
  if (property.status !== 'pending_review') {
    throw AppError.conflict('Only listings waiting for review can be approved');
  }
  const approved = await repo.approveProperty(id, admin.id, updatedAt);
  if (!approved) {
    throw new AppError(409, 'LISTING_CHANGED', 'The listing changed since you opened it. Reload it and review it again.');
  }
  return approved;
};

/** Rejects a pending listing, or takes down an approved one (e.g. after a scam report). */
export const rejectProperty = async (admin: UserProfile, id: string, reason: string): Promise<AdminProperty> => {
  await getProperty(id);
  const rejected = await repo.rejectProperty(id, admin.id, reason);
  if (!rejected) throw AppError.conflict('Only listings that are waiting for review or approved can be rejected');
  return rejected;
};

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const listUsers = async ({ page, pageSize, ...filters }: AdminUsersQuery): Promise<Page<AdminUser>> => {
  const { rows, total } = await repo.listUsers(filters, { page, pageSize });
  return toPage(rows, total, { page, pageSize });
};

export const getUser = async (id: string): Promise<AdminUser> => {
  const user = await repo.findUser(id);
  if (!user) throw AppError.notFound('User not found');
  return user;
};

export const setVerification = async (admin: UserProfile, id: string, isVerified: boolean): Promise<AdminUser> => {
  const user = await getUser(id);
  if (user.removedAt) throw AppError.conflict('This account has been removed');
  if (user.role !== 'owner') throw AppError.conflict('Only owners can be verified');
  await repo.setVerification(id, admin.id, isVerified);
  return getUser(id);
};

export const removeUser = async (admin: UserProfile, id: string, reason: string): Promise<AdminUser> => {
  const user = await getUser(id);
  if (user.role === 'admin') throw AppError.forbidden('Admin accounts cannot be removed through the API');
  if (user.removedAt) throw AppError.conflict('This account has already been removed');

  await repo.markRemoved(id, admin.id, reason);
  // From here on the API rejects the user (requireAuth and login check the profile).
  // The Supabase Auth ban is a second lock, so a failure must not undo the removal.
  try {
    await repo.banLogin(id);
  } catch (error) {
    logger.error('Account was removed, but the Supabase Auth ban failed', { userId: id, ...errorFields(error) });
  }
  return getUser(id);
};
