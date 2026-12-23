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

export function isKeptOutOfScore(review: {
  score: number | null;
  countsInScore?: boolean;
}): boolean {
  return review.countsInScore === false && (review.score ?? 0) > 0;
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
 * A work's reviews split by whether the foundation has assessed them. Only
 * assessed reviews count toward the score, as in the API's own average; the
 * others are pending.
 */
export function splitReviewsByAssessment(work: Work) {
  const reviews = work.peerReviews ?? [];
  return {
    assessed: reviews.filter((review) => review.isAssessed && !isKeptOutOfScore(review)),
    pending: reviews.filter((review) => !review.isAssessed),
    unscored: reviews.filter((review) => review.isAssessed && isKeptOutOfScore(review)),
  };
}

/** The average of a work's assessed reviews, or undefined while none has a score. */
export function getAssessedReviewScore(work: Work): number | undefined {
  const scored = (work.peerReviews ?? []).filter(countsTowardScore);
  if (scored.length === 0) return undefined;
  return scored.reduce((total, review) => total + review.score, 0) / scored.length;
}

export function isAiScore(work: Work): boolean {
  const aiUserId = process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;
  const scored = (work.peerReviews ?? []).filter(countsTowardScore);
  return (
    !!aiUserId &&
    work.aiPeerReview?.editorFlowEnabled === true &&
    scored.length > 0 &&
    scored.every((review) => String(review.createdBy.id) === aiUserId)
  );
}
