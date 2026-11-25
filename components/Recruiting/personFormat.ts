/** Display formatting for list rows and the person panel. */

let regionNames: Intl.DisplayNames | null | undefined;

/** A country's English name from its ISO code, or the code itself when unknown. */
export function countryName(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return '';
  if (regionNames === undefined) {
    try {
      regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
    } catch {
      regionNames = null;
    }
  }
  try {
    return regionNames?.of(trimmed.toUpperCase()) ?? trimmed;
  } catch {
    return trimmed;
  }
}

/** A count with thousands separators, or an en dash when unknown. */
export function formatCount(value: number | null): string {
  return value == null ? '–' : value.toLocaleString('en-US');
}

export const peopleLabel = (count: number): string =>
  `${count.toLocaleString('en-US')} ${count === 1 ? 'person' : 'people'}`;
