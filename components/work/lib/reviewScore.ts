import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';

/**
 * Whether a review is part of a work's score, as in the API's own average:
 * assessed, with stars, and not kept out of the score (an AI score leaves
 * people's reviews out).
 */
export function countsTowardScore(review: {
  score: number | null;
  isAssessed?: boolean;
  countsInScore?: boolean;
}): boolean {
  return review.isAssessed === true && review.countsInScore !== false && (review.score ?? 0) > 0;
}

/** A review with stars that has no part in the score, assessed or not. */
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
 * others are pending. Reviews kept out of the score come apart from both.
 */
export function splitReviewsByAssessment(work: Work) {
  const all = work.peerReviews ?? [];
  const reviews = all.filter((review) => !isKeptOutOfScore(review));
  return {
    assessed: reviews.filter((review) => review.isAssessed),
    pending: reviews.filter((review) => !review.isAssessed),
    unscored: all.filter(isKeptOutOfScore),
  };
}

/** The average of a work's assessed reviews, or undefined while none has a score. */
export function getAssessedReviewScore(work: Work): number | undefined {
  const scored = (work.peerReviews ?? []).filter(countsTowardScore);
  if (scored.length === 0) return undefined;
  return scored.reduce((total, review) => total + review.score, 0) / scored.length;
}

/** Whether a work's score is the AI's alone: nobody else's review counts toward it. */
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
