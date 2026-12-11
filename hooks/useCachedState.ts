'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { isHistoryNavigationTo, readCached, writeCached } from '@/lib/navigationCache';

/**
 * `useState` that outlives the component: it starts from what the last one
 * under `key` held when Back or Forward returns to the page, or on any visit
 * while that is younger than `freshFor` ms, and from `initial` otherwise.
 * Every change is kept for next time.
 */
export function useCachedState<T>(
  key: string,
  initial: T | (() => T),
  { freshFor = 0 }: { readonly freshFor?: number } = {}
): [T, Dispatch<SetStateAction<T>>] {
  const restored = useRef<{ value: T } | null>(null);
  const [value, setValue] = useState<T>(() => {
    const hit = readCached<T>(key);
    if (hit && (Date.now() - hit.savedAt < freshFor || isHistoryNavigationTo())) {
      restored.current = { value: hit.value };
      return hit.value;
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });

  // Keep each new value, but not the one just restored: that would make an
  // old list look fresh again on every visit.
  useEffect(() => {
    if (restored.current && restored.current.value === value) return;
    restored.current = null;
    writeCached(key, value);
  }, [key, value]);

  return [value, setValue];
}

/**
 * What `useKeep` last kept under `key`, when Back or Forward returns to the
 * page, or null. Read once, when the component mounts: for a hook whose state
 * is spread over several `useState`s, to start them from.
 */
export function useRestored<T>(key: string): T | null {
  const [value] = useState<T | null>(() => {
    const hit = readCached<T>(key);
    return hit && isHistoryNavigationTo() ? hit.value : null;
  });
  return value;
}

/** Keeps `value` under `key` for `useRestored`, each time it changes. Null keeps nothing. */
export function useKeep(key: string, value: unknown): void {
  useEffect(() => {
    if (value != null) writeCached(key, value);
  }, [key, value]);
}
