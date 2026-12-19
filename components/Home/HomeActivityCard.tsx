'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { collapseRepeats } from '@/components/Activity/lib/collapseRepeats';
import { buttonVariants } from '@/components/ui/Button';
import { SidebarCard, SidebarCardSkeleton } from '@/components/ui/SidebarCard';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import { cn } from '@/utils/styles';
import { HOME_COLUMN_LABEL } from './homeLayout';

/** No box and no rule: the list sits straight on the page. */
const UNBOXED = 'rounded-none border-0 bg-transparent px-0 pt-0.5 shadow-none';

/** Enough rows to fill the panel on a tall screen; the rest are on the Activity page. */
const ACTIVITY_ROWS = 15;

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

  if (isLoading && entries.length === 0) {
    return <SidebarCardSkeleton rows={6} className={UNBOXED} />;
  }

  return (
    <SidebarCard
      title={<span className={HOME_COLUMN_LABEL}>Latest activity</span>}
      className={cn(UNBOXED, 'flex flex-col lg:!min-h-0')}
    >
      {/* Beside the lists the rows get the panel's height over the link and fade
          out where it ends. They don't scroll: the rest are a click away. */}
      <div className="mt-3 lg:!min-h-0 lg:!flex-1 lg:!overflow-hidden lg:![mask-image:linear-gradient(to_bottom,black_calc(100%_-_56px),transparent)]">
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
