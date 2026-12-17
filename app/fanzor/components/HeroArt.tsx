'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import { loadHero, type HeroId } from '../art/heroes';

/**
 * The hero's figure (`art/heroes.ts` says which), behind the text. Its
 * script loads after the page is interactive, and the canvas fades in once
 * the first frame is drawn. With reduced motion (or
 * `?fanzor-motion=reduce`) it draws one finished frame, and
 * `?fanzor-t=<seconds>` holds it at that moment of its play; if it cannot
 * start (or with `?fanzor-art=off`) the hero keeps its plain ground and
 * still reads.
 */
export function HeroArt({ hero }: { hero: HeroId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('fanzor-art') === 'off') return;
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('fanzor-motion') === 'reduce';
    const at = q.has('fanzor-t') ? Number(q.get('fanzor-t')) : null;
    const css = getComputedStyle(canvas);
    const colour = (name: string) => css.getPropertyValue(`--fz-${name}`).trim();
    let handle: { dispose: () => void } | null = null;
    let cancelled = false;
    loadHero(hero)
      .then((createHero) => {
        if (cancelled) return;
        handle = createHero(canvas, {
          ground: colour('ground'),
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
  }, [hero]);

  return (
    <div className="fz-art" aria-hidden>
      {ready && (
        <svg className="fz-etch" viewBox="-320 -320 640 640" fill="none" stroke="currentColor">
          <circle r="275" strokeWidth="0.7" opacity=".65" />
          <circle r="296" strokeWidth=".9" strokeDasharray="1 5" />
          <circle r="282" strokeWidth="8" strokeDasharray="1 6.382" />
          <circle r="284" strokeWidth="12" strokeDasharray="1 73.35" />
          {[0, 90, 180, 270].map((a) => (
            <path key={a} transform={`rotate(${a})`} d="M0-316v16m-8-8H8" strokeWidth="1.5" />
          ))}
        </svg>
      )}
      <canvas
        ref={ref}
        aria-hidden
        className={cn(
          'absolute inset-0 h-full w-full transition-opacity duration-500',
          ready ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
}
