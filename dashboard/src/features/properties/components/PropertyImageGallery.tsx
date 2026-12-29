import { ChevronLeft, ChevronRight, Expand, ImageOff, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '../../../components/ui/dialog.tsx';
import type { AdministrativePropertyDetail } from '../../../types/admin.ts';
import { getSafeImageUrl } from '../utils/properties.utils.ts';

interface PropertyImageGalleryProps {
  property: AdministrativePropertyDetail;
  isMock?: boolean;
}

export function PropertyImageGallery({
  property,
  isMock = false,
}: PropertyImageGalleryProps) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});

  const orderedImages = useMemo(
    () => [...property.images].sort((a, b) => a.position - b.position),
    [property.images],
  );

  useEffect(() => {
    setIndex(0);
    setExpanded(false);
    setFailedImages({});
  }, [property.id]);

  if (orderedImages.length === 0) {
    return (
      <div className="grid aspect-16/10 place-items-center rounded-lg border border-[#DDE3DD] bg-[#F4F1E8]">
        <div className="text-center">
          <ImageOff size={24} className="mx-auto text-[#68736D]" aria-hidden="true" />
          <p className="mt-2 text-xs font-semibold text-[#68736D]">No property photos available</p>
        </div>
      </div>
    );
  }

  const safeIndex = Math.min(index, orderedImages.length - 1);
  const image = orderedImages[safeIndex];
  const imageUrl = getSafeImageUrl(image.url);
  const showMockIllustration = isMock && image.url === null;
  const hasRealImage = Boolean(imageUrl && !failedImages[image.id]);
  const markFailed = () => {
    setFailedImages((current) => (current[image.id] ? current : { ...current, [image.id]: true }));
  };

  return (
    <Dialog open={expanded} onOpenChange={setExpanded}>
      <>
        <div className="relative aspect-16/10 overflow-hidden rounded-lg border border-[#DDE3DD] bg-[#E8E9DD]">
          {hasRealImage && imageUrl ? (
            <img
              src={imageUrl}
              alt={property.title}
              onError={markFailed}
              className="size-full object-cover"
            />
          ) : showMockIllustration ? (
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
          ) : (
            <div className="grid size-full place-items-center bg-[#F4F1E8]">
              <div className="text-center">
                <ImageOff size={24} className="mx-auto text-[#68736D]" aria-hidden="true" />
                <p className="mt-2 text-xs font-semibold text-[#68736D]">Image unavailable</p>
              </div>
            </div>
          )}
          {showMockIllustration && (
            <span className="absolute bottom-3 left-3 rounded-md bg-[#183A2D]/85 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
              Illustrative image
            </span>
          )}
          {(hasRealImage || showMockIllustration) && (
            <DialogTrigger asChild>
              <button
                type="button"
                className="absolute right-3 top-3 grid size-9 place-items-center rounded-md border border-white/40 bg-[#17211D]/45 text-white outline-none hover:bg-[#17211D]/65 focus-visible:ring-2 focus-visible:ring-white"
                aria-label="View image larger"
              >
                <Expand size={16} aria-hidden="true" />
              </button>
            </DialogTrigger>
          )}
          {orderedImages.length > 1 && (
            <div className="absolute bottom-3 right-3 flex gap-1">
              <button
                type="button"
                onClick={() => setIndex((safeIndex - 1 + orderedImages.length) % orderedImages.length)}
                className="grid size-8 place-items-center rounded-md bg-white/90 text-[#17211D] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                aria-label="Previous image"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((safeIndex + 1) % orderedImages.length)}
                className="grid size-8 place-items-center rounded-md bg-white/90 text-[#17211D] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                aria-label="Next image"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <DialogContent
          overlayClassName="z-[119] bg-[#17211D]/85"
          className="inset-0 z-120 flex max-h-screen max-w-none translate-x-0 translate-y-0 items-center justify-center gap-0 rounded-none border-0 bg-transparent p-4 shadow-none sm:p-6"
        >
          <DialogTitle className="sr-only">Expanded property image</DialogTitle>
          <DialogDescription className="sr-only">
            Enlarged image for {property.title}.
          </DialogDescription>
          <DialogClose asChild>
            <button
              type="button"
              className="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-md bg-[#17211D]/70 text-white outline-none hover:bg-[#17211D] focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Close expanded image"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </DialogClose>
          <div className="relative max-h-[85vh] max-w-[90vw] overflow-hidden rounded-lg bg-[#E8E9DD]">
            {hasRealImage && imageUrl ? (
              <img
                src={imageUrl}
                alt={property.title}
                onError={markFailed}
                className="max-h-[85vh] max-w-[90vw] object-contain"
              />
            ) : showMockIllustration ? (
              <div className="grid h-[70vh] w-[90vw] max-w-5xl place-items-center text-sm text-[#68736D]">
                Illustrative property image
              </div>
            ) : (
              <div className="grid h-[70vh] w-[90vw] max-w-5xl place-items-center bg-[#F4F1E8] text-sm text-[#68736D]">
                <div className="text-center">
                  <ImageOff size={28} className="mx-auto text-[#68736D]" aria-hidden="true" />
                  <p className="mt-2 font-semibold">Image unavailable</p>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </>
    </Dialog>
  );
}
