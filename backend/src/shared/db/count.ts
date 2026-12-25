import { throwDbError } from './errors.js';

/** PostgREST answers "range not satisfiable" (no count) for a page past the end. */
export const PAGE_OUT_OF_RANGE = 'PGRST103';

/** Postgres code when a row would break a unique index. */
export const UNIQUE_VIOLATION = '23505';

/** Runs a head/count query and returns the number of rows. */
export const countOnly = async (
  query: PromiseLike<{ count: number | null; error: { code?: string; message: string } | null }>,
): Promise<number> => {
  const { count, error } = await query;
  if (error) throwDbError(error);
  return count ?? 0;
};

/** Escapes LIKE wildcards so user input is matched literally. */
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);
