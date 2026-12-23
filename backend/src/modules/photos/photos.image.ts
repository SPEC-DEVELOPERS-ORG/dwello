import sharp from 'sharp';
import { createLimiter } from '../../shared/concurrency.js';
import { AppError } from '../../shared/errors/AppError.js';

const MAX_SIDE = 1920;
const MAX_PIXELS = 50_000_000; // full resolution of a 50 MP phone camera (8160 x 6120)

/**
 * A small file can decode to a huge image (about 200 MB of memory at MAX_PIXELS), so photos
 * are processed one at a time; a normal phone photo takes under a second. Waiting uploads
 * hold just their file (max 5 MB each). Raise maxRunning on a server with more memory.
 */
const limit = createLimiter({ maxRunning: 1, maxWaiting: 20 });

// Every photo is different, so sharp's cache never helps; it only keeps decoded images in memory.
sharp.cache(false);

/** Checks the real file signature; the Content-Type header is not trusted. */
const isSupportedImage = (file: Buffer): boolean => {
  const jpeg = file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const png = file.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = file.toString('latin1', 0, 4) === 'RIFF' && file.toString('latin1', 8, 12) === 'WEBP';
  return jpeg || png || webp;
};

/**
 * Re-encodes an uploaded photo as WebP: turned upright, at most 1920 px per side,
 * and without metadata (phones store the exact GPS position inside photos).
 */
export const processPhoto = async (file: Buffer): Promise<Buffer> => {
  const invalid = () => AppError.badRequest('The file is not a valid JPEG, PNG or WebP image');
  if (!isSupportedImage(file)) throw invalid();
  try {
    return await limit(() =>
      sharp(file, { limitInputPixels: MAX_PIXELS, failOn: 'error' })
        .rotate() // apply the EXIF orientation before it is stripped
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer(),
    );
  } catch (error) {
    if (error instanceof AppError) throw error; // server busy
    if (error instanceof Error && error.message.includes('pixel limit')) {
      throw AppError.badRequest('The image resolution is too high (max 50 megapixels)');
    }
    throw invalid();
  }
};
