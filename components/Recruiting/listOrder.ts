/** How the list's cards are ordered and paged. All of it happens on the page. */

import type { RecruitingPerson } from '@/types/recruiting';

export type CandidateSort = 'best_match' | 'most_cited' | 'h_index' | 'experience' | 'name';

export const DEFAULT_SORT: CandidateSort = 'best_match';

export const SORT_OPTIONS: ReadonlyArray<{
  readonly value: CandidateSort;
  readonly label: string;
}> = [
  { value: 'best_match', label: 'Best match' },
  { value: 'most_cited', label: 'Most cited' },
  { value: 'h_index', label: 'h-index' },
  { value: 'experience', label: 'Most experience' },
  { value: 'name', label: 'Name' },
];

export const PEOPLE_PER_PAGE = 25;

/** The agent's order: what every other order falls back on between equals. */
const byRank = (a: RecruitingPerson, b: RecruitingPerson): number =>
  (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER);

/** Largest first, with the people it is not known for at the end. */
const byLargest =
  (value: (person: RecruitingPerson) => number | null) =>
  (a: RecruitingPerson, b: RecruitingPerson): number =>
    (value(b) ?? -1) - (value(a) ?? -1) || byRank(a, b);

const COMPARE: Record<CandidateSort, (a: RecruitingPerson, b: RecruitingPerson) => number> = {
  best_match: byRank,
  most_cited: byLargest((person) => person.citedByCount),
  h_index: byLargest((person) => person.hIndex),
  experience: byLargest((person) => person.experienceYears),
  name: (a, b) => a.name.localeCompare(b.name, 'en') || byRank(a, b),
};

export function sortPeople<T extends RecruitingPerson>(
  people: readonly T[],
  sort: CandidateSort
): T[] {
  return [...people].sort(COMPARE[sort]);
}
