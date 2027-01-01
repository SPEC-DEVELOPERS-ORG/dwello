
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import { Link, useSearchParams } from 'react-router-dom';
import type { LatLngExpression } from 'leaflet';

import {
  properties,
  type Property,
} from '../../services/mocks/properties';

import PropertyMap, {
  makeMapProperties,
} from './PropertyMap';

import { Icon } from '../../components/Icon';
import { formatETB, plural } from '../../lib/format';
import { photo } from '../../lib/photo';

import { jimmaCenter } from './demoLocations';

import './property-map.css';

type SearchFilters = {
  location: string;
  listingType: 'rent' | 'sale';
  minimumPrice: string;
  maximumPrice: string;
  bedrooms: string;
  bathrooms: string;
  propertyType: string;
};

const defaultFilters: SearchFilters = {
  location: 'Jimma City',
  listingType: 'rent',
  minimumPrice: '',
  maximumPrice: '',
  bedrooms: '',
  bathrooms: '',
  propertyType: '',
};

function matchesLocation(
  property: Property,
  location: string
) {
  const normalized = location.trim().toLowerCase();

  if (!normalized || normalized === 'jimma city') {
    return true;
  }

  return `${property.title} ${property.location} ${property.neighborhood}`
    .toLowerCase()
    .includes(normalized);
}

