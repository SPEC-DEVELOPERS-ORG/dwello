/** A white house at the end of a garden path. */
export const HERO_PHOTO =
  'https://images.unsplash.com/photo-1523217582562-09d0def993a6?auto=format&fit=crop&w=1600&q=80';

/** Resize an Unsplash photo. Other image addresses are returned unchanged. */
export function photo(url: string, width: number) {
  return url.startsWith('https://images.unsplash.com/') ? url.replace(/([?&]w=)\d+/, `$1${width}`) : url;
}

export const photoSet = (url: string, widths: number[]) =>
  widths.map((width) => `${photo(url, width)} ${width}w`).join(', ');
