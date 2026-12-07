'use client';

import { useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { CountBadge } from '@/components/ui/CountBadge';
import type { Comment } from '@/types/comment';
import type { ContentType } from '@/types/work';
import { formatDate } from '@/utils/date';
import CommentList from './CommentList';

/**
 * With the new key insights on, reviews nobody has awarded or tipped yet
 * wait here as one quiet row each; anyone can open a row to read it. They
 * join the list above once an editor awards them.
 */
export function ReviewsWaitingForEditor({
  comments,
  answeredCounts,
  contentType,
  readOnly,
}: {
  comments: Comment[];
  /** How many key insight points each review answers, by comment id. */
  answeredCounts: Record<number, number>;
  contentType: ContentType;
  readOnly?: boolean;
}) {
  const headingId = useId();
  if (comments.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="mt-6 overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2.5">
        <h2
          id={headingId}
          className="flex items-center gap-1.5 text-sm font-semibold text-gray-700"
        >
          Waiting for the editor
          <CountBadge count={comments.length} className="bg-gray-200" />
        </h2>
        <span className="text-xs text-gray-600">Shown in full once awarded</span>
      </div>
      <ul>
        {comments.map((comment) => (
          <WaitingReview
            key={comment.id}
            comment={comment}
            answered={answeredCounts[comment.id] ?? 0}
            contentType={contentType}
            readOnly={readOnly}
          />
        ))}
      </ul>
    </section>
  );
}

function WaitingReview({
  comment,
  answered,
  contentType,
  readOnly,
}: {
  comment: Comment;
  answered: number;
  contentType: ContentType;
  readOnly?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const bodyId = useId();
  const author = comment.createdBy?.authorProfile;
  const name = author?.fullName || comment.createdBy?.fullName || 'Reviewer';
  const meta =
    answered > 0 ? `Answered ${answered} ${answered === 1 ? 'point' : 'points'}` : 'Peer review';
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <li className="border-t border-gray-200">
      <div className="flex items-center gap-3 px-3 py-2.5">
        <Avatar src={author?.profileImage} alt={name} size="sm" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-gray-700">{name}</span>
          <span className="text-[13px] text-gray-600">
            {meta} · {formatDate(comment.createdDate, 'MMM D')}
          </span>
        </div>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={bodyId}
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-white pl-2.5 pr-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          {isOpen ? 'Hide' : 'Show'}
          <Chevron aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <div id={bodyId} hidden={!isOpen} className="border-t border-gray-200 bg-white px-3 py-3">
        {isOpen && (
          <CommentList
            commentType="REVIEW"
            comments={[comment]}
            isRootList={true}
            contentType={contentType}
            readOnly={readOnly}
          />
        )}
      </div>
    </li>
  );
}
