import { ApiClient } from './client';
import { ApiError } from './types/api';
import type { KeyInsightOutcome } from '@/types/aiPeerReview';

export interface PointOutcome {
  itemId: number;
  outcome: KeyInsightOutcome;
}

/** The API's reason for refusing decisions, if it gave one. */
export function outcomesError(err: unknown): string | null {
  if (!(err instanceof ApiError)) return null;
  for (const key of ['key_insight_outcomes', 'detail']) {
    const value = err.errors?.[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === 'string' && first) return first;
  }
  return null;
}

/** The body the API takes for decisions, in an award or on their own. */
export function outcomesBody(outcomes: PointOutcome[]) {
  return outcomes.map((o) => ({ item_id: o.itemId, outcome: o.outcome }));
}

/** Editors remove a point or restore it; points for people to check are picked in the bounty form. */
export type KeyInsightMark = 'clear' | 'removed';

export type KeyInsightPointChange = { state: KeyInsightMark } | { fix: 'accept' | 'dismiss' };

/** Editor actions on a proposal's key insights. Each one needs the editor flow on. */
export class AiPeerReviewService {
  private static readonly BASE_PATH = '/api/ai_peer_review';

  static async updatePoint(itemId: number, change: KeyInsightPointChange): Promise<void> {
    await ApiClient.patch(`${this.BASE_PATH}/key-insight-items/${itemId}/`, change);
  }

  /** Decides answered points without an award, for example with a tip. */
  static async decidePoints(reviewId: number, outcomes: PointOutcome[]): Promise<void> {
    await ApiClient.post(`${this.BASE_PATH}/proposal-review/${reviewId}/decide/`, {
      key_insight_outcomes: outcomesBody(outcomes),
    });
  }

  static async editFact(reviewId: number, label: string, value: string): Promise<void> {
    await ApiClient.patch(`${this.BASE_PATH}/proposal-review/${reviewId}/facts/`, {
      label,
      value,
    });
  }
}
