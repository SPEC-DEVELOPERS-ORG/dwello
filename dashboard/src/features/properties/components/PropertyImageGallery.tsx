import { ChevronLeft, ChevronRight, Expand, ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AdministrativePropertyDetail } from '../../../types/admin.ts';

export function PropertyImageGallery({ property }: { property: AdministrativePropertyDetail }) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => setIndex(0), [property.id]);

  if (property.images.length === 0) {
    return (
      <div className="grid aspect-[16/10] place-items-center rounded-lg border border-[#DDE3DD] bg-[#F4F1E8]">
        <div className="text-center">
          <ImageOff size={24} className="mx-auto text-[#68736D]" aria-hidden="true" />
          <p className="mt-2 text-xs font-semibold text-[#68736D]">No property photos in mock data</p>
        </div>
      </div>
    );
  }

  const image = property.images[index];

  return (
    <>
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-[#DDE3DD] bg-[#E8E9DD]">
        {image.url ? (
          <img src={image.url} alt={property.title} className="size-full object-cover" />
        ) : (
          <svg viewBox="0 0 640 400" className="size-full" role="img" aria-label={`Illustration for ${property.title}`}>
            <rect width="640" height="400" fill="#E8E9DD" />
            <circle cx="510" cy="85" r="44" fill="#F4F1E8" />
            <path d="M0 274 130 188l112 74 145-122 253 134v126H0Z" fill="#B6C1AD" />
            <path d="M88 400V213l178-119 180 119v187Z" fill="#D4D0BF" />
            <path d="m62 216 204-137 208 137-18 25-190-123-184 123Z" fill="#60765F" />
            <rect x="222" y="292" width="84" height="108" rx="3" fill="#A67554" />
            <rect x="130" y="245" width="64" height="58" fill="#F4F1E8" />
            <rect x="344" y="245" width="64" height="58" fill="#F4F1E8" />
          </svg>
        )}
        <span className="absolute bottom-3 left-3 rounded-md bg-[#183A2D]/85 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
          Illustrative image
        </span>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-md border border-white/40 bg-[#17211D]/45 text-white outline-none hover:bg-[#17211D]/65 focus-visible:ring-2 focus-visible:ring-white"
          aria-label="View image larger"
        >
          <Expand size={16} aria-hidden="true" />
        </button>
        {property.images.length > 1 && (
          <div className="absolute bottom-3 right-3 flex gap-1">
            <button type="button" onClick={() => setIndex((index - 1 + property.images.length) % property.images.length)} className="grid size-8 place-items-center rounded-md bg-white/90 text-[#17211D] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#2F654D]" aria-label="Previous image">
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setIndex((index + 1) % property.images.length)} className="grid size-8 place-items-center rounded-md bg-white/90 text-[#17211D] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#2F654D]" aria-label="Next image">
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {expanded && (
        <div className="fixed inset-0 z-[120] grid place-items-center bg-[#17211D]/85 p-4" role="dialog" aria-modal="true" aria-label="Expanded property image">
          <button type="button" onClick={() => setExpanded(false)} className="absolute inset-0" aria-label="Close expanded image" />
          <div className="relative max-h-[85vh] max-w-[90vw] overflow-hidden rounded-lg bg-[#E8E9DD]">
            {image.url ? <img src={image.url} alt={property.title} className="max-h-[85vh] max-w-[90vw] object-contain" /> : (
              <div className="grid h-[70vh] w-[90vw] max-w-5xl place-items-center text-sm text-[#68736D]">Illustrative property image</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
