import { useEffect, useSyncExternalStore, type ComponentType } from 'react';

interface LaterComponent<Props> {
  /** Set once its code has loaded. */
  readonly Component?: ComponentType<Props>;
  readonly hasFailed: boolean;
}

/**
 * Makes a hook that loads a component's code once the page can be used. For a
 * large part the first screen can do without, where something stands in for it.
 *
 * `next/dynamic` does this through Suspense, whose fallback React keeps up for
 * at least 300 ms: on a fast connection the part would show later than if it
 * had come with the page. A failure would also replace the whole page.
 */
export function loadLater<Props>(importComponent: () => Promise<ComponentType<Props>>) {
  const WAITING: LaterComponent<Props> = { hasFailed: false };
  let state = WAITING;
  let isLoading = false;
  const listeners = new Set<() => void>();

  function setState(next: LaterComponent<Props>) {
    state = next;
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  /** Starts the download unless one is running or has finished. */
  function load() {
    if (isLoading || state.Component) return;
    isLoading = true;
    setState(WAITING);
    importComponent()
      .then(
        (Component) => setState({ Component, hasFailed: false }),
        () => setState({ hasFailed: true })
      )
      .finally(() => {
        isLoading = false;
      });
  }

  return function useLaterComponent() {
    const current = useSyncExternalStore(
      subscribe,
      () => state,
      () => WAITING
    );
    useEffect(load, []);
    return { ...current, load };
  };
}
