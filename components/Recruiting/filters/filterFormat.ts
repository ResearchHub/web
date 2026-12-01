/** Labels, help text and the one-line summary for the search's filters. */

import type {
  RecruitingExperienceRange,
  RecruitingFilterOptions,
  RecruitingFilters,
  RecruitingInstitution,
  RecruitingPublishedWithin,
  RecruitingSector,
} from '@/types/recruiting';
import { filterCountryName, regionMatching } from './countries';

export const SECTOR_LABELS: Record<RecruitingSector, string> = {
  academia: 'Academia',
  industry: 'Industry',
  other: 'Other',
};

export const SECTOR_HELP =
  'Industry is companies. Academia is universities, hospitals, research facilities, government labs and nonprofits.';

export const PUBLISHED_HELP = 'Any paper at all, as a sign the person is still active.';

export const EXPERIENCE_HELP = 'Years since their first paper.';

export const INSTITUTIONS_HELP = 'Where they work now. Includes subsidiaries.';

export const experienceLabel = (range: RecruitingExperienceRange): string =>
  range === '16+' ? '16+ years' : `${range.replace('-', '–')} years`;

export const publishedLabel = (years: RecruitingPublishedWithin): string =>
  years === 1 ? 'Last year' : `Last ${years} years`;

/** "14 years since first paper", or the first year alone, or null when neither is known. */
export function experienceText(
  experienceYears: number | null,
  firstPaperYear: number | null
): string | null {
  if (experienceYears != null) {
    return `${experienceYears} ${experienceYears === 1 ? 'year' : 'years'} since first paper`;
  }
  return firstPaperYear != null ? `First paper in ${firstPaperYear}` : null;
}

/** "A, B and C", or "A, B and others" past `shown` names. */
function listNames(names: string[], shown: number): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length <= shown) {
    return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  }
  return `${names.slice(0, shown).join(', ')} and others`;
}

const institutionNames = (list: RecruitingInstitution[]) => list.map((item) => item.name);

/** Whether any filter is set. */
export function hasFilters(filters: RecruitingFilters): boolean {
  return (
    filters.countries.length > 0 ||
    filters.sectors.length > 0 ||
    filters.institutionsInclude.length > 0 ||
    filters.institutionsExclude.length > 0 ||
    filters.publishedWithinYears != null ||
    filters.experience.length > 0
  );
}

/**
 * The countries as words: a region's label when they are exactly its
 * countries, else their names. Without the options yet, names only.
 */
function countriesSummary(countries: string[], options: RecruitingFilterOptions | null): string {
  const region = options == null ? null : regionMatching(countries, options.namedRegions);
  if (region) return region.label;
  return listNames(
    countries.map((code) => filterCountryName(code, options)),
    3
  );
}

/**
 * The filters in force as one line: "Germany and France · Industry ·
 * Published in the last 3 years". `options` are the filter options when
 * loaded, for region labels and the endpoint's country names.
 */
export function filtersSummary(
  filters: RecruitingFilters,
  options: RecruitingFilterOptions | null
): string {
  const parts: string[] = [];
  if (filters.countries.length > 0) parts.push(countriesSummary(filters.countries, options));
  if (filters.sectors.length > 0) {
    parts.push(
      listNames(
        filters.sectors.map((sector) => SECTOR_LABELS[sector]),
        3
      )
    );
  }
  if (filters.institutionsInclude.length > 0) {
    parts.push(`At ${listNames(institutionNames(filters.institutionsInclude), 2)}`);
  }
  if (filters.institutionsExclude.length > 0) {
    parts.push(`Not from ${listNames(institutionNames(filters.institutionsExclude), 2)}`);
  }
  if (filters.publishedWithinYears != null) {
    parts.push(
      filters.publishedWithinYears === 1
        ? 'Published in the last year'
        : `Published in the last ${filters.publishedWithinYears} years`
    );
  }
  if (filters.experience.length > 0) {
    parts.push(
      `${listNames(
        filters.experience.map((range) => experienceLabel(range).replace(' years', '')),
        4
      )} years since first paper`
    );
  }
  return parts.join(' · ');
}
