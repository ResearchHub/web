'use client';

import { useMemo, type CSSProperties } from 'react';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { collapseRepeats } from '@/components/Activity/lib/collapseRepeats';
import { cn } from '@/utils/styles';
import { useRfpActivity } from './RfpActivity';
import { KindMark } from './KindMark';
import { activityKind, theoryActivity, toActivityView, type ActivityFilter } from './activityKind';

const FILTERS: { id: ActivityFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'money', label: 'Funding' },
  { id: 'proposal', label: 'Proposals' },
  { id: 'discussion', label: 'Discussion' },
];

/**
 * The panel's own surface: a near-white with a little green, cooler and lighter
 * than the page's paper. Its filters and avatar marks paint with the ground
 * colour, so the panel points that at itself.
 */
export const ACTIVITY_SURFACE = {
  '--o-ink': '#f7f9f5',
  '--o-ink-rgb': '247 249 245',
} as CSSProperties;

/**
 * The call's activity with its filters, newest first, older ones on demand.
 * The rows are the homepage's "Latest activity" rows, with a mark on each
 * face. The side panel and the docked column both show it; `dense` is the
 * column's narrower setting.
 */
export function ActivityFeed({
  filter,
  onFilter,
  rfpDocumentId,
  dense = false,
  belowTabs = false,
}: {
  filter: ActivityFilter;
  onFilter: (f: ActivityFilter) => void;
  rfpDocumentId?: number | string;
  dense?: boolean;
  /** On the page under its pinned tabs, where the filters stop below them. */
  belowTabs?: boolean;
}) {
  const { entries, hasMore, isLoadingMore, loadMore, isLoading } = useRfpActivity();

  const rows = useMemo(
    () => collapseRepeats(entries.filter((e) => filter === 'all' || activityKind(e) === filter)),
    [entries, filter]
  );

  return (
    <>
      <div
        className={cn(
          belowTabs ? 'top-[var(--tabs-h)]' : 'top-0',
          'sticky z-10 flex overflow-x-auto border-b border-[color:rgb(var(--o-soft-rgb)/0.14)] bg-[var(--o-ink)] [scrollbar-width:none]',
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
                ? 'bg-[var(--o-text)] text-[var(--o-ink)]'
                : 'bg-[rgb(var(--o-text-rgb)/0.06)] text-[var(--o-soft)] hover:bg-[rgb(var(--o-text-rgb)/0.1)]'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className={cn('px-4 pb-8 pt-4', !dense && 'tablet:px-6')}>
        {isLoading && entries.length === 0 && (
          <p className="px-2 py-10 text-center text-[14px] text-[var(--o-mute)]">Loading…</p>
        )}
        {!isLoading && rows.length === 0 && (
          <p className="px-2 py-10 text-center text-[14px] text-[var(--o-mute)]">
            Nothing here yet.
          </p>
        )}
        {rows.length > 0 && (
          <div className="flex flex-col">
            {rows.map(({ entry, count }) => {
              const theory = theoryActivity(entry, rfpDocumentId);
              return (
                <ActivityCardCompact
                  key={entry.id}
                  entry={entry}
                  currentDocumentId={rfpDocumentId}
                  sentence
                  repeatCount={count}
                  avatarMark={<KindMark view={toActivityView(entry)} small />}
                  ownComment={theory && { ...theory, label: 'a theory' }}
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
              className="h-10 w-full rounded-full border border-[color:rgb(var(--o-soft-rgb)/0.28)] text-[14px] font-medium text-[var(--o-text)] hover:bg-[rgb(var(--o-text-rgb)/0.05)] disabled:opacity-60"
            >
              {isLoadingMore ? 'Loading…' : 'Show older'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
