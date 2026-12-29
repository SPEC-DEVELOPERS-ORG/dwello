import type { AdministrativePropertyDetail } from '../../../types/admin.ts';

export function formatPropertyDate(value: string | null, includeYear = true): string {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(date);
}

export function formatPropertyRent(rent: number, currency: string): string {
  return `${currency} ${new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(rent)}`;
}

export function propertyLocation(property: AdministrativePropertyDetail): string {
  return [property.subCity, property.area, property.city.name].filter(Boolean).join(', ');
}

export function humanizePropertyStatus(status: string): string {
  return status.replaceAll('_', ' ');
}

export function getSafeImageUrl(rawUrl: string | null | undefined): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}
