import {
  BadgeCheck,
  Building2,
  Copy,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Trash2,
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
import type { ApiError } from '../../../lib/api/api-errors.ts';
import type { AdministrativeUser, OwnerPropertyListing } from '../../../types/admin.ts';
import type { OwnerPropertiesStatus } from '../../../stores/users-store.ts';

interface OwnerPropertiesState {
  status: OwnerPropertiesStatus;
  properties: OwnerPropertyListing[];
  error: ApiError | null;
}

interface UserDetailsDrawerProps {
  user: AdministrativeUser | null;
  loading: boolean;
  errorMessage: string | null;
  mutationErrorMessage: string | null;
  ownerProperties: OwnerPropertiesState | null;
  mutationInProgress: string | null;
  onClose: () => void;
  onVerify: (isVerified: boolean) => Promise<boolean>;
  onRemove: (reason: string) => Promise<boolean>;
  onClearMutationError?: () => void;
  onRetryUser: () => void;
  onRetryProperties: () => void;
  onCopied: (succeeded: boolean) => void;
}

function formatDate(value: string | null): string {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatRent(value: number, currency: string): string {
  return `${currency} ${new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(value)}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

export function UserDetailsDrawer({
  user,
  loading,
  errorMessage,
  mutationErrorMessage,
  ownerProperties,
  mutationInProgress,
  onClose,
  onVerify,
  onRemove,
  onClearMutationError,
  onRetryUser,
  onRetryProperties,
  onCopied,
}: UserDetailsDrawerProps) {
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removalReason, setRemovalReason] = useState('');
  const [removalReasonError, setRemovalReasonError] = useState('');
  const [sheetOpen, setSheetOpen] = useState(true);
  const busy = Boolean(user && mutationInProgress === user.id);
  const dialogOpen = verificationOpen || removeOpen;

  useEffect(() => {
    setVerificationOpen(false);
    setRemoveOpen(false);
    setRemovalReason('');
    setRemovalReasonError('');
  }, [user?.id]);

  const copyUserId = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.id);
      onCopied(true);
    } catch {
      onCopied(false);
    }
  };

  const handleVerification = async () => {
    if (!user || busy) return;
    const succeeded = await onVerify(!user.isVerified);
    if (succeeded) setVerificationOpen(false);
  };

  const handleRemove = async () => {
    if (!user || busy) return;
    const trimmed = removalReason.trim();
    if (trimmed.length < 3 || trimmed.length > 1000) {
      setRemovalReasonError('Enter a removal reason between 3 and 1000 characters.');
      return;
    }
    setRemovalReasonError('');
    const succeeded = await onRemove(trimmed);
    if (succeeded) {
      setRemoveOpen(false);
      setRemovalReason('');
    }
  };

  return (
    <Sheet
      open={sheetOpen}
      onOpenChange={(open) => {
        if (!open && (busy || dialogOpen)) return;
        setSheetOpen(open);
      }}
    >
      <SheetContent
        onCloseAutoFocus={onClose}
        onEscapeKeyDown={(event) => {
          if (dialogOpen) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (dialogOpen || busy) event.preventDefault();
        }}
      >
        <SheetPanel className="sm:max-w-[620px]">
          <SheetDescription className="sr-only">User account details and owner properties.</SheetDescription>
          <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#DDE3DD] bg-white px-4 sm:px-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B6742]">User profile</p>
              <SheetTitle className="mt-0.5 text-lg font-semibold text-[#17211D]">User details</SheetTitle>
            </div>
            <SheetClose asChild>
              <button
                type="button"
                disabled={busy}
                className="grid size-10 shrink-0 place-items-center rounded-md border border-[#DDE3DD] text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:opacity-50"
                aria-label="Close user details"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </SheetClose>
          </header>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-5 p-5 sm:p-6" role="status" aria-label="Loading user">
                <div className="flex items-center gap-4">
                  <div className="size-16 animate-pulse rounded-full bg-[#E4E8E2]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-5 w-1/2 animate-pulse rounded bg-[#E4E8E2]" />
                    <div className="h-4 w-2/3 animate-pulse rounded bg-[#E4E8E2]" />
                  </div>
                </div>
                <div className="h-32 animate-pulse rounded-lg bg-[#E4E8E2]" />
                <div className="h-36 animate-pulse rounded-lg bg-[#E4E8E2]" />
              </div>
            ) : errorMessage || !user ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center px-6 text-center">
                <div className="grid size-12 place-items-center rounded-full bg-[#F4F1E8] text-[#8B6742]">
                  <UserRound size={20} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#17211D]">User unavailable</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#68736D]">
                  {errorMessage ?? 'This user could not be found.'}
                </p>
                <div className="mt-5 flex gap-2">
                  {errorMessage && (
                    <button type="button" onClick={onRetryUser} className="h-10 rounded-md border border-[#DDE3DD] bg-white px-4 text-sm font-semibold text-[#2F654D] outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]">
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
                <section className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                  <div className="flex items-start gap-4">
                    <div className="grid size-16 shrink-0 place-items-center rounded-full border border-[#D9E1DA] bg-[#EEF3EF] text-lg font-semibold text-[#2F654D]" aria-hidden="true">
                      {getInitials(user.fullName)}
                    </div>
                    <div className="min-w-0 pt-1">
                      <h3 className="break-words text-xl font-semibold tracking-tight text-[#17211D]">{user.fullName}</h3>
                      <p className="mt-1 break-all text-sm text-[#68736D]">{user.email ?? 'No email provided'}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <StatusBadge status={user.role} />
                        <StatusBadge status={user.removedAt ? 'removed' : 'active'} />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                  <h3 className="text-sm font-semibold text-[#17211D]">Contact information</h3>
                  <dl className="mt-4 divide-y divide-[#E7ECE7]">
                    <div className="flex items-start gap-3 py-3 first:pt-0">
                      <Mail size={16} className="mt-0.5 shrink-0 text-[#68736D]" aria-hidden="true" />
                      <div className="min-w-0">
                        <dt className="text-xs text-[#68736D]">Email</dt>
                        <dd className="mt-1 break-all text-sm font-medium text-[#17211D]">{user.email ?? 'Not provided'}</dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 py-3 last:pb-0">
                      <Phone size={16} className="mt-0.5 shrink-0 text-[#68736D]" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-[#68736D]">Phone</dt>
                        <dd className="mt-1 text-sm font-medium text-[#17211D]">{user.phone ?? 'Not provided'}</dd>
                      </div>
                    </div>
                  </dl>
                </section>

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                  <h3 className="text-sm font-semibold text-[#17211D]">Account information</h3>
                  <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#68736D]">User ID</dt>
                      <dd className="mt-1 flex items-center gap-2">
                        <span className="min-w-0 break-all font-mono text-xs text-[#17211D]">{user.id}</span>
                        <button type="button" onClick={() => void copyUserId()} className="grid size-8 shrink-0 place-items-center rounded-md text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D]" aria-label="Copy user ID">
                          <Copy size={14} aria-hidden="true" />
                        </button>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#68736D]">Account role</dt>
                      <dd className="mt-1 font-medium capitalize text-[#17211D]">{user.role}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#68736D]">Registration date</dt>
                      <dd className="mt-1 font-medium text-[#17211D]">{formatDate(user.createdAt)}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#68736D]">Account status</dt>
                      <dd className="mt-1"><StatusBadge status={user.removedAt ? 'removed' : 'active'} /></dd>
                    </div>
                  </dl>
                </section>

                {user.role === 'owner' && (
                  <section className="rounded-lg border border-[#DDE3DD] bg-[#F8FAF7] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#17211D]">Owner verification</h3>
                        <p className="mt-1 text-xs leading-5 text-[#68736D]">
                          {user.isVerified
                            ? 'This account is verified as a property owner.'
                            : 'This account has not yet been verified as a property owner.'}
                        </p>
                      </div>
                      {user.isVerified
                        ? <BadgeCheck size={20} className="shrink-0 text-[#2F654D]" aria-label="Verified owner" />
                        : <ShieldCheck size={20} className="shrink-0 text-[#68736D]" aria-label="Unverified owner" />}
                    </div>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-[#68736D]">Status</dt>
                        <dd className="mt-1"><StatusBadge status={user.isVerified ? 'verified' : 'unverified'} /></dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#68736D]">Verification date</dt>
                        <dd className="mt-1 font-medium text-[#17211D]">{user.isVerified ? formatDate(user.verifiedAt) : 'Not verified'}</dd>
                      </div>
                    </dl>
                    {user.removedAt && (
                      <p className="mt-4 border-t border-[#DDE3DD] pt-3 text-xs leading-5 text-[#68736D]">
                        Removed accounts cannot be verified or unverified.
                      </p>
                    )}
                  </section>
                )}

                {user.removedAt && (
                  <section className="rounded-lg border border-[#E0D8CC] bg-[#FAF8F3] p-5">
                    <h3 className="text-sm font-semibold text-[#17211D]">Account removal</h3>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-[#68736D]">Removal date</dt>
                        <dd className="mt-1 font-medium text-[#17211D]">{formatDate(user.removedAt)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#68736D]">Removal reason</dt>
                        <dd className="mt-1 font-medium text-[#17211D]">{user.removalReason ?? 'No reason provided'}</dd>
                      </div>
                    </dl>
                  </section>
                )}

                {user.role === 'owner' && (
                  <section className="rounded-lg border border-[#DDE3DD] bg-white p-5">
                    <div>
                      <h3 className="text-sm font-semibold text-[#17211D]">Owned properties</h3>
                      <p className="mt-1 text-xs text-[#68736D]">Properties associated with this account.</p>
                    </div>
                    <div className="mt-4">
                      {!ownerProperties || ownerProperties.status === 'loading' ? (
                        <div className="space-y-2" role="status" aria-label="Loading owned properties">
                          {[0, 1].map((item) => (
                            <div key={item} className="h-20 animate-pulse rounded-md bg-[#F0F3EF]" />
                          ))}
                        </div>
                      ) : ownerProperties.status === 'error' ? (
                        <div className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
                          <p>{ownerProperties.error?.message ?? 'Unable to load owned properties.'}</p>
                          <button type="button" onClick={onRetryProperties} className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 outline-none focus-visible:ring-2 focus-visible:ring-red-700">
                            <RotateCcw size={13} aria-hidden="true" /> Retry
                          </button>
                        </div>
                      ) : ownerProperties.properties.length === 0 ? (
                        <div className="rounded-md border border-dashed border-[#DDE3DD] px-4 py-8 text-center">
                          <Building2 size={18} className="mx-auto text-[#68736D]" aria-hidden="true" />
                          <p className="mt-2 text-sm font-medium text-[#17211D]">No owned properties</p>
                          <p className="mt-1 text-xs text-[#68736D]">This owner has no associated listings.</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-[#E7ECE7]">
                          {ownerProperties.properties.map((property) => {
                            const cover = [...property.photos].sort((a, b) => a.position - b.position)[0]?.url;
                            return (
                              <div key={property.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                                {cover ? (
                                  <img src={cover} alt="" className="size-16 shrink-0 rounded-md object-cover" />
                                ) : (
                                  <div className="grid size-16 shrink-0 place-items-center rounded-md border border-[#DDE3DD] bg-[#F7F8F5] text-[#68736D]" aria-label="No property image">
                                    <Building2 size={18} aria-hidden="true" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-[#17211D]">{property.title}</p>
                                  <p className="mt-1 flex items-start gap-1 text-xs text-[#68736D]">
                                    <MapPin size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{[property.subCity, property.area, property.city.name].filter(Boolean).join(', ')}</span>
                                  </p>
                                  {property.monthlyRent != null && (
                                    <p className="mt-1 text-xs font-semibold text-[#2F654D]">{formatRent(property.monthlyRent, property.currency)}</p>
                                  )}
                                </div>
                                <div className="shrink-0"><StatusBadge status={property.status} /></div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>

          {user && !user.removedAt && user.role !== 'admin' && (
            <footer className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-[#DDE3DD] bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
              <button
                type="button"
                onClick={() => {
                  onClearMutationError?.();
                  setRemovalReason('');
                  setRemovalReasonError('');
                  setRemoveOpen(true);
                }}
                disabled={busy}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-red-200 px-4 text-sm font-semibold text-red-700 outline-none hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-50"
              >
                <Trash2 size={15} aria-hidden="true" /> Remove account
              </button>
              {user.role === 'owner' && (
                <button
                  type="button"
                  onClick={() => {
                    onClearMutationError?.();
                    setVerificationOpen(true);
                  }}
                  disabled={busy}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-md px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 ${
                    user.isVerified
                      ? 'border border-[#DDE3DD] text-[#68736D] hover:bg-[#F7F8F5] focus-visible:ring-[#68736D]'
                      : 'bg-[#2F654D] text-white hover:bg-[#24533F] focus-visible:ring-[#2F654D]'
                  }`}
                >
                  {user.isVerified ? (
                    <><ShieldCheck size={16} aria-hidden="true" /> Revoke verification</>
                  ) : (
                    <><BadgeCheck size={16} aria-hidden="true" /> Verify owner</>
                  )}
                </button>
              )}
            </footer>
          )}
        </SheetPanel>

      {user && (
        <>
          <ConfirmationDialog
            open={verificationOpen}
            title={user.isVerified ? 'Revoke owner verification?' : 'Verify this owner?'}
            description={
              <>
                {user.isVerified
                  ? 'This will remove the verified status from this property owner’s account.'
                  : 'Confirm that you want to mark this account as a verified property owner.'}
                {mutationErrorMessage && (
                  <p role="alert" className="mt-3 text-xs font-medium text-red-700">
                    {mutationErrorMessage}
                  </p>
                )}
              </>
            }
            confirmLabel={user.isVerified ? 'Revoke verification' : 'Verify owner'}
            destructive={user.isVerified}
            busy={busy}
            onCancel={() => {
              onClearMutationError?.();
              setVerificationOpen(false);
            }}
            onConfirm={() => void handleVerification()}
          />
          <ConfirmationDialog
            open={removeOpen}
            title="Remove user account?"
            description={
              <div>
                <p>
                  Permanently remove <span className="font-semibold text-[#17211D]">{user.fullName}</span>.
                  This action cannot be undone, blocks sign-in for this account
                  {user.role === 'owner' ? ', and archives their property listings.' : '.'}
                </p>
                <label htmlFor="user-removal-reason" className="mt-3 block text-xs font-semibold text-[#17211D]">
                  Removal reason <span className="font-normal text-[#68736D]">(required)</span>
                </label>
                <textarea
                  id="user-removal-reason"
                  value={removalReason}
                  onChange={(event) => {
                    setRemovalReason(event.target.value);
                    if (removalReasonError) setRemovalReasonError('');
                  }}
                  maxLength={1000}
                  rows={4}
                  disabled={busy}
                  className="mt-1.5 w-full resize-none rounded-md border border-[#DDE3DD] px-3 py-2 text-sm text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15 disabled:bg-[#F7F8F5]"
                  placeholder="Explain why this account is being removed"
                />
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#68736D]">
                  <span>3–1000 characters</span>
                  <span className="tabular-nums">{removalReason.length}/1000</span>
                </div>
                {removalReasonError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                    {removalReasonError}
                  </p>
                )}
                {mutationErrorMessage && (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                    {mutationErrorMessage}
                  </p>
                )}
              </div>
            }
            confirmLabel="Remove account"
            destructive
            busy={busy}
            onCancel={() => {
              onClearMutationError?.();
              setRemoveOpen(false);
              setRemovalReason('');
              setRemovalReasonError('');
            }}
            onConfirm={() => void handleRemove()}
          />
        </>
      )}
      </SheetContent>
    </Sheet>
  );
}
