'use client';

import { PendingReviewChip } from './PendingReviewChip';
import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { CircleDollarSign, MessageCircle, PenLine, Star } from 'lucide-react';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { getActivityComment } from '@/components/Activity/lib/activityDisplay.utils';
import { collapseRepeats } from '@/components/Activity/lib/collapseRepeats';
import { Avatar } from '@/components/ui/Avatar';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import type { WorkMetadata } from '@/services/metadata.service';
import type { FeedCommentContent, FeedEntry } from '@/types/feed';
import type { Work } from '@/types/work';
import { formatTimeAgoShort } from '@/utils/date';
import { formatReviewScore } from '@/utils/number';
import { cn } from '@/utils/styles';
import { useProposalDiscussion, type CommenterFace } from './ProposalDiscussion';
import {
  isAboutProposal,
  proposalActivityKind,
  type ProposalActivityKind,
} from './proposalActivityKind';

/** Entries a page of the grant's feed holds; this proposal's are some of them. */
const PAGE_SIZE = 100;
/**
 * Pages of the grant's feed read through, at most, to fill the list before
 * asking for older ones. Once the backend filters by document, the first page
 * is all this proposal's and this never applies.
 */
const MAX_AUTO_PAGES = 4;
const ENOUGH_ROWS = 12;

const MARKS: Record<Exclude<ProposalActivityKind, 'other'>, { icon: typeof Star; cls: string }> = {
  money: { icon: CircleDollarSign, cls: 'bg-emerald-600 text-white' },
  review: { icon: Star, cls: 'bg-amber-500 text-white [&>svg]:fill-current' },
  comment: { icon: MessageCircle, cls: 'bg-gray-900 text-white' },
  update: { icon: PenLine, cls: 'bg-primary-600 text-white' },
};

/** The small mark at a face's corner saying what happened; the face's box is `relative`. */
function Mark({ kind }: { kind: ProposalActivityKind }) {
  if (kind === 'other') return null;
  const mark = MARKS[kind];
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-white',
        mark.cls
      )}
    >
      <mark.icon className="h-2.5 w-2.5" strokeWidth={2.4} />
    </span>
  );
}

const VERB: Record<'review' | 'comment' | 'update', string> = {
  review: 'reviewed',
  comment: 'commented',
  update: 'posted an update',
};

/** The comment behind an entry, to scroll to in the Discussion tab. */
/** The review behind a review entry, as the proposal's own list of reviews names it. */
function reviewIdOf(entry: FeedEntry): number | undefined {
  const raw = entry.raw as { content_object?: { review?: { id?: number } | null } } | undefined;
  return raw?.content_object?.review?.id ?? undefined;
}

function commentIdOf(entry: FeedEntry): number | undefined {
  if (entry.contentType !== 'COMMENT') return undefined;
  return (entry.content as FeedCommentContent).comment?.id;
}

/**
 * A comment, review or update as one line: who did what, and when. The row
 * opens it where it is read in full: the Reviews or Discussion tab, at it, or Updates.
 */
/** Which tab a row opens on: a reply to a review opens the Reviews tab, at the reply. */
function openKindOf(
  entry: FeedEntry,
  kind: 'review' | 'comment' | 'update'
): 'review' | 'comment' | 'update' {
  return kind === 'comment' && getActivityComment(entry)?.threadKind === 'review' ? 'review' : kind;
}

function DiscussionRow({
  entry,
  kind,
  isAssessed,
  onOpen,
}: {
  entry: FeedEntry;
  kind: 'review' | 'comment' | 'update';
  /** Whether the review counts toward the score; the feed doesn't say, the proposal does. */
  isAssessed: boolean;
  onOpen: () => void;
}) {
  const comment = getActivityComment(entry);
  if (!comment) return null;
  const isReply = kind === 'comment' && Boolean(comment.parent);
  return (
    <div className="group relative -mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-gray-50">
      {/* The whole row opens it; the name keeps its own link above this. */}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Read ${comment.author.fullName}'s ${kind}`}
        className="absolute inset-0 rounded-lg"
      />
      <div className="relative shrink-0">
        <Avatar
          src={comment.author.profileImage}
          alt={comment.author.fullName || 'User'}
          size={28}
          authorId={comment.author.id}
        />
        <Mark kind={kind} />
      </div>
      <p className="pointer-events-none relative min-w-0 flex-1 truncate text-sm leading-5 text-gray-500 [&_a]:pointer-events-auto">
        {comment.author.profileUrl ? (
          <Link
            href={comment.author.profileUrl}
            className="font-semibold text-gray-900 hover:text-primary-600"
          >
            {comment.author.fullName}
          </Link>
        ) : (
          <span className="font-semibold text-gray-900">{comment.author.fullName}</span>
        )}{' '}
        {isReply ? 'replied' : VERB[kind]}
        {/* A review the foundation hasn't assessed yet doesn't count toward the score. */}
        {comment.score != null &&
          (isAssessed ? (
            <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 align-[1px] text-[12px] font-semibold text-amber-800">
              <Star className="h-2.5 w-2.5 fill-current" aria-hidden />
              {formatReviewScore(comment.score)}
            </span>
          ) : (
            <PendingReviewChip className="ml-1.5 px-1.5 align-[1px] text-[12px]" />
          ))}
      </p>
      <span className="pointer-events-none relative shrink-0 text-xs text-gray-400">
        {formatTimeAgoShort(entry.timestamp)}
      </span>
    </div>
  );
}

