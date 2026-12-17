'use client';

import { useMemo } from 'react';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { collapseRepeats } from '@/components/Activity/lib/collapseRepeats';
import { cn } from '@/utils/styles';
import { useRfpActivity } from './RfpActivity';
import { KindMark } from './KindMark';
import {
  activityKind,
  discussionActivity,
  toActivityView,
  type ActivityFilter,
} from './activityKind';

const FILTERS: { id: ActivityFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'money', label: 'Funding' },
  { id: 'proposal', label: 'Proposals' },
  { id: 'discussion', label: 'Discussion' },
];

/**
 * The homepage's rows are drawn for a light ground; on a dark page their
 * greys take the page's own inks instead.
 */
const DARK_ROWS =
  '[&_.text-gray-900]:!text-[var(--rt-text)] [&_.text-gray-800]:!text-[var(--rt-text)] [&_.text-gray-700]:!text-[var(--rt-soft)] [&_.text-gray-600]:!text-[var(--rt-soft)] [&_.text-gray-500]:!text-[var(--rt-soft)] [&_.text-gray-400]:!text-[var(--rt-mute)]';

/**
 * The call's activity with its filters, newest first, older ones on demand.
 * The rows are the homepage's "Latest activity" rows, with a mark on each
 * face. The side panel, the docked column and the phone tab all show it;
 * `dense` is the column's narrower setting.
 */
export function ActivityFeed({
  filter,
  onFilter,
  dense = false,
  belowTabs = false,
}: {
  filter: ActivityFilter;
  onFilter: (f: ActivityFilter) => void;
  dense?: boolean;
  /** On the page under its pinned tabs, where the filters stop below them. */
  belowTabs?: boolean;
}) {
  const { entries, hasMore, isLoadingMore, loadMore, isLoading, rfpDocumentId, discussion, dark } =
    useRfpActivity();

  const rows = useMemo(
    () => collapseRepeats(entries.filter((e) => filter === 'all' || activityKind(e) === filter)),
    [entries, filter]
  );

  return (
    <>
      <div
        className={cn(
          belowTabs ? 'top-[var(--tabs-h)] bg-[var(--rt-ground)]' : 'top-0 bg-[var(--rt-panel)]',
          'sticky z-10 flex overflow-x-auto border-b border-[color:var(--rt-line)] [scrollbar-width:none]',
          dense ? 'gap-1 px-4 pb-3 pt-1' : 'gap-1.5 px-4 py-3 tablet:px-6'
        )}
      >
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => onFilter(f.id)}
            className={cn(
              'shrink-0 rounded-full font-medium transition-colors',
              dense ? 'h-7 px-2.5 text-[12.5px]' : 'h-8 px-3.5 text-[13.5px]',
              filter === f.id
                ? 'bg-[var(--rt-text)] text-[var(--rt-ground)]'
                : 'bg-[rgb(var(--rt-text-rgb)/0.06)] text-[var(--rt-soft)] hover:bg-[rgb(var(--rt-text-rgb)/0.1)]'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div
        className={cn(
          'px-4 pb-8 pt-4',
          !dense && 'tablet:px-6',
          dark && DARK_ROWS,
          // On the page the rows sit on its ground, so the marks' rings are that.
          belowTabs && '[--rt-panel:var(--rt-ground)]'
        )}
      >
        {isLoading && entries.length === 0 && (
          <p className="px-2 py-10 text-center text-[14px] text-[var(--rt-mute)]">Loading…</p>
        )}
        {!isLoading && rows.length === 0 && (
          <p className="px-2 py-10 text-center text-[14px] text-[var(--rt-mute)]">
            Nothing here yet.
          </p>
        )}
        {rows.length > 0 && (
          <div className="flex flex-col">
            {rows.map(({ entry, count }) => {
              const comment =
                discussion && discussionActivity(entry, rfpDocumentId, discussion.href);
              return (
                <ActivityCardCompact
                  key={entry.id}
                  entry={entry}
                  currentDocumentId={rfpDocumentId}
                  sentence
                  repeatCount={count}
                  avatarMark={<KindMark view={toActivityView(entry)} small />}
                  ownComment={comment ? { ...comment, label: discussion.noun } : null}
                />
              );
            })}
          </div>
        )}
        {hasMore && (
          <div className="pt-4">
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="h-10 w-full rounded-full border border-[color:var(--rt-line-2)] text-[14px] font-medium text-[var(--rt-text)] hover:bg-[rgb(var(--rt-text-rgb)/0.05)] disabled:opacity-60"
            >
              {isLoadingMore ? 'Loading…' : 'Show older'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
