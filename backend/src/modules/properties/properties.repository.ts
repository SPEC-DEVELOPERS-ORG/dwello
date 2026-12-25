import { getSupabase } from '../../config/supabase.js';
import { countOnly, escapeLike, PAGE_OUT_OF_RANGE } from '../../shared/db/count.js';
import { throwDbError } from '../../shared/db/errors.js';
import { toRange, type PaginationQuery } from '../../shared/http/pagination.js';
import { publicUrl } from '../photos/photos.storage.js';
import type { Property, PropertySort, PropertyStatus, PropertyType } from './properties.schemas.js';

/**
 * Data access for the properties table. The only file in this module that knows
 * about table/column names; everything else works with the camelCase `Property`.
 */

export const SELECT = `
  id, owner_id, title, description, property_type, city_id, sub_city, area, latitude, longitude,
  monthly_rent, currency, deposit_amount, bedrooms, bathrooms, area_sqm, is_furnished, amenities,
  available_from, status, rejection_reason, published_at, created_at, updated_at,
  city:cities ( id, name ),
  owner:profiles!properties_owner_id_fkey ( id, full_name, is_verified ),
  images:property_images ( id, storage_path, position )
`;

export interface PropertyRow {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  property_type: PropertyType;
  city_id: number;
  sub_city: string | null;
  area: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  monthly_rent: number | string;
  currency: string;
  deposit_amount: number | string | null;
  bedrooms: number;
  bathrooms: number;
  area_sqm: number | string | null;
  is_furnished: boolean;
  amenities: string[];
  available_from: string | null;
  status: PropertyStatus;
  rejection_reason: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  city: { id: number; name: string };
  owner: { id: string; full_name: string; is_verified: boolean };
  images: { id: string; storage_path: string; position: number }[];
}

/** Columns an owner can write, in camelCase. */
export interface PropertyWritable {
  title: string;
  description: string;
  propertyType: PropertyType;
  cityId: number;
  subCity: string | null;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  monthlyRent: number;
  depositAmount: number | null;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number | null;
  isFurnished: boolean;
  amenities: string[];
  availableFrom: string | null;
}

export interface PropertyStatusUpdate {
  status: PropertyStatus;
  rejectionReason: string | null;
}

export interface SearchFilters {
  cityId?: number;
  subCity?: string;
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  furnished?: boolean;
}

const COLUMN: Record<keyof PropertyWritable | keyof PropertyStatusUpdate, string> = {
  title: 'title',
  description: 'description',
  propertyType: 'property_type',
  cityId: 'city_id',
  subCity: 'sub_city',
  area: 'area',
  latitude: 'latitude',
  longitude: 'longitude',
  monthlyRent: 'monthly_rent',
  depositAmount: 'deposit_amount',
  bedrooms: 'bedrooms',
  bathrooms: 'bathrooms',
  areaSqm: 'area_sqm',
  isFurnished: 'is_furnished',
  amenities: 'amenities',
  availableFrom: 'available_from',
  status: 'status',
  rejectionReason: 'rejection_reason',
};

const num = (v: number | string | null): number | null => (v === null ? null : Number(v));

export const toProperty = (row: PropertyRow): Property => ({
  id: row.id,
  title: row.title,
  description: row.description,
  propertyType: row.property_type,
  city: { id: row.city.id, name: row.city.name },
  subCity: row.sub_city,
  area: row.area,
  latitude: num(row.latitude),
  longitude: num(row.longitude),
  monthlyRent: Number(row.monthly_rent),
  currency: row.currency,
  depositAmount: num(row.deposit_amount),
  bedrooms: row.bedrooms,
  bathrooms: row.bathrooms,
  areaSqm: num(row.area_sqm),
  isFurnished: row.is_furnished,
  amenities: row.amenities,
  availableFrom: row.available_from,
  status: row.status,
  rejectionReason: row.rejection_reason,
  publishedAt: row.published_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  owner: { id: row.owner.id, fullName: row.owner.full_name, isVerified: row.owner.is_verified },
  photos: [...row.images]
    .sort((a, b) => a.position - b.position)
    .map((image) => ({ id: image.id, url: publicUrl(image.storage_path), position: image.position })),
});

const toColumns = (values: Partial<PropertyWritable & PropertyStatusUpdate>) =>
  Object.fromEntries(
    Object.entries(values)
      .filter(([, v]) => v !== undefined)
      .map(([key, v]) => [COLUMN[key as keyof typeof COLUMN], v]),
  );

