import { ChevronLeft, ChevronRight, ClipboardCheck, Building2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/DataStates.tsx';
import { useNotificationStore } from '../../stores/notification-store.ts';
import {
  selectCities,
  selectCitiesError,
  selectCitiesStatus,
  useCitiesStore,
} from '../../stores/cities-store.ts';
import {
  selectOverviewData,
  selectOverviewSource,
  useOverviewStore,
} from '../../stores/overview-store.ts';
import {
  selectProperties,
  selectPropertiesError,
  selectPropertiesPagination,
  selectPropertiesStatus,
  selectSelectedError,
  selectSelectedLoading,
  selectSelectedProperty,
  selectMutationInProgress,
  selectPropertyMutationError,
  selectPropertiesSource,
  usePropertiesStore,
} from '../../stores/properties-store.ts';
import type { PropertyStatus, PropertyType } from '../../types/admin.ts';
import { PropertyFilters } from './components/PropertyFilters.tsx';
import { PropertyInspectionDrawer } from './components/PropertyInspectionDrawer.tsx';
import { PropertyTable } from './components/PropertyTable.tsx';
import { propertySortOptions } from './constants/properties.constants.ts';

const validSortValues = new Set<string>(propertySortOptions.map((option) => option.value));

export function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get('status');
  const typeParam = searchParams.get('type');
  const cityParam = searchParams.get('city');
  const sortParam = searchParams.get('sort');
  const rawPageParam = searchParams.get('page');
  const parsedPageParam = rawPageParam === null ? 1 : Number(rawPageParam);
  const validPageParam =
    Number.isInteger(parsedPageParam) && parsedPageParam > 0 ? parsedPageParam : 1;
  const propertyId = searchParams.get('property');
  const queryParam = searchParams.get('q') ?? '';

  const [search, setSearch] = useState(queryParam);
  const [drawerOpen, setDrawerOpen] = useState(Boolean(propertyId));

  const properties = usePropertiesStore(selectProperties);
  const pagination = usePropertiesStore(selectPropertiesPagination);
  const listStatus = usePropertiesStore(selectPropertiesStatus);
  const listError = usePropertiesStore(selectPropertiesError);
  const selectedProperty = usePropertiesStore(selectSelectedProperty);
  const selectedLoading = usePropertiesStore(selectSelectedLoading);
  const selectedError = usePropertiesStore(selectSelectedError);
  const mutationInProgress = usePropertiesStore(selectMutationInProgress);
  const mutationError = usePropertiesStore(selectPropertyMutationError);
  const source = usePropertiesStore(selectPropertiesSource);
  const totalProperties = usePropertiesStore((state) => state.totalProperties);
  const pendingPropertyCount = usePropertiesStore((state) => state.pendingPropertyCount);

  const fetchProperties = usePropertiesStore((state) => state.fetchProperties);
  const fetchProperty = usePropertiesStore((state) => state.fetchProperty);
  const approveProperty = usePropertiesStore((state) => state.approveProperty);
  const rejectProperty = usePropertiesStore((state) => state.rejectProperty);
  const clearMutationError = usePropertiesStore((state) => state.clearMutationError);
  const clearSelected = usePropertiesStore((state) => state.clearSelected);
  const addNotification = useNotificationStore((state) => state.addNotification);
  const fetchOverview = useOverviewStore((state) => state.fetchOverview);
  const ensureOverview = useOverviewStore((state) => state.ensureOverview);
  const overviewData = useOverviewStore(selectOverviewData);
  const overviewSource = useOverviewStore(selectOverviewSource);
  const cities = useCitiesStore(selectCities);
  const citiesStatus = useCitiesStore(selectCitiesStatus);
  const citiesError = useCitiesStore(selectCitiesError);
  const ensureCities = useCitiesStore((state) => state.ensureCities);
  const fetchCities = useCitiesStore((state) => state.fetchCities);
  const displayedPendingPropertyCount = source === 'mock'
    ? pendingPropertyCount
    : overviewSource === 'api'
      ? overviewData?.statistics.pendingPropertyReviews ?? null
      : null;

  useEffect(() => {
    void ensureCities();
  }, [ensureCities]);

  useEffect(() => {
    if (source === 'api' && overviewSource === 'api') void ensureOverview();
  }, [ensureOverview, overviewSource, source]);

  const status: PropertyStatus | 'all' =
    statusParam && ['draft', 'pending_review', 'active', 'rented', 'rejected', 'archived'].includes(statusParam)
      ? statusParam as PropertyStatus
      : 'all';
  const propertyType: PropertyType | 'all' =
    typeParam && ['apartment', 'condominium', 'house', 'villa', 'studio', 'room'].includes(typeParam)
      ? typeParam as PropertyType
      : 'all';
  const rawCityParam = cityParam?.trim() ?? '';
  const parsedCityParam = /^\d+$/.test(rawCityParam) ? Number(rawCityParam) : NaN;
  const cityId: number | 'all' =
    Number.isSafeInteger(parsedCityParam) && parsedCityParam > 0
      ? parsedCityParam
      : 'all';
  const resolvedSort = sortParam && validSortValues.has(sortParam)
    ? sortParam
    : 'submittedAt:desc';
  const [sortField, sortDirection] = resolvedSort.split(':');
  const page = validPageParam;

  useEffect(() => setSearch(queryParam), [queryParam]);

  useEffect(() => {
    const timer = globalThis.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (search.trim()) next.set('q', search.trim());
      else next.delete('q');
      if (next.toString() !== searchParams.toString()) {
        next.set('page', '1');
        setSearchParams(next, { replace: true });
      }
    }, 250);
    return () => globalThis.clearTimeout(timer);
  }, [search, searchParams, setSearchParams]);

  useEffect(() => {
    const params = {
      search: queryParam || undefined,
      status: status === 'all' ? undefined : status,
      propertyType: propertyType === 'all' ? undefined : propertyType,
      cityId: cityId === 'all' ? undefined : cityId,
      sort: sortField as 'createdAt' | 'updatedAt' | 'submittedAt' | 'monthlyRent',
      sortDirection: sortDirection as 'asc' | 'desc',
      page,
      pageSize: 5,
    };
    void fetchProperties(params);
  }, [queryParam, status, propertyType, cityId, sortField, sortDirection, page, fetchProperties]);

  useEffect(() => {
    setDrawerOpen(Boolean(propertyId));
    if (propertyId) void fetchProperty(propertyId);
    else clearSelected();
  }, [propertyId, fetchProperty, clearSelected]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (queryParam.trim()) count += 1;
    if (status !== 'all') count += 1;
    if (propertyType !== 'all') count += 1;
    if (cityId !== 'all') count += 1;
    return count;
  }, [queryParam, status, propertyType, cityId]);

  const updateParam = (key: string, value: string | null, options?: { push?: boolean }) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'property' && key !== 'page') next.set('page', '1');
    setSearchParams(next, { replace: options?.push ? false : true });
  };

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    let changed = false;

    if (rawPageParam !== null) {
      const parsed = Number(rawPageParam);
      if (!Number.isInteger(parsed) || parsed < 1) {
        next.set('page', '1');
        changed = true;
      }
    }

    if (cityParam !== null && cityId === 'all') {
      next.delete('city');
      next.set('page', '1');
      changed = true;
    }

    if (sortParam !== null && !validSortValues.has(sortParam)) {
      next.delete('sort');
      next.set('page', '1');
      changed = true;
    }

    if (
      listStatus === 'loaded' &&
      pagination.totalPages > 0 &&
      page > pagination.totalPages
    ) {
      next.set('page', String(pagination.totalPages));
      changed = true;
    }

    if (changed && next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [
    cityId,
    cityParam,
    listStatus,
    page,
    pagination.totalPages,
    rawPageParam,
    searchParams,
    setSearchParams,
    sortParam,
  ]);

  const openProperty = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('property', id);
    setSearchParams(next);
  };

  const closeProperty = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('property');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    next.delete('status');
    next.delete('type');
    next.delete('city');
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const refreshList = () => {
    void fetchProperties({
      search: queryParam || undefined,
      status: status === 'all' ? undefined : status,
      propertyType: propertyType === 'all' ? undefined : propertyType,
      cityId: cityId === 'all' ? undefined : cityId,
      sort: sortField as 'createdAt' | 'updatedAt' | 'submittedAt' | 'monthlyRent',
      sortDirection: sortDirection as 'asc' | 'desc',
      page,
      pageSize: 5,
    });
  };

  const handleApprove = async (id: string) => {
    const succeeded = await approveProperty(id);
    if (!succeeded) return false;
    const property = properties.find((item) => item.id === id);
    addNotification({
      tone: 'success',
      title: 'Property approved',
      message: `“${property?.title ?? 'The property'}” is now active.`,
    });
    refreshList();
    void fetchOverview();
    return true;
  };

  const handleReject = async (id: string, reason: string) => {
    const target = selectedProperty?.id === id
      ? selectedProperty
      : properties.find((item) => item.id === id);
    const wasActive = target?.status === 'active';
    const succeeded = await rejectProperty(id, reason);
    if (!succeeded) return false;
    addNotification({
      tone: 'success',
      title: wasActive ? 'Listing taken down' : 'Property rejected',
      message: wasActive
        ? `“${target?.title ?? 'The listing'}” was removed from active listings and marked rejected.`
        : `“${target?.title ?? 'The property'}” was rejected with a saved reason.`,
    });
    refreshList();
    void fetchOverview();
    return true;
  };

  const retrySelected = () => {
    if (propertyId) void fetchProperty(propertyId);
  };

  return (
    <section className="space-y-5 pb-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B6742]">
            Property administration
          </p>
          <h1 className="mt-2 font-serif text-[2.35rem] leading-[1.08] tracking-[-0.045em] text-[#17211D]">
            Properties
          </h1>
          <p className="mt-2 text-sm text-[#68736D]">
            Search the listing inventory and review submissions that need attention.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {source === 'mock' && (
            <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#D9D0BD] bg-[#F4F1E8] px-3 text-xs font-semibold text-[#705632]">
              <span className="size-1.5 rounded-full bg-[#B78A45]" aria-hidden="true" />
              Demo Data
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex min-h-24 items-center gap-4 rounded-lg border border-[#DDE3DD] bg-white p-4">
          <span className="grid size-10 place-items-center rounded-md bg-[#EAF0E9] text-[#2F654D]">
            <Building2 size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#68736D]">Total listings</p>
            <p className="mt-1 font-serif text-3xl leading-none text-[#17211D]">{totalProperties ?? '—'}</p>
          </div>
        </div>
        <div className="flex min-h-24 items-center gap-4 rounded-lg border border-[#D9D0BD] bg-[#F4F1E8] p-4">
          <span className="grid size-10 place-items-center rounded-md bg-white/75 text-[#80623A]">
            <ClipboardCheck size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#68736D]">Awaiting review</p>
            <p className="mt-1 font-serif text-3xl leading-none text-[#17211D]">{displayedPendingPropertyCount ?? '—'}</p>
          </div>
        </div>
      </div>

      <PropertyFilters
        search={search}
        status={status}
        propertyType={propertyType}
        cityId={cityId}
        cities={cities}
        citiesStatus={citiesStatus}
        citiesError={citiesError?.message ?? null}
        activeFilterCount={activeFilterCount}
        onSearchChange={setSearch}
        onStatusChange={(value) => updateParam('status', value === 'all' ? null : value)}
        onPropertyTypeChange={(value) => updateParam('type', value === 'all' ? null : value)}
        onCityChange={(value) => updateParam('city', value === 'all' ? null : String(value))}
        onRetryCities={() => void fetchCities()}
        onClear={clearFilters}
      />

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-[#68736D]">
          <span className="font-semibold text-[#17211D]">{pagination.total}</span>{' '}
          {pagination.total === 1 ? 'property' : 'properties'}
          {activeFilterCount > 0 ? ' match the active filters' : ' in the inventory'}
        </p>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#68736D]" htmlFor="property-sort">
          Sort
          <select
            id="property-sort"
            value={`${sortField}:${sortDirection}`}
            onChange={(event) => updateParam('sort', event.target.value)}
            className="h-10 rounded-md border border-[#DDE3DD] bg-white px-3 text-sm text-[#17211D] outline-none focus:border-[#2F654D] focus-visible:ring-2 focus-visible:ring-[#2F654D]/15"
          >
            {propertySortOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
      </div>

      {listStatus === 'loading' ? (
        <LoadingState label="Loading properties" />
      ) : listStatus === 'error' ? (
        <ErrorState
          title="Unable to load properties"
          message={listError?.message ?? 'Please try again.'}
          onRetry={refreshList}
        />
      ) : properties.length === 0 ? (
        <div className="rounded-lg border border-[#DDE3DD] bg-white">
          <EmptyState
            title={activeFilterCount > 0 ? 'No properties match these filters' : 'No properties exist'}
            description={activeFilterCount > 0 ? 'Clear or adjust the active filters to see more listings.' : 'The property inventory is currently empty.'}
            action={
              activeFilterCount > 0 ? (
                <button type="button" onClick={clearFilters} className="h-10 rounded-md border border-[#DDE3DD] bg-white px-4 text-sm font-semibold text-[#2F654D] outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]">
                  Clear filters
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <PropertyTable properties={properties} isMock={source === 'mock'} onInspect={openProperty} />
      )}

      {properties.length > 0 && pagination.totalPages > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-xs text-[#68736D]">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => updateParam('page', String(Math.max(1, page - 1)), { push: true })}
              disabled={page <= 1}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#DDE3DD] bg-white px-3 text-sm font-semibold text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft size={15} aria-hidden="true" /> Previous
            </button>
            <button
              type="button"
              onClick={() => updateParam('page', String(Math.min(pagination.totalPages, page + 1)), { push: true })}
              disabled={page >= pagination.totalPages}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#DDE3DD] bg-white px-3 text-sm font-semibold text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {drawerOpen && propertyId && (
        <PropertyInspectionDrawer
          property={selectedProperty}
          loading={selectedLoading}
          errorMessage={selectedError?.message ?? null}
          mutationErrorMessage={mutationError?.message ?? null}
          mutationInProgress={mutationInProgress}
          isMock={source === 'mock'}
          onClose={closeProperty}
          onApprove={handleApprove}
          onReject={handleReject}
          onClearMutationError={clearMutationError}
          onRetry={retrySelected}
        />
      )}
    </section>
  );
}
