'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { CommentLoader } from '@/components/Comment/CommentLoader';
import { CommentProvider, useComments } from '@/contexts/CommentContext';
import { COMMENTS_PAGE_SIZE } from '@/services/comment.service';
import type { CommentSort } from '@/types/comment';
import { cn } from '@/utils/styles';
import { useRfpTabs } from '../RfpTabs';
import type { Face } from '../TabLinks';
import { Wrap } from '../Story';
import { TheoryComposer } from './TheoryComposer';

// Brings the site's comment editor with it, so it only loads once there is a
// theory to show, not with the page.
const CommentItem = dynamic(
  () => import('@/components/Comment/CommentItem').then((m) => m.CommentItem),
  { loading: () => <CommentLoader count={1} /> }
);

const SORTS: { value: CommentSort; label: string }[] = [
  { value: 'BEST', label: 'Best' },
  { value: 'TOP', label: 'Most upvoted' },
  { value: 'CREATED_DATE', label: 'Newest' },
];

function TheoriesContent({ documentId }: { documentId: number }) {
  const { comments, count, loading, error, sortBy, setSortBy, loadMore, refresh } = useComments();
  const { tab, linked, setTheories } = useRfpTabs();

  useEffect(() => {
    if (loading || error) return;
    const people = new Map<string, Face>();
    for (const { createdBy } of comments) {
      const { fullName, profileImage } = createdBy.authorProfile ?? {};
      if (fullName) people.set(fullName, { name: fullName, avatarUrl: profileImage || null });
    }
    setTheories({ count, faces: [...people.values()].slice(0, 5) });
  }, [loading, error, count, comments, setTheories]);

  // A link to one theory (#comment-12) scrolls to it once it is on the page.
  const followed = useRef<typeof linked>(null);
  useEffect(() => {
    if (tab !== 'theories' || loading || !linked || followed.current === linked) return;
    const target = document.getElementById(linked.hash.slice(1));
    if (!target) return;
    followed.current = linked;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }, [tab, linked, comments, loading]);

  const remaining = count - comments.length;

  return (
    <div className="mx-auto max-w-[820px]">
      <h1 className="o-serif text-[clamp(32px,4vw,52px)] leading-[1.06]">
        What’s your theory of consciousness?
      </h1>
      <p className="o-prose mt-4">Nobody has settled it. Add yours, and say how to test it.</p>
      <div className="mt-7">
        <TheoryComposer documentId={documentId} />
      </div>

      {count > 1 && (
        <div role="group" aria-label="Sort theories" className="mt-9 flex gap-5 text-[14.5px]">
          {SORTS.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={sortBy === s.value}
              onClick={() => setSortBy(s.value)}
              className={cn(
                'font-medium transition-colors',
                sortBy === s.value
                  ? 'text-[var(--o-text)]'
                  : 'text-[var(--o-mute)] hover:text-[var(--o-text)]'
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
        <p className="mt-9 text-[15px] text-[var(--o-soft)]">
          The theories didn’t load.{' '}
          <button type="button" onClick={() => refresh()} className="font-medium underline">
            Try again
          </button>
        </p>
      )}
      {comments.length > 0 && (
        <ul className={cn('space-y-4', count > 1 ? 'mt-4' : 'mt-9')} data-testid="theory-list">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-[16px] border border-[color:var(--o-line-2)] bg-white p-4 tablet:p-5"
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
          className="mt-6 text-[15px] font-medium underline decoration-[color:var(--o-line-2)] underline-offset-4 hover:decoration-current"
        >
          Show {Math.min(remaining, COMMENTS_PAGE_SIZE)} more
        </button>
      )}
    </div>
  );
}

/**
 * The Theories tab: people's theories of consciousness, which are the RFP
 * post's own comments under another name, so votes, replies, editing and
 * moderation are the site's.
 */
export function Theories({ documentId }: { documentId: number }) {
  return (
    <CommentProvider documentId={documentId} contentType="funding_request" debug={false}>
      <div className="min-h-[70svh] pb-24 pt-10 tablet:pt-16">
        <Wrap>
          <TheoriesContent documentId={documentId} />
        </Wrap>
      </div>
    </CommentProvider>
  );
}
