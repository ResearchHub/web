import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';

/** Mirrors the API's own average. */
export function countsTowardScore(review: {
  score: number | null;
  isAssessed?: boolean;
  countsInScore?: boolean;
}): boolean {
  return review.isAssessed === true && review.countsInScore !== false && (review.score ?? 0) > 0;
}

/**
 * A work's average review score, or undefined while it has none. A registered
 * report averages its own peer reviews; anything else takes the score the API
 * keeps, preferring the metadata's.
 */
export function getWorkReviewScore(work: Work, metadata?: WorkMetadata): number | undefined {
  const score =
    work.postType === 'REGISTERED_REPORT' ? averagePeerReviews(work) : apiScore(work, metadata);
  return score !== undefined && score > 0 ? score : undefined;
}

function averagePeerReviews(work: Work): number | undefined {
  const peerReviews = (work.peerReviews ?? []).filter((r) => r.countsInScore !== false);
  if (peerReviews.length === 0) return undefined;
  return peerReviews.reduce((total, review) => total + review.score, 0) / peerReviews.length;
}

function apiScore(work: Work, metadata?: WorkMetadata): number | undefined {
  const metadataScore = metadata?.metrics?.reviewScore;
  if (metadataScore && metadataScore > 0) return metadataScore;
  return work.metrics?.reviewScore;
}

/**
 * A work's reviews split by whether the foundation has assessed them. Not all
 * assessed ones count toward the score: see `countsTowardScore`.
 */
export function splitReviewsByAssessment(work: Work) {
  const reviews = work.peerReviews ?? [];
  return {
    assessed: reviews.filter((review) => review.isAssessed),
    pending: reviews.filter((review) => !review.isAssessed),
  };
}

/** The same reviews with the AI's own moved to the front. */
export function aiReviewFirst<T extends { createdBy: { id: number } }>(reviews: T[]): T[] {
  const aiUserId = process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;
  const isAi = (review: T) => !!aiUserId && String(review.createdBy.id) === aiUserId;
  return [...reviews.filter(isAi), ...reviews.filter((review) => !isAi(review))];
}

/** The average of a work's assessed reviews, or undefined while none has a score. */
export function getAssessedReviewScore(work: Work): number | undefined {
  const scored = (work.peerReviews ?? []).filter(countsTowardScore);
  if (scored.length === 0) return undefined;
  return scored.reduce((total, review) => total + review.score, 0) / scored.length;
}
