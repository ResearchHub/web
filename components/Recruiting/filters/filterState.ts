/** Pure helpers for editing a set of filters before it is applied. */

import {
  RECRUITING_EXPERIENCE_RANGES,
  RECRUITING_MAX_INSTITUTIONS,
  RECRUITING_SECTORS,
  type RecruitingFilterKey,
  type RecruitingFilters,
  type RecruitingInstitution,
} from '@/types/recruiting';

const byText = (a: string, b: string) => a.localeCompare(b);

/**
 * A key that is equal for two sets of filters exactly when they mean the
 * same thing: order inside a filter, and institution names, do not matter.
 */
export function filtersKey(filters: RecruitingFilters): string {
  const ids = (list: RecruitingInstitution[]) => list.map((item) => item.id).sort(byText);
  return JSON.stringify([
    [...filters.countries].sort(byText),
    [...filters.sectors].sort(byText),
    ids(filters.institutionsInclude),
    ids(filters.institutionsExclude),
    filters.publishedWithinYears,
    [...filters.experience].sort(byText),
  ]);
}

/** Whether filter `key` differs between `a` and `b`. */
export function filterChanged(
  a: RecruitingFilters,
  b: RecruitingFilters,
  key: RecruitingFilterKey
): boolean {
  const pick = (filters: RecruitingFilters) => {
    const value = filters[key];
    if (value == null || typeof value === 'number') return value;
    return JSON.stringify(
      (value as Array<string | RecruitingInstitution>)
        .map((item) => (typeof item === 'string' ? item : item.id))
        .sort(byText)
    );
  };
  return pick(a) !== pick(b);
}

/** `list` with `value` added (at the end) or taken out. */
export function toggled<T>(list: readonly T[], value: T, on: boolean): T[] {
  const without = list.filter((item) => item !== value);
  return on ? [...without, value] : without;
}

/** Sectors and ranges in their display order, whatever order they were picked in. */
export function inDisplayOrder(filters: RecruitingFilters): RecruitingFilters {
  return {
    ...filters,
    sectors: RECRUITING_SECTORS.filter((sector) => filters.sectors.includes(sector)),
    experience: RECRUITING_EXPERIENCE_RANGES.filter((range) => filters.experience.includes(range)),
  };
}

/** `countries` with `codes` added, keeping those already there first. */
export function addCountries(countries: readonly string[], codes: readonly string[]): string[] {
  const next = [...countries];
  for (const code of codes) if (!next.includes(code)) next.push(code);
  return next;
}

/**
 * `filters` with `institution` added to one side. It leaves the other side
 * if it was there (one institution cannot be both), and nothing is added
 * past the cap.
 */
export function addInstitution(
  filters: RecruitingFilters,
  side: 'institutionsInclude' | 'institutionsExclude',
  institution: RecruitingInstitution
): RecruitingFilters {
  const other = side === 'institutionsInclude' ? 'institutionsExclude' : 'institutionsInclude';
  const current = filters[side];
  if (
    current.some((item) => item.id === institution.id) ||
    current.length >= RECRUITING_MAX_INSTITUTIONS
  ) {
    return filters;
  }
  return {
    ...filters,
    [side]: [...current, { id: institution.id, name: institution.name }],
    [other]: filters[other].filter((item) => item.id !== institution.id),
  };
}
