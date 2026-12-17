'use client';

import { useCallback, useEffect } from 'react';
import { useCachedState } from '@/hooks/useCachedState';
import { FEED_FRESH_FOR_MS } from '@/lib/navigationCache';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry } from '@/types/feed';

/** As many as the homepage shows: three rows of two. */
export const PROPOSALS_SHOWN = 6;

/** The orders the funding feed sorts proposals in, as /proposals offers them. */
export type ProposalSort = 'featured' | 'best' | 'newest' | 'amount_raised' | 'most_applicants';

export const PROPOSAL_SORTS: readonly { readonly key: ProposalSort; readonly label: string }[] = [
  { key: 'best', label: 'Best' },
  { key: 'newest', label: 'Newest' },
  { key: 'amount_raised', label: 'Most raised' },
  { key: 'most_applicants', label: 'Most funders' },
];

/** The homepage's orders: Featured first, the moderators' picks in their order, then the rest. */
export const HOME_PROPOSAL_SORTS: readonly {
  readonly key: ProposalSort;
  readonly label: string;
}[] = [{ key: 'featured', label: 'Featured' }, ...PROPOSAL_SORTS];

/** What Featured falls back to when moderators have featured nothing. */
const FEATURED_FALLBACK: ProposalSort = 'best';

// A page already being fetched is shared, so Featured's fallback and the list
// never ask for the same page twice at once.
const inFlight = new Map<ProposalSort, Promise<readonly FeedEntry[]>>();

const loadPage = (sort: ProposalSort): Promise<readonly FeedEntry[]> => {
  const pending = inFlight.get(sort);
  if (pending) return pending;
  const request = fetchPage(sort).finally(() => inFlight.delete(sort));
  inFlight.set(sort, request);
  return request;
};

const fetchPage = (sort: ProposalSort): Promise<readonly FeedEntry[]> =>
  FeedService.getFeed({
    page: 1,
    pageSize: PROPOSALS_SHOWN,
    endpoint: 'funding_feed',
    contentType: 'PREREGISTRATION',
    fundraiseStatus: 'OPEN',
    ordering: sort,
  }).then(
    (result) => result.entries,
    () => []
  );

type Pages = Partial<Record<ProposalSort, readonly FeedEntry[]>>;

export interface OpenProposals {
  /** Proposals raising money now, in the order asked for, or the last order shown while it loads. */
  readonly entries: readonly FeedEntry[];
  /** Nothing to show yet: no page has come back. */
  readonly isLoading: boolean;
  /** A new order is loading over the one shown. */
  readonly isSorting: boolean;
  /** Loads the order shown again, as after a contribution moves a total. */
  readonly refresh: () => void;
}

/** The homepage's proposals, with the order actually shown. */
export interface HomeProposals extends OpenProposals {
  /** The order shown: the one asked for, or Best when Featured came back empty. */
  readonly sort: ProposalSort;
  /** Featured loaded and nothing is featured. */
  readonly featuredEmpty: boolean;
  /** Featured has loaded, so whether anything is featured is known. */
  readonly featuredKnown: boolean;
}

/**
 * The first few proposals raising now, sorted by the server: one request per
 * order the first time it is picked, and none until `enabled` (the
 * section nears the screen). An order already loaded shows again at once, as
 * do all of them for a few minutes after leaving the page, and always on Back.
 */
export function useOpenProposals(requestedSort: ProposalSort, enabled: boolean): HomeProposals {
  const [pages, setPages] = useCachedState<Pages>(
    'home:proposals',
    {},
    {
      freshFor: FEED_FRESH_FOR_MS,
    }
  );
  // The order last on screen, shown while another loads so the grid does not
  // flash back to skeletons.
  const [shownSort, setShownSort] = useCachedState<ProposalSort | null>(
    'home:proposals:shown',
    null,
    { freshFor: FEED_FRESH_FOR_MS }
  );
  const featuredEmpty = pages.featured?.length === 0;
  const sort = requestedSort === 'featured' && featuredEmpty ? FEATURED_FALLBACK : requestedSort;
  const page = pages[sort];

  // On Featured, Best loads alongside it, as RFPs load Newest alongside theirs:
  // with nothing featured, the fallback is there with no second wait.
  const fallbackPage = pages[FEATURED_FALLBACK];
  const prefetchFallback = requestedSort === 'featured' && !featuredEmpty;
  useEffect(() => {
    if (!enabled || !prefetchFallback || fallbackPage) return;
    let cancelled = false;
    void loadPage(FEATURED_FALLBACK).then((entries) => {
      if (cancelled) return;
      setPages((loaded) => ({ ...loaded, [FEATURED_FALLBACK]: entries }));
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, prefetchFallback, fallbackPage, setPages]);

  useEffect(() => {
    if (!enabled || page) return;
    let cancelled = false;
    void loadPage(sort).then((entries) => {
      if (cancelled) return;
      setPages((loaded) => ({ ...loaded, [sort]: entries }));
      setShownSort(sort);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, sort, page, setPages, setShownSort]);

  // Totals moved, so every other order loaded is stale too: drop them.
  const refresh = useCallback(() => {
    void loadPage(sort).then((entries) => setPages({ [sort]: entries }));
  }, [sort, setPages]);

  const fallback = shownSort ? pages[shownSort] : undefined;
  return {
    entries: page ?? fallback ?? [],
    isLoading: !page && !fallback,
    isSorting: !page && !!fallback,
    refresh,
    sort,
    featuredEmpty,
    featuredKnown: pages.featured !== undefined,
  };
}
