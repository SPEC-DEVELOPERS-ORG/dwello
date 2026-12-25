import { getSupabase } from '../../config/supabase.js';
import { countOnly, PAGE_OUT_OF_RANGE } from '../../shared/db/count.js';
import { throwDbError } from '../../shared/db/errors.js';
import { toRange, type PaginationQuery } from '../../shared/http/pagination.js';

/** Data access for favorites. */

export interface FavoriteRow {
  property_id: string;
  created_at: string;
}

const ofUser = (userId: string, head = false) =>
  getSupabase().from('favorites').select('property_id, created_at', { count: 'exact', head }).eq('user_id', userId);

export const count = (userId: string): Promise<number> => countOnly(ofUser(userId, true));

export const exists = async (userId: string, propertyId: string): Promise<boolean> =>
  (await countOnly(ofUser(userId, true).eq('property_id', propertyId))) > 0;

/** Saving twice keeps the first date. */
export const add = async (userId: string, propertyId: string): Promise<void> => {
  const { error } = await getSupabase()
    .from('favorites')
    .upsert({ user_id: userId, property_id: propertyId }, { onConflict: 'user_id,property_id', ignoreDuplicates: true });
  if (error) throwDbError(error);
};

export const remove = async (userId: string, propertyId: string): Promise<void> => {
  const { error } = await getSupabase().from('favorites').delete().eq('user_id', userId).eq('property_id', propertyId);
  if (error) throwDbError(error);
};

/** Newest first. */
export const list = async (userId: string, paging: PaginationQuery): Promise<{ rows: FavoriteRow[]; total: number }> => {
  const [from, to] = toRange(paging);
  const { data, error, count: total } = await ofUser(userId)
    .order('created_at', { ascending: false })
    .order('property_id', { ascending: true }) // stable paging
    .range(from, to)
    .returns<FavoriteRow[]>();
  if (error?.code === PAGE_OUT_OF_RANGE) return { rows: [], total: await count(userId) };
  if (error) throwDbError(error);
  return { rows: data ?? [], total: total ?? 0 };
};
