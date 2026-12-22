import { useSyncExternalStore } from 'react';

const neverChanges = () => () => {};

/**
 * False on the server and while the browser takes over what the server drew,
 * then true. For what only the browser knows, such as who is reading: drawing
 * that too soon makes React discard the server's version and start again.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false
  );
}
