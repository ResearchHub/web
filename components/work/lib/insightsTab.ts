import type { ProposalReview } from '@/types/aiPeerReview';

/**
 * Whether a proposal has the AI insights tab: once the AI has written them.
 * With the editor flow on, it stays up while the AI checks the proposal again.
 */
export function hasInsightsTab(review: ProposalReview | null | undefined): boolean {
  return !!review?.keyInsight && (review.editorFlowEnabled || review.status === 'completed');
}
