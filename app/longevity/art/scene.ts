/**
 * What plays the hero's figure: a scene that can be stepped and drawn, and
 * the loop that runs it on a canvas. A scene knows nothing of frames,
 * resizing or visibility; `play` sizes the canvas, feeds it the pointer,
 * pauses it off screen and in a hidden tab, and, where motion is not
 * welcome (or a moment is asked for), runs it forward to one telling frame
 * and stops.
 *
 * It also keeps a slow machine from being held up by the figure. Where the
 * graphics are drawn by the processor (hardware acceleration off, a remote
 * desktop, a headless browser) the figure is not played at all: it is drawn
 * once, at its telling frame, with no more than one canvas pixel to a CSS
 * pixel. Anywhere else the first second or so of frames is timed: if they
 * come slowly the canvas is given fewer pixels and they are timed again,
 * and if they still come slowly the figure is drawn once and stopped, as
 * for a visitor who asked for less motion.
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
  /** Draw one finished frame and stop (reduced motion). */
  still?: boolean;
  /** Review: hold the figure this many seconds into its play. */
  at?: number | null;
  onReady?: () => void;
  /**
   * An element laid over the canvas, the same size: a figure that names its
   * parts puts its labels in it and moves them itself, frame by frame, so
   * they are the page's own type and need no rendering of their own.
   */
  labels?: HTMLElement | null;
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
  /** Back to the start of its play, as when it was made. */
  reset?(): void;
  /**
   * The scene is drawn by the processor, not by a graphics card (see
   * `softwareRendered`): it is then drawn once, not played.
   */
  software?: boolean;
}

/**
 * Whether WebGL here is drawn by the processor: hardware acceleration is
 * off, or there is no graphics card to use. A figure that is heavy to draw
 * takes seconds a frame there.
 */
export function softwareRendered(gl: WebGLRenderingContext): boolean {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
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
/** The most canvas pixels to a CSS pixel: more is no sharper to the eye, and costs frames. */
const SHARPEST = 2;
/** The same where the processor draws the figure. */
const SHARPEST_IN_SOFTWARE = 1;
/** Frames are timed for this long (in milliseconds) before they are judged. */
const TRIAL = 1200;
/** Frames further apart than this, as often as not, are too slow to play: under twenty a second. */
const SLOW = 50;
/** A canvas that plays slowly is given this share of its pixels each way. */
const FEWER = 0.6;

/** Plays `scene` on `canvas` until disposed. */
export function play(canvas: HTMLCanvasElement, scene: Scene, options: HeroOptions): HeroHandle {
  const held = options.at != null && Number.isFinite(options.at) ? options.at : null;
  const sharpest = scene.software ? SHARPEST_IN_SOFTWARE : SHARPEST;
  let frozen = options.still || held != null || scene.software === true;
  /** The share of its pixels the canvas has, each way: fewer once frames have come slowly. */
  let share = 1;

  /** Sizes the canvas to its box; true if its size changed (and it was so cleared). */
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, sharpest) * share;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    const changed = canvas.width !== w || canvas.height !== h;
    if (changed) {
      canvas.width = w;
      canvas.height = h;
    }
    scene.resize(width, height, dpr, Math.min(height, window.innerHeight));
    return changed;
  };

  let ready = false;
  const markReady = () => {
    if (ready) return;
    ready = true;
    options.onReady?.();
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
  const listen = (on: boolean) => {
    for (const type of ['pointermove', 'pointerdown'] as const) {
      if (on) window.addEventListener(type, onPointer, { passive: true });
      else window.removeEventListener(type, onPointer);
    }
  };

  /**
   * Draws the scene as a still. It is laid out afresh first: a scene may
   * ease its view as it plays, and a still shows the view at rest.
   */
  const still = () => {
    size();
    scene.draw();
  };

  let frame = 0;
  let last = 0;
  let visible = true;
  /** Seconds of its play the scene has been stepped through. */
  let played = 0;
  /** The slow-machine guard: the gaps between frames since `since`, while frames are being timed. */
  let timing = !frozen;
  let since = 0;
  let gaps: number[] = [];

  /** Draws the scene once, at its telling frame, and plays it no more. */
  const freeze = () => {
    frozen = true;
    timing = false;
    cancelAnimationFrame(frame);
    listen(false);
    pointerOut();
    if (scene.reset) {
      scene.reset();
      played = 0;
    }
    for (let t = played; t < scene.stillAt; t += STEP) scene.step(STEP);
    // One frame can have all its pixels.
    share = 1;
    still();
  };

  /** Judges the frames timed so far: fewer pixels at the first slow trial, a still at the second. */
  const judge = (now: number) => {
    const sorted = [...gaps].sort((a, b) => a - b);
    const typical = sorted[sorted.length >> 1];
    gaps = [];
    since = now;
    if (typical <= SLOW) {
      timing = false;
    } else if (share === 1) {
      share = FEWER;
      size();
    } else {
      freeze();
    }
  };

  const loop = (now: number) => {
    if (frozen) return;
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      // Out of sight nothing is drawn, and the gap says nothing of speed.
      last = now;
      gaps = [];
      since = now;
      return;
    }
    // A throttled tab sends frames far apart: never jump more than a little.
    const gap = last ? now - last : 0;
    const dt = Math.min(0.05, last ? gap / 1000 : STEP);
    last = now;
    played += dt;
    scene.step(dt);
    scene.draw();
    markReady();
    if (!timing) return;
    if (gap === 0) since = now;
    else gaps.push(gap);
    // A second or so of frames; sooner told if they are seconds apart.
    const waited = now - since;
    if ((waited >= TRIAL && gaps.length >= 3) || (waited >= 3 * TRIAL && gaps.length >= 1)) {
      judge(now);
    }
  };

  size();
  const resizeObserver = new ResizeObserver(() => {
    if (size() && frozen) scene.draw();
  });
  resizeObserver.observe(canvas);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  intersection.observe(canvas);

  if (frozen) {
    const until = held ?? scene.stillAt;
    for (let t = 0; t < until; t += STEP) scene.step(STEP);
    still();
    markReady();
  } else {
    listen(true);
    frame = requestAnimationFrame(loop);
  }

  return {
    dispose: () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      listen(false);
      clearTimeout(idle);
      scene.dispose?.();
    },
  };
}
