'use client';

import { useCallback, useEffect, useState } from 'react';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry } from '@/types/feed';

/** As many as the homepage shows: two rows of two. */
export const PROPOSALS_SHOWN = 4;

const FIRST_PAGE = {
  page: 1,
  pageSize: PROPOSALS_SHOWN,
  endpoint: 'funding_feed',
  contentType: 'PREREGISTRATION',
  fundraiseStatus: 'OPEN',
} as const;

export interface OpenProposals {
  /** Proposals raising money now, the most raised first. */
  readonly entries: readonly FeedEntry[];
  readonly isLoading: boolean;
  /** Loads them again, as after a contribution moves a total. */
  readonly refresh: () => void;
}

/** The first few proposals raising now, as /fund/proposals lists them: one request, and one per refresh. */
export function useOpenProposals(): OpenProposals {
  const [loaded, setLoaded] = useState<{ entries: readonly FeedEntry[]; isLoading: boolean }>({
    entries: [],
    isLoading: true,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void FeedService.getFeed(FIRST_PAGE).then((result) => {
      if (!cancelled) setLoaded({ entries: result.entries, isLoading: false });
    });
    return () => {
      cancelled = true;
    };
  }, [version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return { ...loaded, refresh };
}
