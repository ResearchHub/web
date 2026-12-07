/**
 * A small timeline player for the welcome card's replay. A beat is a duration and a list of
 * timed steps. A step is either a string of flags written to the root's `data-f` attribute
 * ("feed card -composer" adds feed and card, removes composer), which CSS turns into
 * transitions, or a function for what CSS cannot do alone (typing, counting, the cursor).
 * Going to a beat snaps every earlier beat to its finished state with transitions off, then
 * plays it. In still mode a beat shows finished and the player never moves on by itself.
 */

/** `instant` is true while snapping; `alive` turns false once the player has moved on. */
export type StepAction = string | ((instant: boolean, alive: () => boolean) => void);

export interface Beat {
  /** How long the beat plays before the next one starts, in ms. */
  dur: number;
  steps: [atMs: number, action: StepAction][];
}

interface StoryPlayerOptions {
  root: HTMLElement;
  beats: Beat[];
  /** Show each beat finished and never advance (reduced motion). */
  still: boolean;
  /** Class that turns transitions off while earlier beats snap into place. */
  snapClass: string;
  /** Clears anything the steps did outside `data-f` (typed text, counters). */
  reset?: () => void;
  onBeat: (beat: number, playing: boolean) => void;
  onEnd: () => void;
}

export interface StoryPlayer {
  go: (beat: number) => void;
  stop: () => void;
}

/** Time between a beat starting and its first step, so the snap settles first. */
const LEAD_MS = 140;

export function createStoryPlayer({
  root,
  beats,
  still,
  snapClass,
  reset,
  onBeat,
  onEnd,
}: StoryPlayerOptions): StoryPlayer {
  const flags = new Set<string>();
  let gen = 0;
  let timers: ReturnType<typeof setTimeout>[] = [];
  let frame = 0;

  const sync = () => {
    root.dataset.f = [...flags].join(' ');
  };
  const act = (action: StepAction, instant: boolean, g: number) => {
    if (typeof action === 'function') {
      action(instant, () => g === gen);
      return;
    }
    action
      .split(/\s+/)
      .filter(Boolean)
      .forEach((f) => (f[0] === '-' ? flags.delete(f.slice(1)) : flags.add(f)));
    sync();
  };
  const clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(frame);
  };
  /** Shows every beat before `upto` finished, with transitions off for two frames. */
  const snapTo = (upto: number, g: number) => {
    root.classList.add(snapClass);
    flags.clear();
    sync();
    reset?.();
    for (let b = 0; b < upto; b++) beats[b].steps.forEach(([, a]) => act(a, true, g));
    void root.offsetWidth;
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (g === gen) root.classList.remove(snapClass);
      });
    });
  };

  const go = (i: number) => {
    gen++;
    const g = gen;
    clear();
    const play = !still;
    snapTo(play ? i : i + 1, g);
    onBeat(i, play);
    if (!play) {
      if (i === beats.length - 1) onEnd();
      return;
    }
    beats[i].steps.forEach(([ms, a]) =>
      timers.push(setTimeout(() => act(a, false, g), ms + LEAD_MS))
    );
    timers.push(
      setTimeout(() => {
        if (i < beats.length - 1) go(i + 1);
        else onEnd();
      }, beats[i].dur)
    );
  };

  return {
    go,
    stop: () => {
      gen++;
      clear();
    },
  };
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Types `text` into `el` over `ms`, or sets it at once. */
export function typeInto(
  el: HTMLElement | null,
  text: string,
  ms: number,
  instant: boolean,
  alive: () => boolean
) {
  if (!el) return;
  if (instant) {
    el.textContent = text;
    return;
  }
  const t0 = performance.now();
  el.textContent = '';
  const tick = (now: number) => {
    if (!alive()) return;
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = text.slice(0, Math.round(k * text.length));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Counts `el` from `from` up to `to` over `ms`, with the same easing as the funding bars. */
export function countTo(
  el: HTMLElement | null,
  to: number,
  ms: number,
  instant: boolean,
  alive: () => boolean,
  format: (n: number) => string,
  from = 0
) {
  if (!el) return;
  if (instant) {
    el.textContent = format(to);
    return;
  }
  const t0 = performance.now();
  const tick = (now: number) => {
    if (!alive()) return;
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = format(from + (to - from) * easeInOut(k));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
