'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { STEP_COUNT } from './content';
import { LAST } from './parts';
import { usePush } from './usePush';

/**
 * The part that scrolls by while the page itself stands still: one screen for each
 * step, so that no swipe is long enough to reach the one after next.
 */
export const TRACK_HEIGHT = `${STEP_COUNT * 100}svh`;

/** Where scrolling comes to rest for a step, from the top of the track. */
export const restAt = (step: number) => `${step * 100}svh`;

/** How near to a step, in steps, counts as being there. */
const NEAR = 0.1;

/** The longest a scroll to a step takes, in ms. */
const ARRIVED = 1200;

/**
 * Which of the five steps the page is at, and a way to go to one. No step can be
 * scrolled past: a push of the wheel or trackpad goes one step on, and touch and
 * keys stop at every one of `Stops`. One more screen comes after the last step.
 */
export function useSteps(): {
  readonly page: RefObject<HTMLDivElement | null>;
  readonly track: RefObject<HTMLDivElement | null>;
  readonly step: number;
  readonly goTo: (step: number) => void;
} {
  const page = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  /** The step the page is scrolling to, until it gets there. */
  const heading = useRef<number | null>(null);
  const arrival = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [step, setStep] = useState(0);

  /** The scroll position, in steps. */
  const position = useCallback(() => {
    if (!track.current) return 0;
    const { top, height } = track.current.getBoundingClientRect();
    return -top / (height / STEP_COUNT);
  }, []);

  const read = useCallback(() => {
    if (heading.current === null) {
      setStep(Math.max(0, Math.min(LAST, Math.round(position()))));
    }
  }, [position]);

  const goTo = useCallback(
    (to: number) => {
      if (!track.current) return;
      const { top, height } = track.current.getBoundingClientRect();
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // The step changes at once; the scroll position catches up.
      setStep(Math.min(LAST, to));
      heading.current = to;
      clearTimeout(arrival.current);
      arrival.current = setTimeout(() => {
        heading.current = null;
        read();
      }, ARRIVED);
      window.scrollTo({
        top: window.scrollY + top + to * (height / STEP_COUNT),
        behavior: calm ? 'auto' : 'smooth',
      });
    },
    [read]
  );

  useEffect(() => {
    let frame = 0;
    const ask = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        read();
      });
    };
    read();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(arrival.current);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
    };
  }, [read]);

  useEffect(() => {
    const { style } = document.documentElement;
    style.scrollSnapType = 'y mandatory';
    return () => {
      style.scrollSnapType = '';
    };
  }, []);

  usePush(
    page,
    (direction) => {
      const at = heading.current ?? position();
      const to = direction > 0 ? Math.floor(at + NEAR) + 1 : Math.ceil(at - NEAR) - 1;
      if (to >= 0 && to <= LAST + 1) goTo(to);
    },
    // The screen after the last step may be taller than the window.
    (delta) => {
      const past = position() - (LAST + 1);
      if (past < -NEAR) return false;
      if (delta < 0) return past * window.innerHeight + delta >= 0;
      return window.scrollY < document.documentElement.scrollHeight - window.innerHeight - 1;
    }
  );

  return { page, track, step, goTo };
}
