export function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDate(
  value: string | null,
  options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  },
): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en', options).format(date);
}

export function formatRent(rent: number, currency: string): string {
  const amount = new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(rent);
  return currency === 'ETB' ? `ETB ${amount}` : `${currency} ${amount}`;
}

export function locationLabel(city: string, subCity: string | null): string {
  return [subCity, city].filter(Boolean).join(', ');
}
