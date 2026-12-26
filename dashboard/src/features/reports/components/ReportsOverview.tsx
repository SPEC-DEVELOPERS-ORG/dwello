import { CircleCheck, Clock3, Flag, MessageCircleWarning, ShieldCheck } from 'lucide-react';
import type { ReportsOverviewCounts } from '../../../types/admin.ts';

interface ReportsOverviewProps {
  counts: ReportsOverviewCounts | null;
  loading: boolean;
  error: string | null;
  source: 'mock' | 'api';
  onRetry: () => void;
}

export function ReportsOverview({
  counts,
  loading,
  error,
  source,
  onRetry,
}: ReportsOverviewProps) {
  if (loading) {
    return (
      <section aria-label="Loading report overview" className="grid min-h-32 grid-cols-2 gap-3 rounded-lg border border-[#DDE3DD] bg-white p-4 sm:grid-cols-5" role="status">
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="animate-pulse rounded-md bg-[#F0F3EF] p-4">
            <div className="h-3 w-20 rounded bg-[#E1E7E1]" />
            <div className="mt-5 h-8 w-12 rounded bg-[#E1E7E1]" />
          </div>
        ))}
      </section>
    );
  }

  if (error || !counts) {
    return (
      <section className="rounded-lg border border-[#DDE3DD] bg-white px-4 py-3" aria-label="Report overview">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#17211D]">Report overview unavailable</p>
            <p className="mt-1 text-xs text-[#68736D]">{error ?? 'Report statistics could not be loaded.'}</p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="h-9 rounded-md border border-[#DDE3DD] px-3 text-xs font-semibold text-[#2F654D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
          >
            Retry summary
          </button>
        </div>
      </section>
    );
  }

  const metrics = [
    { label: 'Open', value: counts.open, icon: Flag, dot: 'bg-[#B85F55]', text: 'text-[#98463E]' },
    { label: 'Reviewing', value: counts.reviewing, icon: Clock3, dot: 'bg-[#BD8D45]', text: 'text-[#8A672E]' },
    { label: 'Resolved', value: counts.resolved, icon: CircleCheck, dot: 'bg-[#4B8265]', text: 'text-[#326348]' },
    { label: 'Dismissed', value: counts.dismissed, icon: MessageCircleWarning, dot: 'bg-[#83908A]', text: 'text-[#5F6B65]' },
  ] as const;

  return (
    <section
      aria-labelledby="reports-overview-heading"
      className="overflow-hidden rounded-lg border border-[#DDE3DD] bg-white shadow-[0_1px_0_rgba(23,33,29,.02)]"
    >
      <div className="grid gap-4 p-4 sm:grid-cols-[minmax(180px,.8fr)_minmax(0,2fr)] sm:gap-6 sm:p-5">
        <div className="flex flex-col justify-between rounded-md bg-[#F0F4F0] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="reports-overview-heading" className="text-xs font-semibold uppercase tracking-[0.12em] text-[#526A5C]">
                Reports overview
              </h2>
              <p className="mt-1.5 text-xs text-[#68736D]">All-time report volume</p>
            </div>
            <span className="grid size-8 place-items-center rounded-md bg-white text-[#2F654D]">
              <ShieldCheck size={16} strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-5 flex items-end justify-between gap-3">
            <p className="font-serif text-[2.65rem] leading-none tracking-tighter tabular-nums text-[#17211D]">
              {counts.total.toLocaleString('en')}
            </p>
            {source === 'mock' ? (
              <span className="mb-1 inline-flex items-center gap-1.5 rounded border border-[#E3DED2] bg-white/80 px-2 py-1 text-[10px] font-medium text-[#80623A]">
                <span className="size-1.5 rounded-full bg-[#B78A45]" aria-hidden="true" />
                Illustrative demo
              </span>
            ) : (
              <span className="mb-1 inline-flex items-center gap-1.5 rounded border border-[#DDE3DD] bg-white/80 px-2 py-1 text-[10px] font-medium text-[#68736D]">
                <span className="size-1.5 rounded-full bg-[#2F654D]" aria-hidden="true" />
                Live totals
              </span>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-center">
          <div
            className="flex h-2 overflow-hidden rounded-full bg-[#EEF1ED]"
            role="img"
            aria-label={`${counts.open} open, ${counts.reviewing} reviewing, ${counts.resolved} resolved, ${counts.dismissed} dismissed`}
          >
            {metrics.map(({ label, value, dot }) => (
              <span
                key={label}
                className={`${dot} transition-[width] duration-300`}
                style={{ width: counts.total > 0 ? `${(value / counts.total) * 100}%` : '0%' }}
              />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {metrics.map(({ label, value, icon: Icon, dot, text }) => (
              <div key={label} className="rounded-md border border-[#E7ECE7] bg-[#FCFCFA] px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
                  <span className="text-[11px] font-medium text-[#68736D]">{label}</span>
                </div>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <p className={`font-serif text-2xl leading-none tabular-nums ${text}`}>{value.toLocaleString('en')}</p>
                  <Icon size={15} className={text} aria-hidden="true" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
