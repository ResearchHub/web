'use client';

import { useId, useMemo, useState } from 'react';
import { ChevronDown, Pause, Play } from 'lucide-react';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { groupActivityRows } from '@/components/Activity/lib/activityGrouping.utils';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/styles';
import { useLiveActivity } from './useLiveActivity';

type PauseReason = 'hover' | 'focus' | 'button';

/** Rows in the column; on phones and tablets, until expanded, only the first. */
const SHOWN_ROWS = 7;

/**
 * A quiet column of recent activity beside the open funding. New rows
 * arrive at the top as they happen; the column holds still while the
 * pointer or focus is in it, when paused, and, under reduced motion, until
 * the visitor asks for the new rows. On phones and tablets it sits above
 * the cards, folded to its newest row.
 */
export function HomeActivity() {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)') === true;
  const wide = useMediaQuery('(min-width: 1200px)') === true;
  const [pausedBy, setPausedBy] = useState<ReadonlySet<PauseReason>>(new Set());
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  const paused = pausedBy.size > 0;
  const { rows, isLoading, pending, arrivingId, showPending } = useLiveActivity(
    !paused && !reducedMotion
  );
  const folded = !wide && !expanded;
  // Repeats (one person's comments on a paper, several gifts to one
  // fundraise) fold into one row, as in the activity feed, shown by its
  // newest entry.
  const shown = useMemo(
    () =>
      groupActivityRows([...rows])
        .slice(0, folded ? 1 : SHOWN_ROWS)
        .map((row) => (row.kind === 'entry' ? row.entry : row.latestEntry)),
    [rows, folded]
  );

  const setPaused = (reason: PauseReason, on: boolean) =>
    setPausedBy((current) => {
      if (current.has(reason) === on) return current;
      const next = new Set(current);
      if (on) next.add(reason);
      else next.delete(reason);
      return next;
    });
  const pausedByButton = pausedBy.has('button');

  return (
    <aside
      aria-labelledby="home-activity"
      onMouseEnter={() => setPaused('hover', true)}
      onMouseLeave={() => setPaused('hover', false)}
      onFocus={() => setPaused('focus', true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused('focus', false);
        }
      }}
      className={cn(
        'text-[13px]',
        'mb-9 rounded-xl border border-gray-200 bg-white px-3.5 pb-1 pt-3',
        'wide:!sticky wide:!top-6 wide:!mb-0 wide:!rounded-none wide:!border-0 wide:!bg-transparent wide:!p-0'
      )}
    >
      <div className="flex items-center gap-2 wide:!border-b wide:!border-gray-200 wide:!pb-2.5">
        <h2 id="home-activity" className="m-0 text-[13px] font-semibold text-gray-700">
          Activity
        </h2>
        <span className="mr-auto inline-flex items-center gap-1.5 text-xs text-gray-400 wide:!mr-0">
          {reducedMotion ? (
            'Recent'
          ) : (
            <>
              <i
                aria-hidden
                className={cn('h-1.5 w-1.5 rounded-full', paused ? 'bg-gray-400' : 'bg-green-500')}
              />
              {paused ? 'Paused' : 'Live'}
            </>
          )}
        </span>
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setPaused('button', !pausedByButton)}
            aria-label={pausedByButton ? 'Resume activity' : 'Pause activity'}
            className="rounded-md p-[5px] text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900 wide:!ml-auto"
          >
            {pausedByButton ? (
              <Play className="h-[13px] w-[13px]" aria-hidden />
            ) : (
              <Pause className="h-[13px] w-[13px]" aria-hidden />
            )}
          </button>
        )}
        {!wide && (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls={listId}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            {expanded ? 'Show less' : 'Show all'}
            <ChevronDown
              className={cn('h-[13px] w-[13px] transition-transform', expanded && 'rotate-180')}
              aria-hidden
            />
          </button>
        )}
      </div>

      {reducedMotion && pending > 0 && (
        <button
          type="button"
          onClick={showPending}
          className="mt-2 w-full rounded-md bg-gray-50 px-2 py-1.5 text-left text-xs font-medium text-gray-600 hover:bg-gray-100"
        >
          {pending} new · Show
        </button>
      )}

      {isLoading ? (
        <ul aria-busy className="py-1">
          {Array.from({ length: folded ? 1 : 4 }, (_, i) => (
            <li key={i} className="flex gap-2.5 py-3">
              <span className="h-7 w-7 shrink-0 animate-pulse rounded-full bg-gray-100" />
              <span className="flex-1 space-y-2">
                <span className="block h-3 w-4/5 animate-pulse rounded bg-gray-100" />
                <span className="block h-3 w-1/2 animate-pulse rounded bg-gray-100" />
              </span>
            </li>
          ))}
        </ul>
      ) : shown.length === 0 ? (
        <p className="py-4 text-gray-400">No recent activity.</p>
      ) : (
        <ol
          id={listId}
          aria-live="off"
          // Titles in ink rather than link blue, so the column stays quiet.
          className="divide-y divide-gray-100 [&_a.text-primary-600:hover]:!text-primary-700 [&_a.text-primary-600]:!text-gray-700"
        >
          {shown.map((entry) => (
            <li
              key={entry.id}
              className={cn(
                'grid grid-rows-[1fr]',
                entry.id === arrivingId && !folded && !reducedMotion && 'animate-row-in'
              )}
            >
              <div className="min-h-0 overflow-hidden py-3">
                <ActivityCardCompact entry={entry} />
              </div>
            </li>
          ))}
        </ol>
      )}

      {wide && !reducedMotion && <p className="mt-2.5 text-xs text-gray-400">Hover to pause.</p>}
    </aside>
  );
}
