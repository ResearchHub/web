/**
 * What a hero figure is built on: a scene that can be stepped and drawn, and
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
  /** Hold the figure this many seconds into its play (`?knots-hero-t`). */
  at?: number | null;
  onReady?: () => void;
}

export interface HeroHandle {
  dispose: () => void;
}

/** A hero figure's entry point: start it on `canvas`, or throw if it cannot run. */
export type HeroStart = (canvas: HTMLCanvasElement, options: HeroOptions) => HeroHandle;

export interface Scene {
  /** The canvas's size in CSS pixels and its pixel ratio. */
  resize(width: number, height: number, dpr: number): void;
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
    scene.resize(width, height, dpr);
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
