'use client';

import { useEffect, useMemo } from 'react';
import { isUnderfundedFoundationRfp } from '@/components/Funding/lib/underfundedFoundationRfp';
import { useCachedState } from '@/hooks/useCachedState';
import { FEED_FRESH_FOR_MS } from '@/lib/navigationCache';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { isGrantActive } from '@/types/grant';

/**
 * The newest 20 open RFPs: the grant feed filters them on the server, and
 * caches that page by its status. Closed RFPs are never on the homepage;
 * /fund has them under its open ones, one click away. The Foundation's
 * unfunded placeholders are left out.
 */
const FIRST_PAGE = {
  page: 1,
  pageSize: 20,
  endpoint: 'grant_feed',
  contentType: 'GRANT',
  status: 'OPEN',
  ordering: 'newest',
} as const;

/** An open RFP: still taking proposals, checked again here, since a deadline can pass after the server cached the page. */
function isOpenRfp(entry: FeedEntry): boolean {
  if (entry.contentType !== 'GRANT') return false;
  const { grant } = entry.content as FeedGrantContent;
  return grant != null && isGrantActive(grant);
}

export interface OpenFunding {
  /** Open RFPs, newest first. */
  readonly entries: readonly FeedEntry[];
  readonly isLoading: boolean;
}

/**
 * RFPs for the homepage and /fund: one request, then reused for a few minutes
 * (and always on Back) across both pages. `showAll` keeps the
 * Foundation's unfunded placeholders, for a moderator who asked to see them.
 */
export function useOpenFunding({
  showAll = false,
}: { readonly showAll?: boolean } = {}): OpenFunding {
  const [loaded, setLoaded] = useCachedState<readonly FeedEntry[] | null>('open-rfps', null, {
    freshFor: FEED_FRESH_FOR_MS,
  });
  const hasLoaded = loaded != null;

  useEffect(() => {
    if (hasLoaded) return;
    let cancelled = false;
    void FeedService.getFeed(FIRST_PAGE).then(
      (result) => {
        if (!cancelled) setLoaded(result.entries.filter(isOpenRfp));
      },
      () => {
        if (!cancelled) setLoaded([]);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [hasLoaded, setLoaded]);

  const entries = useMemo(
    () =>
      showAll
        ? (loaded ?? [])
        : (loaded ?? []).filter((entry) => !isUnderfundedFoundationRfp(entry)),
    [loaded, showAll]
  );
  return { entries, isLoading: loaded == null };
}

const FEATURED_PAGE = { ...FIRST_PAGE, ordering: 'featured' } as const;

/**
 * The RFPs moderators featured, in their order: what the homepage opens on.
 * Only those, nothing else; an empty list means nothing is featured, and the
 * homepage then shows its usual order. Kept apart from `useOpenFunding`, so
 * /fund and the other sorts are unchanged.
 */
export function useFeaturedRfps(): OpenFunding {
  const [loaded, setLoaded] = useCachedState<readonly FeedEntry[] | null>('featured-rfps', null, {
    freshFor: FEED_FRESH_FOR_MS,
  });
  const hasLoaded = loaded != null;

  useEffect(() => {
    if (hasLoaded) return;
    let cancelled = false;
    void FeedService.getFeed(FEATURED_PAGE).then(
      (result) => {
        if (!cancelled) setLoaded(result.entries.filter(isOpenRfp));
      },
      () => {
        if (!cancelled) setLoaded([]);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [hasLoaded, setLoaded]);

  return { entries: loaded ?? [], isLoading: loaded == null };
}
