'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';

/**
 * The hero's figure (`art/plates.ts`: the 12 April 1950 plate and one of the
 * same sky six days later, held up side by side, with a loupe going over
 * the nine points), behind the text. Its script loads after the page is
 * interactive, and the canvas fades in once the first frame is
 * drawn. With reduced motion (or `?lostlight-motion=reduce`) it draws one
 * finished frame, and `?lostlight-t=<seconds>` holds it at that moment of its
 * play; if it cannot start (or with `?lostlight-art=off`) the hero keeps its
 * plain ground and still reads.
 */
export function HeroArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('lostlight-art') === 'off') return;
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('lostlight-motion') === 'reduce';
    const at = q.has('lostlight-t') ? Number(q.get('lostlight-t')) : null;
    const css = getComputedStyle(canvas);
    const colour = (name: string) => css.getPropertyValue(`--ll-${name}`).trim();
    let handle: { dispose: () => void } | null = null;
    let cancelled = false;
    import('../art/plates')
      .then(({ createPlates: start }) => {
        if (cancelled) return;
        handle = start(canvas, {
          ground: colour('ground'),
          ground2: colour('ground-2'),
          text: colour('text'),
          accent: colour('accent'),
          ink2: colour('ink-2'),
          still,
          at,
          onReady: () => setReady(true),
        });
      })
      .catch((error) => {
        console.warn('The hero figure failed to start; showing the plain ground.', error);
      });
    return () => {
      cancelled = true;
      handle?.dispose();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={cn(
        'absolute inset-0 h-full w-full transition-opacity duration-[1400ms]',
        ready ? 'opacity-100' : 'opacity-0'
      )}
    />
  );
}
