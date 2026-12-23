import type { ProposalReview } from '@/types/aiPeerReview';

export function hasInsightsTab(review: ProposalReview | null | undefined): boolean {
  return !!review?.keyInsight && (review.editorFlowEnabled || review.status === 'completed');
}
