
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { properties } from "../services/mocks/properties";
import { EmptyState } from "../components/EmptyState";
import { PropertyCard } from "../components/PropertyCard";

type SortOption = "recommended" | "low" | "high";
type PriceRange = "" | "under30" | "30to50" | "above50";

export function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [type, setType] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [priceRange, setPriceRange] = useState<PriceRange>("");
  const [sort, setSort] = useState<SortOption>("recommended");
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [page, setPage] = useState(1);

  const pageSize = 4;

  // Synchronize search query with URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams);

    if (query.trim()) {
      params.set("q", query.trim());
    } else {
      params.delete("q");
    }

    if (params.toString() !== searchParams.toString()) {
      setSearchParams(params, { replace: true });
    }
  }, [query, searchParams, setSearchParams]);

  // Filter and sort properties
  const visible = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    let result = properties.filter((property) => {
      const matchesType =
        !type || property.type === type;

      const matchesBedrooms =
        !bedrooms || property.bedrooms >= Number(bedrooms);

      const matchesQuery =
        !normalizedQuery ||
        `${property.title} ${property.location}`
          .toLowerCase()
          .includes(normalizedQuery);

      const matchesPrice =
        priceRange === "" ||
        (priceRange === "under30" && property.price < 30000) ||
        (priceRange === "30to50" &&
          property.price >= 30000 &&
          property.price <= 50000) ||
        (priceRange === "above50" && property.price > 50000);

      return (
        matchesType &&
        matchesBedrooms &&
        matchesQuery &&
        matchesPrice
      );
    });

    if (sort === "low") {
      result = [...result].sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [type, bedrooms, priceRange, sort, query]);

  // Pagination calculations
  const pageCount = Math.max(
    1,
    Math.ceil(visible.length / pageSize)
  );

  const paged = visible.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const start = visible.length
    ? (page - 1) * pageSize + 1
    : 0;

  const end = Math.min(page * pageSize, visible.length);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [type, bedrooms, priceRange, sort, query]);

  // Clear all filters
  const clearFilters = () => {
    setType("");
    setBedrooms("");
    setPriceRange("");
    setSort("recommended");
    setQuery("");
    setPage(1);
  };

  return (
    <div className="search-page">
      {/* Filters sidebar */}
      <aside className="filter-panel">
        <div className="filter-header">
          <h2>Filters</h2>

          <button
            type="button"
            className="clear-filters"
            onClick={clearFilters}
            disabled={
              !type &&
              !bedrooms &&
              !priceRange &&
              !query &&
              sort === "recommended"
            }
          >
            Clear all
          </button>
        </div>

        <label>
          Search
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Location or title"
            aria-label="Search properties by location or title"
          />
        </label>

        <label>
          Property type
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="">All types</option>
            <option value="Apartment">Apartment</option>
            <option value="Studio">Studio</option>
            <option value="Villa">Villa</option>
            <option value="Shared room">Shared room</option>
          </select>
        </label>

        <label>
          Bedrooms
          <select
            value={bedrooms}
            onChange={(event) => setBedrooms(event.target.value)}
          >
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
        </label>

        <label>
          Monthly price range
          <select
            value={priceRange}
            onChange={(event) =>
              setPriceRange(event.target.value as PriceRange)
            }
          >
            <option value="">Any price</option>
            <option value="under30">Under ETB 30,000</option>
            <option value="30to50">ETB 30,000 – 50,000</option>
            <option value="above50">ETB 50,000+</option>
          </select>
        </label>
      </aside>

      {/* Property results */}
      <section className="results">
        <div className="results-header">
          <div>
            <span className="eyebrow">Rental properties</span>
            <h1>{visible.length} homes available</h1>
          </div>

          <div className="results-actions">
            <Link
              className="button button-outline"
              to="/explore-map"
            >
              Explore map
            </Link>

            <label>
              Sort
              <select
                value={sort}
                onChange={(event) =>
                  setSort(event.target.value as SortOption)
                }
              >
                <option value="recommended">Recommended</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
          </div>
        </div>

        {visible.length > 0 ? (
          <>
            <div className="property-grid results-grid">
              {paged.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                />
              ))}
            </div>

            {/* Pagination */}
            <div
              className="pagination"
              aria-label="Property pagination"
            >
              <span className="pagination-range">
                Showing {start}-{end} of {visible.length} properties
              </span>

              <div className="pagination-controls">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() =>
                    setPage((current) =>
                      Math.max(1, current - 1)
                    )
                  }
                  aria-label="Previous page"
                >
                  ‹ <span>Previous</span>
                </button>

                {Array.from(
                  { length: pageCount },
                  (_, index) => index + 1
                ).map((pageNumber) => (
                  <button
                    type="button"
                    key={pageNumber}
                    className={
                      page === pageNumber ? "active" : ""
                    }
                    aria-current={
                      page === pageNumber ? "page" : undefined
                    }
                    aria-label={`Go to page ${pageNumber}`}
                    onClick={() => setPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={page === pageCount}
                  onClick={() =>
                    setPage((current) =>
                      Math.min(pageCount, current + 1)
                    )
                  }
                  aria-label="Next page"
                >
                  <span>Next</span> ›
                </button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            title="No properties match"
            text="Try clearing one or more filters."
          />
        )}
      </section>
    </div>
  );
}