export default function PropertyMapPage() {
  const [searchParams] = useSearchParams();

  const initialLocation =
    searchParams.get('q')?.trim() || defaultFilters.location;

  const [filters, setFilters] = useState<SearchFilters>({
    ...defaultFilters,
    location: initialLocation,
  });

  const [appliedFilters, setAppliedFilters] =
    useState<SearchFilters>({
      ...defaultFilters,
      location: initialLocation,
    });

  const [selectedId, setSelectedId] =
    useState<Property['id'] | null>(null);

  const [view, setView] = useState<'map' | 'list'>('map');

  const [target, setTarget] = useState<{
    center: LatLngExpression;
    zoom: number;
  }>({
    center: jimmaCenter,
    zoom: 14,
  });

  const [userLocation, setUserLocation] =
    useState<[number, number] | null>(null);

  // On phones the filters stay folded away until asked for.
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [notice, setNotice] = useState('');

  const [tilesLoaded, setTilesLoaded] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [tileRetryKey, setTileRetryKey] = useState(0);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const propertyRefs = useRef(
    new Map<Property['id'], HTMLLIElement>()
  );

  const mapPanelRef = useRef<HTMLDivElement>(null);

  // Filter properties based on the applied filters.
  const visibleProperties = useMemo(() => {
    const min =
      appliedFilters.minimumPrice === ''
        ? null
        : Number(appliedFilters.minimumPrice);

    const max =
      appliedFilters.maximumPrice === ''
        ? null
        : Number(appliedFilters.maximumPrice);

    return properties.filter((property) => {
      return (
        appliedFilters.listingType === 'rent' &&
        matchesLocation(property, appliedFilters.location) &&
        (min === null || property.price >= min) &&
        (max === null || property.price <= max) &&
        (!appliedFilters.bedrooms ||
          property.bedrooms >= Number(appliedFilters.bedrooms)) &&
        (!appliedFilters.bathrooms ||
          property.bathrooms >= Number(appliedFilters.bathrooms)) &&
        (!appliedFilters.propertyType ||
          property.type === appliedFilters.propertyType)
      );
    });
  }, [appliedFilters]);

  // Only properties with coordinates appear on the map.
  const mapProperties = useMemo(
    () => makeMapProperties(visibleProperties),
    [visibleProperties]
  );

  const selectedProperty = visibleProperties.find(
    (property) => property.id === selectedId
  );

  // Scroll the selected listing into view.
  useEffect(() => {
    if (selectedId !== null) {
      propertyRefs.current
        .get(selectedId)
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
    }
  }, [selectedId]);

  // Track fullscreen state.
  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(
        document.fullscreenElement === mapPanelRef.current
      );
    };

    document.addEventListener(
      'fullscreenchange',
      updateFullscreen
    );

    return () => {
      document.removeEventListener(
        'fullscreenchange',
        updateFullscreen
      );
    };
  }, []);

  // Clear selection if the selected property is filtered out.
  useEffect(() => {
    if (
      selectedId !== null &&
      !visibleProperties.some(
        (property) => property.id === selectedId
      )
    ) {
      setSelectedId(null);
    }
  }, [selectedId, visibleProperties]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const min = filters.minimumPrice === ''
      ? null
      : Number(filters.minimumPrice);

    const max = filters.maximumPrice === ''
      ? null
      : Number(filters.maximumPrice);

    if (
      (min !== null && (!Number.isFinite(min) || min < 0)) ||
      (max !== null && (!Number.isFinite(max) || max < 0))
    ) {
      setNotice('Please enter valid non-negative prices.');
      return;
    }

    if (min !== null && max !== null && min > max) {
      setNotice('Minimum price cannot exceed maximum price.');
      return;
    }

    setAppliedFilters({ ...filters });
    setFiltersOpen(false);
    setSelectedId(null);
    setNotice('');
  }

  function clearFilters() {
    setFilters({ ...defaultFilters });
    setAppliedFilters({ ...defaultFilters });
    setSelectedId(null);
    setTarget({
      center: jimmaCenter,
      zoom: 14,
    });
    setNotice('');
  }

  function selectProperty(property: Property) {
    setSelectedId(property.id);

    const location = mapProperties.find(
      (item) => item.property.id === property.id
    );

    if (location) {
      setTarget({
        center: [
          location.latitude,
          location.longitude,
        ],
        zoom: 15,
      });

      if (view !== 'map') {
        setView('map');
      }
    } else {
      setNotice(
        'This property does not have a map location yet.'
      );
    }
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setNotice(
        'Location services are not available in this browser.'
      );
      return;
    }

    setNotice('Finding your location…');

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location: [number, number] = [
          coords.latitude,
          coords.longitude,
        ];

        setUserLocation(location);

        setTarget({
          center: location,
          zoom: 15,
        });

        setNotice('');
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied. You can still explore the map.'
            : error.code === error.TIMEOUT
              ? 'Finding your location timed out. Please try again.'
              : 'Your location could not be determined. Please try again.';

        setNotice(message);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }

  async function toggleFullscreen() {
    const panel = mapPanelRef.current;

    if (!panel) return;

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        setNotice(
          error instanceof Error
            ? `Could not exit fullscreen: ${error.message}`
            : 'Could not exit fullscreen.'
        );
      }

      return;
    }

    if (!panel.requestFullscreen) {
      setNotice(
        'Fullscreen is not supported in this browser.'
      );
      return;
    }

    try {
      await panel.requestFullscreen();
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Could not open fullscreen: ${error.message}`
          : 'Could not open fullscreen.'
      );
    }
  }

  function retryTiles() {
    setTileError(false);
    setTilesLoaded(false);
    setTileRetryKey((key) => key + 1);
  }

  function patchFilter<K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  }

  return (
    <section className="property-map-page">
      <title>Map of homes in Jimma | Dwello</title>

      <h1 className="visually-hidden">Map of homes to rent in Jimma</h1>

      {/* Filters */}
      <form
        id="map-filters"
        className={`map-filter-form ${filtersOpen ? 'is-open' : ''}`}
        onSubmit={applyFilters}
      >
        <label className="map-filter-location">
          <span>Location</span>

          <input
            value={filters.location}
            onChange={(event) =>
              patchFilter('location', event.target.value)
            }
            aria-label="Search location"
          />
        </label>

        <label>
          <span>Listing</span>

          <select
            value={filters.listingType}
            onChange={(event) =>
              patchFilter(
                'listingType',
                event.target.value as SearchFilters['listingType']
              )
            }
          >
            <option value="rent">For rent</option>
            <option value="sale">For sale</option>
          </select>
        </label>

        <fieldset className="map-price-filter">
          <legend>Monthly price (ETB)</legend>

          <label>
            <span className="visually-hidden">
              Minimum price
            </span>

            <input
              type="number"
              min="0"
              placeholder="Min"
              value={filters.minimumPrice}
              onChange={(event) =>
                patchFilter('minimumPrice', event.target.value)
              }
            />
          </label>

          <span aria-hidden="true">–</span>

          <label>
            <span className="visually-hidden">
              Maximum price
            </span>

            <input
              type="number"
              min="0"
              placeholder="Max"
              value={filters.maximumPrice}
              onChange={(event) =>
                patchFilter('maximumPrice', event.target.value)
              }
            />
          </label>
        </fieldset>

        <label>
          <span>Bedrooms</span>

          <select
            value={filters.bedrooms}
            onChange={(event) =>
              patchFilter('bedrooms', event.target.value)
            }
          >
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
        </label>

        <label>
          <span>Bathrooms</span>

          <select
            value={filters.bathrooms}
            onChange={(event) =>
              patchFilter('bathrooms', event.target.value)
            }
          >
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
          </select>
        </label>

        <label>
          <span>Property type</span>

          <select
            value={filters.propertyType}
            onChange={(event) =>
              patchFilter('propertyType', event.target.value)
            }
          >
            <option value="">All types</option>

            {Array.from(
              new Set(properties.map((property) => property.type))
            ).map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <div className="map-filter-actions">
          <button
            className="button button-primary"
            type="submit"
          >
            Apply
          </button>

          <button
            className="map-clear-button"
            type="button"
            onClick={clearFilters}
          >
            Clear
          </button>
        </div>
      </form>

      {/* Mobile map/list toggle */}
      <div
        className="map-view-toggle"
        role="group"
        aria-label="Map view and filters"
      >
        <button
          type="button"
          className={view === 'map' ? 'is-active' : ''}
          aria-pressed={view === 'map'}
          onClick={() => setView('map')}
        >
          Map
        </button>

        <button
          type="button"
          className={view === 'list' ? 'is-active' : ''}
          aria-pressed={view === 'list'}
          onClick={() => setView('list')}
        >
          List ({visibleProperties.length})
        </button>

        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="map-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          Filters
        </button>
      </div>

      {/* Map and listing layout */}
      <div
        className={`property-map-layout ${
          view === 'list' ? 'list-view-active' : ''
        }`}
      >
        {/* Map panel */}
        <div
          className="property-map-panel"
          ref={mapPanelRef}
        >
          <div className="map-controls">
            <button
              type="button"
              className="map-control-button"
              onClick={locateMe}
              aria-label="Find my location"
              title="Find my location"
            >
              <Icon name="locate" />
            </button>

            <button
              type="button"
              className="map-control-button"
              onClick={toggleFullscreen}
              aria-label={
                isFullscreen
                  ? 'Exit fullscreen map'
                  : 'Open fullscreen map'
              }
              title={
                isFullscreen
                  ? 'Exit fullscreen'
                  : 'Fullscreen'
              }
            >
              <Icon name={isFullscreen ? 'shrink' : 'expand'} />
            </button>
          </div>

          <PropertyMap
            properties={mapProperties}
            selectedId={selectedProperty?.id ?? null}
            onSelect={(propertyId) => {
              const property = visibleProperties.find(
                (item) => item.id === propertyId
              );

              if (property) {
                selectProperty(property);
              }
            }}
            target={target}
            tileRetryKey={tileRetryKey}
            onTilesLoaded={() => {
              setTilesLoaded(true);
              setTileError(false);
            }}
            onTileError={() => setTileError(true)}
            userLocation={userLocation}
            view={view}
          />

          {!tilesLoaded && !tileError && (
            <div className="map-loading-banner" role="status">
              Loading the map…
            </div>
          )}

          {tileError && (
            <div className="map-error-banner" role="status">
              <span>
                Some map tiles could not load.
                Check your connection and try again.
              </span>

              <button
                type="button"
                onClick={retryTiles}
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {/* Property listing panel */}
        <aside
          className="map-listing-panel"
          aria-label="Property listings"
        >
          <div className="map-listing-heading">
            <h2 role="status">
              {plural(visibleProperties.length, 'home')} in Jimma
            </h2>
            <p>Map positions are approximate, for this demo.</p>
          </div>

          {appliedFilters.listingType === 'sale' ? (
            <div className="map-empty-state">
              <strong>No sale listings yet</strong>

              <p>
                Every home on Dwello is for rent at the moment.
              </p>

              <button
                type="button"
                onClick={() => {
                  patchFilter('listingType', 'rent');

                  setAppliedFilters((current) => ({
                    ...current,
                    listingType: 'rent',
                  }));
                }}
              >
                View rentals
              </button>
            </div>
          ) : visibleProperties.length === 0 ? (
            <div className="map-empty-state">
              <strong>No homes match these filters</strong>

              <p>
                Try a wider price range or clear one or more
                filters.
              </p>

              <button
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <ul className="map-property-list">
              {visibleProperties.map((property) => {
                const selected = property.id === selectedId;

                const hasMapLocation = mapProperties.some(
                  (item) => item.property.id === property.id
                );

                return (
                  <li
                    key={property.id}
                    ref={(element) => {
                      if (element) {
                        propertyRefs.current.set(
                          property.id,
                          element
                        );
                      } else {
                        propertyRefs.current.delete(property.id);
                      }
                    }}
                  >
                    <button
                      type="button"
                      className={`map-listing-card ${
                        selected ? 'is-selected' : ''
                      }`}
                      onClick={() => selectProperty(property)}
                      aria-pressed={selected}
                    >
                      <img
                        src={photo(property.image, 320)}
                        alt=""
                        loading="lazy"
                      />

                      <span className="map-listing-card__content">
                        <span className="map-listing-card__price">
                          {formatETB(property.price)}
                          <small> a month</small>
                        </span>

                        <strong>{property.title}</strong>

                        <span className="map-listing-card__location">
                          {property.location}
                        </span>

                        <span className="map-listing-card__facts">
                          {plural(property.bedrooms, 'bed')},{' '}
                          {plural(property.bathrooms, 'bath')},{' '}
                          {property.type}
                        </span>

                        {!hasMapLocation && (
                          <span className="map-listing-card__facts">
                            Not on the map yet
                          </span>
                        )}
                      </span>
                    </button>

                    <Link
                      className="map-listing-details-link"
                      to={`/properties/${property.id}`}
                      aria-label={`View ${property.title} listing`}
                    >
                      View details
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>

      {notice && (
        <p className="map-notice" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
