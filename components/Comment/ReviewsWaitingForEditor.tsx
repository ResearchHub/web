'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { CountBadge } from '@/components/ui/CountBadge';
import type { Comment } from '@/types/comment';
import type { ContentType } from '@/types/work';
import CommentList from './CommentList';

/**
 * With the new key insights on, reviews nobody has awarded or tipped yet
 * wait in one closed group under the awarded ones; anyone can open it to
 * read them all. They join the list above once an editor awards them.
 */
export function ReviewsWaitingForEditor({
  comments,
  contentType,
  readOnly,
  loadMore,
}: {
  comments: Comment[];
  contentType: ContentType;
  readOnly?: boolean;
  /** The feed's "See more" button: more reviews load inside the group. */
  loadMore?: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const headingId = useId();
  const bodyId = useId();
  if (comments.length === 0) return null;

  const reviewers = comments.map((comment) => {
    const name =
      comment.createdBy?.authorProfile?.fullName || comment.createdBy?.fullName || 'Reviewer';
    return { src: comment.createdBy?.authorProfile?.profileImage ?? '', alt: name };
  });
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <section
      aria-labelledby={headingId}
      className="mt-6 overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <AvatarStack
            items={reviewers}
            size="xs"
            maxItems={4}
            spacing={-6}
            disableTooltip
            showExtraCount
            showLabel={false}
            totalItemsCount={reviewers.length}
            ringColorClass="ring-gray-50"
          />
          <h2
            id={headingId}
            className="flex items-center gap-1.5 text-sm font-semibold text-gray-700"
          >
            Unassessed reviews
            <CountBadge count={comments.length} className="bg-gray-200" />
          </h2>
        </div>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={bodyId}
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-white pl-2.5 pr-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          {isOpen ? 'Hide' : comments.length === 1 ? 'Show review' : 'Show reviews'}
          <Chevron aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <div id={bodyId} hidden={!isOpen} className="border-t border-gray-200 bg-white px-3 py-3">
        {isOpen && (
          <>
            <CommentList
              commentType="REVIEW"
              comments={comments}
              isRootList={true}
              contentType={contentType}
              readOnly={readOnly}
            />
            {loadMore}
          </>
        )}
      </div>
    </section>
  );
}
