import { createTransformer, type BaseTransformed } from './transformer';

export type ReviewStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type OverallRating = 'excellent' | 'good' | 'poor';

export type KeyInsightItemType = 'strength' | 'weakness';

/**
 * Where a point stands with the editors and reviewers. Readers who are not
 * editors get an editor's private mark as `clear`; older payloads have no
 * state, so every point reads as `clear`.
 */
export type KeyInsightState =
  | 'clear'
  | 'needs_review'
  | 'in_review'
  | 'confirmed'
  | 'not_confirmed'
  | 'removed';

/** Why a point left the active list: the author's update fixed it, or the AI no longer raises it. */
export type KeyInsightInactiveReason = 'resolved' | 'outdated';

/** A reviewer's answer on a point: Valid / Partly valid / Not valid. */
export type KeyInsightVerdict = 'agree' | 'partly' | 'disagree';

/** One reviewer's answer to a point the review bounty asked about. */
export interface KeyInsightCheck {
  commentId: number | null;
  verdict: KeyInsightVerdict;
  /**
   * One or two sentences the AI wrote from the answer after the award; `null`
   * until written, and for answers on reviews that were not awarded.
   */
  summary: string | null;
  /** Editors only: the reviewer's full note. */
  note: string | null;
  reviewer: { name: string; authorId: number | null; profileImage: string | null } | null;
}

export interface KeyInsightItem {
  id: number;
  order: number;
  itemType: KeyInsightItemType;
  label: string;
  description: string;
  /** The proposal section the point is about, such as "Methods". */
  section: string | null;
  state: KeyInsightState;
  /** Set on points in the Inactive group; `null` for an active point. */
  inactiveReason: KeyInsightInactiveReason | null;
  inactiveAt: string | null;
  reviewerQuestion: string | null;
  bountyId: number | null;
  checks: KeyInsightCheck[];
  decidedAt: string | null;
  /** Editors only: the AI thinks an update fixes this point; the editor accepts or dismisses. */
  fixSuggestedAt: string | null;
  /** Editors only: the AI's reason, with the quote from the proposal. */
  fixNote: string | null;
  /** Editors only: the reviewers' majority; `null` on a tie or without answers. */
  suggestedOutcome: KeyInsightOutcome | null;
  /** Added after a proposal update, because the update introduced it or it is urgent. */
  newInUpdate: boolean;
}

/** How one proposal update changed the concerns: "2 resolved · 1 new · 3 open". */
export interface KeyInsightUpdate {
  at: string;
  resolved: number;
  new: number;
  open: number;
}

export type KeyInsightOutcome = 'confirmed' | 'not_confirmed';

/** A short fact about the proposal, such as "Runs" / "18 months". */
export interface KeyInsightFact {
  label: string;
  value: string;
}

export interface KeyInsightData {
  /** Both summary sentences in one; older payloads have only this. */
  tldr: string;
  /** The summary's first sentence, which stands on its own on a phone; empty on older payloads. */
  summaryFirst: string;
  summarySecond: string;
  items: KeyInsightItem[];
  /**
   * Retired points (sent to the authors and editors) and points an editor
   * removed (sent to editors); empty for everyone else.
   */
  inactiveItems: KeyInsightItem[];
  /** The AI's facts: Runs and Tests. */
  facts: KeyInsightFact[];
  status: ReviewStatus | null;
  createdDate: string | null;
  lastRunAt: string | null;
  /** How the last requested re-run ended: pending until it runs after a save. */
  recheckStatus: KeyInsightRecheckStatus | null;
  recheckedAt: string | null;
  /** The proposal's authors and editors: weaknesses resolved by updates, and still open. */
  weaknessCounts: { resolved: number; open: number } | null;
  /** The proposal's authors and editors: one entry per proposal update, newest first. */
  updates: KeyInsightUpdate[];
}

export type KeyInsightRecheckStatus = 'pending' | 'done' | 'skipped_limit' | 'failed';

/** One of the AI review's four category scores, 1 to 5. */
export interface AiReviewCategoryScore {
  key: string;
  score: number;
  /** The AI's reason, sent for Overall impact. */
  rationale: string | null;
}

type ProposalReviewFields = {
  id: number | null;
  unifiedDocumentId: number | null;
  grantId: number | null;
  status: ReviewStatus;
  overallRating: OverallRating | null;
  /** Empty until the review is completed, and on payloads without `category_scores`. */
  categoryScores: AiReviewCategoryScore[];
  keyInsight: KeyInsightData | null;
  createdDate: string | null;
  /** Whether the editor, reviewer and award flow is on for this proposal. */
  editorFlowEnabled: boolean;
};

export type ProposalReview = ProposalReviewFields & BaseTransformed<any>;

// ── Helpers ─────────────────────────────────────────────────────────────────

