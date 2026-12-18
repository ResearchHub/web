'use client';

import { useEffect, useMemo } from 'react';
import { useCachedState } from '@/hooks/useCachedState';
import { FEED_FRESH_FOR_MS } from '@/lib/navigationCache';
import { FeedService } from '@/services/feed.service';
import type { FeedEntry, FeedPostContent } from '@/types/feed';

/** A scientist with a funded proposal. */
export interface FundedPerson {
  readonly id: number;
  readonly name: string;
  readonly photo: string;
}

export interface FundedPeople {
  /** Everyone with an uploaded photo, the best-funded first. */
  readonly people: readonly FundedPerson[];
  readonly isLoading: boolean;
}

/**
 * The funded proposals are read as the backend keeps them cached: without an
 * ordering, 20 a page, pages 1 to 20 (`FEED_CACHE_PAGE_SIZE` and
 * `FUNDING_FEED_WARM_SPECS` in researchhub-backend). Any other shape is built
 * on each request, which takes seconds (one page of 100 took 8 to 12).
 */
const PAGE_SIZE = 20;
/** Three pages, read side by side, hold enough faces for the wall (34 in December 2026). */
const PAGES = [1, 2, 3];

/** The funded proposals on those pages; a page that fails is left out. */
async function fetchFunded(): Promise<FeedEntry[]> {
  const pages = await Promise.allSettled(
    PAGES.map((page) =>
      FeedService.getFeed({
        endpoint: 'funding_feed',
        contentType: 'PREREGISTRATION',
        fundraiseStatus: 'CLOSED',
        page,
        pageSize: PAGE_SIZE,
      })
    )
  );
  return pages.flatMap((result) => (result.status === 'fulfilled' ? result.value.entries : []));
}

/**
 * A photo the scientist uploaded to ResearchHub. Google sign-in pictures are
 * left out: for people without one Google sends a letter on a colour, and its
 * address doesn't tell the two apart.
 */
const isUploadedPhoto = (url: string | undefined) =>
  Boolean(url?.includes('/uploads/author_profile_images/'));

/**
 * The proposals that reached their goal, from the feed the Proposals page
 * lists them from (its CLOSED), turned into the scientists behind them with
 * an uploaded photo: each once, those who raised the most first.
 */
function toPeople(entries: readonly FeedEntry[]): FundedPerson[] {
  const raised = new Map<number, { person: FundedPerson; usd: number }>();
  for (const entry of entries) {
    const content = entry.content as FeedPostContent;
    const usd = content.fundraise?.amountRaised.usd ?? 0;
    for (const author of content.authors ?? []) {
      if (!isUploadedPhoto(author.profileImage)) continue;
      const known = raised.get(author.id);
      if (known && known.usd >= usd) continue;
      raised.set(author.id, {
        person: { id: author.id, name: author.fullName, photo: author.profileImage },
        usd,
      });
    }
  }
  return [...raised.values()].sort((a, b) => b.usd - a.usd).map(({ person }) => person);
}

/**
 * The scientists ResearchHub has funded, from three cached pages, kept for
 * five minutes and shared by /token and /start.
 */
export function useFundedPeople(): FundedPeople {
  const [loaded, setLoaded] = useCachedState<readonly FeedEntry[] | null>(
    'funded-proposals',
    null,
    {
      freshFor: FEED_FRESH_FOR_MS,
    }
  );
  const hasLoaded = loaded != null;

  useEffect(() => {
    if (hasLoaded) return;
    let cancelled = false;
    void fetchFunded().then((entries) => {
      if (!cancelled) setLoaded(entries);
    });
    return () => {
      cancelled = true;
    };
  }, [hasLoaded, setLoaded]);

  const people = useMemo(() => toPeople(loaded ?? []), [loaded]);
  return { people, isLoading: !hasLoaded };
}
