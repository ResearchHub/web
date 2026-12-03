'use client';

import { memo, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { StarField } from './kit';

/**
 * What a hero's figure stands on: a square drawing surface placed where the
 * hero leaves room for it (the top of a phone's first screen; the right of
 * the hero from tablet up), the sky behind it, a clock and the pointer.
 *
 * A figure is an SVG drawn in the stage's own units, 0 to 1000 each way. It
 * may draw past the square (a ridge that runs off under the text, a beam);
 * the hero clips it. What must be seen stays inside x 60 to 940 and y 190 to
 * 940: the top strip is under the page's header on a phone.
 */
export const STAGE = 1000;

export interface StagePoint {
  x: number;
  y: number;
}

export interface Stage {
  ref: RefObject<SVGSVGElement | null>;
  /** Seconds into the figure's own play. It starts at the figure's still moment and runs on. */
  t: number;
  /** True when the figure is held on one frame: reduced motion, or a moment asked for in review. */
  still: boolean;
  /** The pointer in the stage's units, or null when it is away or has rested a few seconds. */
  point: StagePoint | null;
}

/**
 * The stage's clock and pointer. `stillAt` is the moment of the figure's
 * play that says the most: the server draws that frame, a reader who asked
 * for less motion (or `?lostlight-motion=reduce`) keeps it, and
 * `?lostlight-t=<seconds>` holds any other. The clock stops while the hero
 * is off screen or the tab is hidden.
 */
export function useStage(stillAt: number): Stage {
  const ref = useRef<SVGSVGElement>(null);
  const [t, setT] = useState(stillAt);
  const [still, setStill] = useState(false);
  const [point, setPoint] = useState<StagePoint | null>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const q = new URLSearchParams(window.location.search);
    const held = q.has('lostlight-t') ? Number(q.get('lostlight-t')) : null;
    const reduce =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('lostlight-motion') === 'reduce';
    if ((held != null && Number.isFinite(held)) || reduce) {
      const hold = requestAnimationFrame(() => {
        if (held != null && Number.isFinite(held)) setT(held);
        setStill(true);
      });
      return () => cancelAnimationFrame(hold);
    }

    let frame = 0;
    let last = 0;
    let now = stillAt;
    let visible = true;
    let next: StagePoint | null = null;
    let moved = false;
    const tick = (ms: number) => {
      frame = requestAnimationFrame(tick);
      if (!visible || document.hidden) {
        last = ms;
        return;
      }
      // A throttled tab sends frames far apart: never jump more than a little.
      now += Math.min(0.05, last ? (ms - last) / 1000 : 0);
      last = ms;
      setT(now);
      if (moved) {
        moved = false;
        setPoint(next);
      }
    };
    frame = requestAnimationFrame(tick);

    const hero = svg.closest('section');
    let idle: ReturnType<typeof setTimeout> | undefined;
    const away = () => {
      next = null;
      moved = true;
    };
    const onPointer = (event: PointerEvent) => {
      const box = hero?.getBoundingClientRect();
      const matrix = svg.getScreenCTM();
      if (!matrix || (box && (event.clientY < box.top || event.clientY > box.bottom))) {
        away();
        return;
      }
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      next = { x: p.x, y: p.y };
      moved = true;
      clearTimeout(idle);
      idle = setTimeout(away, 3500);
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    seen.observe(svg);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      seen.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [stillAt]);

  return { ref, t, still, point };
}

/**
 * The square a figure is drawn in. `anchor` is where the square sits in its
 * box when the box is taller: `bottom` for a figure that stands on ground,
 * `center` for one that floats.
 */
export function HeroStage({
  stage,
  anchor = 'bottom',
  children,
}: {
  stage: Stage;
  anchor?: 'bottom' | 'center';
  children: ReactNode;
}) {
  return (
    <div aria-hidden className="ll-stage" data-still={stage.still || undefined}>
      <svg
        ref={stage.ref}
        viewBox={`0 0 ${STAGE} ${STAGE}`}
        preserveAspectRatio={anchor === 'bottom' ? 'xMidYMax meet' : 'xMidYMid meet'}
      >
        {children}
      </svg>
    </div>
  );
}

/**
 * The sky behind the figure, across the whole hero: deep space with one
 * soft violet bloom (`ll-backdrop` in lostlight.css) and a calm field of
 * stars.
 */
export const Backdrop = memo(function Backdrop({
  seed = 7,
  stars = 70,
  sparkles = 5,
}: {
  seed?: number;
  stars?: number;
  sparkles?: number;
}) {
  return (
    <div aria-hidden className="ll-backdrop">
      <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <StarField seed={seed} w={1600} h={1000} n={stars} sparkles={sparkles} scale={1.5} />
      </svg>
    </div>
  );
});

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 0 before `a`, 1 after `b`, eased between. */
export function ramp(t: number, a: number, b: number): number {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
