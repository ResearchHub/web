import { createTransformer, type BaseTransformed } from './transformer';

export type ReviewStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type OverallRating = 'excellent' | 'good' | 'poor';

export type KeyInsightItemType = 'strength' | 'weakness';

/**
 * Where an insight stands with the editors and reviewers. Today's API has no
 * state, so every item reads as `clear`.
 */
export type KeyInsightState =
  | 'clear'
  | 'needs_review'
  | 'in_review'
  | 'confirmed'
  | 'not_confirmed'
  | 'removed';

/** Whether the AI wrote the insight, or it came from a human review. */
export type KeyInsightSource = 'ai' | 'review';

export type KeyInsightVerdict = 'agree' | 'partly' | 'disagree';

export type KeyInsightSuggestedOutcome = 'confirmed' | 'not_confirmed' | 'split';

/** One reviewer's answer to an insight the bounty asked about. */
export interface KeyInsightCheck {
  commentId: number | null;
  userId: number | null;
  verdict: KeyInsightVerdict;
  note: string;
  /**
   * One or two sentences the AI wrote from the answer after the award; `null`
   * until written, and for answers on reviews that were not awarded.
   */
  summary: string | null;
  /** The reviewer, when the API sends them; without it the note has no name. */
  reviewer: { name: string; profileImage: string | null } | null;
}

export interface KeyInsightItem {
  id: number;
  order: number;
  itemType: KeyInsightItemType;
  label: string;
  description: string;
  /** The proposal section the insight is about, such as "Methods". */
  section: string | null;
  state: KeyInsightState;
  source: KeyInsightSource;
  sourceCommentId: number | null;
  reviewerQuestion: string | null;
  bountyId: number | null;
  checks: KeyInsightCheck[];
  suggestedOutcome: KeyInsightSuggestedOutcome | null;
  decidedAt: string | null;
}

/** A short fact about the proposal, such as "Asks" / "$18,000". */
export interface KeyInsightFact {
  label: string;
  value: string;
}

export interface KeyInsightData {
  tldr: string;
  items: KeyInsightItem[];
  facts: KeyInsightFact[];
  createdDate: string | null;
  updatedDate: string | null;
}

/** The AI review's score in one of its four categories. */
export interface AiReviewCategoryScore {
  /** `overall_impact`, `importance_significance_innovation`, … */
  key: string;
  /** 1 to 5. */
  score: number;
  /** Rubric items the category was scored on. */
  itemCount: number;
  /** Why the AI gave the score; the prompt keeps Overall impact's to two sentences. */
  rationale: string | null;
}

type ProposalReviewFields = {
  /** The proposal and RFP the review belongs to; a re-run names both. */
  unifiedDocumentId: number | null;
  grantId: number | null;
  status: ReviewStatus;
  overallRating: OverallRating | null;
  keyInsight: KeyInsightData | null;
  createdDate: string | null;
  /**
   * Whether an editor has finished with the AI review, so it counts. `null`
   * when the API does not send it (before the backend change).
   */
  isAssessed: boolean | null;
  templateKey: string | null;
  templateLabel: string | null;
  /** In the order the API lists them; empty when the payload has no `result_data`. */
  categoryScores: AiReviewCategoryScore[];
  /**
   * When the proposal was saved with new text after the last run, and the AI
   * did not re-run because an editor had started. `null` otherwise, and before
   * the backend sends it.
   */
  proposalEditedSince: string | null;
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
const verdicts = ['agree', 'partly', 'disagree'] as const;
const outcomes = ['confirmed', 'not_confirmed', 'split'] as const;

function transformReviewer(raw: unknown): KeyInsightCheck['reviewer'] {
  if (raw == null || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const name = str(o.full_name).trim() || [str(o.first_name), str(o.last_name)].join(' ').trim();
  if (!name) return null;
  return { name, profileImage: strOrNull(o.profile_image) };
}

function transformCheck(raw: unknown): KeyInsightCheck | null {
  if (raw == null || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const verdict = oneOf(o.verdict, verdicts);
  if (!verdict) return null;
  return {
    commentId: numOrNull(o.comment_id),
    userId: numOrNull(o.user_id),
    verdict,
    note: str(o.note),
    summary: strOrNull(o.summary)?.trim() ?? null,
    reviewer: transformReviewer(o.user ?? o.reviewer),
  };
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
    source: raw.source === 'review' ? 'review' : 'ai',
    sourceCommentId: numOrNull(raw.source_comment_id),
    reviewerQuestion: strOrNull(raw.reviewer_question),
    bountyId: numOrNull(raw.bounty_id),
    checks,
    suggestedOutcome: oneOf(raw.suggested_outcome, outcomes),
    decidedAt: strOrNull(raw.decided_at),
  };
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
  const itemsRaw = Array.isArray(o.items) ? o.items : [];
  const items: KeyInsightItem[] = [];
  for (const row of itemsRaw) {
    if (row && typeof row === 'object') {
      const it = transformKeyInsightItemRow(row as Record<string, unknown>);
      if (it) items.push(it);
    }
  }
  items.sort((a, b) => a.order - b.order || a.id - b.id);
  const tldr = str(o.tldr);
  if (items.length === 0 && !tldr) return null;

  return {
    tldr,
    items,
    facts: transformFacts(o.facts),
    createdDate: strOrNull(o.created_date),
    updatedDate: strOrNull(o.updated_date),
  };
}

function transformCategoryScores(resultData: unknown): AiReviewCategoryScore[] {
  if (resultData == null || typeof resultData !== 'object') return [];
  const categories = (resultData as Record<string, unknown>).categories;
  if (categories == null || typeof categories !== 'object') return [];
  return Object.entries(categories as Record<string, unknown>).flatMap(([key, value]) => {
    if (value == null || typeof value !== 'object') return [];
    const o = value as Record<string, unknown>;
    const score = numOrNull(o.score);
    if (score === null || score < 1 || score > 5) return [];
    const items = o.items != null && typeof o.items === 'object' ? Object.keys(o.items).length : 0;
    return [{ key, score, itemCount: items, rationale: strOrNull(o.rationale)?.trim() ?? null }];
  });
}

const reviewStatuses: ReviewStatus[] = ['pending', 'processing', 'completed', 'failed'];

function parseReviewStatus(v: unknown): ReviewStatus {
  return reviewStatuses.includes(v as ReviewStatus) ? (v as ReviewStatus) : 'pending';
}

function parseOverallRating(v: unknown): OverallRating | null {
  if (v == null || v === '') return null;
  const r = String(v).toLowerCase() as OverallRating;
  return ['excellent', 'good', 'poor'].includes(r) ? r : null;
}

export const transformProposalReview = createTransformer<any, ProposalReviewFields>((raw) => ({
  unifiedDocumentId: numOrNull(raw.unified_document_id),
  grantId: numOrNull(raw.grant_id),
  status: parseReviewStatus(raw.status),
  overallRating: parseOverallRating(raw.overall_rating),
  keyInsight: transformKeyInsight(raw.key_insight),
  createdDate: strOrNull(raw.created_date),
  isAssessed: typeof raw.is_assessed === 'boolean' ? raw.is_assessed : null,
  templateKey: strOrNull(raw.template_key),
  templateLabel: strOrNull(raw.template_label),
  categoryScores: transformCategoryScores(raw.result_data),
  proposalEditedSince: strOrNull(raw.proposal_edited_since),
}));
