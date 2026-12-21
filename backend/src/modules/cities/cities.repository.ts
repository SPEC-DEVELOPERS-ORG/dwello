import { getSupabase } from '../../config/supabase.js';
import { throwDbError } from '../../shared/db/errors.js';
import type { City } from './cities.schemas.js';

/** Data access for the cities table. */
export const listActiveCities = async (): Promise<City[]> => {
  const { data, error } = await getSupabase()
    .from('cities')
    .select('id, name, region')
    .eq('is_active', true)
    .order('name');
  if (error) throwDbError(error);
  return data ?? [];
};

export const findActiveCityById = async (id: number): Promise<City | null> => {
  const { data, error } = await getSupabase()
    .from('cities')
    .select('id, name, region')
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle<City>();
  if (error) throwDbError(error);
  return data;
};
