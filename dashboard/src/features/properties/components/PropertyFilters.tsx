import { RotateCcw, Search } from 'lucide-react';
import type { CitiesStatus } from '../../../stores/cities-store.ts';
import type { CitySummary, PropertyStatus, PropertyType } from '../../../types/admin.ts';
import { propertyStatusOptions, propertyTypeOptions } from '../constants/properties.constants.ts';

interface PropertyFiltersProps {
  search: string;
  status: PropertyStatus | 'all';
  propertyType: PropertyType | 'all';
  cityId: number | 'all';
  cities: CitySummary[];
  citiesStatus: CitiesStatus;
  citiesError: string | null;
  activeFilterCount: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: PropertyStatus | 'all') => void;
  onPropertyTypeChange: (value: PropertyType | 'all') => void;
  onCityChange: (value: number | 'all') => void;
  onRetryCities: () => void;
  onClear: () => void;
}

export function PropertyFilters({
  search,
  status,
  propertyType,
  cityId,
  cities,
  citiesStatus,
  citiesError,
  activeFilterCount,
  onSearchChange,
  onStatusChange,
  onPropertyTypeChange,
  onCityChange,
  onRetryCities,
  onClear,
}: PropertyFiltersProps) {
  const controlClass =
    'h-10 rounded-md border border-[#DDE3DD] bg-white px-3 text-sm text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15';
  const citiesLoading = citiesStatus === 'idle' || citiesStatus === 'loading';
  const citiesEmpty = citiesStatus === 'loaded' && cities.length === 0;
  const citySelectDisabled = citiesLoading || citiesStatus === 'error' || citiesEmpty;
  const selectedCityMissing =
    citiesStatus === 'loaded' &&
    cityId !== 'all' &&
    !cities.some((city) => city.id === cityId);

  return (
    <div className="rounded-lg border border-[#DDE3DD] bg-white p-3">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_minmax(150px,.8fr)_minmax(150px,.8fr)_minmax(150px,.8fr)_auto]">
        <div className="relative">
          <label htmlFor="property-search" className="mb-1.5 block text-xs font-semibold text-[#68736D]">
            Search properties
          </label>
          <Search size={16} className="pointer-events-none absolute bottom-3 left-3 text-[#68736D]" aria-hidden="true" />
          <input
            id="property-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Title, owner, city or area"
            className={`${controlClass} w-full pl-9`}
          />
        </div>

        <div>
          <label htmlFor="property-status" className="mb-1.5 block text-xs font-semibold text-[#68736D]">
            Status
          </label>
          <select
            id="property-status"
            value={status}
            onChange={(event) => onStatusChange(event.target.value as PropertyStatus | 'all')}
            className={`${controlClass} w-full`}
          >
            {propertyStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="property-type" className="mb-1.5 block text-xs font-semibold text-[#68736D]">
            Property type
          </label>
          <select
            id="property-type"
            value={propertyType}
            onChange={(event) => onPropertyTypeChange(event.target.value as PropertyType | 'all')}
            className={`${controlClass} w-full`}
          >
            {propertyTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="property-city" className="mb-1.5 block text-xs font-semibold text-[#68736D]">
            City
          </label>
          <select
            id="property-city"
            value={selectedCityMissing ? 'all' : cityId}
            disabled={citySelectDisabled}
            aria-busy={citiesLoading}
            onChange={(event) => onCityChange(event.target.value === 'all' ? 'all' : Number(event.target.value))}
            className={`${controlClass} w-full disabled:cursor-not-allowed disabled:bg-[#F7F8F5] disabled:text-[#68736D]`}
          >
            {citiesLoading ? (
              <option value="all">Loading cities...</option>
            ) : citiesStatus === 'error' ? (
              <option value="all">All cities (unavailable)</option>
            ) : citiesEmpty ? (
              <option value="all">No cities available</option>
            ) : (
              <>
                <option value="all">All cities</option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </>
            )}
          </select>
          {citiesStatus === 'error' && (
            <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-red-700" role="alert">
              <span className="truncate">{citiesError ?? 'Unable to load cities.'}</span>
              <button
                type="button"
                onClick={onRetryCities}
                className="shrink-0 font-semibold text-[#2F654D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]"
              >
                Retry
              </button>
            </div>
          )}
          {selectedCityMissing && (
            <p className="mt-1.5 text-xs text-[#68736D]">
              Selected city filter is not in the active city list.
            </p>
          )}
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={onClear}
            disabled={activeFilterCount === 0}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#DDE3DD] px-3 text-sm font-semibold text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-not-allowed disabled:opacity-50 xl:w-auto"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Clear
            {activeFilterCount > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-[#F4F1E8] text-[10px] text-[#80623A]">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
