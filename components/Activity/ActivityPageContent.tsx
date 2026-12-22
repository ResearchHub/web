'use client';

import { useEffect, useMemo } from 'react';
import { ActivityFeedList } from './ActivityFeedList';
import { ActivityPostRow } from './ActivityPostRow';
import { groupActivityPosts } from './lib/activityGrouping.utils';
import { Button } from '@/components/ui/Button';
import { useActivityFeeds } from '@/contexts/ActivityFeedContext';
import { useScrollContainer } from '@/contexts/ScrollContainerContext';
import { isHistoryNavigationTo } from '@/lib/navigationCache';

export function ActivityPageContent() {
  const scrollContainerRef = useScrollContainer();
  const { entries, isLoading, isLoadingMore, hasMore, loadMore, error, retry, activate } =
    useActivityFeeds();

  useEffect(() => {
    activate();
  }, [activate]);

  // The scroll container belongs to PageLayout, and on a fresh visit it is not
  // at the top of the page: start the feed from the top. Back and Forward are
  // left to PageLayout, which puts the reader where they were.
  useEffect(() => {
    if (!isHistoryNavigationTo() && scrollContainerRef?.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [scrollContainerRef]);

  const rows = useMemo(() => groupActivityPosts(entries), [entries]);

  return (
    <ActivityFeedList
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      hasMore={hasMore}
      loadMore={loadMore}
      isEmpty={entries.length === 0}
      compactSkeleton
      emptyState={
        error && (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="text-gray-500">Activity didn’t load.</p>
            <Button variant="outlined" size="sm" onClick={retry}>
              Try again
            </Button>
          </div>
        )
      }
    >
      {rows.map((row) => (
        <ActivityPostRow key={row.key} row={row} />
      ))}
    </ActivityFeedList>
  );
}
