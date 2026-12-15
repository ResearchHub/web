'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/utils/styles';

function prefersReducedMotion() {
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    new URLSearchParams(window.location.search).get('orch-motion') === 'reduce'
  );
}

/**
 * Plays a one-shot CSS sequence when its box scrolls into view. The server
 * renders the finished state (no `data-seq`), so without JavaScript or with
 * reduced motion the content is simply there. On mount the box is "armed"
 * (children drop to their start state via CSS) and, once `threshold` of it
 * is on screen, set to "run". The steps and timings live in orch.css.
 */
export function Sequence({
  children,
  className,
  threshold = 0.3,
}: {
  children: ReactNode;
  className?: string;
  /** How much of the box must be on screen before it runs. */
  threshold?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
    el.dataset.seq = 'armed';
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // One frame in the armed state first, so the run always animates.
        requestAnimationFrame(() => {
          el.dataset.seq = 'run';
        });
        io.disconnect();
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * The timeline's sideways scroller, at every width. The row runs edge to
 * edge and opens on the oldest work at the left. Swipe on a phone (snapping
 * to each moment), or scroll, drag or use the round arrows on the row's
 * edges on larger screens. Whichever edge has more to see fades out. The
 * first time the row is well in view it slides a little way along and back,
 * to show that it moves; and the year the reader has reached stands large
 * and faint behind the row.
 *
 * Scrolling the row only re-renders when an edge or the year changes.
 */
export function TimelineScroller({
  header,
  hint,
  children,
}: {
  header: ReactNode;
  hint: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const [year, setYear] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cards = [...el.querySelectorAll<HTMLElement>('[data-moment]')];
    let frame = 0;
    const sync = () => {
      frame = 0;
      const max = el.scrollWidth - el.clientWidth;
      const left = el.scrollLeft > 4;
      const right = el.scrollLeft < max - 4;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
      // The year at a playhead that runs from near the left edge (oldest)
      // to most of the way across (newest) as the row moves. Cards keep
      // their place in the row, so offsetLeft needs no layout reads per card.
      const p = max > 0 ? el.scrollLeft / max : 0;
      const head = el.scrollLeft + el.clientWidth * (0.08 + 0.8 * p);
      const base = cards[0]?.parentElement?.offsetLeft ?? 0;
      let reached = cards[0]?.dataset.year ?? null;
      for (const card of cards) {
        if (base + card.offsetLeft + 28 <= head) reached = card.dataset.year ?? reached;
      }
      setYear(reached);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    sync();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    // Mouse drag, with a little momentum on release. Touch and trackpads
    // already scroll natively, so they are left alone.
    let drag: { x: number; left: number; moved: boolean } | null = null;
    let last = { x: 0, t: 0 };
    let v = 0;
    let glide = 0;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      cancelAnimationFrame(glide);
      drag = { x: e.clientX, left: el.scrollLeft, moved: false };
      last = { x: e.clientX, t: e.timeStamp };
      v = 0;
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 5) return;
      if (!drag.moved) {
        drag.moved = true;
        el.dataset.dragging = '';
      }
      e.preventDefault();
      el.scrollLeft = drag.left - dx;
      const dt = Math.max(1, e.timeStamp - last.t);
      v = 0.8 * ((e.clientX - last.x) / dt) + 0.2 * v;
      last = { x: e.clientX, t: e.timeStamp };
    };
    const up = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      // A drag is not a click on whatever it started over.
      const swallow = (ev: MouseEvent) => {
        ev.preventDefault();
        ev.stopPropagation();
      };
      el.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => el.removeEventListener('click', swallow, { capture: true }), 0);
      let speed = prefersReducedMotion() ? 0 : v * 16;
      const step = () => {
        if (Math.abs(speed) < 0.5) {
          delete el.dataset.dragging;
          return;
        }
        el.scrollLeft -= speed;
        speed *= 0.93;
        glide = requestAnimationFrame(step);
      };
      step();
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);

    // The first time the row is well in view, it slides a little way along
    // and back, so it shows that it moves.
    let nudgeTimer = 0;
    const nudge = () => {
      if (el.scrollLeft > 4 || drag) return;
      const by = Math.min(220, el.scrollWidth - el.clientWidth);
      const start = performance.now();
      el.dataset.dragging = '';
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 1500);
        // Out (40%), a short hold, then back.
        const k =
          t < 0.4
            ? 1 - Math.pow(1 - t / 0.4, 3)
            : t < 0.55
              ? 1
              : 1 - (1 - Math.cos(((t - 0.55) / 0.45) * Math.PI)) / 2;
        el.scrollLeft = by * k;
        if (t < 1) glide = requestAnimationFrame(tick);
        else delete el.dataset.dragging;
      };
      glide = requestAnimationFrame(tick);
    };
    const nudgeIo =
      !prefersReducedMotion() && 'IntersectionObserver' in window
        ? new IntersectionObserver(
            ([entry]) => {
              if (!entry.isIntersecting) return;
              nudgeIo?.disconnect();
              nudgeTimer = window.setTimeout(nudge, 1100);
            },
            { threshold: 0.5 }
          )
        : null;
    nudgeIo?.observe(el);

    return () => {
      nudgeIo?.disconnect();
      clearTimeout(nudgeTimer);
      cancelAnimationFrame(glide);
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  // One card (and its gap) per press.
  const step = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector('[data-moment]');
    const by = Math.max(card?.getBoundingClientRect().width ?? 0, el.clientWidth * 0.6);
    el.scrollBy({ left: dir * by, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const edgeButton =
    'absolute top-1/2 z-10 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--o-ink2)] text-[var(--o-text)] shadow-[0_10px_30px_-10px_rgb(0_0_0/0.35)] ring-1 ring-[color:var(--o-line-2)] transition-[opacity,transform] duration-300 hover:scale-105 tablet:flex';

  return (
    <>
      <div className="mx-auto w-full max-w-[1200px] px-5 tablet:px-10 content-lg:px-12">
        {header}
        {(edges.left || edges.right) && hint}
      </div>
      <div className="relative">
        {year && (
          <span
            aria-hidden
            key={year}
            className="o-tl-year o-serif pointer-events-none absolute -bottom-4 right-[4%] select-none text-[clamp(110px,20vw,280px)] leading-none tracking-[-0.04em] text-[rgb(var(--o-text-rgb)/0.06)]"
          >
            {year}
          </span>
        )}
        <div
          ref={ref}
          role="region"
          aria-label="Timeline"
          tabIndex={0}
          data-fade-left={edges.left || undefined}
          data-fade-right={edges.right || undefined}
          className="o-scroll-x o-tl-row relative mt-10 snap-x snap-mandatory overflow-x-auto focus-visible:outline-none tablet:cursor-grab tablet:snap-none"
        >
          {children}
        </div>
        <button
          type="button"
          aria-label="Earlier"
          disabled={!edges.left}
          onClick={() => step(-1)}
          className={cn(
            edgeButton,
            'left-4',
            !edges.left && 'pointer-events-none scale-75 opacity-0'
          )}
        >
          <ArrowLeft aria-hidden className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Later"
          disabled={!edges.right}
          onClick={() => step(1)}
          className={cn(
            edgeButton,
            'right-4',
            !edges.right && 'pointer-events-none scale-75 opacity-0'
          )}
        >
          <ArrowRight aria-hidden className="h-5 w-5" />
        </button>
      </div>
    </>
  );
}
