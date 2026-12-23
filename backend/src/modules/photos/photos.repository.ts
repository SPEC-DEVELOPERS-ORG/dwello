import { getSupabase } from '../../config/supabase.js';
import { throwDbError } from '../../shared/db/errors.js';
import { AppError } from '../../shared/errors/AppError.js';
import { MAX_PHOTOS_PER_LISTING } from './photos.schemas.js';

/** Data access for property_images. Writes go through SQL functions that lock the listing. */
export interface PhotoRow {
  id: string;
  storage_path: string;
  position: number;
}

export const photoLimitReached = () =>
  AppError.conflict(`A listing can have at most ${MAX_PHOTOS_PER_LISTING} photos`);

const throwPhotoError = (error: { code?: string; message: string }): never => {
  if (error.code === 'DW001') throw photoLimitReached();
  if (error.code === 'DW002') {
    throw AppError.validation([{ location: 'body', path: 'photoIds', message: error.message }]);
  }
  return throwDbError(error);
};

export const list = async (propertyId: string): Promise<PhotoRow[]> => {
  const { data, error } = await getSupabase()
    .from('property_images')
    .select('id, storage_path, position')
    .eq('property_id', propertyId)
    .order('position')
    .returns<PhotoRow[]>();
  if (error) throwDbError(error);
  return data ?? [];
};

/** Adds the photo at the end. The first photo of a listing is its cover. */
export const add = async (propertyId: string, storagePath: string): Promise<PhotoRow> => {
  const { data, error } = await getSupabase()
    .rpc('add_property_image', { p_property_id: propertyId, p_storage_path: storagePath })
    .single<PhotoRow>();
  if (error) throwPhotoError(error);
  return data!;
};

/** Returns the deleted photo's storage path, or null if the listing has no such photo. */
export const remove = async (propertyId: string, photoId: string): Promise<string | null> => {
  const { data, error } = await getSupabase().rpc('delete_property_image', {
    p_property_id: propertyId,
    p_image_id: photoId,
  });
  if (error) throwPhotoError(error);
  return data as string | null;
};

export const reorder = async (propertyId: string, photoIds: string[]): Promise<void> => {
  const { error } = await getSupabase().rpc('reorder_property_images', {
    p_property_id: propertyId,
    p_image_ids: photoIds,
  });
  if (error) throwPhotoError(error);
};
