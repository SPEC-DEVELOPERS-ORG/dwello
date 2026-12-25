import type { UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { toPage, type Page } from '../../shared/http/pagination.js';
import { loadActive } from '../properties/properties.service.js';
import * as repo from './inquiries.repository.js';
import type {
  Contact,
  Inquiry,
  ReceivedInquiriesQuery,
  ReceivedInquiry,
  SentInquiriesQuery,
  UpdateInquiryStatusBody,
} from './inquiries.schemas.js';

export const getOwnerContact = async (propertyId: string): Promise<Contact> => {
  const property = await loadActive(propertyId);
  const contact = await repo.findOwnerContact(property.ownerId);
  if (!contact) throw AppError.notFound('Property not found');
  return contact;
};

export const create = async (renter: UserProfile, propertyId: string, message: string): Promise<Inquiry> => {
  await loadActive(propertyId);
  const inquiry = await repo.insert(propertyId, renter.id, message);
  if (!inquiry) throw AppError.conflict('You already have an open inquiry about this listing');
  return inquiry;
};

export const listSent = async (renter: UserProfile, query: SentInquiriesQuery): Promise<Page<Inquiry>> => {
  const { rows, total } = await repo.listSent(renter.id, query.status, query);
  return toPage(rows, total, query);
};

export const listReceived = async (owner: UserProfile, query: ReceivedInquiriesQuery): Promise<Page<ReceivedInquiry>> => {
  const { page, pageSize, ...filters } = query;
  const { rows, total } = await repo.listReceived(owner.id, filters, { page, pageSize });
  return toPage(rows, total, { page, pageSize });
};

export const updateStatus = async (
  owner: UserProfile,
  id: string,
  status: UpdateInquiryStatusBody['status'],
): Promise<ReceivedInquiry> => {
  const load = async () => {
    const inquiry = await repo.findReceived(owner.id, id);
    if (!inquiry) throw AppError.notFound('Inquiry not found');
    return inquiry;
  };
  const existing = await load();
  if (existing.status === status) return existing;
  if (existing.status === 'closed') throw AppError.conflict('This inquiry is already closed');
  await repo.updateStatus(id, status);
  return load();
};
