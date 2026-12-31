import type { PoolQuestion } from '@/types/topicPool';
import { formatUsd } from '@/components/RfpLanding/liveRfp';

export { formatUsd };

/** "Jan 31", from the date the round closes on. */
export const formatDay = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

export const questionHref = (question: Pick<PoolQuestion, 'slug'>) =>
  `/pools/questions/${question.slug}`;
export const proposalHref = (question: Pick<PoolQuestion, 'slug'>, proposal: { id: number }) =>
  `${questionHref(question)}/proposals/${proposal.id}`;
export const poolHref = (slug: string) => `/pools/${slug}`;
/** The pool's page, at the panel for giving to the whole topic. */
export const giveHref = (slug: string) => `${poolHref(slug)}#give`;

/** What a study would get: the pledges and what the pool adds. */
export const potOf = (question: PoolQuestion) => question.pledgedUsd + question.matchUsd;

/**
 * How much more the pool would add if the viewer put in `usd` now. Uses the
 * same sum the server does (quadratic funding), so it is right until someone
 * else backs a question in the round. It can be a little low when another
 * question is at its cap, whose spare money the others share.
 */
export function matchGain(question: PoolQuestion, usd: number): number {
  if (question.status !== 'IN_ROUND') return 0;
  const { rootSum, countedUsd, othersWeight, personCapUsd, maxUsd } = question.matchBasis;
  const mine = question.viewer.pledgedUsd;
  // One person counts once and up to a cap, so a second amount raises their first.
  const before = Math.min(mine, personCapUsd);
  const after = Math.min(mine + usd, personCapUsd);
  const roots = rootSum - Math.sqrt(before) + Math.sqrt(after);
  const weight = roots ** 2 - (countedUsd - before + after);
  if (weight <= 0) return 0;
  const match = Math.min(maxUsd, (question.pool.roundUsd * weight) / (othersWeight + weight));
  return Math.max(0, match - question.matchUsd);
}

export const backersLeft = ({ backers }: PoolQuestion) =>
  Math.max(0, backers.needed - backers.count);

export const isGathering = ({ status }: PoolQuestion) =>
  status === 'GATHERING' || status === 'IN_REVIEW' || status === 'NEEDS_REWORDING';

/** Where a question is before it joins a round, in a few words. */
export function gatheringLabel({ status, backers, awaitingApproval }: PoolQuestion): string {
  if (awaitingApproval) return 'Waiting for approval';
  if (status === 'IN_REVIEW') return 'With a reviewer';
  if (status === 'NEEDS_REWORDING') return 'Needs a new wording';
  return `${backers.count} of ${backers.needed} backers`;
}

/** Its round has closed and its money is set. */
export const isSettled = ({ status }: PoolQuestion) =>
  status === 'PAID' || status === 'STUDYING' || status === 'ANSWERED';

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;
