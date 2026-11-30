/** What the page says when a free account meets one of its limits. */

import {
  RECRUITING_FREE_FOLLOWUPS,
  RECRUITING_FREE_SEARCHES,
  type RecruitingPlan,
  type RecruitingSendBlock,
} from '@/types/recruiting';

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** A small count in words ("two"), larger ones in digits. */
export const countWord = (count: number): string => WORDS[count] ?? String(count);

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** Why the chat's composer is locked, for the notice that takes its place. Null is a reason this client does not know. */
export function sendBlockText(
  reason: RecruitingSendBlock | null,
  plan: RecruitingPlan | null
): string {
  switch (reason) {
    case 'followup_limit': {
      const count = plan?.freeFollowups ?? RECRUITING_FREE_FOLLOWUPS;
      return `This free search has used its ${countWord(count)} ${plural(count, 'follow-up', 'follow-ups')}. The pass lets you keep refining it.`;
    }
    case 'pass_ended':
      return 'Your pass has ended. This list stays yours to view and export, and the pass lets you keep working on it.';
    case 'search_limit':
      return noSearchesLeftText(plan);
    default:
      return 'You can’t send messages in this search now.';
  }
}

export function noSearchesLeftText(plan: RecruitingPlan | null): string {
  const count = plan?.freeSearches ?? RECRUITING_FREE_SEARCHES;
  return `You’ve used your ${countWord(count)} free ${plural(count, 'search', 'searches')}. The pass lets you start more.`;
}

/** "You have one free search left." */
export function freeSearchesLeftText(left: number): string {
  return `You have ${countWord(left)} free ${plural(left, 'search', 'searches')} left.`;
}

/** "Two follow-ups left in this free search." */
export function followupsLeftText(left: number): string {
  const word = countWord(left);
  return `${word.charAt(0).toUpperCase()}${word.slice(1)} ${plural(left, 'follow-up', 'follow-ups')} left in this free search.`;
}

export const MORE_PEOPLE_TEXT = 'More people fit this search. The pass shows the full list.';
