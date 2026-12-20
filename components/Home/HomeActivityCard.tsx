'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { collapseRepeats } from '@/components/Activity/lib/collapseRepeats';
import { buttonVariants } from '@/components/ui/Button';
import { SidebarCard } from '@/components/ui/SidebarCard';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import { cn } from '@/utils/styles';
import { HOME_COLUMN_LABEL } from './homeLayout';

/** No box and no rule: the list sits straight on the page. */
const UNBOXED = 'rounded-none border-0 bg-transparent px-0 pt-0.5 shadow-none';

/** Enough rows to fill the panel on a tall screen; the rest are on the Activity page. */
const ACTIVITY_ROWS = 15;

/** Beside the lists, rows that run past the panel's foot fade out there. */
const FADE_AT_FOOT =
  'lg:!overflow-hidden lg:![mask-image:linear-gradient(to_bottom,black_calc(100%_-_56px),transparent)]';

/** How many lines each loading row's sentence takes, as the real rows vary. */
const SKELETON_LINES = [3, 2, 3, 3, 2];

/**
 * The panel while the feed loads: the label, then as many rows as it will
 * have, each the shape and height of a real one (a face, a sentence of two or
 * three lines, a time), so beside the lists it runs to the panel's foot and
 * fades out there like the rows that replace it.
 */
function HomeActivitySkeleton() {
  return (
    <div aria-hidden className={cn('animate-pulse pt-0.5 lg:!min-h-0', FADE_AT_FOOT)}>
      <div className="h-3.5 w-28 rounded bg-gray-200" />
      <div className="mt-[22px] flex flex-col">
        {Array.from({ length: ACTIVITY_ROWS }, (_, i) => {
          const lines = SKELETON_LINES[i % SKELETON_LINES.length];
          return (
            <div key={i} className="flex items-start gap-2.5 py-2.5 first:pt-0">
              <div className="mt-0.5 h-7 w-7 shrink-0 rounded-full bg-gray-200" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
                {Array.from({ length: lines }, (_, line) => (
                  <div
                    key={line}
                    className={cn(
                      'h-3.5 rounded bg-gray-200',
                      line === lines - 1 ? 'w-3/5' : 'w-full'
                    )}
                  />
                ))}
                <div className="mt-1.5 h-3 w-20 rounded bg-gray-100" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Recent activity across ResearchHub, one sentence a row, then See all
 * activity, which opens the Activity page. Beside the cards it is a panel the
 * height of the view: the rows fade out at its foot, over the link; under
 * them, on smaller screens, a plain list.
 */
export function HomeActivityCard() {
  // The feed's default page: the API serves only 20-entry pages from its warm
  // cache (a 15-entry page took ~1.5s on every load), and /activity shares it.
  const { entries, isLoading, error } = useActivityFeed();
  const rows = useMemo(() => collapseRepeats(entries.slice(0, ACTIVITY_ROWS)), [entries]);

  if (isLoading && entries.length === 0) return <HomeActivitySkeleton />;

  return (
    <SidebarCard
      title={<span className={HOME_COLUMN_LABEL}>Latest activity</span>}
      className={cn(UNBOXED, 'flex flex-col lg:!min-h-0')}
    >
      {/* Beside the lists the rows get the panel's height over the link and fade
          out where it ends. They don't scroll: the rest are a click away. */}
      <div className={cn('mt-3 lg:!min-h-0 lg:!flex-1', FADE_AT_FOOT)}>
        {entries.length === 0 ? (
          <p className="py-3 text-sm text-gray-500">
            {error ? 'Couldn’t load recent activity.' : 'Nothing yet.'}
          </p>
        ) : (
          <div className="flex flex-col">
            {rows.map(({ entry, count }) => (
              <ActivityCardCompact key={entry.id} entry={entry} sentence repeatCount={count} />
            ))}
          </div>
        )}
      </div>
      {/* As the proposals' See all proposals is. */}
      <div className="mt-3 flex shrink-0 justify-center">
        <Link
          href="/activity"
          className={cn(buttonVariants({ variant: 'ghost', size: 'md' }), 'gap-1.5')}
        >
          See all activity
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </SidebarCard>
  );
}
