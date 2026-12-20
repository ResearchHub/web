import type {
  KeyInsightCheck,
  KeyInsightItem,
  KeyInsightOutcome,
  KeyInsightUpdate,
  ProposalReview,
} from '@/types/aiPeerReview';
import { formatDate } from '@/utils/date';

/**
 * Where the points stand as a whole:
 * - `plain`: nothing has gone to reviewers.
 * - `review`: some are with reviewers through a review bounty.
 * - `final`: reviewers have answered, and nothing is with them now.
 */
export type KeyInsightsStage = 'plain' | 'review' | 'final';

export interface KeyInsightsView {
  /** The summary's first sentence, which stands alone on a phone, and the rest. */
  summaryFirst: string;
  summarySecond: string;
  /** Points a reader sees. A point with reviewers leaves its group for `inReview` until decided. */
  strengths: KeyInsightItem[];
  weaknesses: KeyInsightItem[];
  inReview: KeyInsightItem[];
  /** Reviewers did not confirm these; they sit behind "Show". */
  notConfirmed: KeyInsightItem[];
  /** Retired and removed points, for the authors and editors; empty for everyone else. */
  inactive: KeyInsightItem[];
  stage: KeyInsightsStage;
  /** The review bounty the points in review belong to, if any. */
  bountyId: number | null;
  /** A run is going: the last completed insights stay, marked "Updating". */
  isUpdating: boolean;
  /** The authors and editors: how the last proposal update changed the concerns. */
  lastUpdate: KeyInsightUpdate | null;
}

const RUNNING = ['pending', 'processing'];

/**
 * The summary's first sentence, and the rest, for payloads that only have
 * `tldr`. A sentence ends at ".", "!" or "?" followed by a space and a
 * capital or digit.
 */
