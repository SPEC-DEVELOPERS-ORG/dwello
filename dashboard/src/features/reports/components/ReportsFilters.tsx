import { RotateCcw, Search } from 'lucide-react';
import type { ReportReason, ReportStatus } from '../../../types/admin.ts';

interface ReportsFiltersProps {
  search: string;
  reason: ReportReason | 'all';
  status: ReportStatus | 'all';
  activeFilterCount: number;
  onSearchChange: (value: string) => void;
  onReasonChange: (value: ReportReason | 'all') => void;
  onStatusChange: (value: ReportStatus | 'all') => void;
  onClear: () => void;
}

const controlClass =
  'h-10 w-full rounded-md border border-[#DDE3DD] bg-white px-3 text-sm text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15';

export function ReportsFilters({
  search,
  reason,
  status,
  activeFilterCount,
  onSearchChange,
  onReasonChange,
  onStatusChange,
  onClear,
}: ReportsFiltersProps) {
  return (
    <div className="rounded-lg border border-[#DDE3DD] bg-white p-2.5 shadow-[0_1px_0_rgba(23,33,29,.02)]">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_190px_190px_auto]">
        <div className="relative min-w-0">
          <label htmlFor="report-search" className="sr-only">Search reports</label>
          <Search
            size={16}
            strokeWidth={1.8}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#68736D]"
            aria-hidden="true"
          />
          <input
            id="report-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search report details or listing"
            className={`${controlClass} pl-9 placeholder:text-[#87908A]`}
          />
        </div>
        <div>
          <label htmlFor="report-status" className="sr-only">Report status</label>
          <select
            id="report-status"
            value={status}
            onChange={(event) => onStatusChange(event.target.value as ReportStatus | 'all')}
            className={controlClass}
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="reviewing">Reviewing</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
        <div>
          <label htmlFor="report-reason" className="sr-only">Report reason</label>
          <select
            id="report-reason"
            value={reason}
            onChange={(event) => onReasonChange(event.target.value as ReportReason | 'all')}
            className={controlClass}
          >
            <option value="all">All reasons</option>
            <option value="scam">Scam</option>
            <option value="fake_photos">Fake photos</option>
            <option value="wrong_price">Wrong price</option>
            <option value="not_available">Not available</option>
            <option value="duplicate">Duplicate</option>
            <option value="other">Other</option>
          </select>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-[#68736D] outline-none transition-colors hover:bg-[#F7F8F5] hover:text-[#17211D] focus-visible:ring-2 focus-visible:ring-[#2F654D] sm:col-span-2 lg:col-span-1"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
