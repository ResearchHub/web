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

/**
 * `url` when it is an http(s) address, else empty. For links whose address
 * comes from the open web (where an email was found), not from our own data.
 */
export function safeWebUrl(url: string): string {
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:' ? url : '';
  } catch {
    return '';
  }
}

/** One side of an email address: no spaces, `@`, brackets or other separators. */
const EMAIL_PART = /^[^\s@<>()[\]\\,;:"]+$/;

/**
 * Whether `value` reads as one email address, fit for a `mailto:` link: one
 * `@`, and a domain with a dot that is neither its first nor its last character.
 * Checked in parts, since a single pattern backtracks on long runs of dots.
 */
export const isEmailAddress = (value: string): boolean => {
  const at = value.indexOf('@');
  if (at < 0 || at !== value.lastIndexOf('@')) return false;
  const domain = value.slice(at + 1);
  return (
    EMAIL_PART.test(value.slice(0, at)) &&
    EMAIL_PART.test(domain) &&
    domain.slice(1, -1).includes('.')
  );
};
