import { ApiClient } from './client';
import { transformProposalReview, type ProposalReview } from '@/types/aiPeerReview';

export class AiPeerReviewService {
  private static readonly BASE_PATH = '/api/ai_peer_review';

  /**
   * Runs the AI review of a proposal again, even though it finished; key
   * insights follow once it does. Editors and moderators only. Returns the
   * review, now pending.
   */
  static async rerunProposalReview(
    unifiedDocumentId: number,
    grantId: number | null
  ): Promise<ProposalReview> {
    const response = await ApiClient.post<unknown>(`${this.BASE_PATH}/proposal-review/`, {
      unified_document_id: unifiedDocumentId,
      grant_id: grantId,
      force: true,
    });
    return transformProposalReview(response);
  }
}
