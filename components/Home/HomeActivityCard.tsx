'use client';

import Link from 'next/link';
import { ActivityCardCompact } from '@/components/Activity/cards/ActivityCardCompact';
import { Button, buttonVariants } from '@/components/ui/Button';
import { SidebarCard, SidebarCardSkeleton } from '@/components/ui/SidebarCard';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import { cn } from '@/utils/styles';

/** No box and no rule: the list sits straight on the page. */
const UNBOXED = 'rounded-none border-0 bg-transparent px-0 pt-0.5 shadow-none';

/**
 * Recent activity across ResearchHub, as the RFP page's card: 20 rows, each
 * with what it is about, then Load more for the next 20, and once there are
 * no more, a link to the Activity page. Beside the cards it scrolls inside
 * itself, so the page does not grow with it.
 */
export function HomeActivityCard() {
  const { entries, isLoading, isLoadingMore, hasMore, loadMore, error } = useActivityFeed();

  if (isLoading && entries.length === 0) {
    return <SidebarCardSkeleton rows={6} className={UNBOXED} />;
  }

  return (
    <SidebarCard
      title={
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          Activity
        </span>
      }
      className={cn(UNBOXED, 'flex flex-col lg:!max-h-[calc(100vh-var(--top-bar-height)-40px)]')}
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
