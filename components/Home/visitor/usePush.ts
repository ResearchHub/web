'use client';

import { useEffect, useRef, type RefObject } from 'react';

/** The least time between two pushes, in ms: long enough to take in a step. */
const REST = 800;

/** A pause in the wheel this long, in ms, ends a push. */
const PAUSE = 160;

/** How far the wheel has to turn to count as a push, in px. Less is a resting finger. */
const ENOUGH = 8;

/** Speed is measured over this long, in ms: single events are uneven when the page is busy. */
const WINDOW = 140;

/**
 * Going up, how far the wheel has to keep turning, in px, for each step after
 * the first. A hard trackpad swipe turns a few thousand, a gentle one a few hundred.
 */
const CLIMB = 320;

type Direction = 1 | -1;

/**
 * Turns the wheel or trackpad into pushes, down (1) or up (-1), instead of
 * scrolling. Down, however hard the push, and however long a trackpad keeps
 * rolling after it, it counts once. A new swipe while it still rolls counts
 * again, and so does turning on without a pause. Up is fast: a push counts at
 * once, and again for every `CLIMB` it goes on turning, with no rest between.
 * Where `isFree` says so, the page scrolls as usual.
 */
export function usePush(
  page: RefObject<HTMLElement | null>,
  onPush: (direction: Direction) => void,
  isFree: (delta: number) => boolean
) {
  const handlers = useRef({ onPush, isFree });
  useEffect(() => {
    handlers.current = { onPush, isFree };
  }, [onPush, isFree]);

  useEffect(() => {
    const element = page.current;
    if (!element) return;
    /** The turns of the last moment: when, and how far. */
    let turns: { at: number; by: number }[] = [];
    let turned = 0;
    let last = -Infinity;
    let pushed = -Infinity;
    let heading: Direction | 0 = 0;
    let fastest = 0;
    let slowest = 0;
    let scrolling = false;
    /** How far the wheel has turned up since the last step up, while it goes on turning up. */
    let climbed: number | null = null;

    const onWheel = (event: WheelEvent) => {
      // Pinching to zoom, and scrolling sideways, stay the browser's.
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const delta = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
      if (!delta) return;

      const direction = delta > 0 ? 1 : -1;
      const now = event.timeStamp;
      const rested = now - pushed >= REST;
      const fresh = now - last >= PAUSE;
      last = now;
      if (fresh) {
        scrolling = false;
        if (rested) heading = 0;
      }

      if (direction < 0 && !scrolling && !handlers.current.isFree(delta)) {
        if (event.cancelable) event.preventDefault();
        if (fresh || climbed === null) climbed = CLIMB - ENOUGH;
        climbed -= delta;
        while (climbed >= CLIMB) {
          climbed -= CLIMB;
          handlers.current.onPush(-1);
        }
        // Turning down again waits for the page to settle.
        turned = 0;
        pushed = now;
        heading = -1;
        return;
      }
      climbed = null;
      if (fresh || Math.sign(turned) === -direction) turned = 0;
      turned += delta;
      turns = [...turns.filter(({ at }) => now - at < WINDOW), { at: now, by: Math.abs(delta) }];
      const speed = turns.reduce((sum, { by }) => sum + by, 0) / WINDOW;

      // While a step settles, only remember how the push goes on.
      slowest = rested ? Math.min(slowest, speed) : speed;
      if (!rested) fastest = Math.max(fastest, speed);
      const swipedAgain = speed > slowest * 2.5 + 0.5;
      const stillTurning = speed > fastest * 0.7;
      const counts =
        rested &&
        Math.abs(turned) >= ENOUGH &&
        (heading !== direction || swipedAgain || stillTurning);

      const free = (counts || scrolling) && handlers.current.isFree(delta);
      if (!free && event.cancelable) event.preventDefault();
      if (!counts && !free) return;

      scrolling = free;
      turned = 0;
      pushed = now;
      heading = direction;
      fastest = speed;
      slowest = speed;
      if (!free) handlers.current.onPush(direction);
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [page]);
}
