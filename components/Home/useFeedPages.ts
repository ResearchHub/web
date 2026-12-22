'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useCachedState } from '@/hooks/useCachedState';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry } from '@/types/feed';

/** Which list to load: everything FeedService.getFeed takes but the page. */
export type FeedQuery = Omit<
  NonNullable<Parameters<typeof FeedService.getFeed>[0]>,
  'page' | 'pageSize'
>;

/** Cards a page of a list adds: six rows of two. */
export const PAGE_CARDS = 12;

/** The most cards a list holds, however often Show more is pressed: under the API's 100 a page. */
const MAX_CARDS = 96;

interface Loaded {
  /** The query these pages answer, as its JSON. */
  readonly key: string;
  readonly entries: readonly FeedEntry[];
  readonly pages: number;
  readonly hasMore: boolean;
}

const fetchPage = (key: string, page: number, pageSize: number) =>
  FeedService.getFeed({ ...(JSON.parse(key) as FeedQuery), page, pageSize });

/** The cards already there, then the new page's, without any that are there already. */
function append(entries: readonly FeedEntry[], more: readonly FeedEntry[]): readonly FeedEntry[] {
  const ids = new Set(entries.map((entry) => entry.id));
  return [...entries, ...more.filter((entry) => !ids.has(entry.id))];
}

export interface FeedPages {
  /** Every card loaded, in the server's order; the last query's while a new one loads. */
  readonly entries: readonly FeedEntry[];
  /** Nothing to show yet: no page has come back. */
  readonly isLoading: boolean;
  /** A new query (another sort) is loading over the cards shown. */
  readonly isSorting: boolean;
  readonly isLoadingMore: boolean;
  /** The server has more, and the list is under its limit. */
  readonly hasMore: boolean;
  /** Adds the next page: one request. */
  readonly loadMore: () => void;
  /** Loads the pages shown again, in one request, as after a contribution moves a total. */
  readonly refresh: () => void;
}

/**
 * One list of a feed, a page at a time: the first page once `enabled`, the
 * next each time `loadMore` is called, up to 96 cards. A new query (another
 * sort) starts again from its first page, keeping the cards shown until it
 * comes back. Back to the page shows the cards loaded before, Show more
 * pages included, without a request.
 */
export function useFeedPages(
  query: FeedQuery,
  enabled = true,
  /** Cards a page adds; twelve unless the list asks for fewer. */
  pageCards = PAGE_CARDS
): FeedPages {
  const key = JSON.stringify(query);
  // One slot per list, named by the query it started with.
  const [cacheKey] = useState(() => `feed-pages:${key}`);
  const [loaded, setLoaded] = useCachedState<Loaded | null>(cacheKey, null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadedKey = loaded?.key;

  useEffect(() => {
    if (!enabled || loadedKey === key) return;
    let cancelled = false;
    void fetchPage(key, 1, pageCards).then(
      (result) => {
        if (cancelled) return;
        setLoaded({ key, entries: result.entries, pages: 1, hasMore: result.hasMore });
      },
      () => {
        // As on the homepage: a list that fails to load shows as empty.
        if (!cancelled) setLoaded({ key, entries: [], pages: 1, hasMore: false });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [enabled, key, loadedKey, setLoaded, pageCards]);

  const loadMore = useCallback(() => {
    if (!loaded || loaded.key !== key || !loaded.hasMore || isLoadingMore) return;
    const { key: at, pages } = loaded;
    setIsLoadingMore(true);
    fetchPage(at, pages + 1, pageCards)
      .then(
        (result) =>
          setLoaded((current) => {
            if (current?.key !== at || current.pages !== pages) return current;
            const entries = append(current.entries, result.entries);
            return {
              key: at,
              entries,
              pages: pages + 1,
              hasMore: result.hasMore && entries.length < MAX_CARDS,
            };
          }),
        () => toast.error("Couldn't load more. Please try again.")
      )
      .finally(() => setIsLoadingMore(false));
  }, [loaded, key, isLoadingMore, setLoaded, pageCards]);

  const refresh = useCallback(() => {
    if (!loaded) return;
    const { key: at, pages } = loaded;
    fetchPage(at, 1, pages * pageCards).then(
      (result) =>
        setLoaded((current) =>
          current?.key === at
            ? {
                key: at,
                entries: result.entries,
                pages,
                hasMore: result.hasMore && result.entries.length < MAX_CARDS,
              }
            : current
        ),
      // The old totals stay; the next load has the new ones.
      () => undefined
    );
  }, [loaded, setLoaded, pageCards]);

  const isSorting = loaded != null && loaded.key !== key;
  return {
    entries: loaded?.entries ?? [],
    isLoading: loaded == null,
    isSorting,
    isLoadingMore,
    hasMore: !isSorting && (loaded?.hasMore ?? false),
    loadMore,
    refresh,
  };
}
