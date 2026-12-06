'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import { loadHero, type HeroId } from '../art/heroes';

/**
 * The hero's figure (`art/heroes.ts` says which), behind the text. Its script loads after
 * the page is interactive, and the canvas fades in once the first frame is
 * drawn. With reduced motion (or `?connectome-motion=reduce`) it draws one
 * finished frame, and `?connectome-t=<seconds>` holds it at that moment of its
 * play (`?connectome-touch=<x>,<y>` rests the pointer there meanwhile, as
 * shares of the width and height); if it cannot start (or with `?connectome-art=off`) the hero keeps its
 * plain ground and still reads.
 */
export function HeroArt({ hero }: { hero: HeroId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('connectome-art') === 'off') return;
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('connectome-motion') === 'reduce';
    const at = q.has('connectome-t') ? Number(q.get('connectome-t')) : null;
    const [touchX, touchY] = (q.get('connectome-touch') ?? '').split(',').map(Number);
    const touch =
      Number.isFinite(touchX) && Number.isFinite(touchY) ? { x: touchX, y: touchY } : null;
    const css = getComputedStyle(canvas);
    const colour = (name: string) => css.getPropertyValue(`--cn-${name}`).trim();
    let handle: { dispose: () => void } | null = null;
    let cancelled = false;
    loadHero(hero)
      .then((createHero) => {
        if (cancelled) return;
        handle = createHero(canvas, {
          ground: colour('ground'),
          ground2: colour('ground-2'),
          text: colour('text'),
          accent: colour('accent'),
          ink2: colour('ink-2'),
          tracers: [1, 2, 3, 4, 5].map((n) => colour(`trace-${n}`)),
          still,
          at,
          touch,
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
  }, [hero]);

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
