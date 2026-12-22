'use client';

import { useEffect, useMemo } from 'react';
import { ActivityFeedList } from './ActivityFeedList';
import { ActivityPostRow } from './ActivityPostRow';
import { groupActivityPosts } from './lib/activityGrouping.utils';
import { DidNotLoad } from '@/components/DidNotLoad';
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
      emptyState={error && <DidNotLoad what="Activity" onRetry={retry} />}
    >
      {rows.map((row) => (
        <ActivityPostRow key={row.key} row={row} />
      ))}
    </ActivityFeedList>
  );
}
