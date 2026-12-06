import { ApiClient } from './client';

export type KeyInsightMark = 'clear' | 'needs_review' | 'removed';

export type KeyInsightPointChange =
  | { state: KeyInsightMark }
  | { reviewer_question: string | null }
  | { fix: 'accept' | 'dismiss' };

/** Editor actions on a proposal's key insights. Each one needs the editor flow on. */
export class AiPeerReviewService {
  private static readonly BASE_PATH = '/api/ai_peer_review';

  static async updatePoint(itemId: number, change: KeyInsightPointChange): Promise<void> {
    await ApiClient.patch(`${this.BASE_PATH}/key-insight-items/${itemId}/`, change);
  }

  static async editFact(reviewId: number, label: string, value: string): Promise<void> {
    await ApiClient.patch(`${this.BASE_PATH}/proposal-review/${reviewId}/facts/`, {
      label,
      value,
    });
  }
}
