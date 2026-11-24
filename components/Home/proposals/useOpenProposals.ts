'use client';

import { useEffect, useState } from 'react';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry } from '@/types/feed';

const FIRST_PAGE = {
  page: 1,
  pageSize: 6,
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
export function useOpenProposals({ enabled }: { readonly enabled: boolean }): OpenProposals {
  const [state, setState] = useState<OpenProposals>({ entries: [], isLoading: true });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void FeedService.getFeed(FIRST_PAGE).then((result) => {
      if (!cancelled) setState({ entries: result.entries, isLoading: false });
    });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return state;
}
