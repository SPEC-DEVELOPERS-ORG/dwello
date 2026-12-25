import type { UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { toPage, type Page } from '../../shared/http/pagination.js';
import * as propertiesRepo from '../properties/properties.repository.js';
import * as repo from './favorites.repository.js';
import { MAX_FAVORITES, type Favorite, type FavoritesQuery } from './favorites.schemas.js';

/** Saving a listing that is already saved does nothing, so a double click is harmless. */
export const add = async (user: UserProfile, propertyId: string): Promise<void> => {
  if (await repo.exists(user.id, propertyId)) return;
  const property = await propertiesRepo.findById(propertyId);
  if (property?.status !== 'active') throw AppError.notFound('Property not found');
  if ((await repo.count(user.id)) >= MAX_FAVORITES) {
    throw AppError.conflict(`You can save at most ${MAX_FAVORITES} listings. Remove one first.`);
  }
  await repo.add(user.id, propertyId);
};

export const remove = (user: UserProfile, propertyId: string): Promise<void> => repo.remove(user.id, propertyId);

export const list = async (user: UserProfile, query: FavoritesQuery): Promise<Page<Favorite>> => {
  const { rows, total } = await repo.list(user.id, query);
  const active = await propertiesRepo.findActiveByIds(rows.map((row) => row.property_id));
  const byId = new Map(active.map((property) => [property.id, property]));
  const favorites = rows.map((row) => ({
    propertyId: row.property_id,
    savedAt: row.created_at,
    property: byId.get(row.property_id) ?? null,
  }));
  return toPage(favorites, total, query);
};

export const listIds = async (user: UserProfile): Promise<string[]> => {
  const { rows } = await repo.list(user.id, { page: 1, pageSize: MAX_FAVORITES });
  return rows.map((row) => row.property_id);
};
