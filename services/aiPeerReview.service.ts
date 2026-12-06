import { ApiClient } from './client';

/** Editors remove a point or restore it; points for people to check are picked in the bounty form. */
export type KeyInsightMark = 'clear' | 'removed';

export type KeyInsightPointChange = { state: KeyInsightMark } | { fix: 'accept' | 'dismiss' };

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
