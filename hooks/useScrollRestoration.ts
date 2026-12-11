'use client';

import { useEffect, type RefObject } from 'react';
import { usePathname } from 'next/navigation';
import { currentUrl, isHistoryNavigationTo } from '@/lib/navigationCache';

/** Where each page's scrollport was left, by URL, for the life of the tab. */
const positions = new Map<string, number>();

/** Long enough for late images and lists to give the page its height back. */
const RESTORE_FOR_MS = 3000;

/**
 * Scrolls `el` to `top`, trying again each time its content changes size
 * until it gets there, the reader scrolls, or a few seconds pass. Returns
 * what stops it early.
 */
function scrollWhenTallEnough(el: HTMLElement, top: number): () => void {
  let stopped = false;
  const observer = new ResizeObserver(() => attempt());
  const stop = () => {
    if (stopped) return;
    stopped = true;
    observer.disconnect();
    clearTimeout(timer);
    el.removeEventListener('wheel', stop);
    el.removeEventListener('touchstart', stop);
    window.removeEventListener('keydown', stop);
  };
  const attempt = () => {
    if (stopped) return;
    el.scrollTop = top;
    if (Math.abs(el.scrollTop - top) < 2) stop();
  };

  const timer = setTimeout(stop, RESTORE_FOR_MS);
  for (const child of Array.from(el.children)) observer.observe(child);
  el.addEventListener('wheel', stop, { passive: true });
  el.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('keydown', stop);
  attempt();
  return stop;
}

/**
 * Remembers how far the page's scrollport is scrolled and, when Back or
 * Forward returns to the page, scrolls it there again. The lists under it
 * come back from memory (`useCachedState`), so the page is its old height at
 * once; anything that still loads gets a few seconds to arrive.
 */
export function useScrollRestoration(scrollContainerRef: RefObject<HTMLElement | null>) {
  const pathname = usePathname();

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    // Kept under the URL this page was mounted at: by the time it unmounts the
    // address bar already shows the next page.
    const url = currentUrl();
    const save = () => positions.set(url, el.scrollTop);
    el.addEventListener('scroll', save, { passive: true });

    const saved = positions.get(url);
    const stopRestoring =
      saved && isHistoryNavigationTo(url) ? scrollWhenTallEnough(el, saved) : undefined;

    return () => {
      el.removeEventListener('scroll', save);
      stopRestoring?.();
    };
  }, [scrollContainerRef, pathname]);
}
