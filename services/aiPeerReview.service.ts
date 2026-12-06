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

  /** "All clear": marked points go back to clear and the editor's check is finished. */
  static async finish(reviewId: number): Promise<void> {
    await ApiClient.post(`${this.BASE_PATH}/proposal-review/${reviewId}/finish/`);
  }

  static async reopen(reviewId: number): Promise<void> {
    await ApiClient.post(`${this.BASE_PATH}/proposal-review/${reviewId}/reopen/`);
  }

  static async editFact(reviewId: number, label: string, value: string): Promise<void> {
    await ApiClient.patch(`${this.BASE_PATH}/proposal-review/${reviewId}/facts/`, {
      label,
      value,
    });
  }

  /** Runs the AI review again although it finished; key insights follow. */
  static async rerun(unifiedDocumentId: number, grantId: number | null): Promise<void> {
    await ApiClient.post(`${this.BASE_PATH}/proposal-review/`, {
      unified_document_id: unifiedDocumentId,
      grant_id: grantId,
      force: true,
    });
  }
}
