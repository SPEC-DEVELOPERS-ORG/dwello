import {
  ArrowDownRight,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Flag,
  Users,
} from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, EmptyState } from '../../components/ui/DataStates.tsx';
import { useAuthStore } from '../../stores/auth-store.ts';
import {
  selectOverviewData,
  selectOverviewSource,
  selectOverviewStatus,
  useOverviewStore,
} from '../../stores/overview-store.ts';
import {
  LifecycleDistribution,
  OverviewIntroduction,
  OverviewSkeleton,
  ReportQueueItem,
  ReviewQueueItem,
} from './components/OverviewSections.tsx';
import { ArchitectureLinework } from './components/ArchitectureLinework.tsx';
import { overviewStatisticCards } from './constants/overview.constants.ts';

export function OverviewPage() {
  const data = useOverviewStore(selectOverviewData);
  const status = useOverviewStore(selectOverviewStatus);
  const source = useOverviewStore(selectOverviewSource);
  const fetchOverview = useOverviewStore((state) => state.fetchOverview);
  const administrator = useAuthStore((state) => state.user);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const isLoading = status === 'idle' || status === 'loading';
  const introduction = (
    <OverviewIntroduction
      name={administrator?.fullName}
      source={source}
      busy={isLoading}
      onRefresh={() => void fetchOverview()}
    />
  );

  if (isLoading) {
    return (
      <section className="space-y-6 pb-4">
        {introduction}
        <OverviewSkeleton />
      </section>
    );
  }

  if (status === 'error' || !data) {
    return (
      <section className="space-y-6 pb-4">
        {introduction}
        <ErrorState
          title="Overview could not be loaded"
          message="We couldn't retrieve the current overview. Check your connection and try again."
          onRetry={() => void fetchOverview()}
        />
      </section>
    );
  }

  const { statistics } = data;

  return (
    <section className="space-y-6 pb-4">
      {introduction}

      <section
        className="relative isolate overflow-hidden rounded-xl bg-[#183A2D] px-5 py-7 text-white sm:px-8 sm:py-9 lg:px-10"
        aria-labelledby="hero-heading"
      >
        <ArchitectureLinework />
        <div className="relative z-10 max-w-2xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D8C4A7]">
            The review desk
          </p>
          <h2 id="hero-heading" className="mt-3 max-w-xl font-serif text-[2rem] leading-[1.08] tracking-[-0.035em] sm:text-[2.65rem]">
            Keep good listings moving.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-white/70">
            A considered review keeps the marketplace useful for everyone. Pick up where the next decision is waiting.
          </p>
          <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-5">
            <div>
              <div className="font-serif text-6xl leading-none tracking-[-0.055em] tabular-nums sm:text-7xl">
                {statistics.pendingPropertyReviews}
              </div>
              <div className="mt-2 text-xs font-medium tracking-wide text-white/65">
                {statistics.pendingPropertyReviews === 1 ? 'submission to review' : 'submissions to review'}
              </div>
            </div>
            <Link
              to="/properties?status=pending_review"
              className="inline-flex h-11 items-center gap-2 rounded-md bg-[#F4F1E8] px-4 text-sm font-semibold text-[#183A2D] outline-none transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#183A2D]"
            >
              Review submissions <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="platform-statistics-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="platform-statistics-heading" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#68736D]">
            Platform at a glance
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {overviewStatisticCards.map((card) => {
            const Icon = card.icon;
            const value = statistics[card.key];
            return (
              <Link
                key={card.key}
                to={card.to}
                className={`group min-h-34.5 rounded-lg border p-4 outline-none transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#B9C7BB] hover:shadow-[0_8px_22px_-18px_rgba(24,58,45,.5)] focus-visible:ring-2 focus-visible:ring-[#2F654D] ${card.style}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#68736D]">{card.label}</span>
                  <span className={`grid size-8 place-items-center rounded-md ${card.iconStyle}`}>
                    <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <span className="font-serif text-[2.35rem] leading-none tracking-tighter tabular-nums text-[#17211D]">
                    {value.toLocaleString('en')}
                  </span>
                  <ArrowDownRight size={16} className="mb-1 text-[#68736D]/70 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" aria-hidden="true" />
                </div>
                <p className="mt-2 text-[11px] text-[#68736D]">{card.detail}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-12">
        <section
          className="overflow-hidden rounded-lg border border-[#DDE3DD] bg-white xl:col-span-7"
          aria-labelledby="review-queue-heading"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#E7ECE7] px-4 py-4 sm:px-5">
            <div>
              <div className="flex items-center gap-2">
                <ClipboardCheck size={16} className="text-[#2F654D]" aria-hidden="true" />
                <h2 id="review-queue-heading" className="text-sm font-semibold text-[#17211D]">
                  Property review queue
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#68736D]">
                {statistics.pendingPropertyReviews.toLocaleString('en')} awaiting review
              </p>
            </div>
            <Link
              to="/properties?status=pending_review"
              className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-[#2F654D] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#2F654D]"
            >
              View all <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {data.propertyReviewQueue === null ? (
            <div className="flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
              <h3 className="text-sm font-semibold text-[#17211D]">
                {statistics.pendingPropertyReviews === 0 ? 'The review queue is clear' : 'Queue details unavailable'}
              </h3>
              <p className="mt-1 max-w-md text-sm leading-6 text-[#68736D]">
                {statistics.pendingPropertyReviews === 0
                  ? 'No property submissions are currently waiting for a decision.'
                  : 'Live overview provides the number awaiting review, but not the individual submissions.'}
              </p>
              <Link to="/properties?status=pending_review" className="mt-4 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[#2F654D] hover:underline">
                Browse property review queue <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          ) : data.propertyReviewQueue.length === 0 ? (
            <EmptyState
              title="The review queue is clear"
              description="No property submissions are currently waiting for a decision."
              action={
                <Link to="/properties" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[#2F654D] hover:underline">
                  Browse property inventory <ArrowRight size={14} aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            <div className="space-y-1 p-2 sm:p-3">
              {data.propertyReviewQueue.map((property, index) => (
                <ReviewQueueItem
                  key={property.id}
                  property={property}
                  featured={index === 0}
                />
              ))}
            </div>
          )}
        </section>

        <section
          className="overflow-hidden rounded-lg border border-[#DDE3DD] bg-white xl:col-span-5"
          aria-labelledby="reports-queue-heading"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#E7ECE7] px-4 py-4 sm:px-5">
            <div>
              <div className="flex items-center gap-2">
                <Flag size={15} className="text-[#98664E]" aria-hidden="true" />
                <h2 id="reports-queue-heading" className="text-sm font-semibold text-[#17211D]">
                  Reports to review
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#68736D]">
                {statistics.openReports.toLocaleString('en')} open
              </p>
            </div>
            <Link
              to="/reports?status=open"
              className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-[#2F654D] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#2F654D]"
            >
              View reports <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {data.openReportsQueue === null ? (
            <div className="flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
              <h3 className="text-sm font-semibold text-[#17211D]">
                {statistics.openReports === 0 ? 'No open concerns' : 'Report details unavailable'}
              </h3>
              <p className="mt-1 max-w-md text-sm leading-6 text-[#68736D]">
                {statistics.openReports === 0
                  ? 'There are no reports waiting for administrator review.'
                  : 'Live overview provides the number of open reports, but not their details.'}
              </p>
              <Link to="/reports?status=open" className="mt-4 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[#2F654D] hover:underline">
                Browse open reports <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          ) : data.openReportsQueue.length === 0 ? (
            <EmptyState
              title="No open concerns"
              description="There are no reports waiting for administrator review."
              action={
                <Link to="/reports" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[#2F654D] hover:underline">
                  Open report management <ArrowRight size={14} aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[#E7ECE7] px-2 py-1">
              {data.openReportsQueue.map((report) => (
                <ReportQueueItem key={report.id} report={report} />
              ))}
            </div>
          )}
        </section>
      </div>

      {data.propertyLifecycle ? (
        <LifecycleDistribution counts={data.propertyLifecycle} />
      ) : (
        <section className="rounded-lg border border-[#DDE3DD] bg-white p-5 sm:p-6" aria-labelledby="lifecycle-heading">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8B6742]">
            Portfolio composition
          </p>
          <h2 id="lifecycle-heading" className="mt-1 text-lg font-semibold tracking-tight text-[#17211D]">
            Property lifecycle
          </h2>
          <p className="mt-1 text-sm text-[#68736D]">
            Status breakdowns are not included in the live overview data.
          </p>
          <Link to="/properties" className="mt-3 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[#2F654D] hover:underline">
            Browse properties <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>
      )}

      <nav
        aria-label="Workspace shortcuts"
        className="flex flex-col gap-3 border-t border-[#DDE3DD] pt-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#17211D]">
          <CheckCircle2 size={16} className="text-[#2F654D]" aria-hidden="true" />
          Move to a workspace
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link to="/properties" className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#2F654D] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#2F654D]">
            <Building2 size={14} aria-hidden="true" /> Property inventory
          </Link>
          <Link to="/users" className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#2F654D] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#2F654D]">
            <Users size={14} aria-hidden="true" /> User directory
          </Link>
          <Link to="/reports" className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#2F654D] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#2F654D]">
            <FileText size={14} aria-hidden="true" /> Report management
          </Link>
        </div>
      </nav>
    </section>
  );
}
