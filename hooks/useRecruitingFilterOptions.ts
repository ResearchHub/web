'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { RecruitingChatService } from '@/services/recruitingChat.service';
import type { RecruitingFilterOptions } from '@/types/recruiting';

export type FilterOptionsStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface FilterOptionsState {
  readonly status: FilterOptionsStatus;
  /** Set once loaded; null while loading or after a failure. */
  readonly options: RecruitingFilterOptions | null;
}

export interface UseRecruitingFilterOptionsResult extends FilterOptionsState {
  /** Asks again after a failure. */
  readonly retry: () => void;
}

// One copy for the whole page: every rail, sheet and summary line shares it,
// and a successful answer is kept until the page is reloaded.
let state: FilterOptionsState = { status: 'idle', options: null };
const listeners = new Set<() => void>();

function setState(next: FilterOptionsState) {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => state;

/** Starts the request unless one is running or has already answered. */
function load() {
  if (state.status === 'loading' || state.status === 'ready') return;
  setState({ status: 'loading', options: null });
  RecruitingChatService.getFilterOptions()
    .then((options) => setState({ status: 'ready', options }))
    .catch(() => setState({ status: 'error', options: null }));
}

const SERVER_STATE: FilterOptionsState = { status: 'idle', options: null };
const getServerSnapshot = () => SERVER_STATE;

/**
 * The location filter's countries and region shortcuts, from
 * `GET filter-options/`. The request starts when the first caller with
 * `enabled` mounts and runs at most once per page load; a failure is asked
 * again only through `retry`.
 */
export function useRecruitingFilterOptions(enabled = true): UseRecruitingFilterOptionsResult {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (enabled && state.status === 'idle') load();
  }, [enabled]);

  const retry = useCallback(() => {
    if (state.status === 'error') load();
  }, []);

  return { ...current, retry };
}
