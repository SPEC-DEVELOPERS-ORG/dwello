import type { UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { toPage, type Page } from '../../shared/http/pagination.js';
import { loadPublished } from '../properties/properties.service.js';
import * as repo from './reports.repository.js';
import type { AdminReport, AdminReportsQuery, CreateReportBody, Report, UpdateReportStatusBody } from './reports.schemas.js';

export const create = async (user: UserProfile, propertyId: string, body: CreateReportBody): Promise<Report> => {
  // Also listings that are no longer public: hiding a scam must not prevent reports about it.
  const property = await loadPublished(propertyId);
  if (property.ownerId === user.id) throw AppError.forbidden('You cannot report your own listing');
  const report = await repo.insert(propertyId, user.id, body);
  if (!report) throw AppError.conflict('You already reported this listing. An admin will review it.');
  return report;
};

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export const list = async (query: AdminReportsQuery): Promise<Page<AdminReport>> => {
  const { page, pageSize, sortDirection, ...filters } = query;
  const { rows, total } = await repo.list(filters, sortDirection === 'asc', { page, pageSize });
  return toPage(rows, total, { page, pageSize });
};

export const getById = async (id: string): Promise<AdminReport> => {
  const report = await repo.findById(id);
  if (!report) throw AppError.notFound('Report not found');
  return report;
};

export const updateStatus = async (
  admin: UserProfile,
  id: string,
  { status, note }: UpdateReportStatusBody,
): Promise<AdminReport> => {
  await getById(id);
  if (!(await repo.updateStatus(id, admin.id, status, note ?? null))) {
    throw AppError.conflict('The same user already has a newer open report about this listing');
  }
  return getById(id);
};
