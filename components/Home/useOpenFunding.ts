'use client';

import { useEffect, useState } from 'react';
import { isUnderfundedFoundationRfp } from '@/components/Funding/lib/underfundedFoundationRfp';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { isGrantActive } from '@/types/grant';

/**
 * The newest 20 open RFPs: the grant feed filters them on the server, and
 * caches that page by its status. Completed RFPs are never on the homepage;
 * /fund has them, one click away. The Foundation's unfunded placeholders are
 * left out, as on /fund.
 */
const FIRST_PAGE = {
  page: 1,
  pageSize: 20,
  endpoint: 'grant_feed',
  contentType: 'GRANT',
  status: 'OPEN',
  ordering: 'newest',
} as const;

function isListedRfp(entry: FeedEntry): boolean {
  if (entry.contentType !== 'GRANT') return false;
  const { grant } = entry.content as FeedGrantContent;
  // Still taking proposals, checked again here: a deadline can pass after the
  // server cached the page.
  return grant != null && isGrantActive(grant) && !isUnderfundedFoundationRfp(entry);
}

export interface OpenFunding {
  /** Open RFPs, newest first. */
  readonly entries: readonly FeedEntry[];
  readonly isLoading: boolean;
}

/** RFPs for the homepage: one request, once. */
export function useOpenFunding(): OpenFunding {
  const [state, setState] = useState<OpenFunding>({ entries: [], isLoading: true });

  useEffect(() => {
    let cancelled = false;
    void FeedService.getFeed(FIRST_PAGE).then((result) => {
      if (cancelled) return;
      setState({
        entries: result.entries.filter(isListedRfp),
        isLoading: false,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
