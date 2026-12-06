'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A row that scrolls sideways. Gives a ref for the scrolling element, which
 * of its edges have more to see (to fade them and to enable arrow buttons)
 * and `step`, which scrolls by as many whole items (`li`) as fit in most of
 * the row. Until it is measured the row is taken to have more to its right,
 * so the server renders the arrows nearly every screen needs.
 */
export function useSideScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [edges, setEdges] = useState({ left: false, right: true });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => {
      const max = el.scrollWidth - el.clientWidth;
      const left = el.scrollLeft > 4;
      const right = el.scrollLeft < max - 4;
      setEdges((now) => (now.left === left && now.right === right ? now : { left, right }));
    };
    sync();
    el.addEventListener('scroll', sync, { passive: true });
    const sizes = new ResizeObserver(sync);
    sizes.observe(el);
    return () => {
      el.removeEventListener('scroll', sync);
      sizes.disconnect();
    };
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const items = el.querySelectorAll('li');
    const pitch =
      items.length > 1
        ? items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left
        : 0;
    const room = el.clientWidth * 0.7;
    const by = pitch > 0 ? Math.max(1, Math.floor(room / pitch)) * pitch : room;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * by, behavior: calm ? 'auto' : 'smooth' });
  }, []);

  return { ref, edges, step };
}
