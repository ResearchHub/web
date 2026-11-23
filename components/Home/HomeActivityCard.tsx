'use client';

import Link from 'next/link';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { Button, buttonVariants } from '@/components/ui/Button';
import { SidebarCard, SidebarCardSkeleton } from '@/components/ui/SidebarCard';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import { cn } from '@/utils/styles';

/** No box: a rule on its left beside the cards, on top when it falls under them. */
const OPEN_RAIL =
  'rounded-none border-0 border-t border-gray-200 bg-transparent px-0 pt-6 shadow-none lg:!border-l lg:!border-t-0 lg:!pl-6 lg:!pt-0.5';

/**
 * Recent activity across ResearchHub, as the RFP page's card: 20 rows, each
 * with what it is about, then Load more for the next 20, and once there are
 * no more, a link to the Activity page. Beside the cards it scrolls inside
 * itself, so the page does not grow with it.
 */
export function HomeActivityCard() {
  const { entries, isLoading, isLoadingMore, hasMore, loadMore, error } = useActivityFeed();

  if (isLoading && entries.length === 0) {
    return <SidebarCardSkeleton rows={6} className={OPEN_RAIL} />;
  }

  return (
    <SidebarCard
      title={
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-green-600" />
          Activity
        </span>
      }
      className={cn(OPEN_RAIL, 'flex flex-col lg:!max-h-[calc(100vh-var(--top-bar-height)-40px)]')}
    >
      {entries.length === 0 ? (
        <p className="py-3 text-sm text-gray-500">
          {error ? 'Couldn’t load recent activity.' : 'Nothing yet.'}
        </p>
      ) : (
        <div className="mt-3 flex flex-col lg:!min-h-0 lg:!flex-1 lg:!overflow-y-auto lg:!overscroll-contain">
          {entries.map((entry) => (
            <ActivityCardCompact key={entry.id} entry={entry} sentence />
          ))}
        </div>
      )}
      {hasMore ? (
        <Button
          variant="outlined"
          size="sm"
          onClick={() => void loadMore()}
          disabled={isLoadingMore}
          className="mt-3 w-full shrink-0"
        >
          {isLoadingMore ? 'Loading…' : 'Load more'}
        </Button>
      ) : (
        <Link
          href="/activity"
          className={cn(
            buttonVariants({ variant: 'outlined', size: 'sm' }),
            'mt-3 w-full shrink-0'
          )}
        >
          See all activity
        </Link>
      )}
    </SidebarCard>
  );
}
