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
    // CSS minification shortens some hex values. Expand them before the
    // canvas adds an alpha channel to make glass, reflections and shadows.
    const colour = (name: string) => {
      const hex = css.getPropertyValue(`--cn-${name}`).trim();
      return hex.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
    };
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
          porcelain: colour('porcelain'),
          blush: colour('blush'),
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
        'absolute inset-0 h-full w-full motion-safe:transition-opacity motion-safe:duration-700',
        ready ? 'opacity-100' : 'opacity-0'
      )}
    />
  );
}
