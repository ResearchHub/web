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

/** How long the page has to be still, in ms, for scrolling up to have ended. */
const QUIET = 140;

/** How far up, in steps, counts as having gone up a step. Less is a resting finger. */
const BUDGE = 0.02;

/** Snapping to `Stops`, on or off. */
const snap = (on: boolean) => {
  document.documentElement.style.scrollSnapType = on ? 'y mandatory' : 'none';
};

/**
 * Which of the five steps the page is at, and a way to go to one. Going down, no
 * step can be scrolled past: a push of the wheel or trackpad goes one step on,
 * and touch and keys stop at every one of `Stops`. Going up is fast: the wheel
 * or trackpad goes a step for every so far it turns (see `usePush`), and for
 * touch and keys snapping is off, so the page scrolls like any page and, when
 * it stops, eases to the step above. One more screen comes after the last step.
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
        snap(true);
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
    let lastY = window.scrollY;
    let goingUp = false;
    /** A finger on the screen, or the mouse on the scroll bar. */
    let held = false;
    let quiet: ReturnType<typeof setTimeout> | undefined;

    // Going up has ended: ease to the step above, unless the screen after the
    // last step, which scrolls freely, is still in view.
    const settle = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => {
        if (held || !goingUp) return;
        goingUp = false;
        const at = position();
        const to = Math.max(0, Math.floor(at + BUDGE));
        if (at >= LAST + 1 || Math.abs(at - to) < 0.005) snap(true);
        else goTo(to);
      }, QUIET);
    };
    const onScroll = () => {
      const y = window.scrollY;
      // The page's own scrolling to a step is neither.
      if (heading.current === null && y < lastY && !goingUp) {
        goingUp = true;
        snap(false);
      } else if (heading.current === null && y > lastY && goingUp) {
        goingUp = false;
        clearTimeout(quiet);
        snap(true);
      }
      lastY = y;
      if (goingUp) settle();
      // Back on as soon as the page reaches the step it was sent to.
      if (heading.current !== null && Math.abs(position() - heading.current) < 0.005) snap(true);
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        read();
      });
    };
    const hold = () => {
      held = true;
    };
    const release = () => {
      held = false;
      if (goingUp) settle();
    };

    snap(true);
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('touchstart', hold, { passive: true });
    window.addEventListener('mousedown', hold);
    for (const event of ['touchend', 'touchcancel', 'mouseup'] as const) {
      window.addEventListener(event, release);
    }
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(quiet);
      clearTimeout(arrival.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('touchstart', hold);
      window.removeEventListener('mousedown', hold);
      for (const event of ['touchend', 'touchcancel', 'mouseup'] as const) {
        window.removeEventListener(event, release);
      }
      document.documentElement.style.scrollSnapType = '';
    };
  }, [read, goTo, position]);

  usePush(
    page,
    (direction) => {
      const at = heading.current ?? position();
      const to = direction > 0 ? Math.floor(at + NEAR) + 1 : Math.ceil(at - NEAR) - 1;
      if (to >= 0 && to <= LAST + 1) goTo(to);
    },
    (delta) => {
      // The screen after the last step may be taller than the window.
      const past = position() - (LAST + 1);
      if (past < -NEAR) return false;
      if (delta < 0) return past * window.innerHeight + delta >= 0;
      return window.scrollY < document.documentElement.scrollHeight - window.innerHeight - 1;
    }
  );

  return { page, track, step, goTo };
}
