import { useState, useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { FeedEntry } from '@/types/feed';
import { FeedService } from '@/services/feed.service';
import { useSession } from 'next-auth/react';
import { useKeep, useRestored } from './useCachedState';

/** What the feed had loaded, kept for Back to the page. */
interface Snapshot {
  readonly entries: FeedEntry[];
  readonly hasMore: boolean;
  readonly page: number;
}

export type FeedTab = 'following' | 'latest' | 'popular' | 'journal';
export type FundingTab = 'all' | 'open' | 'closed';
export type FeedSource = 'all' | 'researchhub';

interface UseFeedOptions {
  hubSlug?: string;
  contentType?: string;
  source?: FeedSource;
  endpoint?: 'feed' | 'funding_feed' | 'grant_feed' | 'journal_v2_feed';
  fundraiseStatus?: 'OPEN' | 'CLOSED';
  grantId?: number;
  createdBy?: number;
  ordering?: string;
  filter?: string;
  userId?: string;
  viewAsUserId?: number;
  isDebugMode?: boolean;
  initialData?: {
    entries: FeedEntry[];
    hasMore: boolean;
  };
  /**
   * Defer the initial fetch until set true. Useful when a parent param
   * (e.g. createdBy) needs to resolve from another async source first,
   * so we don't double-fire — once with undefined, once with the value.
   */
  enabled?: boolean;
}

export const useFeed = (activeTab: FeedTab | FundingTab, options: UseFeedOptions = {}) => {
  const { status } = useSession();
  // Two feeds on one page (My Funding has two) are told apart by what they ask for.
  const query = JSON.stringify(options, (key, value) =>
    key === 'initialData' || key === 'enabled' ? undefined : value
  );
  const snapshotKey = `feed:${usePathname()}:${activeTab}:${query}`;
  const restoredState = useRestored<Snapshot>(snapshotKey);

  const initialEntries = restoredState?.entries || options.initialData?.entries || [];
  const initialHasMore = restoredState?.hasMore ?? options.initialData?.hasMore ?? false;
  const initialPage = restoredState?.page ?? 1;
  const hasRestoredEntries = restoredState !== null;

  const [entries, setEntries] = useState<FeedEntry[]>(initialEntries);
  const [isLoading, setIsLoading] = useState(!hasRestoredEntries && !options.initialData);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(initialPage);
  const [currentTab, setCurrentTab] = useState<FeedTab | FundingTab>(activeTab);
  const [currentOptions, setCurrentOptions] = useState<UseFeedOptions>(options);
  const [hasAttemptedLoad, setHasAttemptedLoad] = useState(
    initialEntries.length > 0 || initialHasMore
  );

  useEffect(() => {
    if (status === 'loading') {
      return;
    }

    if (options.enabled === false) {
      return;
    }

    if (hasRestoredEntries && entries.length > 0) {
      return;
    }

    if (
      options.initialData &&
      entries.length === options.initialData.entries.length &&
      page === 1
    ) {
      return;
    }

    if (currentTab !== activeTab) {
      setCurrentTab(activeTab);
      setHasAttemptedLoad(false);
      setPage(1);
      loadFeed();
    } else if (!hasAttemptedLoad && page === 1) {
      loadFeed();
    }
  }, [
    status,
    activeTab,
    hasRestoredEntries,
    page,
    currentTab,
    options.initialData,
    options.enabled,
    isLoading,
    hasAttemptedLoad,
  ]);

  useEffect(() => {
    const relevantOptionsChanged =
      options.hubSlug !== currentOptions.hubSlug ||
      options.contentType !== currentOptions.contentType ||
      options.source !== currentOptions.source ||
      options.endpoint !== currentOptions.endpoint ||
      options.fundraiseStatus !== currentOptions.fundraiseStatus ||
      options.grantId !== currentOptions.grantId ||
      options.createdBy !== currentOptions.createdBy ||
      options.ordering !== currentOptions.ordering ||
      options.isDebugMode !== currentOptions.isDebugMode ||
      options.filter !== currentOptions.filter ||
      options.userId !== currentOptions.userId ||
      options.viewAsUserId !== currentOptions.viewAsUserId;

    if (relevantOptionsChanged) {
      setCurrentOptions(options);
      setHasAttemptedLoad(false);
      setPage(1);
    }
  }, [options, currentTab, activeTab]);

  const loadFeed = async () => {
    setHasAttemptedLoad(true);
    setEntries([]);
    setIsLoading(true);
    setError(null);

    try {
      const isHomeFeedTab =
        activeTab === 'popular' || activeTab === 'following' || activeTab === 'latest';

      const feedView = isHomeFeedTab ? activeTab : undefined;

      const result = await FeedService.getFeed({
        page: 1,
        pageSize: 20,
        feedView,
        hubSlug: options.hubSlug,
        contentType: options.contentType,
        source: options.source,
        endpoint: options.endpoint,
        fundraiseStatus: options.fundraiseStatus,
        grantId: options.grantId,
        createdBy: options.createdBy,
        ordering: options.ordering,
        includeHotScoreBreakdown: options.isDebugMode,
        filter: options.filter,
        userId: options.userId,
        viewAsUserId: options.viewAsUserId,
      });

      setEntries(result.entries);
      setHasMore(result.hasMore);
      setPage(1);
    } catch (error) {
      const nextError = error instanceof Error ? error : new Error('Failed to load feed');
      console.error('Error loading feed:', nextError);
      setError(nextError);
      setPage(1);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMore = async () => {
    if (!hasMore || isLoading) return;

    setIsLoading(true);
    setError(null);
    try {
      const nextPage = page + 1;
      const isHomeFeedTab =
        activeTab === 'popular' || activeTab === 'following' || activeTab === 'latest';

      const feedView = isHomeFeedTab ? activeTab : undefined;

      const result = await FeedService.getFeed({
        page: nextPage,
        pageSize: 20,
        feedView,
        hubSlug: options.hubSlug,
        contentType: options.contentType,
        source: options.source,
        endpoint: options.endpoint,
        fundraiseStatus: options.fundraiseStatus,
        grantId: options.grantId,
        createdBy: options.createdBy,
        ordering: options.ordering,
        includeHotScoreBreakdown: options.isDebugMode,
        filter: options.filter,
        userId: options.userId,
        viewAsUserId: options.viewAsUserId,
      });
      setEntries((prev) => [...prev, ...result.entries]);
      setHasMore(result.hasMore);
      setPage(nextPage);
    } catch (error) {
      const nextError =
        error instanceof Error ? error : new Error('Failed to load more feed items');
      console.error('Error loading more feed items:', nextError);
      setError(nextError);
    } finally {
      setIsLoading(false);
    }
  };

  const snapshot = useMemo<Snapshot | null>(
    () => (entries.length > 0 && !isLoading ? { entries, hasMore, page } : null),
    [entries, hasMore, page, isLoading]
  );
  useKeep(snapshotKey, snapshot);

  return {
    entries,
    isLoading,
    error,
    hasMore,
    loadMore,
    refresh: loadFeed,
    page,
  };
};
