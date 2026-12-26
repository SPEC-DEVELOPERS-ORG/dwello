import { randomUUID } from 'node:crypto';
import { getSupabase } from '../../config/supabase.js';
import { errorFields, logger } from '../../shared/logger.js';

/** Files in Supabase Storage. The only place that knows about the bucket. */
const BUCKET = 'property-images';

const bucket = () => getSupabase().storage.from(BUCKET);

export const publicUrl = (path: string): string => bucket().getPublicUrl(path).data.publicUrl;

/** Stores a WebP image under a random name and returns its path. */
export const upload = async (propertyId: string, image: Buffer): Promise<string> => {
  const path = `properties/${propertyId}/${randomUUID()}.webp`;
  const { error } = await bucket().upload(path, image, {
    contentType: 'image/webp',
    cacheControl: '31536000', // names are never reused, so browsers can cache for a year
  });
  if (error) throw new Error(`Storage upload failed: ${error.message}`, { cause: error });
  return path;
};

/**
 * Best effort: by the time files are removed the database no longer refers to
 * them, so a failure only leaves an unused file behind and must not fail the request.
 */
export const removeFiles = async (paths: string[]): Promise<void> => {
  if (paths.length === 0) return;
  try {
    const { error } = await bucket().remove(paths);
    if (error) throw error;
  } catch (error) {
    logger.error('Could not remove photo files from storage', { paths, ...errorFields(error) });
  }
};
