/** Display formatting for the pass. */

/** `US$50`, or `US$49.50` for a price with cents. */
export function formatPassPrice(usd: number): string {
  return Number.isInteger(usd) ? `US$${usd}` : `US$${usd.toFixed(2)}`;
}

/** `30 days`. */
export const passDaysLabel = (days: number): string => `${days} ${days === 1 ? 'day' : 'days'}`;

/**
 * A pass's end as `27 Dec`, or `27 Dec 2026` with `withYear` (and always
 * when it is not this year). Empty for a date that cannot be read.
 */
export function formatPassDate(iso: string, withYear = false): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const showYear = withYear || date.getFullYear() !== new Date().getFullYear();
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(showYear && { year: 'numeric' }),
  }).format(date);
}