function numOrNull(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function strOrNull(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}

function oneOf<T extends string>(v: unknown, options: readonly T[]): T | null {
  return options.includes(v as T) ? (v as T) : null;
}

const itemStates = [
  'clear',
  'needs_review',
  'in_review',
  'confirmed',
  'not_confirmed',
  'removed',
] as const;
const inactiveReasons = ['resolved', 'outdated'] as const;
const verdicts = ['agree', 'partly', 'disagree'] as const;
const reviewStatuses = ['pending', 'processing', 'completed', 'failed'] as const;

function transformReviewer(raw: unknown): KeyInsightCheck['reviewer'] {
  if (raw == null || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const name = str(o.name).trim();
  if (!name) return null;
  return {
    name,
    authorId: numOrNull(o.author_id),
    profileImage: strOrNull(o.profile_image),
  };
}

function transformCheck(raw: unknown): KeyInsightCheck | null {
  if (raw == null || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const verdict = oneOf(o.verdict, verdicts);
  if (!verdict) return null;
  return {
    commentId: numOrNull(o.comment_id),
    verdict,
    summary: strOrNull(o.summary)?.trim() ?? null,
    note: strOrNull(o.note)?.trim() || null,
    reviewer: transformReviewer(o.user),
  };
}

function transformWeaknessCounts(raw: unknown): KeyInsightData['weaknessCounts'] {
  if (raw == null || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const resolved = numOrNull(o.resolved);
  const open = numOrNull(o.open);
  return resolved === null || open === null ? null : { resolved, open };
}

function transformUpdates(raw: unknown): KeyInsightUpdate[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((u) => {
    if (u == null || typeof u !== 'object') return [];
    const o = u as Record<string, unknown>;
    const at = strOrNull(o.at);
    const resolved = numOrNull(o.resolved);
    const added = numOrNull(o.new);
    const open = numOrNull(o.open);
    if (!at || resolved === null || added === null || open === null) return [];
    return [{ at, resolved, new: added, open }];
  });
}

function transformKeyInsightItemRow(raw: Record<string, unknown>): KeyInsightItem | null {
  const itemTypeRaw = raw.item_type;
  if (itemTypeRaw !== 'strength' && itemTypeRaw !== 'weakness') return null;
  const checks = Array.isArray(raw.checks)
    ? raw.checks.map(transformCheck).filter((c): c is KeyInsightCheck => c !== null)
    : [];
  return {
    id: numOrNull(raw.id) ?? 0,
    order: numOrNull(raw.order) ?? 0,
    itemType: itemTypeRaw,
    label: str(raw.label),
    description: str(raw.description),
    section: strOrNull(raw.section),
    state: oneOf(raw.state, itemStates) ?? 'clear',
    inactiveReason: oneOf(raw.inactive_reason, inactiveReasons),
    inactiveAt: strOrNull(raw.inactive_at),
    reviewerQuestion: strOrNull(raw.reviewer_question),
    bountyId: numOrNull(raw.bounty_id),
    checks,
    decidedAt: strOrNull(raw.decided_at),
    fixSuggestedAt: strOrNull(raw.fix_suggested_at),
    fixNote: strOrNull(raw.fix_note),
    suggestedOutcome: oneOf(raw.suggested_outcome, ['confirmed', 'not_confirmed'] as const),
    newInUpdate: raw.new_in_update === true,
  };
}

const byOrder = (a: KeyInsightItem, b: KeyInsightItem) => a.order - b.order || a.id - b.id;

function transformItems(raw: unknown): KeyInsightItem[] {
  if (!Array.isArray(raw)) return [];
  const items: KeyInsightItem[] = [];
  for (const row of raw) {
    if (row && typeof row === 'object') {
      const it = transformKeyInsightItemRow(row as Record<string, unknown>);
      if (it) items.push(it);
    }
  }
  return items.sort(byOrder);
}

function transformFacts(raw: unknown): KeyInsightFact[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((f) => {
    if (f == null || typeof f !== 'object') return [];
    const o = f as Record<string, unknown>;
    const label = str(o.label).trim();
    const value = str(o.value).trim();
    return label && value ? [{ label, value }] : [];
  });
}

export function transformKeyInsight(raw: unknown): KeyInsightData | null {
  if (raw == null || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const items = transformItems(o.items);
  const inactiveItems = transformItems(o.inactive_items);
  const tldr = str(o.tldr).trim();
  const summaryFirst = str(o.summary_first).trim();
  if (items.length === 0 && inactiveItems.length === 0 && !tldr && !summaryFirst) return null;

  return {
    tldr,
    summaryFirst,
    summarySecond: str(o.summary_second).trim(),
    items,
    inactiveItems,
    facts: transformFacts(o.facts),
    status: oneOf(o.status, reviewStatuses),
    createdDate: strOrNull(o.created_date),
    lastRunAt: strOrNull(o.last_run_at),
    recheckStatus: oneOf(o.recheck_status, ['pending', 'done', 'skipped_limit', 'failed'] as const),
    recheckedAt: strOrNull(o.rechecked_at),
    weaknessCounts: transformWeaknessCounts(o.weakness_counts),
    updates: transformUpdates(o.updates),
  };
}

function parseReviewStatus(v: unknown): ReviewStatus {
  return oneOf(v, reviewStatuses) ?? 'pending';
}

function parseOverallRating(v: unknown): OverallRating | null {
  if (v == null || v === '') return null;
  const r = String(v).toLowerCase() as OverallRating;
  return ['excellent', 'good', 'poor'].includes(r) ? r : null;
}

function transformCategoryScores(raw: any): AiReviewCategoryScore[] {
  const scores = raw?.category_scores;
  if (!scores || typeof scores !== 'object') return [];
  const categories = raw?.result_data?.categories ?? {};
  return Object.entries(scores).flatMap(([key, score]) => {
    if (typeof score !== 'number' || score < 1 || score > 5) return [];
    const rationale = categories[key]?.rationale;
    return [
      { key, score, rationale: typeof rationale === 'string' && rationale ? rationale : null },
    ];
  });
}

export const transformProposalReview = createTransformer<any, ProposalReviewFields>((raw) => ({
  id: numOrNull(raw.id),
  unifiedDocumentId: numOrNull(raw.unified_document_id),
  grantId: numOrNull(raw.grant_id),
  status: parseReviewStatus(raw.status),
  overallRating: parseOverallRating(raw.overall_rating),
  categoryScores: transformCategoryScores(raw),
  keyInsight: transformKeyInsight(raw.key_insight),
  createdDate: strOrNull(raw.created_date),
  editorFlowEnabled: raw.editor_flow_enabled === true,
}));
