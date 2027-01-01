import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { PropertyCard } from '../components/PropertyCard';
import { propertyTypes } from '../lib/catalog';
import { plural } from '../lib/format';
import { properties } from '../services/mocks/properties';

const PAGE_SIZE = 6;

const priceRanges: Record<string, (price: number) => boolean> = {
  under30: (price) => price < 30000,
  '30to50': (price) => price >= 30000 && price <= 50000,
  above50: (price) => price > 50000,
};

export function PropertiesPage() {
  // The address bar holds every filter, so a search can be shared or returned to.
  const [searchParams, setSearchParams] = useSearchParams();
  const get = (key: string) => searchParams.get(key) ?? '';

  const query = get('q');
  const type = get('type');
  const bedrooms = get('bedrooms');
  const priceRange = get('price');
  const sort = get('sort');

  const set = (key: string, value: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: key !== 'page' }
    );

  const visible = useMemo(() => {
    const words = query.trim().toLowerCase();
    const inRange = priceRanges[priceRange];

    const result = properties.filter(
      (property) =>
        (!type || property.type === type) &&
        (!bedrooms || property.bedrooms >= Number(bedrooms)) &&
        (!words || `${property.title} ${property.location}`.toLowerCase().includes(words)) &&
        (!inRange || inRange(property.price))
    );

    if (sort === 'low') result.sort((a, b) => a.price - b.price);
    if (sort === 'high') result.sort((a, b) => b.price - a.price);
    return result;
  }, [type, bedrooms, priceRange, sort, query]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Math.trunc(Number(get('page'))) || 1));
  const paged = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filtered = Boolean(query || type || bedrooms || priceRange);

  const goTo = (next: number) => {
    set('page', next > 1 ? String(next) : '');
    window.scrollTo(0, 0);
  };

  return (
    <div className="section listings">
      <title>Homes to rent in Jimma | Dwello</title>

      <div className="section-heading">
        <h1>Homes to rent in Jimma</h1>
        <Link className="text-link" to="/explore-map">See them on the map</Link>
      </div>

      <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
        <label className="filter-search">
          <span>Search</span>
          <input
            type="search"
            value={query}
            onChange={(event) => set('q', event.target.value)}
            placeholder="Neighborhood or title"
          />
        </label>

        <label>
          <span>Type of home</span>
          <select value={type} onChange={(event) => set('type', event.target.value)}>
            <option value="">Any type</option>
            {propertyTypes.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>

        <label>
          <span>Bedrooms</span>
          <select value={bedrooms} onChange={(event) => set('bedrooms', event.target.value)}>
            <option value="">Any number</option>
            {[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count} or more</option>)}
          </select>
        </label>

        <label>
          <span>Monthly price</span>
          <select value={priceRange} onChange={(event) => set('price', event.target.value)}>
            <option value="">Any price</option>
            <option value="under30">Under ETB 30,000</option>
            <option value="30to50">ETB 30,000 to 50,000</option>
            <option value="above50">Over ETB 50,000</option>
          </select>
        </label>

        <label>
          <span>Sort by</span>
          <select value={sort} onChange={(event) => set('sort', event.target.value)}>
            <option value="">Recommended</option>
            <option value="low">Lowest price</option>
            <option value="high">Highest price</option>
          </select>
        </label>
      </form>

      <div className="results-line">
        <p role="status">
          {visible.length > PAGE_SIZE
            ? `${(page - 1) * PAGE_SIZE + 1} to ${Math.min(page * PAGE_SIZE, visible.length)} of ${visible.length} homes`
            : `${plural(visible.length, 'home')}${filtered ? ' found' : ''}`}
        </p>
        {filtered && (
          <button type="button" className="text-link" onClick={() => setSearchParams({}, { replace: true })}>
            Clear filters
          </button>
        )}
      </div>

      {visible.length > 0 ? (
        <div className="property-grid">
          {paged.map((property) => <PropertyCard key={property.id} property={property} />)}
        </div>
      ) : (
        <EmptyState title="No homes match these filters" text="Try another neighborhood, or clear the filters to see every home.">
          <button type="button" className="button button-primary" onClick={() => setSearchParams({}, { replace: true })}>
            Clear filters
          </button>
        </EmptyState>
      )}

      {pageCount > 1 && (
        <nav className="pagination" aria-label="Pages of homes">
          <button type="button" disabled={page === 1} onClick={() => goTo(page - 1)} aria-label="Previous page">
            <Icon name="previous" />
          </button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
            <button
              type="button"
              key={number}
              aria-current={page === number ? 'page' : undefined}
              aria-label={`Page ${number}`}
              onClick={() => goTo(number)}
            >
              {number}
            </button>
          ))}
          <button type="button" disabled={page === pageCount} onClick={() => goTo(page + 1)} aria-label="Next page">
            <Icon name="next" />
          </button>
        </nav>
      )}
    </div>
  );
}
