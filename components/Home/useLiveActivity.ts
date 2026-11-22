'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityService } from '@/services/activity.service';
import type { FeedEntry } from '@/types/feed';

/** How many entries are kept, a feed page's worth; older ones fall off the bottom. */
const KEPT_ENTRIES = 20;
/** How often to look for new activity, while the tab is in view. */
const POLL_MS = 60_000;
/** The pause between new rows arriving at the top, so they come one at a time. */
const REVEAL_MS = 4_000;
/** Ids remembered so a row that slid off is not shown as new again. */
const SEEN_LIMIT = 200;

export interface LiveActivity {
  readonly rows: readonly FeedEntry[];
  readonly isLoading: boolean;
  /** New rows waiting for the column to be unpaused, or, under reduced motion, a click. */
  readonly pending: number;
  /** The row that has just arrived, for its entrance; null once it has settled. */
  readonly arrivingId: string | null;
  /** Show every waiting row at once. */
  readonly showPending: () => void;
}

/**
 * Recent platform activity that keeps itself current: the first page the
 * activity feed serves (the same request, and so the same cache, as the
 * activity feed's own first page), then a quiet look for anything newer
 * once a minute while the tab is visible. New rows wait in a queue and
 * arrive one at a time while `running`; otherwise they wait, counted in
 * `pending`. Nothing is replayed: only rows the server has not sent before.
 */
export function useLiveActivity(running: boolean): LiveActivity {
  const [rows, setRows] = useState<readonly FeedEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [queue, setQueue] = useState<readonly FeedEntry[]>([]);
  const [arrivingId, setArrivingId] = useState<string | null>(null);
  const seenRef = useRef<string[]>([]);

  const remember = useCallback((entries: readonly FeedEntry[]) => {
    seenRef.current = [...entries.map((entry) => entry.id), ...seenRef.current].slice(
      0,
      SEEN_LIMIT
    );
  }, []);

  // ---- first page, then a look for newer rows each minute ----
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      timer = undefined;
      if (document.visibilityState === 'visible') {
        const { entries } = await ActivityService.getActivity();
        if (cancelled) return;
        const seen = new Set(seenRef.current);
        // Newest first: what is new is everything above the first row already seen.
        const firstSeen = entries.findIndex((entry) => seen.has(entry.id));
        const fresh = (firstSeen === -1 ? entries : entries.slice(0, firstSeen)).filter(
          (entry) => !seen.has(entry.id)
        );
        if (fresh.length) {
          remember(fresh);
          // Oldest of them first in the queue, so the newest arrives last, on top.
          setQueue((current) => [...current, ...[...fresh].reverse()]);
        }
      }
      if (!cancelled) timer = setTimeout(poll, POLL_MS);
    };

    void ActivityService.getActivity().then(({ entries }) => {
      if (cancelled) return;
      remember(entries);
      setRows(entries.slice(0, KEPT_ENTRIES));
      setIsLoading(false);
      timer = setTimeout(poll, POLL_MS);
    });

    // Back in view after a while: look straight away rather than at the next tick.
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || timer === undefined) return;
      clearTimeout(timer);
      void poll();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      if (timer !== undefined) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [remember]);

  // ---- one waiting row onto the top at a time, while running ----
  useEffect(() => {
    if (!running || queue.length === 0) return;
    const timer = setTimeout(
      () => {
        const [next, ...rest] = queue;
        setQueue(rest);
        setRows((current) => [next, ...current].slice(0, KEPT_ENTRIES));
        setArrivingId(next.id);
      },
      arrivingId == null ? 0 : REVEAL_MS
    );
    return () => clearTimeout(timer);
  }, [running, queue, arrivingId]);

  // The arriving row settles after its entrance.
  useEffect(() => {
    if (arrivingId == null) return;
    const timer = setTimeout(() => setArrivingId(null), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [arrivingId]);

  const showPending = useCallback(() => {
    if (queue.length === 0) return;
    setRows((shown) => [...[...queue].reverse(), ...shown].slice(0, KEPT_ENTRIES));
    setQueue([]);
  }, [queue]);

  return { rows, isLoading, pending: queue.length, arrivingId, showPending };
}
