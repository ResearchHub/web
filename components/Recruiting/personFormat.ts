/** Display formatting for the list's cards and the person panel. */

import type { RecruitingPerson } from '@/types/recruiting';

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

/** Up to two initials, from the first and last words of a name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? '';
  const last = words.length > 1 ? (words.at(-1) ?? '') : '';
  // By code point, so a letter outside the basic plane is not cut in half.
  return `${Array.from(first)[0] ?? ''}${Array.from(last)[0] ?? ''}`.toUpperCase();
}

/** "Publishing since 2011 · 15 years", or the part of it that is known; null for neither. */
export function careerText(person: RecruitingPerson): string | null {
  const { firstPaperYear, experienceYears } = person;
  const years =
    experienceYears == null
      ? null
      : `${experienceYears} ${experienceYears === 1 ? 'year' : 'years'}`;
  if (firstPaperYear == null) return years && `${years} since first paper`;
  return [`Publishing since ${firstPaperYear}`, years].filter(Boolean).join(' · ');
}

const counted = (value: number, one: string, many: string): string =>
  `${value.toLocaleString('en-US')} ${value === 1 ? one : many}`;

/** "h-index 34 · 120 works · 5,402 citations", leaving out what is not known; null for none. */
export function impactText(person: RecruitingPerson): string | null {
  const parts = [
    person.hIndex != null ? `h-index ${person.hIndex}` : null,
    person.worksCount != null ? counted(person.worksCount, 'work', 'works') : null,
    person.citedByCount != null ? counted(person.citedByCount, 'citation', 'citations') : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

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
