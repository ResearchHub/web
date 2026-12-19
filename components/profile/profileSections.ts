import type { AuthorProfileSummary } from '@/types/authorProfileSummary';

/** The kinds of work a profile lists, each with a tab of its own. */
export type ProfileSection = 'proposals' | 'funding' | 'rfps' | 'reviews' | 'comments';

export type ProfileTab = 'overview' | ProfileSection | 'moderation';

/**
 * The order sections take in the tabs and the overview: what someone made,
 * what they gave, then what they wrote about others' work.
 */
const SECTION_ORDER: readonly ProfileSection[] = [
  'proposals',
  'funding',
  'rfps',
  'reviews',
  'comments',
];

/** How many of each kind the summary counts. */
export function sectionCount(summary: AuthorProfileSummary, section: ProfileSection): number {
  switch (section) {
    case 'proposals':
      return summary.proposalsCount;
    case 'funding':
      return summary.fundedCount;
    case 'rfps':
      return summary.rfpsCount;
    case 'reviews':
      return summary.peerReviewsCount;
    case 'comments':
      return summary.commentsCount;
  }
}

/** The sections this person has anything in, in page order. */
export function sectionsOf(summary: AuthorProfileSummary | null): ProfileSection[] {
  if (!summary) return [];
  return SECTION_ORDER.filter((section) => sectionCount(summary, section) > 0);
}

/**
 * The content tabs: Overview, then one per section. Every profile has the same
 * tab bar, a new member's too, so someone with nothing yet gets the Overview
 * alone, which says so.
 */
export function contentTabsOf(sections: readonly ProfileSection[]): ProfileTab[] {
  return ['overview', ...sections];
}

const TABS: readonly ProfileTab[] = [
  'overview',
  'proposals',
  'funding',
  'rfps',
  'reviews',
  'comments',
  'moderation',
];

/** A `?tab=` value as a tab, or null for an unknown one (the old `activity` included). */
export function parseProfileTab(value: string | null): ProfileTab | null {
  return TABS.find((tab) => tab === value) ?? null;
}

/** A count with its noun: `1 project`, `77 projects`. */
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString()} ${count === 1 ? one : many}`;
