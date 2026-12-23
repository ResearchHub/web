'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TopicPoolService } from '@/services/topicPool.service';
import type { PoolBacker, PoolQuestion, TopicPool } from '@/types/topicPool';

/** Says that pledges, questions or rounds changed, so whatever shows them loads again. */
const CHANGED_EVENT = 'topic-pools:changed';
export const announceTopicPoolsChange = () => window.dispatchEvent(new Event(CHANGED_EVENT));

/** A card payment reaches the pool when Stripe tells the server, usually within seconds. */
const SETTLES_AFTER_MS = [3000, 10_000];
export function announcePayment() {
  announceTopicPoolsChange();
  for (const delay of SETTLES_AFTER_MS) setTimeout(announceTopicPoolsChange, delay);
}

interface Loaded<T> {
  data: T | null;
  isLoading: boolean;
  /** Not there, or failed to load. */
  failed: boolean;
}

/**
 * Loads once per `key`, and again after a change to any pool, keeping what is
 * shown until the new answer is in. A null `key` loads nothing.
 */
function useTopicPoolData<T>(key: string | null, load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ data: null, isLoading: true, failed: false });
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (key === null) return;
    let latest = 0;
    let gone = false;
    const run = async () => {
      const mine = ++latest;
      try {
        const data = await loadRef.current();
        if (!gone && mine === latest) setState({ data, isLoading: false, failed: false });
      } catch {
        if (!gone && mine === latest) setState({ data: null, isLoading: false, failed: true });
      }
    };
    setState((previous) => ({ ...previous, isLoading: true, failed: false }));
    void run();
    window.addEventListener(CHANGED_EVENT, run);
    return () => {
      gone = true;
      window.removeEventListener(CHANGED_EVENT, run);
    };
  }, [key]);

  return state;
}

export function useTopicPools({ enabled = true }: { enabled?: boolean } = {}) {
  const { data, ...rest } = useTopicPoolData<TopicPool[]>(enabled ? 'pools' : null, () =>
    TopicPoolService.getPools()
  );
  return { pools: data ?? [], ...rest };
}

export function useTopicPool(slug: string) {
  const { data, ...rest } = useTopicPoolData<TopicPool>(slug, () => TopicPoolService.getPool(slug));
  return { pool: data, ...rest };
}

export function usePoolQuestion(slug: string) {
  const { data, ...rest } = useTopicPoolData<PoolQuestion>(slug, () =>
    TopicPoolService.getQuestion(slug)
  );
  return { question: data, ...rest };
}

/** Everyone behind a question, once `enabled`. */
export function usePoolBackers(slug: string, enabled: boolean) {
  const { data, failed } = useTopicPoolData<PoolBacker[]>(enabled ? slug : null, () =>
    TopicPoolService.getBackers(slug)
  );
  return { backers: data, failed };
}

export function useReviewQueue(enabled: boolean) {
  const { data, ...rest } = useTopicPoolData<PoolQuestion[]>(enabled ? 'review' : null, () =>
    TopicPoolService.getReviewQueue()
  );
  return { questions: data ?? [], ...rest };
}

/** Runs one change at a time and announces it; `busy` holds the slug it is for. */
export function useTopicPoolAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const run = useCallback(
    async <T>(slug: string, action: () => Promise<T>): Promise<T | undefined> => {
      setBusy(slug);
      try {
        const result = await action();
        announceTopicPoolsChange();
        return result;
      } finally {
        setBusy(null);
      }
    },
    []
  );
  return { busy, run };
}
