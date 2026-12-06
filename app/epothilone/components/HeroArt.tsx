'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import type { HeroLabel } from '../art/scene';

/** What the page calls each part a figure names. */
const LABELS: Record<HeroLabel['id'], string> = {
  // A no-break space keeps "B" with "Epothilone".
  given: 'Epothilone\u00a0B',
};

/**
 * The hero's figure (`art/hero.ts`), behind the text. Its script loads after
 * the page is interactive, and the canvas fades in once the first frame is
 * drawn. With reduced motion (or `?epothilone-motion=reduce`) it draws one
 * finished frame, and `?epothilone-t=<seconds>` holds it at that moment of its
 * play; if it cannot start (or with `?epothilone-art=off`) the hero keeps its
 * plain ground and still reads.
 */
export function HeroArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [labels, setLabels] = useState<HeroLabel[]>([]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('epothilone-art') === 'off') return;
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('epothilone-motion') === 'reduce';
    const at = q.has('epothilone-t') ? Number(q.get('epothilone-t')) : null;
    const css = getComputedStyle(canvas);
    const colour = (name: string) => css.getPropertyValue(`--eb-${name}`).trim();
    let handle: { dispose: () => void } | null = null;
    let cancelled = false;
    const family = (name: string) => css.getPropertyValue(name).trim();
    Promise.all([import('../art/hero'), document.fonts.ready])
      .then(([{ createHero }]) => {
        if (cancelled) return;
        handle = createHero(canvas, {
          ground: colour('ground'),
          ground2: colour('ground-2'),
          text: colour('text'),
          accent: colour('accent'),
          ink2: colour('ink-2'),
          fonts: {
            display: family('--eb-display'),
            label: family('--eb-label'),
            body: css.fontFamily,
          },
          still,
          at,
          onReady: () => setReady(true),
          onLabels: setLabels,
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
      {/* A figure's named parts, when it reports any (this one sets its own),
          in the page's own type, where the figure says they are. */}
      {labels.map((label) => (
        <span
          key={label.id}
          aria-hidden
          data-epothilone-hero-label={label.id}
          className={cn(
            'pointer-events-none absolute z-[1] flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[color:var(--eb-line)] bg-[rgb(var(--eb-ground-rgb)/0.82)] py-1 pl-2 pr-2.5 text-[13px] font-medium leading-none text-[var(--eb-text)] transition-opacity duration-[1400ms] tablet:text-[14px]',
            ready ? 'opacity-100' : 'opacity-0'
          )}
          style={{ left: label.x, top: label.y }}
        >
          <span className="h-2 w-2 rounded-full bg-[var(--eb-ink-2)]" />
          {LABELS[label.id]}
        </span>
      ))}
    </>
  );
}
