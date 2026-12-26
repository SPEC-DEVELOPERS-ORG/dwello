import {
  Building2,
  Check,
  CircleX,
  Clock3,
  MapPin,
  RotateCcw,
  ShieldCheck,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog.tsx';
import { StatusBadge } from '../../../components/ui/StatusBadge.tsx';
import type { AdminReport, ReportStatus } from '../../../types/admin.ts';

type ModerationAction = 'reviewing' | 'resolved' | 'dismissed' | 'open';

interface ReportDetailsDrawerProps {
  report: AdminReport;
  mutationInProgress: string | null;
  onClose: () => void;
  onUpdateStatus: (status: ReportStatus) => Promise<boolean>;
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
  mutationInProgress,
  onClose,
  onUpdateStatus,
}: ReportDetailsDrawerProps) {
  const titleId = useId();
  const drawerRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const actionTriggerRef = useRef<HTMLButtonElement>(null);
  const closeRefocus = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(false);
  const confirmationRef = useRef<ModerationAction | null>(null);
  const closingRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [confirmationAction, setConfirmationAction] = useState<ModerationAction | null>(null);

  const busy = mutationInProgress === report.id;
  busyRef.current = busy;
  confirmationRef.current = confirmationAction;
  onCloseRef.current = onClose;

  useEffect(() => {
    const frame = globalThis.requestAnimationFrame(() => setVisible(true));
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (confirmationRef.current) return;
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key !== 'Tab') return;

      const confirmation = rootRef.current?.querySelector<HTMLElement>(
        '[role="dialog"][aria-modal="true"]',
      );
      const scope = confirmation ?? drawerRef.current;
      if (!scope) return;
      const focusable = Array.from(scope.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ));
      if (focusable.length === 0) {
        event.preventDefault();
        scope.focus();
        return;
      }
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
      globalThis.cancelAnimationFrame(frame);
      if (closeRefocus.current !== null) globalThis.clearTimeout(closeRefocus.current);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setConfirmationAction(null);
  }, [report.id]);

  const closeDrawer = () => {
    if (busyRef.current || closingRef.current) return;
    closingRef.current = true;
    setVisible(false);
    closeRefocus.current = globalThis.setTimeout(() => onCloseRef.current(), 200);
  };

  const restoreActionFocus = () => {
    globalThis.requestAnimationFrame(() => {
      if (actionTriggerRef.current?.isConnected) actionTriggerRef.current.focus();
      else closeRef.current?.focus();
    });
  };

  const confirmAction = async () => {
    if (!confirmationAction || busy) return;
    const succeeded = await onUpdateStatus(confirmationAction);
    if (!succeeded) return;
    setConfirmationAction(null);
    restoreActionFocus();
  };

  const actions = getAvailableActions(report.status);
  const reviewNoteLabel = report.status === 'resolved'
    ? 'Resolution note'
    : report.status === 'dismissed'
      ? 'Dismissal note'
      : 'Moderation note';

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[80]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className={`absolute inset-0 bg-[#17211D]/45 transition-opacity duration-200 motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={closeDrawer}
        aria-label="Close report details"
      />
      <aside
        ref={drawerRef}
        className={`absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col border-l border-[#DDE3DD] bg-[#F7F8F5] shadow-2xl transition-transform duration-200 ease-out motion-reduce:transition-none sm:w-[min(92vw,640px)] ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex min-h-[76px] shrink-0 items-center justify-between gap-4 border-b border-[#DDE3DD] bg-white px-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B6742]">
              Report details
            </p>
            <h2 id={titleId} className="mt-1 truncate font-mono text-xs text-[#68736D]" title={report.id}>
              {report.id}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <StatusBadge status={report.status} />
            <button
              ref={closeRef}
              type="button"
              onClick={closeDrawer}
              disabled={busy}
              className="grid size-10 place-items-center rounded-md border border-[#DDE3DD] text-[#68736D] outline-none transition-colors hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:opacity-50"
              aria-label="Close report details"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain">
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
        </div>

        <footer className="flex shrink-0 flex-wrap gap-2 border-t border-[#DDE3DD] bg-white px-4 py-3 sm:justify-end sm:px-6">
          {actions.map((action) => {
            const { icon: Icon, label, className } = actionPresentation[action];
            return (
              <button
                key={action}
                type="button"
                onClick={(event) => {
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
      </aside>

      {confirmationAction && (
        <ConfirmationDialog
          open
          title={actionText[confirmationAction].title}
          description={actionText[confirmationAction].description}
          confirmLabel={actionText[confirmationAction].confirm}
          destructive={confirmationAction === 'dismissed'}
          busy={busy}
          onCancel={() => {
            setConfirmationAction(null);
            restoreActionFocus();
          }}
          onConfirm={() => void confirmAction()}
        />
      )}
    </div>
  );
}
