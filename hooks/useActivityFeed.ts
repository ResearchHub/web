'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { FeedEntry } from '@/types/feed';
import { ActivityService, ActivityCommentType, ActivityScope } from '@/services/activity.service';
import { useCachedState } from '@/hooks/useCachedState';
import { FEED_FRESH_FOR_MS } from '@/lib/navigationCache';

interface UseActivityFeedOptions {
  /** Author profile id, to read one author's activity instead of the site-wide feed. */
  authorId?: number;
  contentType?: string;
  /** Pass a stable reference: a new array on every render restarts the feed. */
  commentTypes?: readonly ActivityCommentType[];
  scope?: ActivityScope;
  grantId?: number | string;
  /** One document's activity; with `grantId`, its part of the grant's. */
  unifiedDocumentId?: number | string;
  disableCache?: boolean;
  enabled?: boolean;
  /** Site-wide feed only; the service's default otherwise. */
  pageSize?: number;
}

/** What the feed had loaded, kept so coming back to the page shows it again. */
interface Loaded {
  readonly entries: FeedEntry[];
  readonly hasMore: boolean;
  readonly page: number;
  readonly count: number;
}

/**
 * One activity feed, a page at a time. Back to its page shows the pages
 * already loaded, without a request; the site-wide feed (the homepage's panel
 * and /activity) is also reused on any visit for a few minutes.
 */
export function useActivityFeed({
  authorId,
  contentType,
  commentTypes,
  scope,
  grantId,
  unifiedDocumentId,
  disableCache = false,
  enabled = true,
  pageSize,
}: UseActivityFeedOptions = {}) {
  const cacheKey = [
    'activity',
    authorId ?? '',
    contentType ?? '',
    commentTypes?.join(',') ?? '',
    scope ?? '',
    grantId ?? '',
    unifiedDocumentId ?? '',
    pageSize ?? '',
  ].join(':');
  const siteWide = authorId == null && grantId == null && unifiedDocumentId == null;
  const [loaded, setLoaded] = useCachedState<Loaded | null>(cacheKey, null, {
    freshFor: siteWide && !disableCache ? FEED_FRESH_FOR_MS : 0,
  });

  const [isLoading, setIsLoading] = useState(loaded == null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pageRef = useRef(loaded?.page ?? 1);
  // Skip the first fetch when the feed came back from memory; a later change
  // of what to fetch (scope, grant) still fetches.
  const skipNextFetchRef = useRef(loaded != null);

  const fetchPage = useCallback(
    (pageNumber: number) =>
      authorId
        ? ActivityService.getAuthorActivity(authorId, {
            page: pageNumber,
            contentType,
            commentTypes,
            scope,
            disableCache,
          })
        : ActivityService.getActivity({
            page: pageNumber,
            pageSize,
            scope,
            grantId,
            unifiedDocumentId,
            disableCache,
          }),
    [authorId, contentType, commentTypes, scope, grantId, unifiedDocumentId, disableCache, pageSize]
  );

  const fetchInitial = useCallback(async () => {
    setLoaded(null);
    setIsLoading(true);
    setError(null);
    pageRef.current = 1;

    try {
      const result = await fetchPage(1);
      setLoaded({ entries: result.entries, hasMore: result.hasMore, page: 1, count: result.count });
    } catch (error) {
      const nextError = error instanceof Error ? error : new Error('Failed to fetch activity feed');
      console.error('Error fetching activity feed:', nextError);
      setError(nextError);
    } finally {
      setIsLoading(false);
    }
  }, [fetchPage, setLoaded]);

  useEffect(() => {
    if (enabled === false) return;
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    fetchInitial();
  }, [enabled, fetchInitial]);

  const hasMore = loaded?.hasMore ?? false;

  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    setError(null);
    const nextPage = pageRef.current + 1;

    try {
      const result = await fetchPage(nextPage);
      setLoaded((prev) => {
        const entries = [...(prev?.entries ?? []), ...result.entries];
        return { entries, hasMore: result.hasMore, page: nextPage, count: entries.length };
      });
      pageRef.current = nextPage;
    } catch (error) {
      const nextError = error instanceof Error ? error : new Error('Failed to load more activity');
      console.error('Error loading more activity:', nextError);
      setError(nextError);
      // Lists ask for more whenever their end is in view, so a failing page would be asked for
      // over and over.
      setLoaded((prev) => prev && { ...prev, hasMore: false });
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoading, isLoadingMore, hasMore, fetchPage, setLoaded]);

  return {
    entries: loaded?.entries ?? EMPTY,
    // While deferred, keep the loading UI unless the feed came back from memory.
    isLoading: enabled === false ? loaded == null : isLoading,
    error,
    isLoadingMore,
    hasMore,
    count: loaded?.count ?? 0,
    page: loaded?.page ?? 1,
    loadMore,
    /** Asks for the first page again, after it failed. */
    retry: fetchInitial,
  };
}

const EMPTY: FeedEntry[] = [];