interface ProposalActivityFeedProps {
  work: Work;
  metadata: WorkMetadata;
  /** Called before a row takes the reader elsewhere, e.g. to close the phone's sheet. */
  onNavigate?: () => void;
  /** Without side padding, for a list that sits on the page rather than in a box. */
  flush?: boolean;
  className?: string;
}

/**
 * Everything that happened on a proposal, newest first: money given, reviews,
 * comments and updates. Adding to it starts from the
 * Review button in the card above it.
 */
export function ProposalActivityFeed({
  work,
  metadata,
  onNavigate,
  flush = false,
  className,
}: ProposalActivityFeedProps) {
  const { openDiscussion, setCommenters } = useProposalDiscussion();
  const showTab = useShowProposalTab(work);

  // The grant's feed when the proposal answers an RFP, narrowed to this
  // proposal; the document filter alone otherwise.
  const { entries, hasMore, isLoading, isLoadingMore, loadMore, page } = useActivityFeed({
    grantId: work.linkedGrant?.id,
    unifiedDocumentId: work.unifiedDocumentId ?? undefined,
    pageSize: PAGE_SIZE,
    enabled: work.unifiedDocumentId != null,
  });

  // The feed's reviews carry no assessment; the proposal's own list does, by review id.
  const assessedReviewIds = useMemo(
    () => new Set((work.peerReviews ?? []).filter((r) => r.isAssessed).map((r) => r.id)),
    [work.peerReviews]
  );

  const own = useMemo(
    () =>
      entries
        .filter((e) => isAboutProposal(e, work.id))
        .map((entry) => ({ entry, kind: proposalActivityKind(entry) })),
    [entries, work.id]
  );

  // Read a few more of the grant's pages while this proposal's rows are few.
  useEffect(() => {
    if (!isLoading && !isLoadingMore && hasMore && own.length < ENOUGH_ROWS) {
      if (page < MAX_AUTO_PAGES) loadMore();
    }
  }, [isLoading, isLoadingMore, hasMore, own.length, page, loadMore]);

  const rows = useMemo(() => {
    const kindOf = new Map(own.map(({ entry, kind }) => [entry.id, kind]));
    return collapseRepeats(own.map(({ entry }) => entry)).map((row) => ({
      ...row,
      kind: kindOf.get(row.entry.id) ?? 'other',
    }));
  }, [own]);

  const open = (kind: 'review' | 'comment' | 'update', commentId?: number) => {
    onNavigate?.();
    if (kind === 'update') showTab('updates');
    else openDiscussion({ kind, commentId });
  };

  // The commenters' faces, newest first and once each, for the Discussion tab.
  useEffect(() => {
    const seen = new Set<number>();
    const faces: CommenterFace[] = [];
    for (const { entry, kind } of own) {
      if (kind !== 'comment') continue;
      const comment = getActivityComment(entry);
      // A reply to a review is on the Reviews tab, not in the discussion.
      if (comment?.threadKind === 'review') continue;
      const author = comment?.author;
      if (!author || seen.has(author.id)) continue;
      seen.add(author.id);
      faces.push({ src: author.profileImage ?? '', alt: author.fullName || 'Commenter' });
    }
    setCommenters(faces);
  }, [own, setCommenters]);

  const isFilling = isLoading || (isLoadingMore && own.length < ENOUGH_ROWS);

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div
        className={cn(
          'min-h-0 flex-1 overflow-y-auto pb-4 pt-1 [scrollbar-width:thin]',
          !flush && 'px-4'
        )}
      >
        {isFilling && rows.length === 0 && (
          <p className="py-10 text-center text-sm text-gray-400">Loading…</p>
        )}
        {!isFilling && rows.length === 0 && (
          <p className="py-10 text-center text-sm text-gray-500">Nothing here yet.</p>
        )}
        {rows.map(({ entry, count, kind }) =>
          kind === 'review' || kind === 'comment' || kind === 'update' ? (
            <DiscussionRow
              key={entry.id}
              entry={entry}
              kind={kind}
              isAssessed={assessedReviewIds.has(reviewIdOf(entry) ?? -1)}
              onOpen={() => open(openKindOf(entry, kind), commentIdOf(entry))}
            />
          ) : (
            <div key={entry.id} className="[&>div]:!py-2">
              <ActivityCardCompact
                entry={entry}
                currentDocumentId={work.id}
                sentence
                timeAside
                repeatCount={count}
                avatarMark={<Mark kind={kind} />}
              />
            </div>
          )
        )}
        {hasMore && !isFilling && (
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoadingMore}
            className="mt-3 h-9 w-full rounded-full border border-gray-200 text-[13.5px] font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {isLoadingMore ? 'Loading…' : 'Show older'}
          </button>
        )}
      </div>
    </div>
  );
}
