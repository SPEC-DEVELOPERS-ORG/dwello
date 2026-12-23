import {
  ArrowRight,
  BadgeAlert,
  CalendarDays,
  Clock3,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../../components/ui/StatusBadge.tsx';
import type {
  OverviewPropertySummary,
  OverviewReportSummary,
  PropertyLifecycleCounts,
} from '../../../types/admin.ts';
import { lifecycleItems } from '../constants/overview.constants.ts';
import { formatDate, formatRent, greetingForHour, locationLabel } from '../utils/overview.utils.ts';
import { PropertyThumbnail } from './PropertyThumbnail.tsx';

export function OverviewSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-label="Loading overview" role="status">
      <span className="sr-only">Loading overview</span>
      <div className="h-[230px] rounded-xl bg-[#183A2D]/15 sm:h-[250px]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-32 rounded-lg border border-[#DDE3DD] bg-white p-4">
            <div className="h-3 w-28 rounded bg-[#DDE3DD]" />
            <div className="mt-5 h-8 w-16 rounded bg-[#E7ECE7]" />
            <div className="mt-3 h-3 w-36 rounded bg-[#E7ECE7]" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="h-[380px] rounded-lg border border-[#DDE3DD] bg-white xl:col-span-7" />
        <div className="h-[380px] rounded-lg border border-[#DDE3DD] bg-white xl:col-span-5" />
      </div>
    </div>
  );
}

export interface OverviewIntroductionProps {
  name: string | undefined;
  source: 'mock' | 'api';
  busy: boolean;
  onRefresh: () => void;
}

export function OverviewIntroduction({
  name,
  source,
  busy,
  onRefresh,
}: OverviewIntroductionProps) {
  const now = new Date();
  const firstName = name?.trim().split(/\s+/)[0];
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B6742]">
          Dwello <span className="mx-1 text-[#B6AA95]">/</span> Administration
        </p>
        <h2 className="mt-2 font-serif text-[2.35rem] leading-[1.08] tracking-[-0.045em] text-[#17211D] sm:text-[2.8rem]">
          {greetingForHour(now.getHours())}{firstName ? `, ${firstName}.` : '.'}
        </h2>
        <p className="mt-2 text-sm text-[#68736D] sm:text-[15px]">
          Here&apos;s what&apos;s happening across Dwello.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#DDE3DD] bg-white px-3 text-xs font-semibold text-[#68736D]">
          <CalendarDays size={14} aria-hidden="true" />
          {formatDate(now.toISOString(), { weekday: 'short', month: 'long', day: 'numeric' })}
        </div>
        {source === 'mock' && (
          <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#D9D0BD] bg-[#F4F1E8] px-3 text-xs font-semibold text-[#705632]">
            <span className="size-1.5 rounded-full bg-[#B78A45]" aria-hidden="true" />
            Demo Data
          </span>
        )}
        <button
          type="button"
          onClick={onRefresh}
          disabled={busy}
          className="inline-flex size-9 items-center justify-center rounded-full border border-[#DDE3DD] bg-white text-[#526158] outline-none transition-colors hover:border-[#B9C7BB] hover:text-[#2F654D] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-wait disabled:opacity-60"
          aria-label="Refresh overview"
          title="Refresh overview"
        >
          <RefreshCw size={15} className={busy ? 'animate-spin' : ''} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export interface ReviewQueueItemProps {
  property: OverviewPropertySummary;
  featured: boolean;
}

