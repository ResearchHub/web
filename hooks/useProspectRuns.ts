'use client';

import { useEffect, useRef, useState } from 'react';
import { ProspectService } from '@/services/prospect.service';
import type { ProspectRun } from '@/types/prospect';

const POLL_INTERVAL_MS = 5000;

/**
 * The job that reads X: the run in progress, the last one that finished, and
 * starting one by hand. While a run is in progress its status is checked every
 * 5 seconds, but not while the browser tab is hidden; `onFinished` is called
 * when it ends.
 */
export function useProspectRuns(onFinished: () => void) {
  const [running, setRunning] = useState<ProspectRun | null>(null);
  const [lastFinished, setLastFinished] = useState<ProspectRun | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    let cancelled = false;
    ProspectService.getRuns()
      .then((state) => {
        if (cancelled) return;
        setRunning(state.running);
        setLastFinished(state.lastFinished);
      })
      // Without run details the page still works; the header just says less.
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setIsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const runningId = running?.id ?? null;

  useEffect(() => {
    if (runningId === null) return;
    let cancelled = false;
    let inFlight = false;
    let timer: number | null = null;

    const stop = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
    };
    const schedule = () => {
      stop();
      if (!cancelled && !document.hidden) timer = window.setTimeout(check, POLL_INTERVAL_MS);
    };
    async function check() {
      timer = null;
      if (inFlight) return;
      inFlight = true;
      try {
        const state = await ProspectService.getRuns();
        if (cancelled) return;
        setRunning(state.running);
        setLastFinished(state.lastFinished);
        if (!state.running) {
          onFinishedRef.current();
          return;
        }
      } catch {
        // Try again on the next tick.
      } finally {
        inFlight = false;
      }
      schedule();
    }
    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else void check();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    schedule();
    return () => {
      cancelled = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [runningId]);

  /** Starts a run, or follows the one already running. Throws `ApiError` 503 when X is not set up here. */
  const start = async () => {
    setIsStarting(true);
    try {
      const run = await ProspectService.startRun();
      if (run.status === 'running') {
        setRunning(run);
      } else {
        setLastFinished(run);
        onFinishedRef.current();
      }
    } finally {
      setIsStarting(false);
    }
  };

  return { running, lastFinished, isLoaded, isRunning: running !== null || isStarting, start };
}
