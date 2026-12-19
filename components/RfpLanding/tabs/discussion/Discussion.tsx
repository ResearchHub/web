'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { CommentLoader } from '@/components/Comment/CommentLoader';
import { CommentProvider, useComments } from '@/contexts/CommentContext';
import type { CommentSort } from '@/types/comment';
import { cn } from '@/utils/styles';
import { useRfpTabs, type Face } from '../RfpTabsContext';
import { DiscussionComposer } from './DiscussionComposer';
import type { DiscussionCopy } from './copy';

// Brings the site's comment editor with it, so it only loads once there is a
// comment to show, not with the page.
const CommentItem = dynamic(
  () => import('@/components/Comment/CommentItem').then((m) => m.CommentItem),
  { loading: () => <CommentLoader count={1} /> }
);

const SORTS: { value: CommentSort; label: string }[] = [
  { value: 'BEST', label: 'Best' },
  { value: 'TOP', label: 'Most upvoted' },
  { value: 'CREATED_DATE', label: 'Newest' },
];

function DiscussionContent({
  documentId,
  copy,
  displayClass,
}: {
  documentId: number;
  copy: DiscussionCopy;
  displayClass: string;
}) {
  const { comments, count, loading, error, sortBy, setSortBy, loadMore, refresh } = useComments();
  const { tab, linked, setDiscussion } = useRfpTabs();

  useEffect(() => {
    if (loading || error) return;
    const people = new Map<string, Face>();
    for (const { createdBy } of comments) {
      const { fullName, profileImage } = createdBy.authorProfile ?? {};
      if (fullName) people.set(fullName, { name: fullName, avatarUrl: profileImage || null });
    }
    setDiscussion({ count, faces: [...people.values()].slice(0, 5) });
  }, [loading, error, count, comments, setDiscussion]);

  // A link to one comment (#comment-12) scrolls to it once it is on the page.
  const followed = useRef<typeof linked>(null);
  useEffect(() => {
    if (tab !== 'discussion' || loading || !linked || followed.current === linked) return;
    const target = document.getElementById(linked.hash.slice(1));
    if (!target) return;
    followed.current = linked;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }, [tab, linked, comments, loading]);

  const remaining = count - comments.length;

  return (
    <div className="mx-auto max-w-[820px]">
      <h1 className={cn(displayClass, 'text-[clamp(32px,4vw,52px)] leading-[1.06]')}>
        {copy.heading}
      </h1>
      {copy.lead && (
        <p className="mt-4 text-[17px] leading-relaxed text-[var(--rt-soft)]">{copy.lead}</p>
      )}
      <div className="mt-7">
        <DiscussionComposer documentId={documentId} copy={copy} />
      </div>

      {count > 1 && (
        <div role="group" aria-label="Sort" className="mt-9 flex gap-5 text-[14.5px]">
          {SORTS.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={sortBy === s.value}
              onClick={() => setSortBy(s.value)}
              className={cn(
                'font-medium transition-colors',
                sortBy === s.value
                  ? 'text-[var(--rt-text)]'
                  : 'text-[var(--rt-mute)] hover:text-[var(--rt-text)]'
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {loading && comments.length === 0 && !error && (
        <div className="mt-9">
          <CommentLoader count={2} />
        </div>
      )}
      {error && comments.length === 0 && (
        <p className="mt-9 text-[15px] text-[var(--rt-soft)]">
          {copy.loadFailed}{' '}
          <button type="button" onClick={() => refresh()} className="font-medium underline">
            Try again
          </button>
        </p>
      )}
      {comments.length > 0 && (
        // The site's comments are drawn for a light ground, so each sits on white.
        <ul className={cn('space-y-4 text-gray-900', count > 1 ? 'mt-4' : 'mt-9')}>
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-[16px] border border-[color:var(--rt-line-2)] bg-white p-4 tablet:p-5"
            >
              <CommentItem comment={comment} contentType="funding_request" />
            </li>
          ))}
        </ul>
      )}
      {remaining > 0 && comments.length > 0 && (
        <button
          type="button"
          onClick={() => loadMore()}
          className="mt-6 text-[15px] font-medium underline decoration-[color:var(--rt-line-2)] underline-offset-4 hover:decoration-current"
        >
          Show {Math.min(remaining, 15)} more
        </button>
      )}
    </div>
  );
}

/**
 * The discussion tab: the RFP post's own comments, under the page's name for
 * them, so votes, replies, editing and moderation are the site's.
 */
export function Discussion({
  documentId,
  copy,
  displayClass,
}: {
  documentId: number;
  copy: DiscussionCopy;
  /** The page's display face, for the headline. */
  displayClass: string;
}) {
  return (
    <CommentProvider documentId={documentId} contentType="funding_request" debug={false}>
      <div className="min-h-[70svh] pb-24 pt-10 tablet:pt-16">
        <div className="mx-auto w-full max-w-[1200px] px-5 tablet:px-10 content-lg:px-12">
          <DiscussionContent documentId={documentId} copy={copy} displayClass={displayClass} />
        </div>
      </div>
    </CommentProvider>
  );
}
