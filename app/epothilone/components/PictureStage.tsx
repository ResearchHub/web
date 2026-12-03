'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/** How much faster a picture's story plays once the visitor has touched its card. */
const QUICK = 1.9;

/**
 * A card whose small picture plays for the visitor. Each picture in
 * `Pictures.tsx` is a short story told on one clock, `--eb-t`, which runs
 * from 0 to 1; left alone it rests at its telling moment. This box runs that
 * clock (it sets `--eb-play` on itself, which the picture reads): the story
 * starts when the card scrolls into view and loops while it stays there, and
 * hovering or tapping the card starts it again at once, played faster, and
 * marks the card `data-hot` so the picture can answer (a jar lifts, a mouse
 * looks up). With `once` the story is told a single time, when the card is
 * first seen, and the picture then rests for good: nothing starts it again.
 *
 * The server renders the picture at rest, so without script, or where less
 * motion is asked for (or with `?epothilone-motion=reduce`), it is simply a
 * finished picture. `?epothilone-pic-t=<0 to 1>` holds every picture at that
 * moment of its story, for review.
 */
export function PictureStage({
  as: Tag = 'div',
  seconds = 8,
  delay = 0,
  once = false,
  id,
  className,
  style,
  children,
}: {
  as?: 'div' | 'li';
  /** How long the story takes. */
  seconds?: number;
  /** Seconds to wait before the first telling, so a row of cards starts one after another. */
  delay?: number;
  /** Tell the story one time and then rest; touching the card does not start it again. */
  once?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const q = new URLSearchParams(window.location.search);
    const held = q.get('epothilone-pic-t');
    if (held !== null && Number.isFinite(Number(held))) {
      el.style.setProperty('--eb-play', String(Number(held)));
      return;
    }
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('epothilone-motion') === 'reduce' ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }

    let t = -delay / seconds;
    let quick = false;
    let hovered = false;
    let visible = false;
    let frame = 0;
    let last = 0;
    const show = () => el.style.setProperty('--eb-play', Math.max(0, t).toFixed(4));
    // Armed: the picture waits at the start of its story until it is seen.
    show();

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // A throttled tab sends frames far apart: never jump more than a little.
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      t += (dt / seconds) * (quick ? QUICK : 1);
      if (t >= 1) {
        if (once) {
          // Told: stop for good and let the picture rest at its telling moment.
          stop();
          io.disconnect();
          el.style.removeProperty('--eb-play');
          return;
        }
        t -= 1;
        if (!hovered) quick = false;
      }
      show();
    };
    const start = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: 0.3 }
    );
    io.observe(el);

    const enter = () => {
      hovered = true;
      quick = true;
      t = 0;
      el.dataset.hot = '';
      show();
      if (visible) start();
    };
    const leave = () => {
      hovered = false;
      delete el.dataset.hot;
    };
    if (!once) {
      el.addEventListener('pointerenter', enter);
      el.addEventListener('pointerleave', leave);
      el.addEventListener('pointercancel', leave);
    }

    return () => {
      stop();
      io.disconnect();
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointercancel', leave);
      el.style.removeProperty('--eb-play');
      delete el.dataset.hot;
    };
  }, [seconds, delay, once]);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      id={id}
      className={className}
      style={style}
    >
      {children}
    </Tag>
  );
}
