import {
  BadgeCheck,
  Building2,
  Copy,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog.tsx';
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
  ownerProperties: OwnerPropertiesState | null;
  mutationInProgress: string | null;
  onClose: () => void;
  onVerify: (isVerified: boolean) => Promise<boolean>;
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
  ownerProperties,
  mutationInProgress,
  onClose,
  onVerify,
  onRetryUser,
  onRetryProperties,
  onCopied,
}: UserDetailsDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const [verificationOpen, setVerificationOpen] = useState(false);
  const busy = Boolean(user && mutationInProgress === user.id);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !verificationOpen) {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute('hidden'));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, verificationOpen]);

  useEffect(() => setVerificationOpen(false), [user?.id]);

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

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="User details">
      <button
        type="button"
        className="absolute inset-0 bg-[#17211D]/45"
        onClick={() => !busy && onClose()}
        aria-label="Close user details"
      />
      <aside
        ref={drawerRef}
        className="absolute inset-y-0 right-0 flex w-full max-w-[620px] flex-col bg-[#F7F8F5] shadow-2xl sm:border-l sm:border-[#DDE3DD]"
      >
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#DDE3DD] bg-white px-4 sm:px-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B6742]">User profile</p>
            <h2 className="mt-0.5 text-lg font-semibold text-[#17211D]">User details</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            disabled={busy}
            className="grid size-10 shrink-0 place-items-center rounded-md border border-[#DDE3DD] text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:opacity-50"
            aria-label="Close user details"
          >
            <X size={19} aria-hidden="true" />
          </button>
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
                <button type="button" onClick={onClose} className="h-10 rounded-md bg-[#183A2D] px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]">
                  Close
                </button>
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

        {user && user.role === 'owner' && !user.removedAt && (
          <footer className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 border-t border-[#DDE3DD] bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
            <button
              type="button"
              onClick={() => setVerificationOpen(true)}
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
          </footer>
        )}
      </aside>

      {user && (
        <ConfirmationDialog
          open={verificationOpen}
          title={user.isVerified ? 'Revoke owner verification?' : 'Verify this owner?'}
          description={user.isVerified
            ? 'This will remove the verified status from this property owner’s account.'
            : 'Confirm that you want to mark this account as a verified property owner.'}
          confirmLabel={user.isVerified ? 'Revoke verification' : 'Verify owner'}
          destructive={user.isVerified}
          busy={busy}
          onCancel={() => setVerificationOpen(false)}
          onConfirm={() => void handleVerification()}
        />
      )}
    </div>
  );
}
