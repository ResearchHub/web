'use client';

import { useEffect, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { PostService } from '@/services/post.service';
import type { FundingPool } from '@/types/grant';

type Backers = FundingPool['contributors'];

/**
 * Who backed an RFP's pool, when `wanted`. The feed ships pools without their
 * backers, so a card asks its RFP's page data once it scrolls near the
 * window. Attach `ref` to the card. `loading` until the answer is in.
 */
export function useRfpBackers(
  postId: number,
  pool: FundingPool | null | undefined,
  wanted: boolean
) {
  const shipped = pool && pool.contributors.total > 0 ? pool.contributors : null;
  const needsFetch = wanted && pool != null && shipped == null;
  const { ref, inView } = useInView({ triggerOnce: true, rootMargin: '200px 0px' });
  // undefined: not asked yet; null: asked, and there were none to show.
  const [fetched, setFetched] = useState<Backers | null | undefined>(undefined);

  useEffect(() => {
    if (!inView || !needsFetch) return;
    let cancelled = false;
    PostService.getPublic(String(postId))
      .then((work) => work.note?.post?.grant?.fundingPool?.contributors ?? null)
      .catch(() => null)
      .then((backers) => {
        if (!cancelled) setFetched(backers);
      });
    return () => {
      cancelled = true;
    };
  }, [inView, needsFetch, postId]);

  return {
    ref,
    backers: shipped ?? fetched ?? null,
    loading: needsFetch && fetched === undefined,
  };
}
