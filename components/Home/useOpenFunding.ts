'use client';

import { useEffect, useState } from 'react';
import { isUnderfundedFoundationRfp } from '@/components/Funding/lib/underfundedFoundationRfp';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { isGrantActive } from '@/types/grant';

/**
 * The same first page /fund asks for (newest 20 of the grant feed), so it is
 * served from the cache the backend keeps warm for it. The Foundation's
 * unfunded placeholders are left out, as on /fund; closed RFPs stay, marked.
 */
const FIRST_PAGE = {
  page: 1,
  pageSize: 20,
  endpoint: 'grant_feed',
  contentType: 'GRANT',
  ordering: 'newest',
} as const;

function isListedRfp(entry: FeedEntry): boolean {
  if (entry.contentType !== 'GRANT') return false;
  const { grant } = entry.content as FeedGrantContent;
  return grant != null && !isUnderfundedFoundationRfp(entry);
}

/** Still taking proposals: open, and not past its deadline. */
export function isOpenRfp(entry: FeedEntry): boolean {
  return isGrantActive((entry.content as FeedGrantContent).grant);
}

export interface OpenFunding {
  /** RFPs, open and closed, newest first. */
  readonly entries: readonly FeedEntry[];
  readonly isLoading: boolean;
  /** The feed goes on past this page (mostly closed RFPs): /fund has them. */
  readonly hasMore: boolean;
}

/** RFPs for the homepage: one request, once. */
export function useOpenFunding(): OpenFunding {
  const [state, setState] = useState<OpenFunding>({ entries: [], isLoading: true, hasMore: false });

  useEffect(() => {
    let cancelled = false;
    void FeedService.getFeed(FIRST_PAGE).then((result) => {
      if (cancelled) return;
      setState({
        entries: result.entries.filter(isListedRfp),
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
