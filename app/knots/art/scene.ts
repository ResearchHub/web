/**
 * What every hero figure shares: a scene that can be stepped and drawn, and
 * the loop that plays it on a canvas. A scene knows nothing of frames,
 * resizing or visibility; `play` sizes the canvas, feeds it the pointer,
 * pauses it off screen, and, where motion is not welcome (or a moment is
 * asked for), runs it forward to one telling frame and stops.
 */

export interface HeroOptions {
  /** The page ground, so the figure sits in it. */
  night: string;
  /** Draw one finished frame and stop (reduced motion). */
  still?: boolean;
  /** Design review: hold the figure this many seconds into its play. */
  at?: number | null;
  onReady?: () => void;
}

export interface HeroHandle {
  dispose: () => void;
}

/** A hero figure's entry point: start it on `canvas`, or throw if it cannot run. */
export type HeroStart = (canvas: HTMLCanvasElement, options: HeroOptions) => HeroHandle;

export interface Scene {
  /**
   * The canvas's size in CSS pixels and its pixel ratio. `inset` is how much
   * of the bottom the hero covers with something of its own (`data-hero-inset`),
   * so a figure can stay clear.
   */
  resize(width: number, height: number, dpr: number, inset: number): void;
  step(dt: number): void;
  draw(): void;
  /** The pointer, in CSS pixels from the canvas's top left. */
  pointer?(x: number, y: number): void;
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

/** A bell around zero: 1 at 0, falling off over `width`. */
export const bell = (x: number, width: number) => Math.exp(-((x / width) ** 2));

/** The page's thermal ramp, cool to warm, as stops for canvas gradients and mixing. */
export const RAMP = ['#6f68e0', '#a548b8', '#e6477b', '#ff7d45', '#ffba4d', '#ffedc7'] as const;

function channel(hex: string, at: number): number {
  return parseInt(hex.slice(at, at + 2), 16);
}

/** A colour along the thermal ramp: 0 cool, 1 warm. */
export function thermal(heat: number, alpha = 1): string {
  const x = clamp01(heat) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  const f = x - i;
  const a = RAMP[i];
  const b = RAMP[i + 1];
  const mix = (at: number) => Math.round(channel(a, at) + (channel(b, at) - channel(a, at)) * f);
  return `rgb(${mix(1)} ${mix(3)} ${mix(5)} / ${alpha})`;
}

const STEP = 1 / 60;

/** Plays `scene` on `canvas` until disposed. */
export function play(canvas: HTMLCanvasElement, scene: Scene, options: HeroOptions): HeroHandle {
  const held = options.at != null && Number.isFinite(options.at) ? options.at : null;
  const frozen = options.still || held != null;

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    // Whatever the hero lays along its bottom edge, when it marks one.
    const strip = canvas.parentElement?.querySelector('[data-hero-inset]');
    scene.resize(width, height, dpr, strip ? strip.getBoundingClientRect().height : 0);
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

  const onPointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    scene.pointer?.(x, y);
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
      scene.dispose?.();
    },
  };
}
