'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useCachedState } from '@/hooks/useCachedState';
import { AuthorService } from '@/services/author.service';
import type { FundingGivenRow } from '@/types/authorProfileSummary';

const PAGE_SIZE = 20;

interface Loaded {
  readonly rows: readonly FundingGivenRow[];
  readonly pages: number;
  readonly hasMore: boolean;
}

/**
 * The works an author gave to, largest gift first, a page at a time: the
 * first page once `enabled`, the next on each `loadMore`. Back to the profile
 * shows the pages loaded before, without a request.
 */
export function useAuthorFundingGiven(authorId: number, enabled: boolean) {
  const [loaded, setLoaded] = useCachedState<Loaded | null>(`funding-given:${authorId}`, null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const hasLoaded = loaded != null;

  useEffect(() => {
    if (!enabled || hasLoaded) return;
    let cancelled = false;
    AuthorService.getFundingGiven(authorId, { pageSize: PAGE_SIZE }).then(
      (page) => {
        if (!cancelled) setLoaded({ rows: page.rows, pages: 1, hasMore: page.hasMore });
      },
      () => {
        if (!cancelled) setLoaded({ rows: [], pages: 1, hasMore: false });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [authorId, enabled, hasLoaded, setLoaded]);

  const loadMore = useCallback(() => {
    if (!loaded?.hasMore || isLoadingMore) return;
    const next = loaded.pages + 1;
    setIsLoadingMore(true);
    AuthorService.getFundingGiven(authorId, { page: next, pageSize: PAGE_SIZE })
      .then(
        (page) =>
          setLoaded((current) =>
            current && current.pages === next - 1
              ? { rows: [...current.rows, ...page.rows], pages: next, hasMore: page.hasMore }
              : current
          ),
        () => toast.error("Couldn't load more. Please try again.")
      )
      .finally(() => setIsLoadingMore(false));
  }, [authorId, loaded, isLoadingMore, setLoaded]);

  return {
    rows: loaded?.rows ?? [],
    isLoading: enabled && !hasLoaded,
    hasMore: loaded?.hasMore ?? false,
    isLoadingMore,
    loadMore,
  };
}
