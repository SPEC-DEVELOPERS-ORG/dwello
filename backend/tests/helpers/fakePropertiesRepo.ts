import type { PaginationQuery } from '../../src/shared/http/pagination.js';
import type {
  PropertyStatusUpdate,
  PropertyWritable,
  SearchFilters,
} from '../../src/modules/properties/properties.repository.js';
import type { Property, PropertySort, PropertyStatus } from '../../src/modules/properties/properties.schemas.js';
import { state as authState } from './fakeSupabase.js';

/** In-memory stand-ins for cities.repository and properties.repository. */

export const cities = [
  { id: 1, name: 'Addis Ababa', region: 'Addis Ababa', isActive: true },
  { id: 3, name: 'Jimma', region: 'Oromia', isActive: true },
  { id: 9, name: 'Old City', region: 'Nowhere', isActive: false },
];

type Stored = Property & { ownerId: string };
export const store = new Map<string, Stored>();
let seq = 0;
let clock = 0;

export const resetProperties = () => {
  store.clear();
  seq = 0;
  clock = 0;
};

const now = () => new Date(Date.UTC(2026, 11, 20, 0, 0, ++clock)).toISOString();
const ownerOf = (ownerId: string) => {
  const p = authState.profiles.find((row) => row.id === ownerId)!;
  return { id: p.id, fullName: p.full_name, isVerified: p.is_verified };
};
const cityOf = (id: number) => {
  const c = cities.find((city) => city.id === id)!;
  return { id: c.id, name: c.name };
};
const view = ({ ownerId: _o, ...p }: Stored): Property => structuredClone(p);

export const citiesRepo = {
  listActiveCities: async () => cities.filter((c) => c.isActive).map(({ isActive: _a, ...c }) => c),
  findActiveCityById: async (id: number) => {
    const c = cities.find((city) => city.id === id && city.isActive);
    return c ? { id: c.id, name: c.name, region: c.region } : null;
  },
};

const apply = (p: Stored, values: Partial<PropertyWritable & PropertyStatusUpdate>) => {
  const { cityId, ...rest } = values;
  Object.assign(p, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)));
  if (cityId !== undefined) p.city = cityOf(cityId);
  p.updatedAt = now();
};

/** Test helper: put a listing straight into any status (e.g. 'active' as if approved). */
export const seedProperty = (ownerId: string, overrides: Partial<Stored> = {}): Stored => {
  const id = `10000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
  const ts = now();
  const p: Stored = {
    id,
    ownerId,
    title: 'Seeded apartment',
    description: '',
    propertyType: 'apartment',
    city: cityOf(1),
    subCity: 'Bole',
    area: null,
    latitude: null,
    longitude: null,
    monthlyRent: 20000,
    currency: 'ETB',
    depositAmount: null,
    bedrooms: 2,
    bathrooms: 1,
    areaSqm: null,
    isFurnished: false,
    amenities: [],
    availableFrom: null,
    status: 'draft',
    rejectionReason: null,
    publishedAt: null,
    createdAt: ts,
    updatedAt: ts,
    owner: ownerOf(ownerId),
    ...overrides,
  };
  if (p.status === 'active' && !p.publishedAt) p.publishedAt = ts;
  store.set(id, p);
  return p;
};

const page = (rows: Stored[], { page: n, pageSize }: PaginationQuery) => ({
  rows: rows.slice((n - 1) * pageSize, n * pageSize).map(view),
  total: rows.length,
});

export const propertiesRepo = {
  findById: async (id: string) => {
    const p = store.get(id);
    return p ? { ...view(p), ownerId: p.ownerId } : null;
  },
  insert: async (ownerId: string, values: PropertyWritable) => {
    const p = seedProperty(ownerId);
    apply(p, { ...values, status: 'draft' });
    return view(p);
  },
  update: async (id: string, values: Partial<PropertyWritable & PropertyStatusUpdate>) => {
    const p = store.get(id)!;
    apply(p, values);
    return view(p);
  },
  remove: async (id: string) => {
    store.delete(id);
  },
  searchActive: async (f: SearchFilters, sort: PropertySort, paging: PaginationQuery) => {
    const rows = [...store.values()].filter(
      (p) =>
        p.status === 'active' &&
        (f.cityId === undefined || p.city.id === f.cityId) &&
        (f.subCity === undefined || (p.subCity ?? '').toLowerCase().includes(f.subCity.toLowerCase())) &&
        (f.propertyType === undefined || p.propertyType === f.propertyType) &&
        (f.minPrice === undefined || p.monthlyRent >= f.minPrice) &&
        (f.maxPrice === undefined || p.monthlyRent <= f.maxPrice) &&
        (f.minBedrooms === undefined || p.bedrooms >= f.minBedrooms) &&
        (f.furnished === undefined || p.isFurnished === f.furnished),
    );
    const by: Record<PropertySort, (a: Stored, b: Stored) => number> = {
      newest: (a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''),
      price_asc: (a, b) => a.monthlyRent - b.monthlyRent,
      price_desc: (a, b) => b.monthlyRent - a.monthlyRent,
    };
    return page(rows.sort(by[sort]), paging);
  },
  listByOwner: async (ownerId: string, status: PropertyStatus | undefined, paging: PaginationQuery) => {
    const rows = [...store.values()]
      .filter((p) => p.ownerId === ownerId && (!status || p.status === status))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return page(rows, paging);
  },
};
