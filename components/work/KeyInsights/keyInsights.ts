import type { KeyInsightCheck, KeyInsightItem, ProposalReview } from '@/types/aiPeerReview';
import { formatDate } from '@/utils/date';

/**
 * Where the insights stand as a whole:
 * - `plain`: nothing has gone to reviewers (today's API, or all clear).
 * - `review`: some are with reviewers through a review bounty.
 * - `final`: reviewers have answered, and nothing is with them now.
 */
export type KeyInsightsStage = 'plain' | 'review' | 'final';

export interface KeyInsightsView {
  tldr: string;
  /**
   * Shown to readers, in order: every point but removed and not confirmed. A
   * point with reviewers leaves its group for `inReview` until it is decided.
   */
  strengths: KeyInsightItem[];
  weaknesses: KeyInsightItem[];
  inReview: KeyInsightItem[];
  /** Reviewers did not confirm these; they sit behind "Show". */
  notConfirmed: KeyInsightItem[];
  stage: KeyInsightsStage;
  inReviewCount: number;
  /** The review bounty the open insights belong to, if any. */
  bountyId: number | null;
}

const byOrder = (a: KeyInsightItem, b: KeyInsightItem) => a.order - b.order || a.id - b.id;

/** The insights a reader sees, and where they stand; `null` when there are none to show. */
export function buildKeyInsightsView(
  review: ProposalReview | null | undefined
): KeyInsightsView | null {
  if (review?.status !== 'completed' || !review.keyInsight) return null;
  const { tldr, items } = review.keyInsight;
  const sorted = [...items].sort(byOrder);
  const shown = sorted.filter((i) => i.state !== 'removed' && i.state !== 'not_confirmed');
  const notConfirmed = sorted.filter((i) => i.state === 'not_confirmed');
  const inReview = shown.filter((i) => i.state === 'in_review');
  const decided = sorted.filter((i) => i.state === 'confirmed' || i.state === 'not_confirmed');
  const added = shown.filter((i) => i.source === 'review');
  const settled = shown.filter((i) => i.state !== 'in_review');

  const stage: KeyInsightsStage =
    inReview.length > 0 ? 'review' : decided.length > 0 || added.length > 0 ? 'final' : 'plain';

  return {
    tldr,
    strengths: settled.filter((i) => i.itemType === 'strength'),
    weaknesses: settled.filter((i) => i.itemType === 'weakness'),
    inReview,
    notConfirmed,
    stage,
    inReviewCount: inReview.length,
    bountyId: inReview.find((i) => i.bountyId !== null)?.bountyId ?? null,
  };
}

/** Every point a reader sees, for "Show all N". */
export function shownCount(view: KeyInsightsView): number {
  return view.strengths.length + view.weaknesses.length + view.inReview.length;
}

/**
 * The summary's first sentence, and the rest: phones show only the first.
 * A sentence ends at ".", "!" or "?" followed by a space and a capital or digit.
 */
export function splitTldr(tldr: string): [string, string] {
  const text = tldr.trim();
  const match = /[.!?](?=\s+["“(]?[A-Z0-9])/.exec(text);
  if (!match) return [text, ''];
  const end = match.index + 1;
  return [text.slice(0, end), text.slice(end).trim()];
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The note beside the counts, under the bar: only while points are with reviewers. */
export function stageNote(view: KeyInsightsView): string | null {
  return view.stage === 'review' ? `${view.inReviewCount} in review` : null;
}

/**
 * The reviewers' answers under a decided point, as the AI summarised them: the
 * checks that have a summary, oldest first. Empty while the point is open, and
 * when no summary has been written; the full answer stays in the review.
 */
export function summarisedChecks(item: KeyInsightItem): KeyInsightCheck[] {
  if (item.state !== 'confirmed' && item.state !== 'not_confirmed') return [];
  return item.checks.filter((c) => c.summary !== null);
}

/** "Written by AI · Nov 12", with "· updated Nov 19" once the insights changed on a later day. */
export function keyInsightsStamp(review: ProposalReview): string {
  const written = review.keyInsight?.createdDate ?? review.createdDate;
  const updated = review.keyInsight?.updatedDate;
  const parts = ['Written by AI'];
  if (written) parts.push(formatDate(written, 'MMM D'));
  if (
    updated &&
    (!written || formatDate(updated, 'YYYY-MM-DD') > formatDate(written, 'YYYY-MM-DD'))
  ) {
    parts.push(`updated ${formatDate(updated, 'MMM D')}`);
  }
  return parts.join(' · ');
}
