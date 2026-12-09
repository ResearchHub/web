'use client';

import { useEffect, useMemo } from 'react';
import { ActivityFeedList } from './ActivityFeedList';
import { ActivityPostRow } from './ActivityPostRow';
import { groupActivityRows, type ActivityGroupKind } from './lib/activityGrouping.utils';
import { useActivityFeeds } from '@/contexts/ActivityFeedContext';
import { useScrollContainer } from '@/contexts/ScrollContainerContext';
import { useFeedScrollTracking } from '@/hooks/useFeedScrollTracking';

/** Only money is folded: reviews and comments stay one post each, even back to back. */
const GROUPED_KINDS: readonly ActivityGroupKind[] = ['funding'];

export function ActivityPageContent() {
  const scrollContainerRef = useScrollContainer();
  const {
    entries,
    isLoading,
    isLoadingMore,
    hasMore,
    page,
    loadMore,
    activate,
    feedKey,
    restoredScrollPosition,
    hasSavedScrollPosition,
    lastClickedEntryId,
  } = useActivityFeeds();

  useEffect(() => {
    activate();
  }, [activate]);

  // The scroll container belongs to PageLayout, and on a fresh visit it is not
  // at the top of the page: start the feed from the top.
  useEffect(() => {
    if (!hasSavedScrollPosition && scrollContainerRef?.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [hasSavedScrollPosition, scrollContainerRef]);

  const rows = useMemo(() => groupActivityRows(entries, { kinds: GROUPED_KINDS }), [entries]);

  // Tracking stays on the raw entries so the persisted state is grouping-agnostic.
  useFeedScrollTracking({
    feedKey,
    entries,
    hasMore,
    page,
    restoredScrollPosition,
    lastClickedEntryId: lastClickedEntryId ?? undefined,
  });

  return (
    <ActivityFeedList
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      hasMore={hasMore}
      loadMore={loadMore}
      isEmpty={entries.length === 0}
      compactSkeleton
    >
      {rows.map((row) => (
        <ActivityPostRow key={row.key} row={row} />
      ))}
    </ActivityFeedList>
  );
}
