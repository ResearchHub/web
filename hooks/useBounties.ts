import { useState, useEffect, useMemo, useRef } from 'react';
import { useKeep, useRestored } from '@/hooks/useCachedState';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { FeedEntry } from '@/types/feed';
import { BountyService } from '@/services/bounty.service';

/** What the list had loaded, kept for Back to the page. */
interface Snapshot {
  readonly entries: FeedEntry[];
  readonly hasMore: boolean;
  readonly page: number;
  readonly total: number;
}

export const useBounties = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Read sort from URL params, default to newest
  const sortFromUrl = searchParams.get('sort') || '-created_date';

  const snapshotKey = `bounties:${pathname}:${sortFromUrl}`;
  const restoredState = useRestored<Snapshot>(snapshotKey);

  const initialEntries = restoredState?.entries || [];
  const initialHasMore = restoredState?.hasMore ?? false;
  const initialPage = restoredState?.page ?? 1;
  const hasRestoredEntries = restoredState !== null;

  const [entries, setEntries] = useState<FeedEntry[]>(initialEntries);
  const [isLoading, setIsLoading] = useState(!hasRestoredEntries);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [total, setTotal] = useState(restoredState?.total ?? 0);
  const [page, setPage] = useState(initialPage);
  const [sort, setSort] = useState<string>(sortFromUrl);
  const hasInitialFetchRef = useRef<boolean>(false);
  const previousSortRef = useRef<string>(sortFromUrl);
  const isFetchingRef = useRef<boolean>(false);

  // Sync sort state with URL params (don't inject default into URL)
  useEffect(() => {
    if (sortFromUrl !== sort) {
      setSort(sortFromUrl);
    }
  }, [sortFromUrl, sort]);

  const fetchBounties = async (reset = false) => {
    if (reset) {
      setEntries([]);
    }
    setIsLoading(true);
    try {
      const currentPage = reset ? 1 : page;
      const status = 'OPEN';

      const result = await BountyService.fetchBounties({
        status,
        sort,
        onlyParentBounties: true,
        page: currentPage,
        pageSize: 10,
      });

      if (reset) {
        setEntries(result.entries);
      } else {
        setEntries((prev) => [...prev, ...result.entries]);
      }

      setHasMore(result.hasMore);
      setTotal(result.total);

      if (!reset) {
        setPage(currentPage + 1);
      } else {
        setPage(2);
      }
    } catch (error) {
      console.error('[useBounties] Error fetching bounties:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSortChange = (newSort: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', newSort);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  const loadMore = () => {
    fetchBounties();
  };

  useEffect(() => {
    if (hasRestoredEntries && entries.length > 0) {
      hasInitialFetchRef.current = true;
      previousSortRef.current = sort;
      return;
    }

    if (isFetchingRef.current) {
      return;
    }

    const sortChanged = previousSortRef.current !== sort;

    if (!hasInitialFetchRef.current || sortChanged) {
      previousSortRef.current = sort;

      hasInitialFetchRef.current = true;
      isFetchingRef.current = true;
      setPage(1);
      fetchBounties(true).finally(() => {
        isFetchingRef.current = false;
      });
    }
  }, [sort]);

  const snapshot = useMemo<Snapshot | null>(
    () => (entries.length > 0 && !isLoading ? { entries, hasMore, page, total } : null),
    [entries, hasMore, page, total, isLoading]
  );
  // Kept under the sort it was loaded with, which the URL holds.
  useKeep(`bounties:${pathname}:${sort}`, snapshot);

  return {
    entries,
    isLoading,
    hasMore,
    loadMore,
    sort,
    handleSortChange,
    page,
    total,
  };
};