export const findById = async (id: string): Promise<(Property & { ownerId: string }) | null> => {
  const { data, error } = await getSupabase().from('properties').select(SELECT).eq('id', id).maybeSingle<PropertyRow>();
  if (error) throwDbError(error);
  return data ? { ...toProperty(data), ownerId: data.owner_id } : null;
};

/** Public listings among the given ids, in no particular order. */
export const findActiveByIds = async (ids: string[]): Promise<Property[]> => {
  if (ids.length === 0) return [];
  const { data, error } = await getSupabase()
    .from('properties')
    .select(SELECT)
    .in('id', ids)
    .eq('status', 'active')
    .returns<PropertyRow[]>();
  if (error) throwDbError(error);
  return (data ?? []).map(toProperty);
};

export const insert = async (ownerId: string, values: PropertyWritable): Promise<Property> => {
  const { data, error } = await getSupabase()
    .from('properties')
    .insert({ ...toColumns(values), owner_id: ownerId, status: 'draft' })
    .select(SELECT)
    .single<PropertyRow>();
  if (error) throwDbError(error);
  return toProperty(data!);
};

export const update = async (
  id: string,
  values: Partial<PropertyWritable & PropertyStatusUpdate>,
): Promise<Property> => {
  const { data, error } = await getSupabase()
    .from('properties')
    .update(toColumns(values))
    .eq('id', id)
    .select(SELECT)
    .single<PropertyRow>();
  if (error) throwDbError(error);
  return toProperty(data!);
};

export const remove = async (id: string): Promise<void> => {
  const { error } = await getSupabase().from('properties').delete().eq('id', id);
  if (error) throwDbError(error);
};

const ORDER: Record<PropertySort, { column: string; ascending: boolean }> = {
  newest: { column: 'published_at', ascending: false },
  price_asc: { column: 'monthly_rent', ascending: true },
  price_desc: { column: 'monthly_rent', ascending: false },
};

/** Active listings matching the search filters (head = count only). */
const activeListings = (filters: SearchFilters, head = false) => {
  let query = getSupabase()
    .from('properties')
    .select(head ? 'id' : SELECT, { count: 'exact', head })
    .eq('status', 'active');

  if (filters.cityId !== undefined) query = query.eq('city_id', filters.cityId);
  if (filters.subCity !== undefined) query = query.ilike('sub_city', `%${escapeLike(filters.subCity)}%`);
  if (filters.propertyType !== undefined) query = query.eq('property_type', filters.propertyType);
  if (filters.minPrice !== undefined) query = query.gte('monthly_rent', filters.minPrice);
  if (filters.maxPrice !== undefined) query = query.lte('monthly_rent', filters.maxPrice);
  if (filters.minBedrooms !== undefined) query = query.gte('bedrooms', filters.minBedrooms);
  if (filters.furnished !== undefined) query = query.eq('is_furnished', filters.furnished);
  return query;
};

/** Public search: active listings only. */
export const searchActive = async (
  filters: SearchFilters,
  sort: PropertySort,
  paging: PaginationQuery,
): Promise<{ rows: Property[]; total: number }> => {
  const order = ORDER[sort];
  const [from, to] = toRange(paging);
  const { data, error, count } = await activeListings(filters)
    .order(order.column, { ascending: order.ascending })
    .order('id', { ascending: true }) // stable paging
    .range(from, to)
    .returns<PropertyRow[]>();

  if (error?.code === PAGE_OUT_OF_RANGE) return { rows: [], total: await countOnly(activeListings(filters, true)) };
  if (error) throwDbError(error);
  return { rows: (data ?? []).map(toProperty), total: count ?? 0 };
};

/** All listings of one owner (any status), newest first. */
const ownerListings = (ownerId: string, status: PropertyStatus | undefined, head = false) => {
  let query = getSupabase()
    .from('properties')
    .select(head ? 'id' : SELECT, { count: 'exact', head })
    .eq('owner_id', ownerId);
  if (status) query = query.eq('status', status);
  return query;
};

export const listByOwner = async (
  ownerId: string,
  status: PropertyStatus | undefined,
  paging: PaginationQuery,
): Promise<{ rows: Property[]; total: number }> => {
  const [from, to] = toRange(paging);
  const { data, error, count } = await ownerListings(ownerId, status)
    .order('updated_at', { ascending: false })
    .order('id', { ascending: true })
    .range(from, to)
    .returns<PropertyRow[]>();

  if (error?.code === PAGE_OUT_OF_RANGE) return { rows: [], total: await countOnly(ownerListings(ownerId, status, true)) };
  if (error) throwDbError(error);
  return { rows: (data ?? []).map(toProperty), total: count ?? 0 };
};
