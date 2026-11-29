import type { KeyInsightCheck, KeyInsightItem, ProposalReview } from '@/types/aiPeerReview';
import { formatDate } from '@/utils/date';

/**
 * Where the insights stand as a whole:
 * - `plain`: nothing has gone to reviewers (today's API, or all clear).
 * - `review`: some are with reviewers through a review bounty.
 * - `final`: reviewers have answered, and nothing is with them now.
 */
export type KeyInsightsStage = 'plain' | 'review' | 'final';

/** Reviews a review bounty accepts: the top two per proposal. */
export const REVIEWS_PER_BOUNTY = 2;

export interface KeyInsightsView {
  tldr: string;
  /**
   * Shown to readers, in order: the scientific points but removed and not
   * confirmed. A point with reviewers leaves its group for `inReview` until it
   * is decided.
   */
  strengths: KeyInsightItem[];
  weaknesses: KeyInsightItem[];
  inReview: KeyInsightItem[];
  /** The administrative points, for the "Approvals and admin" checklist. */
  admin: KeyInsightItem[];
  /** Reviewers did not confirm these; they sit behind "Show". */
  notConfirmed: KeyInsightItem[];
  stage: KeyInsightsStage;
  inReviewCount: number;
  confirmedCount: number;
  addedCount: number;
  /** Distinct reviews answering the insights now in review. */
  reviewsIn: number;
  /** Distinct people whose answers decided the insights. */
  reviewerCount: number;
  /** The review bounty the open insights belong to, if any. */
  bountyId: number | null;
}

const byOrder = (a: KeyInsightItem, b: KeyInsightItem) => a.order - b.order || a.id - b.id;

function distinct<T>(values: (T | null)[]): number {
  return new Set(values.filter((v): v is T => v !== null)).size;
}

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
  const scientific = shown.filter((i) => i.kind === 'scientific' && i.state !== 'in_review');

  const stage: KeyInsightsStage =
    inReview.length > 0 ? 'review' : decided.length > 0 || added.length > 0 ? 'final' : 'plain';

  return {
    tldr,
    strengths: scientific.filter((i) => i.itemType === 'strength'),
    weaknesses: scientific.filter((i) => i.itemType === 'weakness'),
    inReview,
    admin: shown.filter((i) => i.kind === 'administrative' && i.state !== 'in_review'),
    notConfirmed,
    stage,
    inReviewCount: inReview.length,
    confirmedCount: shown.filter((i) => i.state === 'confirmed' && i.source === 'ai').length,
    addedCount: added.length,
    reviewsIn: distinct(inReview.flatMap((i) => i.checks.map((c) => c.commentId))),
    reviewerCount: distinct(
      [...decided.flatMap((i) => i.checks), ...added.flatMap((i) => i.checks)].map((c) => c.userId)
    ),
    bountyId: inReview.find((i) => i.bountyId !== null)?.bountyId ?? null,
  };
}

/** Every point a reader sees, for "Show all N". */
export function shownCount(view: KeyInsightsView): number {
  return view.strengths.length + view.weaknesses.length + view.inReview.length + view.admin.length;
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

/** The note beside the counts, under the bar; `null` when nothing has gone to reviewers. */
export function stageNote(view: KeyInsightsView): string | null {
  if (view.stage === 'review') return `${view.inReviewCount} in review`;
  if (view.stage === 'final') return reviewedByText(view);
  return null;
}

export function reviewedByText(view: KeyInsightsView): string {
  return view.reviewerCount > 0
    ? `Reviewed by ${plural(view.reviewerCount, 'person', 'people')}`
    : 'Checked by reviewers';
}

/** "2 confirmed · 1 not confirmed · 1 added", leaving out what is zero. */
export function outcomeText(view: KeyInsightsView): string {
  return [
    view.confirmedCount > 0 && `${view.confirmedCount} confirmed`,
    view.notConfirmed.length > 0 && `${view.notConfirmed.length} not confirmed`,
    view.addedCount > 0 && `${view.addedCount} added`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** What a reviewer said about a confirmed insight: the first answer with a note. */
export function quotedCheck(item: KeyInsightItem): KeyInsightCheck | null {
  if (item.state !== 'confirmed') return null;
  return (
    item.checks.find((c) => c.verdict !== 'disagree' && c.note.trim() !== '') ??
    item.checks.find((c) => c.note.trim() !== '') ??
    null
  );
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
