'use client';

import { useSyncExternalStore } from 'react';

/*
 * For review only, by the page's address:
 * - `?calls=`: how a phone shows the open calls under the square. Delete with
 *   `CallsPhone.tsx` and the looks not picked once one is.
 * - `?join=`: which word the screen after the steps goes by. Delete with the
 *   words not picked in `JOIN` once one is.
 */
export const CALL_LOOKS = ['now', 'a', 'b', 'c', 'd', 'e'] as const;
export type CallLook = (typeof CALL_LOOKS)[number];

export const JOIN_LOOKS = ['now', 'a', 'b'] as const;
export type JoinLook = (typeof JOIN_LOOKS)[number];

/** One of `looks`, from the address's `name`; the first when it names none. */
function useLook<T extends string>(name: string, looks: readonly T[]): T {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('popstate', onChange);
      return () => window.removeEventListener('popstate', onChange);
    },
    () => {
      const asked = new URLSearchParams(window.location.search).get(name);
      return looks.find((look) => look === asked) ?? looks[0];
    },
    () => looks[0]
  );
}

export const useCallsLook = () => useLook('calls', CALL_LOOKS);
export const useJoinLook = () => useLook('join', JOIN_LOOKS);
