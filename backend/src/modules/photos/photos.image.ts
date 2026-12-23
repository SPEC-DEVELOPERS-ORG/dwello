import sharp from 'sharp';
import { AppError } from '../../shared/errors/AppError.js';

const MAX_SIDE = 1920;
const MAX_PIXELS = 64_000_000; // protects memory against tiny files that decode to huge images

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
    return await sharp(file, { limitInputPixels: MAX_PIXELS, failOn: 'error' })
      .rotate() // apply the EXIF orientation before it is stripped
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw invalid();
  }
};
