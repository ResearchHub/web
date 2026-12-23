'use client';

import { Star } from 'lucide-react';
import { usePeerReviewReward } from '@/components/Bounty/lib/usePeerReviewReward';
import { ReviewStatusBanner } from '@/components/Bounty/ReviewStatusBanner';
import { CommentFeed } from '@/components/Comment/CommentFeed';
import { Avatar } from '@/components/ui/Avatar';
import {
  aiReviewFirst,
  getAssessedReviewScore,
  splitReviewsByAssessment,
} from '@/components/work/lib/reviewScore';
import { useNewKeyInsights } from '@/hooks/useNewKeyInsights';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { formatReviewScore } from '@/utils/number';
import { useStorageKey } from '@/utils/storageKeys';
import { pluralizeSuffix } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';
import { PendingReviewChip } from './PendingReviewChip';
import { PROPOSAL_REVIEW_EDITOR_ID } from './ProposalDiscussion';

type PeerReview = NonNullable<Work['peerReviews']>[number];

function ReviewerRow({ review, pending }: { review: PeerReview; pending: boolean }) {
  const profile = review.createdBy.authorProfile;
  return (
    <li className="flex items-center gap-2 text-[13.5px] text-gray-700">
      <Avatar src={profile.profileImage} alt={profile.fullName} size={20} authorId={profile.id} />
      <span className={cn('min-w-0 flex-1 truncate', pending && 'text-gray-500')}>
        {profile.fullName}
      </span>
      {pending ? (
        <PendingReviewChip
          countsInScore={review.countsInScore}
          className="bg-gray-200/70 px-2 py-0.5 text-[11.5px] text-gray-600"
        />
      ) : review.score > 0 ? (
        <span className="font-semibold text-gray-900">★ {formatReviewScore(review.score)}</span>
      ) : (
        <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11.5px] font-medium text-green-700">
          Awarded
        </span>
      )}
    </li>
  );
}

/**
 * Where the reviews stand: the score, from the assessed reviews alone, and
 * each reviewer: the assessed first, led by the AI in the new flow. A pending
 * review has no say in the score yet, so it shows no score of its own.
 */
function ReviewSummary({ work }: { work: Work }) {
  const { assessed, pending } = splitReviewsByAssessment(work);
  const score = getAssessedReviewScore(work);
  const showNewKeyInsights = useNewKeyInsights(work.aiPeerReview);
  const listed = [...assessed, ...pending];
  const reviews = showNewKeyInsights ? aiReviewFirst(listed) : listed;

  if (reviews.length === 0) {
    return (
      <p className="rounded-xl bg-gray-50 px-5 py-4 text-[14px] text-gray-600">No reviews yet.</p>
    );
  }

  return (
    <div className="rounded-xl bg-gray-50 px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex shrink-0 items-baseline gap-2 sm:w-[110px] sm:flex-col sm:items-start sm:gap-0">
          {score !== undefined ? (
            <span className="flex items-center gap-1 text-[26px] font-bold leading-none text-gray-900">
              <Star className="h-5 w-5 fill-current" aria-hidden />
              {formatReviewScore(score)}
            </span>
          ) : (
            <span className="text-[15px] font-semibold text-gray-900">No score yet</span>
          )}
          {(!showNewKeyInsights || assessed.length === 0) && (
            <span className="text-[12.5px] text-gray-500 sm:mt-1">
              {assessed.length > 0
                ? `${assessed.length} assessed review${pluralizeSuffix(assessed.length)}`
                : 'None assessed yet'}
            </span>
          )}
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5 sm:border-l sm:border-gray-200 sm:pl-4">
          {reviews.map((review) => (
            <ReviewerRow key={review.id} review={review} pending={!review.isAssessed} />
          ))}
        </ul>
      </div>
      {pending.length > 0 && (
        <p className="mt-3 border-t border-gray-200 pt-3 text-[12.5px] text-gray-500">
          {pending.some((review) => review.countsInScore !== false) &&
            'Only assessed reviews count toward the score. '}
          {pending.length} review
          {pluralizeSuffix(pending.length)} {pending.length === 1 ? 'is' : 'are'} pending
          assessment.
        </p>
      )}
    </div>
  );
}

/** A proposal's Reviews tab: where the reviews stand, then the review editor and the reviews. */
export function ProposalReviewsTab({ work, metadata }: { work: Work; metadata: WorkMetadata }) {
  const storageKey = useStorageKey('rh-comments');
  const reviewReward = usePeerReviewReward(metadata.bounties || []);

  return (
    <div className="min-w-0 pb-8">
      <ReviewSummary work={work} />
      {/* Where Write a review and Review for $150 bring the reader. */}
      <section
        id={PROPOSAL_REVIEW_EDITOR_ID}
        aria-label="Reviews"
        className="mt-2 scroll-mt-[70px]"
      >
        <CommentFeed
          key={`review-feed-${work.id}`}
          unifiedDocumentId={work.unifiedDocumentId || null}
          documentId={work.id}
          contentType={work.contentType}
          commentType="REVIEW"
          workAuthors={work.authors}
          reviewReward={reviewReward}
          belowEditor={<ReviewStatusBanner bounties={metadata.bounties || []} />}
          editorProps={{
            placeholder: 'Write your review...',
            initialRating: 0,
            commentType: 'REVIEW',
            storageKey: `${storageKey}-review-feed-${work.id}`,
          }}
          work={work}
        />
      </section>
    </div>
  );
}
