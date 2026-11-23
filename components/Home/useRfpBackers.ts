'use client';

import { useEffect, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { PostService } from '@/services/post.service';
import type { FundingPool } from '@/types/grant';

type Backers = FundingPool['contributors'];

/**
 * Who backed an RFP's pool. The feed ships pools without their backers, so a
 * card asks its RFP's page data once it scrolls near the window. Attach `ref`
 * to the card.
 */
export function useRfpBackers(postId: number, pool: FundingPool | null | undefined) {
  const shipped = pool && pool.contributors.total > 0 ? pool.contributors : null;
  const hasPool = pool != null;
  const { ref, inView } = useInView({ triggerOnce: true, rootMargin: '200px 0px' });
  const [fetched, setFetched] = useState<Backers | null>(null);

  useEffect(() => {
    if (!inView || !hasPool || shipped) return;
    let cancelled = false;
    PostService.getPublic(String(postId))
      .then((work) => {
        const backers = work.note?.post?.grant?.fundingPool?.contributors;
        if (!cancelled && backers) setFetched(backers);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [inView, hasPool, shipped, postId]);

  return { ref, backers: shipped ?? fetched };
}
