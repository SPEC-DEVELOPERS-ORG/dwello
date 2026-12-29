import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/DataStates.tsx';
import { useNotificationStore } from '../../stores/notification-store.ts';
import {
  selectReportMutationError,
  selectReportMutationInProgress,
  selectReports,
  selectReportsError,
  selectReportsOverview,
  selectReportsOverviewError,
  selectReportsOverviewLoading,
  selectReportsPagination,
  selectReportsSource,
  selectReportsStatus,
  selectSelectedReport,
  selectSelectedReportError,
  selectSelectedReportLoading,
  useReportsStore,
} from '../../stores/reports-store.ts';
import type { AdminReport, ReportReason, ReportStatus } from '../../types/admin.ts';
import { ReportsFilters } from './components/ReportsFilters.tsx';
import { ReportsOverview } from './components/ReportsOverview.tsx';
import { ReportsTable } from './components/ReportsTable.tsx';
import { ReportDetailsDrawer } from './components/ReportDetailsDrawer.tsx';

const reasons: ReportReason[] = [
  'scam',
  'fake_photos',
  'wrong_price',
  'not_available',
  'duplicate',
  'other',
];
const statuses: ReportStatus[] = ['open', 'reviewing', 'resolved', 'dismissed'];
const allowedPageSizes = [10, 20, 50] as const;

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const reasonParam = searchParams.get('reason');
  const statusParam = searchParams.get('status');
  const rawPage = searchParams.get('page');
  const rawPageSize = searchParams.get('pageSize');
  const reportIdParam = searchParams.get('report')?.trim() || null;

  const parsedPage = rawPage === null ? 1 : Number(rawPage);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const reason: ReportReason | 'all' = reasons.includes(reasonParam as ReportReason)
    ? reasonParam as ReportReason
    : 'all';
  const reportStatus: ReportStatus | 'all' = statuses.includes(statusParam as ReportStatus)
    ? statusParam as ReportStatus
    : 'all';
  const parsedPageSize = rawPageSize === null ? 20 : Number(rawPageSize);
  const pageSize = allowedPageSizes.includes(parsedPageSize as (typeof allowedPageSizes)[number])
    ? parsedPageSize
    : 20;

  const [search, setSearch] = useState(query);
  const reports = useReportsStore(selectReports);
  const pagination = useReportsStore(selectReportsPagination);
  const listStatus = useReportsStore(selectReportsStatus);
  const listError = useReportsStore(selectReportsError);
  const source = useReportsStore(selectReportsSource);
  const overview = useReportsStore(selectReportsOverview);
  const overviewLoading = useReportsStore(selectReportsOverviewLoading);
  const overviewError = useReportsStore(selectReportsOverviewError);
  const selectedReport = useReportsStore(selectSelectedReport);
  const selectedLoading = useReportsStore(selectSelectedReportLoading);
  const selectedError = useReportsStore(selectSelectedReportError);
  const mutationError = useReportsStore(selectReportMutationError);
  const mutationInProgress = useReportsStore(selectReportMutationInProgress);
  const fetchReports = useReportsStore((state) => state.fetchReports);
  const fetchReport = useReportsStore((state) => state.fetchReport);
  const fetchOverview = useReportsStore((state) => state.fetchOverview);
  const selectReport = useReportsStore((state) => state.selectReport);
  const clearMutationError = useReportsStore((state) => state.clearMutationError);
  const clearSelected = useReportsStore((state) => state.clearSelected);
  const updateReportStatus = useReportsStore((state) => state.updateReportStatus);
  const addNotification = useNotificationStore((state) => state.addNotification);
  const directoryRef = useRef<HTMLElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => setSearch(query), [query]);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === query) return;
    const timer = globalThis.setTimeout(() => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        if (trimmed) next.set('q', trimmed);
        else next.delete('q');
        next.set('page', '1');
        return next;
      }, { replace: true });
    }, 250);
    return () => globalThis.clearTimeout(timer);
  }, [query, search, setSearchParams]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    let changed = false;
    if (rawPage !== null && (!Number.isInteger(parsedPage) || parsedPage < 1)) {
      next.set('page', '1');
      changed = true;
    }
    if (reasonParam !== null && reason === 'all') {
      next.delete('reason');
      changed = true;
    }
    if (statusParam !== null && reportStatus === 'all') {
      next.delete('status');
      changed = true;
    }
    if (rawPageSize !== null && !allowedPageSizes.includes(parsedPageSize as (typeof allowedPageSizes)[number])) {
      next.set('pageSize', '20');
      changed = true;
    }
    if (changed) setSearchParams(next, { replace: true });
  }, [
    parsedPage,
    parsedPageSize,
    rawPage,
    rawPageSize,
    reason,
    reasonParam,
    reportStatus,
    searchParams,
    setSearchParams,
    statusParam,
  ]);

  useEffect(() => {
    void fetchReports({
      search: query || undefined,
      reason: reason === 'all' ? undefined : reason,
      status: reportStatus === 'all' ? undefined : reportStatus,
      page,
      pageSize,
    });
  }, [fetchReports, page, pageSize, query, reason, reportStatus]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (!reportIdParam) {
      clearSelected();
      return;
    }
    if (useReportsStore.getState().selectedReport?.id === reportIdParam) return;
    void fetchReport(reportIdParam);
  }, [clearSelected, fetchReport, reportIdParam]);

  useEffect(() => {
    if (listStatus !== 'loaded' || page <= Math.max(1, pagination.totalPages)) return;
    const next = new URLSearchParams(searchParams);
    next.set('page', String(Math.max(1, pagination.totalPages)));
    setSearchParams(next, { replace: true });
  }, [listStatus, page, pagination.totalPages, searchParams, setSearchParams]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    next.delete('reason');
    next.delete('status');
    next.delete('page');
    setSearchParams(next, { replace: true });
    setSearch('');
  };

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (reason !== 'all' ? 1 : 0) +
    (reportStatus !== 'all' ? 1 : 0);

  const retryReports = () => {
    void fetchReports({
      search: query || undefined,
      reason: reason === 'all' ? undefined : reason,
      status: reportStatus === 'all' ? undefined : reportStatus,
      page,
      pageSize,
    });
  };

  const openReport = (report: AdminReport, opener: HTMLElement) => {
    openerRef.current = opener;
    selectReport(report);
    const next = new URLSearchParams(searchParams);
    next.set('report', report.id);
    setSearchParams(next);
  };

  const closeReport = () => {
    clearSelected();
    const next = new URLSearchParams(searchParams);
    next.delete('report');
    setSearchParams(next, { replace: true });
    globalThis.requestAnimationFrame(() => {
      if (openerRef.current?.isConnected) openerRef.current.focus();
      else directoryRef.current?.focus();
    });
  };

  const retrySelectedReport = () => {
    if (reportIdParam) void fetchReport(reportIdParam);
  };

  const handleStatusUpdate = async (status: ReportStatus, note?: string): Promise<boolean> => {
    if (!selectedReport) return false;

    const updated = await updateReportStatus(selectedReport.id, status, note);
    if (!updated) {
      addNotification({
        tone: 'error',
        title: 'Report update failed',
        message: useReportsStore.getState().mutationError?.message
          ?? 'Unable to update this report. Please try again.',
      });
      return false;
    }

    const successTitles: Record<ReportStatus, string> = {
      open: 'Report reopened',
      reviewing: 'Report moved to review',
      resolved: 'Report resolved',
      dismissed: 'Report dismissed',
    };
    addNotification({
      tone: 'success',
      title: successTitles[updated.status],
      message: `The report is now ${updated.status.replaceAll('_', ' ')}.`,
    });
    void fetchOverview();
    if (reportStatus !== 'all' && updated.status !== reportStatus) {
      void fetchReports({
        search: query || undefined,
        reason: reason === 'all' ? undefined : reason,
        status: reportStatus,
        page,
        pageSize,
      });
    }
    return true;
  };

  return (
    <section className="space-y-5 pb-4">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B6742]">
            Content moderation
          </p>
          <h1 className="mt-2 font-serif text-[2.35rem] leading-[1.08] tracking-[-0.045em] text-[#17211D]">
            Reports
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#68736D]">
            Review submitted reports, investigate flagged content, and keep the Dwello community safe.
          </p>
        </div>
        <span className={`inline-flex min-h-8 items-center gap-2 self-start rounded-md border px-2.5 text-[11px] font-semibold sm:self-auto ${
          source === 'mock'
            ? 'border-[#E3DED2] bg-[#F7F4EC] text-[#80623A]'
            : 'border-[#C9DED0] bg-[#EAF0E9] text-[#2F654D]'
        }`}>
          <span className={`size-1.5 rounded-full ${source === 'mock' ? 'bg-[#B78A45]' : 'bg-[#2F654D]'}`} aria-hidden="true" />
          {source === 'mock' ? 'Demo reports' : 'Live reports'}
        </span>
      </header>

      <ReportsOverview
        counts={overview}
        loading={overviewLoading}
        error={overviewError?.message ?? null}
        source={source}
        onRetry={() => void fetchOverview()}
      />

      <section
        ref={directoryRef}
        tabIndex={-1}
        aria-labelledby="reports-directory-heading"
        className="space-y-3 outline-none"
      >
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="reports-directory-heading" className="text-sm font-semibold text-[#17211D]">
              Report directory
            </h2>
            <p className="mt-1 text-xs text-[#68736D]">
              Search report details or property listings
            </p>
          </div>
          {listStatus === 'loaded' && (
            <p className="text-xs text-[#68736D] sm:text-right">
              <span className="font-semibold text-[#17211D]">{pagination.total.toLocaleString('en')}</span>{' '}
              {pagination.total === 1 ? 'report' : 'reports'}
              {activeFilterCount > 0 ? ' match the active filters' : ''}
            </p>
          )}
        </div>

        <ReportsFilters
          search={search}
          reason={reason}
          status={reportStatus}
          activeFilterCount={activeFilterCount}
          onSearchChange={setSearch}
          onReasonChange={(value) => updateParam('reason', value === 'all' ? null : value)}
          onStatusChange={(value) => updateParam('status', value === 'all' ? null : value)}
          onClear={clearFilters}
        />

        {listStatus === 'loading' ? (
          <div className="overflow-hidden rounded-lg border border-[#DDE3DD] bg-white">
            <LoadingState label="Loading reports" />
          </div>
        ) : listStatus === 'error' ? (
          <div className="rounded-lg border border-[#DDE3DD] bg-white">
            <ErrorState
              title="Unable to load reports"
              message={listError?.message ?? 'Please try again.'}
              onRetry={retryReports}
            />
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-lg border border-[#DDE3DD] bg-white">
            <EmptyState
              title={activeFilterCount > 0 ? 'No reports match these filters' : 'No reports have been submitted'}
              description={activeFilterCount > 0
                ? 'Adjust your search or selected filters to find reports.'
                : 'New property reports will appear here for review.'}
              action={activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-9 rounded-md border border-[#DDE3DD] bg-white px-3 text-xs font-semibold text-[#2F654D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                >
                  Clear filters
                </button>
              ) : undefined}
            />
          </div>
        ) : (
          <ReportsTable reports={reports} onReportClick={openReport} />
        )}

        {listStatus === 'loaded' && pagination.total > 0 && (
          <div className="flex flex-col gap-3 rounded-lg border border-[#DDE3DD] bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-3 sm:justify-start">
              <p className="text-xs text-[#68736D]">
                <span className="font-semibold text-[#17211D]">{pagination.total.toLocaleString('en')}</span>{' '}
                {pagination.total === 1 ? 'report' : 'reports'}
              </p>
              <span className="hidden h-4 w-px bg-[#E1E6E1] sm:block" aria-hidden="true" />
              <label htmlFor="report-page-size" className="flex items-center gap-2 text-xs font-semibold text-[#68736D]">
                Rows
                <select
                  id="report-page-size"
                  value={pageSize}
                  onChange={(event) => updateParam('pageSize', event.target.value)}
                  className="h-8 rounded-md border border-[#DDE3DD] bg-[#F9FAF8] px-2 text-xs text-[#17211D] outline-none focus:border-[#2F654D] focus-visible:ring-2 focus-visible:ring-[#2F654D]/15"
                >
                  {allowedPageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
              </label>
            </div>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <p className="mr-1 hidden text-xs text-[#68736D] md:block">
                Page {pagination.page} of {Math.max(1, pagination.totalPages)}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParam('page', String(Math.max(1, page - 1)))}
                  disabled={page <= 1}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DDE3DD] bg-white px-2.5 text-xs font-semibold text-[#68736D] outline-none transition-colors hover:border-[#C7D2C8] hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} aria-hidden="true" /> Previous
                </button>
                <span className="grid size-8 place-items-center rounded-md bg-[#183A2D] text-xs font-semibold text-white" aria-label={`Page ${pagination.page}`}>
                  {pagination.page}
                </span>
                <button
                  type="button"
                  onClick={() => updateParam('page', String(Math.min(pagination.totalPages, page + 1)))}
                  disabled={page >= pagination.totalPages}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DDE3DD] bg-white px-2.5 text-xs font-semibold text-[#68736D] outline-none transition-colors hover:border-[#C7D2C8] hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
      {reportIdParam && (
        <ReportDetailsDrawer
          report={selectedReport}
          loading={selectedLoading}
          errorMessage={selectedError?.message ?? null}
          mutationErrorMessage={mutationError?.message ?? null}
          mutationInProgress={mutationInProgress}
          onClose={closeReport}
          onClearMutationError={clearMutationError}
          onRetry={retrySelectedReport}
          onUpdateStatus={handleStatusUpdate}
        />
      )}
    </section>
  );
}
