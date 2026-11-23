'use client';

import { useEffect, useState } from 'react';
import { isUnderfundedFoundationRfp } from '@/components/Funding/lib/underfundedFoundationRfp';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { isGrantActive } from '@/types/grant';

/**
 * The same first page /fund asks for (newest 20 of the grant feed), so it is
 * served from the cache the backend keeps warm for it. Closed RFPs and the
 * Foundation's unfunded placeholders are left out, as on /fund.
 */
const FIRST_PAGE = {
  page: 1,
  pageSize: 20,
  endpoint: 'grant_feed',
  contentType: 'GRANT',
  ordering: 'newest',
} as const;

export function isOpenRfp(entry: FeedEntry): boolean {
  if (entry.contentType !== 'GRANT') return false;
  const { grant } = entry.content as FeedGrantContent;
  return grant != null && isGrantActive(grant) && !isUnderfundedFoundationRfp(entry);
}

export interface OpenFunding {
  /** Open RFPs, newest first. */
  readonly entries: readonly FeedEntry[];
  readonly isLoading: boolean;
  /** The feed goes on past this page (mostly closed RFPs): /fund has them. */
  readonly hasMore: boolean;
}

/** Open funding opportunities for the homepage: one request, once. */
export function useOpenFunding(): OpenFunding {
  const [state, setState] = useState<OpenFunding>({ entries: [], isLoading: true, hasMore: false });

  useEffect(() => {
    let cancelled = false;
    void FeedService.getFeed(FIRST_PAGE).then((result) => {
      if (cancelled) return;
      setState({
        entries: result.entries.filter(isOpenRfp),
        isLoading: false,
        hasMore: result.hasMore,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