export function splitTldr(tldr: string): [string, string] {
  const text = tldr.trim();
  const match = /[.!?](?=\s+["“(]?[A-Z0-9])/.exec(text);
  if (!match) return [text, ''];
  const end = match.index + 1;
  return [text.slice(0, end), text.slice(end).trim()];
}

/**
 * The points a reader sees, and where they stand; `null` when there are no
 * insights yet. While a re-run is going the last completed insights stay.
 */
export function buildKeyInsightsView(
  review: ProposalReview | null | undefined
): KeyInsightsView | null {
  const keyInsight = review?.keyInsight;
  if (!review || !keyInsight) return null;

  const [first, second] = keyInsight.summaryFirst
    ? [keyInsight.summaryFirst, keyInsight.summarySecond]
    : splitTldr(keyInsight.tldr);

  const shown = keyInsight.items.filter(
    (i) => i.state !== 'removed' && i.state !== 'not_confirmed'
  );
  // Strengths first, so the bar runs solid teal, striped teal, striped amber, solid amber.
  const inReview = shown
    .filter((i) => i.state === 'in_review')
    .sort((a, b) => Number(a.itemType !== 'strength') - Number(b.itemType !== 'strength'));
  const settled = shown.filter((i) => i.state !== 'in_review');
  const notConfirmed = keyInsight.items.filter((i) => i.state === 'not_confirmed');
  const decided = keyInsight.items.some(
    (i) => i.state === 'confirmed' || i.state === 'not_confirmed'
  );

  return {
    summaryFirst: first,
    summarySecond: second,
    strengths: settled.filter((i) => i.itemType === 'strength'),
    weaknesses: settled.filter((i) => i.itemType === 'weakness'),
    inReview,
    notConfirmed,
    inactive: keyInsight.inactiveItems,
    stage: inReview.length > 0 ? 'review' : decided ? 'final' : 'plain',
    bountyId: inReview.find((i) => i.bountyId !== null)?.bountyId ?? null,
    isUpdating:
      RUNNING.includes(review.status) ||
      (keyInsight.status !== null && RUNNING.includes(keyInsight.status)),
    lastUpdate: keyInsight.updates[0] ?? null,
  };
}

/** Every point a reader sees, for "Show all N". */
export function shownCount(view: KeyInsightsView): number {
  return view.strengths.length + view.weaknesses.length + view.inReview.length;
}

/** "Last update: 2 resolved · 1 new · 3 open", leaving out what is zero but the open count. */
export function updateLine(update: KeyInsightUpdate): string {
  const parts = [
    update.resolved > 0 ? `${update.resolved} resolved` : null,
    update.new > 0 ? `${update.new} new` : null,
    `${update.open} open`,
  ].filter(Boolean);
  return `Last update: ${parts.join(' · ')}`;
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export const VERDICT_LABELS = {
  agree: 'Valid',
  partly: 'Partly valid',
  disagree: 'Not valid',
} as const;

/** "2 valid, 1 not valid": every reviewer's verdict on a decided point. */
export function verdictCounts(checks: KeyInsightCheck[]): string {
  const order = ['agree', 'partly', 'disagree'] as const;
  return order
    .map((verdict) => {
      const count = checks.filter((c) => c.verdict === verdict).length;
      return count > 0 ? `${count} ${VERDICT_LABELS[verdict].toLowerCase()}` : null;
    })
    .filter(Boolean)
    .join(', ');
}

/** The answers under a decided point; none while the point is open. */
export function decidedChecks(item: KeyInsightItem): KeyInsightCheck[] {
  if (item.state !== 'confirmed' && item.state !== 'not_confirmed') return [];
  return item.checks;
}

/** Why a point is in the Inactive group, for its row; none for a point an editor removed. */
export function inactiveNote(item: KeyInsightItem): string | null {
  if (item.state === 'removed') return null;
  if (item.inactiveReason === 'resolved') {
    return item.inactiveAt
      ? `Resolved in the ${formatDate(item.inactiveAt, 'MMM D')} update`
      : 'Resolved in an update';
  }
  return 'No longer raised';
}

/** "Nov 12", with "· updated Nov 19" once the insights changed on a later day. */
export function keyInsightsStamp(review: ProposalReview): string {
  const written = review.keyInsight?.createdDate ?? review.createdDate;
  const updated = review.keyInsight?.lastRunAt;
  const parts: string[] = [];
  if (written) parts.push(formatDate(written, 'MMM D'));
  if (
    updated &&
    (!written || formatDate(updated, 'YYYY-MM-DD') > formatDate(written, 'YYYY-MM-DD'))
  ) {
    parts.push(`updated ${formatDate(updated, 'MMM D')}`);
  }
  return parts.join(' · ');
}

/**
 * The points a new review bounty can ask reviewers to check, with the editor
 * flow on: every active strength and weakness, with its question. None while
 * points are already in review, since a proposal has one review bounty.
 */
export function reviewBountyPoints(
  review: ProposalReview | null | undefined
): { id: number; label: string; question: string | null; kind: KeyInsightItem['itemType'] }[] {
  const items = review?.editorFlowEnabled ? (review.keyInsight?.items ?? []) : [];
  if (items.some((i) => i.state === 'in_review')) return [];
  return items
    .filter((i) => i.state === 'clear' || i.state === 'needs_review')
    .map((i) => ({
      id: i.id,
      label: i.label.trim() || i.description,
      question: i.reviewerQuestion,
      kind: i.itemType,
    }));
}

/**
 * The points the open review bounty asks reviewers about, in the order the
 */
export function requestedReviewPoints(review: ProposalReview | null | undefined): {
  id: number;
  label: string;
  question: string | null;
  description: string;
  kind: KeyInsightItem['itemType'];
}[] {
  if (!review?.editorFlowEnabled) return [];
  return (review.keyInsight?.items ?? [])
    .filter((i) => i.state === 'in_review')
    .sort((a, b) => a.order - b.order || a.id - b.id)
    .map((i) => ({
      id: i.id,
      label: i.label.trim() || i.description,
      question: i.reviewerQuestion,
      description: i.description,
      kind: i.itemType,
    }));
}

/**
 * The points an award on this bounty decides: those in review on it, with the
 * editor flow on. Each answered point needs an outcome; one nobody answered
 * may be left, and goes back to needs review.
 */
export function awardDecisionPoints(
  review: ProposalReview | null | undefined,
  bountyId: number | null | undefined
): KeyInsightItem[] {
  if (!review?.editorFlowEnabled || bountyId == null) return [];
  return (review.keyInsight?.items ?? [])
    .filter((i) => i.state === 'in_review' && i.bountyId === bountyId)
    .sort((a, b) => a.order - b.order || a.id - b.id);
}

/** Comment ids of the reviews that answered only other bounties' points. */
export function reviewsOfOtherBounties(
  review: ProposalReview | null | undefined,
  bountyId: number | null | undefined
): Set<number> {
  const mine = new Set<number>();
  const others = new Set<number>();
  if (!review?.editorFlowEnabled || bountyId == null) return others;
  const items = [...(review.keyInsight?.items ?? []), ...(review.keyInsight?.inactiveItems ?? [])];
  for (const item of items) {
    if (item.bountyId == null) continue;
    for (const check of item.checks) {
      if (check.commentId == null) continue;
      (item.bountyId === bountyId ? mine : others).add(check.commentId);
    }
  }
  mine.forEach((id) => others.delete(id));
  return others;
}

/**
 * Points with only the paid reviews' answers. `suggestedOutcome` is their
 * majority, as on the backend: "partly" counts as valid, a tie gives null.
 */
export function pointsForPaidReviews(
  points: KeyInsightItem[],
  paidCommentIds: Set<number>
): KeyInsightItem[] {
  return points.map((point) => {
    const checks = point.checks.filter(
      (c) => c.commentId != null && paidCommentIds.has(c.commentId)
    );
    const notValid = checks.filter((c) => c.verdict === 'disagree').length;
    const valid = checks.length - notValid;
    const suggestedOutcome: KeyInsightOutcome | null =
      valid > notValid ? 'confirmed' : notValid > valid ? 'not_confirmed' : null;
    return { ...point, checks, suggestedOutcome };
  });
}

/**
 * The points a tip on this review can decide: those still open (in review, or
 * back to needs review after the bounty closed) that this review answered, and
 * the rest of the bounty's points in review that it skipped. Empty when the
 * review answered none.
 */
export function tipDecisionPoints(
  review: ProposalReview | null | undefined,
  commentId: number
): KeyInsightItem[] {
  if (!review?.editorFlowEnabled) return [];
  const open = (review.keyInsight?.items ?? []).filter(
    (i) => i.state === 'in_review' || i.state === 'needs_review'
  );
  const answered = open.filter((i) => i.checks.some((c) => c.commentId === commentId));
  const bounties = new Set(answered.map((i) => i.bountyId).filter((id) => id != null));
  return open
    .filter(
      (i) =>
        answered.includes(i) ||
        (i.state === 'in_review' && i.bountyId != null && bounties.has(i.bountyId))
    )
    .sort((a, b) => a.order - b.order || a.id - b.id);
}

/**
 * The pre-set decisions on a tip: this review's verdict on each point it
 * answered ("partly" counts as valid). A skipped point starts empty.
 */
export function reviewOutcomes(
  points: KeyInsightItem[],
  commentId: number
): Record<number, KeyInsightOutcome> {
  return Object.fromEntries(
    points.flatMap((p) => {
      const check = p.checks.find((c) => c.commentId === commentId);
      if (!check) return [];
      return [[p.id, check.verdict === 'disagree' ? 'not_confirmed' : 'confirmed']];
    })
  );
}

/** The pre-set decisions: the reviewers' majority, nothing on a tie. */
export function suggestedOutcomes(
  points: KeyInsightItem[]
): Record<number, NonNullable<KeyInsightItem['suggestedOutcome']>> {
  return Object.fromEntries(
    points.flatMap((p) => (p.suggestedOutcome ? [[p.id, p.suggestedOutcome]] : []))
  );
}
