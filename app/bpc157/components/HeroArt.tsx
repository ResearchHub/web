'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import { loadHero, type HeroId } from '../art/heroes';
import type { HeroLabel } from '../art/scene';

/**
 * What the page calls each part a figure names (`onLabels`). Most figures
 * name none; see "No words in it" in the skill's `references/graphics.md`
 * for the one case that does.
 */
const LABELS: Record<string, string> = {
  benefits: 'Benefits',
  risks: 'Risks',
  vial: 'BPC-157',
};

/**
 * The hero's figure (`art/heroes.ts` says which), behind the text. Its
 * script loads after the page is interactive, and the canvas fades in once
 * the first frame is drawn. With reduced motion (or
 * `?bpc157-motion=reduce`) it draws one finished frame, and
 * `?bpc157-t=<seconds>` holds it at that moment of its play; if it cannot
 * start (or with `?bpc157-art=off`) the hero keeps its plain ground and
 * still reads.
 */
export function HeroArt({ hero }: { hero: HeroId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [labels, setLabels] = useState<HeroLabel[]>([]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('bpc157-art') === 'off') return;
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('bpc157-motion') === 'reduce';
    const at = q.has('bpc157-t') ? Number(q.get('bpc157-t')) : null;
    const css = getComputedStyle(canvas);
    const colour = (name: string) => css.getPropertyValue(`--bp-${name}`).trim();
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
          glow: colour('glow'),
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
  }, [hero]);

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
      {/* A figure's named parts, in the page's own type, where the figure
          says they are. */}
      {labels.map((label) =>
        label.printed ? (
          <span
            key={label.id}
            aria-hidden
            data-bpc157-hero-label={label.id}
            className={cn(
              'pointer-events-none absolute z-[1] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-[family-name:var(--bp-label)] font-medium leading-none tracking-[0.04em] text-[var(--bp-text)] transition-opacity duration-[1400ms]',
              ready ? 'opacity-100' : 'opacity-0'
            )}
            style={{ left: label.x, top: label.y, fontSize: label.size }}
          >
            {label.text ?? LABELS[label.id] ?? label.id}
          </span>
        ) : (
          <span
            key={label.id}
            aria-hidden
            data-bpc157-hero-label={label.id}
            className={cn(
              'pointer-events-none absolute z-[1] flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[color:var(--bp-line)] bg-[rgb(var(--bp-ground-rgb)/0.82)] py-1 pl-2 pr-2.5 text-[13px] font-medium leading-none text-[var(--bp-text)] transition-opacity duration-[1400ms] tablet:text-[14px]',
              ready ? 'opacity-100' : 'opacity-0'
            )}
            style={{ left: label.x, top: label.y }}
          >
            <span className="h-2 w-2 rounded-full bg-[var(--bp-ink-2)]" />
            {label.text ?? LABELS[label.id] ?? label.id}
          </span>
        )
      )}
    </>
  );
}
