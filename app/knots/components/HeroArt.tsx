'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';

/**
 * The hero's figure, the thermogram (`art/thermogram.ts`), behind the text.
 * Its script loads after the page is interactive, and the canvas fades in once
 * the first frame is drawn. With reduced motion (or `?knots-motion=reduce`)
 * it draws one finished frame, and `?knots-hero-t=<seconds>` holds it at that
 * moment of its play; without WebGL or canvas (or with `?knots-gl=off`) the
 * hero keeps its plain night ground.
 */
export function HeroArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('knots-gl') === 'off') return;
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('knots-motion') === 'reduce';
    const at = q.has('knots-hero-t') ? Number(q.get('knots-hero-t')) : null;
    const night = getComputedStyle(canvas).getPropertyValue('--k-night').trim();
    let handle: { dispose: () => void } | null = null;
    let cancelled = false;
    import('../art/thermogram')
      .then(({ createThermogram }) => {
        if (cancelled) return;
        handle = createThermogram(canvas, { night, still, at, onReady: () => setReady(true) });
      })
      .catch((error) => {
        console.warn('The knots hero figure failed to start; showing the plain ground.', error);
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
