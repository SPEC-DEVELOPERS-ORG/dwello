import {
  Building2,
  Check,
  CircleX,
  Clock3,
  FileWarning,
  MapPin,
  RotateCcw,
  ShieldCheck,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
import type { AdminReport, ReportStatus } from '../../../types/admin.ts';

type ModerationAction = 'reviewing' | 'resolved' | 'dismissed' | 'open';

interface ReportDetailsDrawerProps {
  report: AdminReport | null;
  loading?: boolean;
  errorMessage?: string | null;
  mutationErrorMessage?: string | null;
  mutationInProgress: string | null;
  onClose: () => void;
  onClearMutationError?: () => void;
  onRetry?: () => void;
  onUpdateStatus: (status: ReportStatus, note?: string) => Promise<boolean>;
}

const actionText: Record<ModerationAction, { title: string; description: string; confirm: string }> = {
  reviewing: {
    title: 'Start reviewing this report?',
    description: 'This report will be marked as under review.',
    confirm: 'Mark as reviewing',
  },
  resolved: {
    title: 'Resolve this report?',
    description: 'Confirm that this report has been reviewed and no further action is required.',
    confirm: 'Resolve report',
  },
  dismissed: {
    title: 'Dismiss this report?',
    description: 'Confirm that this report does not require further moderation action.',
    confirm: 'Dismiss report',
  },
  open: {
    title: 'Reopen this report?',
    description: 'This report will return to the moderation queue for further review.',
    confirm: 'Reopen report',
  },
};

const actionPresentation: Record<ModerationAction, {
  label: string;
  icon: LucideIcon;
  className: string;
}> = {
  reviewing: {
    label: 'Start review',
    icon: Clock3,
    className: 'border border-[#DDE3DD] bg-white text-[#43534A] hover:bg-[#F7F8F5] focus-visible:ring-[#2F654D]',
  },
  resolved: {
    label: 'Resolve',
    icon: Check,
    className: 'bg-[#2F654D] text-white hover:bg-[#24533F] focus-visible:ring-[#2F654D]',
  },
  dismissed: {
    label: 'Dismiss',
    icon: CircleX,
    className: 'border border-[#E4D7D4] bg-[#FBF7F6] text-[#8F4B43] hover:bg-[#F6EEEC] focus-visible:ring-[#9E5A51]',
  },
  open: {
    label: 'Reopen',
    icon: RotateCcw,
    className: 'border border-[#DDE3DD] bg-white text-[#43534A] hover:bg-[#F7F8F5] focus-visible:ring-[#2F654D]',
  },
};

function formatDateTime(value: string | null): string {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getAvailableActions(status: ReportStatus): ModerationAction[] {
  if (status === 'open') return ['reviewing', 'dismissed', 'resolved'];
  if (status === 'reviewing') return ['dismissed', 'resolved'];
  return ['open'];
}

export function ReportDetailsDrawer({
  report,
  loading = false,
  errorMessage = null,
  mutationErrorMessage = null,
  mutationInProgress,
  onClose,
  onClearMutationError,
  onRetry,
  onUpdateStatus,
}: ReportDetailsDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const actionTriggerRef = useRef<HTMLButtonElement>(null);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [confirmationAction, setConfirmationAction] = useState<ModerationAction | null>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');

  const busy = Boolean(report && mutationInProgress === report.id);
  const actionAcceptsNote = confirmationAction === 'resolved' || confirmationAction === 'dismissed';

  useEffect(() => {
    setConfirmationAction(null);
    setNote('');
    setNoteError('');
  }, [report?.id]);

  useEffect(() => {
    setNote('');
    setNoteError('');
  }, [confirmationAction]);

  const restoreActionFocus = () => {
    globalThis.requestAnimationFrame(() => {
      if (actionTriggerRef.current?.isConnected) actionTriggerRef.current.focus();
      else closeRef.current?.focus();
    });
  };

  const confirmAction = async () => {
    if (!confirmationAction || busy) return;
    const trimmedNote = note.trim();
    if (actionAcceptsNote && trimmedNote.length > 1000) {
      setNoteError('The note must be 1000 characters or fewer.');
      return;
    }
    setNoteError('');
    const succeeded = await onUpdateStatus(
      confirmationAction,
      actionAcceptsNote && trimmedNote ? trimmedNote : undefined,
    );
    if (!succeeded) return;
    setConfirmationAction(null);
    setNote('');
    restoreActionFocus();
  };

  const actions = report ? getAvailableActions(report.status) : [];
  const reviewNoteLabel = report?.status === 'resolved'
    ? 'Resolution note'
    : report?.status === 'dismissed'
      ? 'Dismissal note'
      : 'Moderation note';

  return (
    <Sheet
      open={sheetOpen}
      onOpenChange={(open) => {
        if (!open && (busy || confirmationAction)) return;
        setSheetOpen(open);
      }}
    >
      <SheetContent
        onCloseAutoFocus={onClose}
        onEscapeKeyDown={(event) => {
          if (confirmationAction) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (confirmationAction || busy) event.preventDefault();
        }}
      >
        <SheetPanel className="sm:max-w-[640px]">
          <SheetDescription className="sr-only">Report, listing, reporter, and review details.</SheetDescription>
          <header className="flex min-h-[76px] shrink-0 items-center justify-between gap-4 border-b border-[#DDE3DD] bg-white px-4 sm:px-6">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B6742]">
                Report details
              </p>
              <SheetTitle className="mt-1 truncate font-mono text-xs text-[#68736D]" title={report?.id}>
                {report ? report.id : loading ? 'Loading report...' : 'Report unavailable'}
              </SheetTitle>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {report && <StatusBadge status={report.status} />}
              <SheetClose asChild>
                <button
                  ref={closeRef}
                  type="button"
                  disabled={busy}
                  className="grid size-10 place-items-center rounded-md border border-[#DDE3DD] text-[#68736D] outline-none transition-colors hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:opacity-50"
                  aria-label="Close report details"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </SheetClose>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto overscroll-contain">
            {loading ? (
              <div className="space-y-4 p-4 sm:p-6" role="status" aria-label="Loading report">
                <div className="h-36 animate-pulse rounded-lg bg-[#E4E8E2]" />
                <div className="h-32 animate-pulse rounded-lg bg-[#E4E8E2]" />
                <div className="h-24 animate-pulse rounded-lg bg-[#E4E8E2]" />
              </div>
            ) : errorMessage || !report ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center px-6 text-center">
                <div className="grid size-12 place-items-center rounded-full bg-[#F4F1E8] text-[#8B6742]">
                  <FileWarning size={20} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#17211D]">Report unavailable</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#68736D]">
                  {errorMessage ?? 'This report could not be found or the link is invalid.'}
                </p>
                <div className="mt-5 flex gap-2">
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="h-10 rounded-md border border-[#DDE3DD] bg-white px-4 text-sm font-semibold text-[#2F654D] outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                    >
                      Try again
                    </button>
                  )}
                  <SheetClose asChild>
                    <button
                      type="button"
                      className="h-10 rounded-md bg-[#183A2D] px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                    >
                      Close
                    </button>
                  </SheetClose>
                </div>
              </div>
            ) : (
              <div className="space-y-4 p-4 pb-6 sm:space-y-5 sm:p-6">
                <section className="rounded-lg border border-[#DDE3DD] bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#68736D]">
                        Report reason
                      </p>
                      <div className="mt-2">
                        <StatusBadge status={report.reason} />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#68736D]">
                        Submitted
                      </p>
                      <p className="mt-2 text-sm font-medium text-[#17211D]">
                        {formatDateTime(report.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-[#E7ECE7] pt-4">
                    <h3 className="text-xs font-semibold text-[#68736D]">Description</h3>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#17211D]">
                      {report.details ?? 'No additional details were provided.'}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-[#E7ECE7] pt-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#68736D]">
                      Report ID
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-[#17211D]">{report.id}</p>
                  </div>
                </section>

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <Building2 size={16} className="text-[#2F654D]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#17211D]">Reported property</h3>
                  </div>
                  <div className="mt-4 flex gap-3">
                    <div className="grid size-16 shrink-0 place-items-center rounded-md border border-[#DDE3DD] bg-[#F3F5F1] text-[#738279]" aria-label="Property image unavailable">
                      <Building2 size={20} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-[#17211D]">{report.property.title}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#68736D]">
                        <MapPin size={12} className="shrink-0" aria-hidden="true" />
                        {[report.property.subCity, report.property.city.name].filter(Boolean).join(', ')}
                      </p>
                      <p className="mt-2 text-xs text-[#68736D]">
                        Owner <span className="font-medium text-[#17211D]">{report.property.owner.fullName}</span>
                        {report.property.owner.isVerified && (
                          <span className="ml-2 inline-flex items-center gap-1 text-[#326348]">
                            <ShieldCheck size={12} aria-hidden="true" /> Verified
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 break-all border-t border-[#E7ECE7] pt-3 font-mono text-[11px] text-[#68736D]">
                    Property ID: {report.property.id}
                  </p>
                  <p className="mt-2 text-[11px] text-[#87908A]">Property photos are not included in report data.</p>
                </section>

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <UserRound size={16} className="text-[#68736D]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#17211D]">Reporter</h3>
                  </div>
                  {report.reporter ? (
                    <div className="mt-4">
                      <p className="text-sm font-semibold text-[#17211D]">{report.reporter.fullName}</p>
                      <p className="mt-1 text-xs text-[#68736D]">Contact details are not provided with report records.</p>
                      <p className="mt-2 break-all font-mono text-[11px] text-[#68736D]">
                        Reporter ID: {report.reporter.id}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-[#17211D]">Anonymous reporter</p>
                      <p className="mt-1 text-xs text-[#68736D]">No reporter profile was attached to this report.</p>
                    </div>
                  )}
                </section>

                <section className="rounded-lg border border-[#DDE3DD] bg-white p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <Clock3 size={16} className="text-[#68736D]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#17211D]">Review information</h3>
                  </div>
                  {report.reviewedBy || report.reviewedAt || report.resolutionNote ? (
                    <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-[#68736D]">Reviewer</dt>
                        <dd className="mt-1 text-sm font-medium text-[#17211D]">
                          {report.reviewedBy?.fullName ?? 'Not available'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#68736D]">Last reviewed</dt>
                        <dd className="mt-1 text-sm font-medium text-[#17211D]">
                          {formatDateTime(report.reviewedAt)}
                        </dd>
                      </div>
                      {report.resolutionNote && (
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-[#68736D]">
                            {reviewNoteLabel}
                          </dt>
                          <dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#17211D]">
                            {report.resolutionNote}
                          </dd>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <p className="mt-3 text-sm text-[#68736D]">No review activity has been recorded.</p>
                  )}
                </section>
              </div>
            )}
          </div>

          {report && (
            <footer className="flex shrink-0 flex-wrap gap-2 border-t border-[#DDE3DD] bg-white px-4 py-3 sm:justify-end sm:px-6">
              {actions.map((action) => {
                const { icon: Icon, label, className } = actionPresentation[action];
                return (
                  <button
                    key={action}
                    type="button"
                    onClick={(event) => {
                      onClearMutationError?.();
                      actionTriggerRef.current = event.currentTarget;
                      setConfirmationAction(action);
                    }}
                    disabled={busy}
                    className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50 sm:flex-none sm:px-4 ${className}`}
                  >
                    <Icon size={15} aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </footer>
          )}
        </SheetPanel>

        {report && confirmationAction && (
          <ConfirmationDialog
            open
            title={actionText[confirmationAction].title}
            description={
              <div>
                <p>{actionText[confirmationAction].description}</p>
                {actionAcceptsNote && (
                  <div className="mt-3">
                    <label htmlFor="report-moderation-note" className="block text-xs font-semibold text-[#17211D]">
                      {confirmationAction === 'resolved' ? 'Resolution note' : 'Dismissal note'}{' '}
                      <span className="font-normal text-[#68736D]">(optional)</span>
                    </label>
                    <textarea
                      id="report-moderation-note"
                      value={note}
                      onChange={(event) => {
                        setNote(event.target.value);
                        if (noteError) setNoteError('');
                      }}
                      maxLength={1000}
                      rows={3}
                      disabled={busy}
                      className="mt-1.5 w-full resize-none rounded-md border border-[#DDE3DD] px-3 py-2 text-sm text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15 disabled:bg-[#F7F8F5]"
                      placeholder="Add an internal note for the moderation record"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#68736D]">
                      <span>Optional internal note</span>
                      <span className="tabular-nums">{note.length}/1000</span>
                    </div>
                    {noteError && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                        {noteError}
                      </p>
                    )}
                  </div>
                )}
                {mutationErrorMessage && (
                  <p role="alert" className="mt-2.5 text-xs font-medium text-red-700">
                    {mutationErrorMessage}
                  </p>
                )}
              </div>
            }
            confirmLabel={actionText[confirmationAction].confirm}
            destructive={confirmationAction === 'dismissed'}
            busy={busy}
            onCancel={() => {
              onClearMutationError?.();
              setConfirmationAction(null);
              setNote('');
              setNoteError('');
            }}
            onConfirm={() => void confirmAction()}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
