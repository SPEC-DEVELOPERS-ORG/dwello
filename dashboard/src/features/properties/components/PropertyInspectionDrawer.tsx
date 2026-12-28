import {
  BadgeCheck,
  Ban,
  BedDouble,
  Bath,
  Check,
  MapPin,
  Maximize2,
  Ruler,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog.tsx';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetPanel,
  SheetTitle,
} from '../../../components/ui/sheet.tsx';
import { StatusBadge } from '../../../components/ui/StatusBadge.tsx';
import type { AdministrativePropertyDetail } from '../../../types/admin.ts';
import { formatPropertyDate, formatPropertyRent } from '../utils/properties.utils.ts';
import { PropertyImageGallery } from './PropertyImageGallery.tsx';

interface PropertyInspectionDrawerProps {
  property: AdministrativePropertyDetail | null;
  loading: boolean;
  errorMessage: string | null;
  mutationErrorMessage: string | null;
  mutationInProgress: string | null;
  isMock?: boolean;
  onClose: () => void;
  onApprove: (propertyId: string) => Promise<boolean>;
  onReject: (propertyId: string, reason: string) => Promise<boolean>;
  onClearMutationError?: () => void;
  onRetry: () => void;
}

export function PropertyInspectionDrawer({
  property,
  loading,
  errorMessage,
  mutationErrorMessage,
  mutationInProgress,
  isMock = false,
  onClose,
  onApprove,
  onReject,
  onClearMutationError,
  onRetry,
}: PropertyInspectionDrawerProps) {
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [sheetOpen, setSheetOpen] = useState(true);

  useEffect(() => {
    setReason('');
    setReasonError('');
  }, [property?.id]);

  const busy = Boolean(property && mutationInProgress === property.id);
  const isActiveListing = property?.status === 'active';
  const canModerate = property?.status === 'pending_review' || isActiveListing;

  const handleReject = async () => {
    if (!property) return;
    if (reason.trim().length < 3 || reason.trim().length > 1000) {
      setReasonError('Enter a rejection reason between 3 and 1000 characters.');
      return;
    }
    setReasonError('');
    const succeeded = await onReject(property.id, reason);
    if (succeeded) {
      setRejectOpen(false);
      setSheetOpen(false);
    }
  };

  return (
    <Sheet
      open={sheetOpen}
      onOpenChange={(open) => {
        if (!open && (busy || approveOpen || rejectOpen)) return;
        setSheetOpen(open);
      }}
    >
      <SheetContent
        onCloseAutoFocus={onClose}
        onEscapeKeyDown={(event) => {
          if (approveOpen || rejectOpen) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (approveOpen || rejectOpen) event.preventDefault();
        }}
      >
        <SheetPanel className="sm:max-w-170">
          <SheetDescription className="sr-only">Property listing details and moderation status.</SheetDescription>
          <header className="flex h-18 shrink-0 items-center justify-between border-b border-[#DDE3DD] bg-white px-4 sm:px-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B6742]">Property inspection</p>
              <SheetTitle className="mt-0.5 max-w-110 truncate text-sm font-semibold text-[#17211D]">
                {property?.title ?? 'Loading property'}
              </SheetTitle>
            </div>
            <SheetClose asChild>
              <button
                type="button"
                className="grid size-10 shrink-0 place-items-center rounded-md border border-[#DDE3DD] text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                aria-label="Close property inspection"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </SheetClose>
          </header>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-4 p-5 sm:p-6" role="status" aria-label="Loading property">
                <div className="aspect-16/10 animate-pulse rounded-lg bg-[#E4E8E2]" />
                <div className="h-7 w-2/3 animate-pulse rounded bg-[#E4E8E2]" />
                <div className="h-20 animate-pulse rounded bg-[#E4E8E2]" />
              </div>
            ) : errorMessage || !property ? (
              <div className="flex min-h-105 flex-col items-center justify-center px-6 text-center">
                <div className="grid size-12 place-items-center rounded-full bg-[#F4F1E8] text-[#8B6742]">
                  <MapPin size={20} aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-[#17211D]">Property unavailable</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#68736D]">
                  {errorMessage ?? 'This property could not be found.'}
                </p>
                <div className="mt-5 flex gap-2">
                  {errorMessage && (
                    <button type="button" onClick={onRetry} className="h-10 rounded-md border border-[#DDE3DD] bg-white px-4 text-sm font-semibold text-[#2F654D] outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]">
                      Try again
                    </button>
                  )}
                  <SheetClose asChild>
                    <button type="button" className="h-10 rounded-md bg-[#183A2D] px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]">
                      Close
                    </button>
                  </SheetClose>
                </div>
              </div>
            ) : (
              <div className="space-y-5 p-4 pb-28 sm:p-6 sm:pb-28">
                <PropertyImageGallery property={property} isMock={isMock} />

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B6742]">
                        {property.propertyType}
                      </p>
                      <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#17211D]">{property.title}</h2>
                      <p className="mt-2 flex items-center gap-1.5 text-sm text-[#68736D]">
                        <MapPin size={14} aria-hidden="true" />
                        {[property.subCity, property.area, property.city.name].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <StatusBadge status={property.status} />
                  </div>
                  {property.description && (
                    <p className="mt-4 border-t border-[#E7ECE7] pt-4 text-sm leading-6 text-[#68736D]">
                      {property.description}
                    </p>
                  )}
                </section>

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                  <h3 className="text-sm font-semibold text-[#17211D]">Listing information</h3>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-md bg-[#F7F8F5] p-3">
                      <BedDouble size={16} className="text-[#2F654D]" aria-hidden="true" />
                      <p className="mt-2 text-xs text-[#68736D]">Bedrooms</p>
                      <p className="mt-0.5 text-sm font-semibold text-[#17211D]">{property.bedrooms}</p>
                    </div>
                    <div className="rounded-md bg-[#F7F8F5] p-3">
                      <Bath size={16} className="text-[#2F654D]" aria-hidden="true" />
                      <p className="mt-2 text-xs text-[#68736D]">Bathrooms</p>
                      <p className="mt-0.5 text-sm font-semibold text-[#17211D]">{property.bathrooms}</p>
                    </div>
                    <div className="rounded-md bg-[#F7F8F5] p-3">
                      <Ruler size={16} className="text-[#2F654D]" aria-hidden="true" />
                      <p className="mt-2 text-xs text-[#68736D]">Area</p>
                      <p className="mt-0.5 text-sm font-semibold text-[#17211D]">{property.areaSqm ? `${property.areaSqm} m²` : 'Not listed'}</p>
                    </div>
                    <div className="rounded-md bg-[#F7F8F5] p-3">
                      <Maximize2 size={16} className="text-[#2F654D]" aria-hidden="true" />
                      <p className="mt-2 text-xs text-[#68736D]">Furnished</p>
                      <p className="mt-0.5 text-sm font-semibold text-[#17211D]">{property.isFurnished ? 'Yes' : 'No'}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-[#68736D]">Amenities</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {property.amenities.length > 0 ? property.amenities.map((amenity) => (
                        <span key={amenity} className="rounded-full border border-[#DDE3DD] bg-[#F7F8F5] px-2.5 py-1 text-xs text-[#68736D]">
                          {amenity.replaceAll('_', ' ')}
                        </span>
                      )) : <span className="text-xs text-[#68736D]">No amenities listed</span>}
                    </div>
                  </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                    <h3 className="text-sm font-semibold text-[#17211D]">Financial</h3>
                    <dl className="mt-4 space-y-3 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#68736D]">Monthly rent</dt>
                        <dd className="font-semibold text-[#17211D]">{formatPropertyRent(property.monthlyRent, property.currency)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#68736D]">Deposit</dt>
                        <dd className="font-semibold text-[#17211D]">{property.depositAmount === null ? 'Not listed' : formatPropertyRent(property.depositAmount, property.currency)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#68736D]">Available from</dt>
                        <dd className="text-right font-medium text-[#17211D]">{formatPropertyDate(property.availableFrom)}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                    <h3 className="text-sm font-semibold text-[#17211D]">Owner</h3>
                    <div className="mt-4 flex items-start gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#F4F1E8] text-[#80623A]">
                        <UserRound size={16} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-[#17211D]">
                          {property.owner.fullName}
                          {property.owner.isVerified && <BadgeCheck size={14} className="text-[#2F654D]" aria-label="Verified owner" />}
                        </p>
                        <p className="mt-1 text-xs text-[#68736D]">{property.owner.email ?? 'Email not available'}</p>
                        <p className="mt-1 text-xs text-[#68736D]">{property.owner.phone ?? 'Phone not available'}</p>
                      </div>
                    </div>
                    {property.owner.createdAt && (
                      <p className="mt-3 text-xs text-[#68736D]">Registered {formatPropertyDate(property.owner.createdAt)}</p>
                    )}
                  </div>
                </section>

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                  <h3 className="text-sm font-semibold text-[#17211D]">Moderation</h3>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#68736D]">Status</dt>
                      <dd className="mt-1"><StatusBadge status={property.status} /></dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#68736D]">Submitted</dt>
                      <dd className="mt-1 font-medium text-[#17211D]">{formatPropertyDate(property.submittedAt ?? property.createdAt)}</dd>
                    </div>
                    {property.rejectionReason && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#68736D]">Rejection reason</dt>
                        <dd className="mt-1 rounded-md border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-800">
                          {property.rejectionReason}
                        </dd>
                      </div>
                    )}
                    {property.reviewedBy && (
                      <div>
                        <dt className="text-xs text-[#68736D]">Reviewed by</dt>
                        <dd className="mt-1 font-medium text-[#17211D]">{property.reviewedBy.fullName}</dd>
                      </div>
                    )}
                    {property.reviewedAt && (
                      <div>
                        <dt className="text-xs text-[#68736D]">Review date</dt>
                        <dd className="mt-1 font-medium text-[#17211D]">{formatPropertyDate(property.reviewedAt)}</dd>
                      </div>
                    )}
                  </dl>
                </section>
              </div>
            )}
          </div>

          {property && canModerate && (
            <footer className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 border-t border-[#DDE3DD] bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
              {isActiveListing ? (
                <button
                  type="button"
                  onClick={() => {
                    onClearMutationError?.();
                    setReason('');
                    setReasonError('');
                    setRejectOpen(true);
                  }}
                  disabled={busy}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 outline-none hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-50"
                >
                  <Ban size={15} aria-hidden="true" />
                  Take down listing
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearMutationError?.();
                      setReason('');
                      setReasonError('');
                      setRejectOpen(true);
                    }}
                    disabled={busy}
                    className="h-10 rounded-md border border-red-200 px-4 text-sm font-semibold text-red-700 outline-none hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-50"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearMutationError?.();
                      setApproveOpen(true);
                    }}
                    disabled={busy}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#2F654D] px-4 text-sm font-semibold text-white outline-none hover:bg-[#24533F] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:opacity-50"
                  >
                    <Check size={16} aria-hidden="true" />
                    Approve
                  </button>
                </>
              )}
            </footer>
          )}
        </SheetPanel>

      {property && (
        <>
          <ConfirmationDialog
            open={approveOpen}
            title="Approve property?"
            description={
              <>
                Approve “{property.title}” and make it available with active status?
                {mutationErrorMessage && (
                  <p role="alert" className="mt-3 text-sm font-medium text-red-700">
                    {mutationErrorMessage}
                  </p>
                )}
              </>
            }
            confirmLabel="Approve property"
            busy={busy}
            onCancel={() => {
              onClearMutationError?.();
              setApproveOpen(false);
            }}
            onConfirm={async () => {
              const succeeded = await onApprove(property.id);
              if (succeeded) {
                setApproveOpen(false);
                setSheetOpen(false);
              }
            }}
          />
          <ConfirmationDialog
            open={rejectOpen}
            title={isActiveListing ? 'Take down active listing?' : 'Reject property?'}
            description={
              <div>
                <p>
                  {isActiveListing
                    ? `Taking down “${property.title}” removes it from public active listings and sets its status to rejected with the saved reason below.`
                    : `Reject “${property.title}” and save the reason below.`}
                </p>
                <label htmlFor="rejection-reason" className="mt-3 block text-xs font-semibold text-[#17211D]">
                  {isActiveListing ? 'Takedown reason' : 'Rejection reason'}{' '}
                  <span className="font-normal text-[#68736D]">(required)</span>
                </label>
                <textarea
                  id="rejection-reason"
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    if (reasonError) setReasonError('');
                  }}
                  maxLength={1000}
                  rows={4}
                  disabled={busy}
                  className="mt-1.5 w-full resize-none rounded-md border border-[#DDE3DD] px-3 py-2 text-sm text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15 disabled:bg-[#F7F8F5]"
                  placeholder={isActiveListing
                    ? 'Explain why this active listing is being taken down'
                    : 'Explain what needs to change'}
                />
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#68736D]">
                  <span>3–1000 characters</span>
                  <span className="tabular-nums">{reason.length}/1000</span>
                </div>
                {reasonError && <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">{reasonError}</p>}
                {mutationErrorMessage && (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                    {mutationErrorMessage}
                  </p>
                )}
              </div>
            }
            confirmLabel={isActiveListing ? 'Take down listing' : 'Reject property'}
            destructive
            busy={busy}
            onCancel={() => {
              onClearMutationError?.();
              setRejectOpen(false);
              setReason('');
              setReasonError('');
            }}
            onConfirm={() => void handleReject()}
          />
        </>
      )}
      </SheetContent>
    </Sheet>
  );
}
