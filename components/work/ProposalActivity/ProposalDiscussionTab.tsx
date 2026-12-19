'use client';

import { Star } from 'lucide-react';
import { ReviewStatusBanner } from '@/components/Bounty/ReviewStatusBanner';
import { usePeerReviewReward } from '@/components/Bounty/lib/usePeerReviewReward';
import { CommentFeed } from '@/components/Comment/CommentFeed';
import { Avatar } from '@/components/ui/Avatar';
import { getWorkReviewScore } from '@/components/work/lib/reviewScore';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { formatReviewScore } from '@/utils/number';
import { useStorageKey } from '@/utils/storageKeys';
import { pluralizeSuffix } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';
import {
  DISCUSSION_COMMENTS_ID,
  DISCUSSION_REVIEWS_ID,
  useProposalDiscussion,
  type DiscussionFilter,
} from './ProposalDiscussion';

/** Clear of the tabs stuck over the page when a section is scrolled to. */
const SECTION_CLASS = 'scroll-mt-[70px]';

function SectionLabel({ children }: { children: string }) {
  return (
    <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-gray-500">
      {children}
    </h2>
  );
}

/**
 * Where the reviews stand, over them: the average score from how many
 * reviews, each reviewer's score, and what a review earns while a bounty is
 * open, beside Write a review.
 */
function ReviewSummary({
  work,
  metadata,
  onWriteReview,
  onComment,
}: {
  work: Work;
  metadata: WorkMetadata;
  onWriteReview: () => void;
  onComment: () => void;
}) {
  const bounty = usePeerReviewReward(metadata.bounties || []);
  const reviews = work.peerReviews ?? [];
  const score = getWorkReviewScore(work, metadata);

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-gray-50 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      {score !== undefined && (
        <div className="flex shrink-0 items-baseline gap-2 sm:flex-col sm:items-start sm:gap-0">
          <span className="flex items-center gap-1 text-[26px] font-bold leading-none text-gray-900">
            <Star className="h-5 w-5 fill-current" aria-hidden />
            {formatReviewScore(score)}
          </span>
          <span className="text-[12.5px] text-gray-500 sm:mt-1">
            {reviews.length} review{pluralizeSuffix(reviews.length)}
          </span>
        </div>
      )}
      {reviews.length > 0 && (
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5 sm:border-l sm:border-gray-200 sm:pl-4">
          {reviews.map((review) => (
            <li key={review.id} className="flex items-center gap-2 text-[13.5px] text-gray-700">
              <Avatar
                src={review.createdBy.authorProfile.profileImage}
                alt={review.createdBy.authorProfile.fullName}
                size={20}
                authorId={review.createdBy.authorProfile.id}
              />
              <span className="min-w-0 flex-1 truncate">
                {review.createdBy.authorProfile.fullName}
              </span>
              {review.score > 0 && (
                <span className="font-semibold text-gray-900">
                  ★ {formatReviewScore(review.score)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {reviews.length === 0 && (
        <p className="min-w-0 flex-1 text-[14px] text-gray-600">No reviews yet.</p>
      )}
      <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-start sm:border-l sm:border-gray-200 sm:pl-4">
        {bounty && (
          <span className="text-[13px] text-gray-700">
            <b className="font-semibold text-gray-900">{bounty}</b> for a peer review
          </span>
        )}
        {/* Two ways in, named for what each one makes. */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onWriteReview}
            className="h-9 whitespace-nowrap rounded-lg bg-gray-900 px-4 text-[13.5px] font-semibold text-white hover:bg-gray-800"
          >
            Write a review
          </button>
          <button
            type="button"
            onClick={onComment}
            className="h-9 rounded-lg border border-gray-300 bg-white px-4 text-[13.5px] font-semibold text-gray-900 hover:bg-gray-50"
          >
            Comment
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * A proposal's reviews and comments in one tab: where the reviews stand, then
 * the reviews, then the comments. The comments' editor is always open; the
 * review editor opens from Write a review, under a heading that says so. A filter narrows it to
 * either; the activity beside the page opens it at a given one.
 */
export function ProposalDiscussionTab({ work, metadata }: { work: Work; metadata: WorkMetadata }) {
  const { filter, setFilter, openDiscussion, isWritingReview, setIsWritingReview } =
    useProposalDiscussion();
  const storageKey = useStorageKey('rh-comments');
  const reviewCount = work.peerReviews?.length ?? 0;
  const commentCount = metadata.metrics.conversationComments ?? 0;

  const filters: { id: DiscussionFilter; label: string }[] = [
    { id: 'all', label: `All · ${reviewCount + commentCount}` },
    { id: 'review', label: `Reviews · ${reviewCount}` },
    { id: 'comment', label: `Comments · ${commentCount}` },
  ];

  return (
    <div className="min-w-0 pb-8">
      <ReviewSummary
        work={work}
        metadata={metadata}
        onWriteReview={() => openDiscussion({ kind: 'review', write: true })}
        onComment={() => openDiscussion({ kind: 'comment' })}
      />

      <div className="mt-4 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition-colors',
              filter === f.id
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Both feeds stay mounted, so a filter change shows them at once. */}
      <section
        id={DISCUSSION_REVIEWS_ID}
        aria-label="Reviews"
        className={cn(SECTION_CLASS, 'mt-6', filter === 'comment' && 'hidden')}
      >
        <SectionLabel>Reviews</SectionLabel>
        {isWritingReview ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-semibold text-gray-900">Your review</p>
            <button
              type="button"
              onClick={() => setIsWritingReview(false)}
              className="text-[13.5px] font-medium text-gray-500 hover:text-gray-800"
            >
              Cancel
            </button>
          </div>
        ) : (
          <ReviewStatusBanner bounties={metadata.bounties || []} />
        )}
        <CommentFeed
          key={`review-feed-${work.id}`}
          hideEditor={!isWritingReview}
          unifiedDocumentId={work.unifiedDocumentId || null}
          documentId={work.id}
          contentType={work.contentType}
          commentType="REVIEW"
          workAuthors={work.authors}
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

      <section
        id={DISCUSSION_COMMENTS_ID}
        aria-label="Comments"
        className={cn(SECTION_CLASS, 'mt-8', filter === 'review' && 'hidden')}
      >
        <SectionLabel>Comments</SectionLabel>
        <CommentFeed
          key={`comment-feed-${work.id}`}
          unifiedDocumentId={work.unifiedDocumentId || null}
          documentId={work.id}
          contentType={work.contentType}
          commentType="GENERIC_COMMENT"
          workAuthors={work.authors}
          editorProps={{ storageKey: `${storageKey}-comment-feed-${work.id}` }}
          work={work}
        />
      </section>
    </div>
  );
}
