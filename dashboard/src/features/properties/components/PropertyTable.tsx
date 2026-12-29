import { ArrowRight, BadgeCheck, Building2, ImageOff, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusBadge } from '../../../components/ui/StatusBadge.tsx';
import type { AdministrativePropertyDetail } from '../../../types/admin.ts';
import {
  formatPropertyDate,
  formatPropertyRent,
  getSafeImageUrl,
  propertyLocation,
} from '../utils/properties.utils.ts';

interface PropertyTableProps {
  properties: AdministrativePropertyDetail[];
  isMock?: boolean;
  onInspect: (propertyId: string) => void;
}

function PropertyThumbnail({
  property,
  isMock = false,
}: {
  property: AdministrativePropertyDetail;
  isMock?: boolean;
}) {
  const orderedImages = [...property.images].sort((a, b) => a.position - b.position);
  const coverImage = orderedImages[0];
  const coverUrl = getSafeImageUrl(coverImage?.url);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [coverUrl]);

  if (coverUrl && !imageFailed) {
    return (
      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md border border-[#DDE3DD] bg-[#F3F5F1]">
        <img
          src={coverUrl}
          alt={property.title}
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      </div>
    );
  }

  if (isMock && orderedImages.length > 0 && coverImage?.url === null) {
    return (
      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md bg-[#E8E9DD]">
        <svg viewBox="0 0 80 56" className="size-full" role="img" aria-label={`Illustration for ${property.title}`}>
          <rect width="80" height="56" fill="#E8E9DD" />
          <path d="M0 40 18 28l15 10 15-14 32 17v15H0Z" fill="#B6C1AD" />
          <path d="M17 52V27l20-13 23 13v25Z" fill="#D4D0BF" />
          <path d="m13 28 24-18 27 18-4 5-23-16-20 15Z" fill="#60765F" />
          <rect x="31" y="36" width="12" height="16" rx="1" fill="#A67554" />
          <rect x="20" y="31" width="8" height="8" fill="#F4F1E8" />
          <rect x="48" y="31" width="8" height="8" fill="#F4F1E8" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="grid h-14 w-20 shrink-0 place-items-center rounded-md border border-[#DDE3DD] bg-[#F3F5F1] text-[#738279]"
      aria-label={orderedImages.length === 0 ? 'No photos available' : 'Image unavailable'}
    >
      <ImageOff size={16} aria-hidden="true" />
    </div>
  );
}

export function PropertyTable({ properties, isMock = false, onInspect }: PropertyTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#DDE3DD] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-235 border-collapse text-left">
          <thead className="border-b border-[#DDE3DD] bg-[#F7F8F5]">
            <tr className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#68736D]">
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Monthly rent</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7ECE7]">
            {properties.map((property) => (
              <tr
                key={property.id}
                className="group cursor-pointer transition-colors hover:bg-[#F7F8F5]"
                onClick={() => onInspect(property.id)}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <PropertyThumbnail property={property} isMock={isMock} />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onInspect(property.id);
                        }}
                        className="max-w-55 truncate text-left text-sm font-semibold text-[#17211D] outline-none hover:text-[#2F654D] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                      >
                        {property.title}
                      </button>
                      <p className="mt-1 flex items-center gap-1.5 text-xs capitalize text-[#68736D]">
                        <Building2 size={12} aria-hidden="true" />
                        {property.propertyType}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="text-sm font-medium text-[#17211D]">{property.owner.fullName}</div>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-[#68736D]">
                    {property.owner.isVerified ? (
                      <>
                        <BadgeCheck size={12} className="text-[#2F654D]" aria-hidden="true" />
                        Verified
                      </>
                    ) : 'Not verified'}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="max-w-45 truncate text-sm text-[#17211D]">{propertyLocation(property)}</div>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-[#68736D]">
                    <MapPin size={11} aria-hidden="true" />
                    {property.city.name}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm font-semibold text-[#17211D]">
                  {formatPropertyRent(property.monthlyRent, property.currency)}
                </td>
                <td className="px-4 py-3 text-xs text-[#68736D]">
                  {formatPropertyDate(property.submittedAt ?? property.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={property.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onInspect(property.id);
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-md border border-[#DDE3DD] bg-white px-3 text-xs font-semibold text-[#2F654D] outline-none hover:border-[#B9C7BB] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                  >
                    Inspect <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
