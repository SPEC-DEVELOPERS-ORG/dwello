import type { UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { loadOwned } from '../properties/properties.service.js';
import { processPhoto } from './photos.image.js';
import * as repo from './photos.repository.js';
import { MAX_PHOTOS_PER_LISTING, type Photo } from './photos.schemas.js';
import * as storage from './photos.storage.js';

/**
 * Adding or deleting a photo of an approved listing sends it back to review.
 * The database does that in the same transaction (review_listing_on_photo_change);
 * here we only report it.
 */
const toPhoto = (row: repo.PhotoRow): Photo => ({
  id: row.id,
  url: storage.publicUrl(row.storage_path),
  position: row.position,
});

const listPhotos = async (propertyId: string) => (await repo.list(propertyId)).map(toPhoto);

export const add = async (user: UserProfile, propertyId: string, file: Buffer) => {
  const property = await loadOwned(user, propertyId);
  // Fail before the expensive work; the database enforces the limit for simultaneous uploads.
  if (property.photos.length >= MAX_PHOTOS_PER_LISTING) throw repo.photoLimitReached();

  const path = await storage.upload(propertyId, await processPhoto(file));
  try {
    const row = await repo.add(propertyId, path);
    return { photo: toPhoto(row), sentBackToReview: property.status === 'active' };
  } catch (error) {
    await storage.removeFiles([path]); // don't leave a file no listing refers to
    throw error;
  }
};

export const reorder = async (user: UserProfile, propertyId: string, photoIds: string[]): Promise<Photo[]> => {
  await loadOwned(user, propertyId);
  await repo.reorder(propertyId, photoIds);
  return listPhotos(propertyId);
};

export const remove = async (user: UserProfile, propertyId: string, photoId: string) => {
  const property = await loadOwned(user, propertyId);
  const path = await repo.remove(propertyId, photoId);
  if (path === null) throw AppError.notFound('Photo not found');
  await storage.removeFiles([path]);
  return { photos: await listPhotos(propertyId), sentBackToReview: property.status === 'active' };
};
