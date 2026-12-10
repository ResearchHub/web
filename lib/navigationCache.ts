/**
 * What a page had on screen, kept in memory for the life of the tab, so that
 * coming back to it shows the same lists at the same place without asking the
 * server again. A reload starts empty, as it should.
 *
 * - Lists: `readCached` / `writeCached`, through `useCachedState`.
 * - Scroll: `useScrollRestoration` in PageLayout, per URL.
 *
 * Back and Forward always get what was left. A fresh visit (a link, the logo)
 * reuses a list only while it is younger than the `freshFor` its hook asks for.
 */

interface Cached {
  readonly value: unknown;
  readonly savedAt: number;
}

/** Enough for a session's worth of pages; the oldest go first. */
const MAX_ENTRIES = 60;

const cache = new Map<string, Cached>();

export function readCached<T>(key: string): { value: T; savedAt: number } | undefined {
  return cache.get(key) as { value: T; savedAt: number } | undefined;
}

export function writeCached(key: string, value: unknown): void {
  cache.delete(key);
  cache.set(key, { value, savedAt: Date.now() });
  if (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

/** The page's URL without its origin or hash: what a list or a scroll position is kept under. */
export function currentUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.pathname + window.location.search;
}

/**
 * The last Back or Forward: which URL it landed on, and when. A page mounting
 * at that URL shortly after is the one Back or Forward brought back. The app
 * router pushes its own navigations without a popstate, so a link click is
 * never taken for one.
 */
let lastTraversal: { url: string; at: number } | null = null;

/** Long enough for a page's lists to mount after a slow render; too short to outlive the visit. */
const TRAVERSAL_WINDOW_MS = 5000;

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    lastTraversal = { url: currentUrl(), at: Date.now() };
  });
}

/** Whether the page now at `url` was reached with Back or Forward. */
export function isHistoryNavigationTo(url: string = currentUrl()): boolean {
  return (
    lastTraversal !== null &&
    lastTraversal.url === url &&
    Date.now() - lastTraversal.at < TRAVERSAL_WINDOW_MS
  );
}

/** How long the homepage's lists and the site-wide activity feed are reused on a fresh visit. */
export const FEED_FRESH_FOR_MS = 5 * 60 * 1000;
