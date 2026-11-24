'use client';

import { useEffect, useState } from 'react';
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
}

/** The first few proposals raising now, as /fund/proposals lists them: one request, once. */
export function useOpenProposals(): OpenProposals {
  const [state, setState] = useState<OpenProposals>({ entries: [], isLoading: true });

  useEffect(() => {
    let cancelled = false;
    void FeedService.getFeed(FIRST_PAGE).then((result) => {
      if (!cancelled) setState({ entries: result.entries, isLoading: false });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
