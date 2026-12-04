/**
 * What plays the hero's figure: a scene that can be stepped and drawn, and
 * the loop that runs it on a canvas. A scene knows nothing of frames,
 * resizing or visibility; `play` sizes the canvas, feeds it the pointer,
 * pauses it off screen and in a hidden tab, and, where motion is not
 * welcome (or a moment is asked for), runs it forward to one telling frame
 * and stops.
 */

export interface HeroOptions {
  /**
   * The page's colours, read from its CSS, so the figure sits in the page:
   * the ground and the raised surface, the text colour, the accent and the
   * second ink. A figure draws with these and with shades of them, not with
   * a palette of its own.
   */
  ground: string;
  ground2: string;
  text: string;
  accent: string;
  ink2: string;
  /** The peptide's glow in the vial: the accent, lit (`--bp-glow`). */
  glow?: string;
  /** Draw one finished frame and stop (reduced motion). */
  still?: boolean;
  /** Review: hold the figure this many seconds into its play. */
  at?: number | null;
  onReady?: () => void;
  /**
   * Where the figure's named parts are, whenever its layout changes, so the
   * page can label them in its own type over the canvas. Most figures name
   * none.
   */
  onLabels?: (labels: HeroLabel[]) => void;
}

/** A part of the figure to label: which, and where the label's top centre goes, in CSS pixels of the canvas. */
export interface HeroLabel {
  id: string;
  x: number;
  y: number;
  /** Its words, when the figure names the part itself; otherwise `LABELS` in HeroArt names it by id. */
  text?: string;
  /**
   * Printed on the figure (a vial's paper label) rather than set beside it
   * in a pill: plain text in the label face, centred on (x, y), at `size`.
   */
  printed?: boolean;
  /** For a printed name, its size in CSS pixels. */
  size?: number;
}

export interface HeroHandle {
  dispose: () => void;
}

/** A hero figure's entry point: start it on `canvas`, or throw if it cannot run. */
export type HeroStart = (canvas: HTMLCanvasElement, options: HeroOptions) => HeroHandle;

export interface Scene {
  /**
   * The canvas's size in CSS pixels and its pixel ratio. `screen` is how
   * much of its height the first screen shows: on a phone the hero is taller
   * than the screen, so "the top 40% of the screen" is a share of `screen`,
   * not of `height`.
   */
  resize(width: number, height: number, dpr: number, screen: number): void;
  step(dt: number): void;
  draw(): void;
  /** The pointer, in CSS pixels from the canvas's top left. */
  pointer?(x: number, y: number): void;
  /** The pointer has left the figure, or has not moved for a few seconds. */
  pointerOut?(): void;
  dispose?(): void;
  /** How many seconds into its own play a still frame says the most. */
  stillAt: number;
}

/** A small seeded generator, so a figure plays the same on every visit. */
export function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0 before `a`, 1 after `b`, eased between. */
export function ramp(t: number, a: number, b: number): number {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}

const STEP = 1 / 60;

/** Plays `scene` on `canvas` until disposed. */
export function play(canvas: HTMLCanvasElement, scene: Scene, options: HeroOptions): HeroHandle {
  const held = options.at != null && Number.isFinite(options.at) ? options.at : null;
  const frozen = options.still || held != null;

  const size = () => {
    // Twice the pixels is as sharp as a figure needs; more only costs frames.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    scene.resize(width, height, dpr, Math.min(height, window.innerHeight));
  };

  let ready = false;
  const markReady = () => {
    if (ready) return;
    ready = true;
    options.onReady?.();
  };

  let frame = 0;
  let last = 0;
  let visible = true;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    // A throttled tab sends frames far apart: never jump more than a little.
    const dt = Math.min(0.05, last ? (now - last) / 1000 : STEP);
    last = now;
    scene.step(dt);
    scene.draw();
    markReady();
  };

  let idle: ReturnType<typeof setTimeout> | undefined;
  const pointerOut = () => {
    clearTimeout(idle);
    scene.pointerOut?.();
  };
  const onPointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      pointerOut();
      return;
    }
    scene.pointer?.(x, y);
    clearTimeout(idle);
    idle = setTimeout(pointerOut, 3000);
  };

  size();
  const resizeObserver = new ResizeObserver(() => {
    size();
    if (frozen) scene.draw();
  });
  resizeObserver.observe(canvas);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  intersection.observe(canvas);

  if (frozen) {
    const until = held ?? scene.stillAt;
    for (let t = 0; t < until; t += STEP) scene.step(STEP);
    scene.draw();
    markReady();
  } else {
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    frame = requestAnimationFrame(loop);
  }

  return {
    dispose: () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      clearTimeout(idle);
      scene.dispose?.();
    },
  };
}
