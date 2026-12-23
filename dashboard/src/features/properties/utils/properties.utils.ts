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
