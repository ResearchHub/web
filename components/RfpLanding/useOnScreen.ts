'use client';

import { useEffect, useState } from 'react';

/**
 * Whether the first element matching `selector` is on screen. A landing
 * page's dock uses it to show itself once the hero's buttons scroll away.
 * True until measured, and false when nothing matches.
 */
export function useOnScreen(selector: string): boolean {
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = document.querySelector(selector);
    if (!el) {
      setOnScreen(false);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [selector]);

  return onScreen;
}
