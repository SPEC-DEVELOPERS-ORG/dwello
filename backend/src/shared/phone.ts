/**
 * One spelling per phone number, so the "one account per phone" rule can't be avoided by
 * writing 0911223344 instead of +251911223344. Numbers without a country code are Ethiopian.
 * The database does the same (normalize_phone); keep both in sync.
 *
 * Returns null when it is not a phone number.
 */
export const normalizePhone = (value: string): string | null => {
  const compact = value.replace(/[\s-]/g, '').replace(/^00/, '+');
  const ethiopian = /^(?:\+?2510?|0)?([1-9][0-9]{8})$/.exec(compact);
  if (ethiopian) return `+251${ethiopian[1]}`;
  return /^\+(?!251)[1-9][0-9]{8,14}$/.test(compact) ? compact : null;
};