export function ReviewQueueItem({ property, featured }: ReviewQueueItemProps) {
  return (
    <article
      className={`group rounded-lg p-3 transition-colors hover:bg-[#F7F8F5] ${
        featured ? 'bg-[#F7F8F5]/70' : ''
      }`}
    >
      <div className={featured ? 'grid gap-4 sm:grid-cols-[minmax(150px,0.72fr)_1fr]' : 'flex gap-3'}>
        <div className={featured ? 'w-full' : 'w-[76px] shrink-0'}>
          <PropertyThumbnail propertyType={property.propertyType} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="min-w-0 flex-1 text-sm font-semibold leading-5 text-[#17211D]">
                {property.title}
              </h4>
              <StatusBadge status={property.status} label="Pending review" />
            </div>
            <p className="mt-1.5 truncate text-xs text-[#68736D]">
              {locationLabel(property.city.name, property.subCity)}
              {property.area ? ` · ${property.area}` : ''}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
            <div className="space-y-1">
              <p className="text-xs text-[#68736D]">
                Owner <span className="font-medium text-[#17211D]">{property.owner.fullName}</span>
              </p>
              <p className="text-sm font-semibold text-[#2F654D]">
                {formatRent(property.monthlyRent, property.currency)}
                <span className="ml-1 text-xs font-normal text-[#68736D]">/ month</span>
              </p>
            </div>
            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#68736D]">
                <Clock3 size={13} aria-hidden="true" />
                Submitted {formatDate(property.submittedAt ?? property.createdAt, { month: 'short', day: 'numeric' })}
              </span>
              <Link
                to={`/properties?status=pending_review&property=${encodeURIComponent(property.id)}`}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-[#183A2D] px-3 text-xs font-semibold text-white outline-none transition-colors hover:bg-[#2F654D] focus-visible:ring-2 focus-visible:ring-[#2F654D] focus-visible:ring-offset-2"
              >
                Inspect <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export interface ReportQueueItemProps {
  report: OverviewReportSummary;
}

export function ReportQueueItem({ report }: ReportQueueItemProps) {
  return (
    <article className="rounded-md px-3 py-3 transition-colors hover:bg-[#F7F8F5]">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-[#F4F1E8] text-[#8B6742]">
          <BadgeAlert size={16} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={report.reason} />
            <StatusBadge status={report.status} />
          </div>
          <h4 className="mt-2 truncate text-sm font-semibold text-[#17211D]">
            {report.property.title}
          </h4>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#68736D]">
            {report.details || 'No additional report details were provided.'}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="min-w-0 truncate text-[11px] text-[#68736D]">
              {locationLabel(report.property.city.name, report.property.subCity)}
              <span className="mx-1.5 text-[#B3BCB4]">·</span>
              {report.reporter?.fullName ?? 'Reporter unavailable'}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#68736D]">
              <CalendarDays size={12} aria-hidden="true" />
              {formatDate(report.createdAt, { month: 'short', day: 'numeric' })}
            </span>
          </div>
          <Link
            to={`/reports?status=open&report=${encodeURIComponent(report.id)}`}
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#2F654D] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#2F654D]"
          >
            Inspect report <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export interface LifecycleDistributionProps {
  counts: PropertyLifecycleCounts;
}

export function LifecycleDistribution({ counts }: LifecycleDistributionProps) {
  const total = lifecycleItems.reduce((sum, item) => sum + counts[item.status], 0);

  return (
    <section className="rounded-lg border border-[#DDE3DD] bg-white p-5 sm:p-6" aria-labelledby="lifecycle-heading">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8B6742]">
            Portfolio composition
          </p>
          <h2 id="lifecycle-heading" className="mt-1 text-lg font-semibold tracking-tight text-[#17211D]">
            Property lifecycle
          </h2>
          <p className="mt-1 text-sm text-[#68736D]">
            Current listings by their recorded status.
          </p>
        </div>
        <p className="text-sm text-[#68736D]">
          <span className="font-semibold text-[#17211D]">{total}</span>{' '}
          {total === 1 ? 'property' : 'properties'}
        </p>
      </div>

      <div
        className="mt-5 flex h-3 overflow-hidden rounded-full bg-[#EDF0EB]"
        role="img"
        aria-label={lifecycleItems.map(({ status, label }) => `${label}: ${counts[status]}`).join(', ')}
      >
        {total > 0 &&
          lifecycleItems.map(({ status, color }) => {
            const value = counts[status];
            if (value === 0) return null;
            return (
              <span
                key={status}
                style={{ width: `${(value / total) * 100}%`, backgroundColor: color }}
                className="h-full first:rounded-l-full last:rounded-r-full"
              />
            );
          })}
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3">
        {lifecycleItems.map(({ status, label, color }) => (
          <li key={status} className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-xs text-[#68736D]">{label}</span>
            <span className="text-xs font-semibold tabular-nums text-[#17211D]">{counts[status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
