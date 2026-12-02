'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';

/**
 * The hero's figure (`art/hero.ts`), behind the text: a canvas, and over it
 * a layer the figure fills with the ages beside its steps and moves itself
 * (they are the page's own type, not drawn in the canvas). Its script loads
 * after the page is interactive, and both fade in once the first frame is
 * drawn. With reduced motion (or `?longevity-motion=reduce`) it draws one
 * finished frame, and `?longevity-t=<seconds>` holds it at that moment of its
 * play; if it cannot start (or with `?longevity-art=off`) the hero keeps its
 * plain ground and still reads.
 */
export function HeroArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('longevity-art') === 'off') return;
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('longevity-motion') === 'reduce';
    const at = q.has('longevity-t') ? Number(q.get('longevity-t')) : null;
    const css = getComputedStyle(canvas);
    const colour = (name: string) => css.getPropertyValue(`--lv-${name}`).trim();
    let handle: { dispose: () => void } | null = null;
    let cancelled = false;
    import('../art/hero')
      .then(({ createHero }) => {
        if (cancelled) return;
        handle = createHero(canvas, {
          ground: colour('ground'),
          ground2: colour('ground-2'),
          text: colour('text'),
          accent: colour('accent'),
          ink2: colour('ink-2'),
          still,
          at,
          onReady: () => setReady(true),
          labels: labels.current,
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
    <>
      <canvas
        ref={ref}
        aria-hidden
        className={cn(
          'absolute inset-0 h-full w-full transition-opacity duration-[1400ms]',
          ready ? 'opacity-100' : 'opacity-0'
        )}
      />
      <div
        ref={labels}
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 select-none overflow-hidden transition-opacity duration-[1400ms]',
          ready ? 'opacity-100' : 'opacity-0'
        )}
      />
    </>
  );
}
