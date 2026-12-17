'use client';

import { useSyncExternalStore } from 'react';

/**
 * For review only: how a phone shows the open calls under the square, by
 * `?calls=`. Delete this, `CallsPhone.tsx` and the looks not picked once one is.
 */
export const CALL_LOOKS = ['now', 'a', 'b', 'c', 'd', 'e'] as const;
export type CallLook = (typeof CALL_LOOKS)[number];

const read = (): CallLook => {
  const asked = new URLSearchParams(window.location.search).get('calls');
  return (CALL_LOOKS as readonly string[]).includes(asked ?? '') ? (asked as CallLook) : 'now';
};

export function useCallsLook(): CallLook {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('popstate', onChange);
      return () => window.removeEventListener('popstate', onChange);
    },
    read,
    () => 'now'
  );
}
