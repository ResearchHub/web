/**
 * Helpers over the location filter's countries, shortcuts and regions. All
 * come from the backend (`GET filter-options/`, see
 * `useRecruitingFilterOptions`), which is the one list of them; nothing here
 * holds codes of its own.
 */

import type { RecruitingFilterOptions, RecruitingRegion } from '@/types/recruiting';
import { countryName } from '../personFormat';

const namesByOptions = new WeakMap<RecruitingFilterOptions, Map<string, string>>();

/**
 * A country's name as the filter shows it: the endpoint's, or, before the
 * options load or for a code they do not list, the browser's own.
 */
export function filterCountryName(code: string, options: RecruitingFilterOptions | null): string {
  if (options == null) return countryName(code);
  let names = namesByOptions.get(options);
  if (names == null) {
    names = new Map(
      options.countries
        .filter((country) => country.name !== '')
        .map((country) => [country.code, country.name])
    );
    namesByOptions.set(options, names);
  }
  return names.get(code) ?? countryName(code);
}

/** The region whose countries are exactly `codes`, if any. */
export function regionMatching(
  codes: readonly string[],
  regions: readonly RecruitingRegion[]
): RecruitingRegion | null {
  const chosen = new Set(codes);
  return (
    regions.find(
      (region) =>
        region.countries.length === chosen.size &&
        region.countries.every((code) => chosen.has(code))
    ) ?? null
  );
}

/** Whether every country of `region` is in `codes`. */
export const regionIncluded = (region: RecruitingRegion, codes: readonly string[]): boolean =>
  region.countries.every((code) => codes.includes(code));
