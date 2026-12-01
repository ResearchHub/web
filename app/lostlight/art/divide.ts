import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option A, "Then and now": one night sky over a ridge and an
 * observatory, split by an upright line.
 *
 * On one side it is 1950, shown as old film would show it: sepia, grainy,
 * flickering and weaving a little in the gate, with a scratch now and then
 * and the corners gone dark. The sky is deep and clean, the Milky Way rich,
 * and every nine seconds a row of nine brief points flashes one after
 * another and fades. On the other side it is today, sharp and cold: the
 * same stars thinned by a city's glow, satellites crossing on straight
 * paths (one now and then flaring), a plane's strobe, a radio mast's beacon.
 *
 * The verb is "compare": what the 1950 sky showed could not have been a
 * satellite, because there were none. The pointer drags the line between the
 * two skies; let go and it settles back.
 */

const CYCLE = 9;
/** Where in its cycle the figure opens, so the first glints come at once. */
const OPEN_AT = 0.2;
/** Satellites crossing today's sky at once, at most. */
const SATELLITES = 5;
/** The old film's frames a second: its grain, flicker and weave change at this rate. */
const FILM_FPS = 18;
/** Grain tiles, cycled frame to frame. */
const GRAIN_TILES = 4;

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];

/** `a` toward `b` by `t`. */
const lerp = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** A colour as CSS, at an opacity. */
const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;

/** Roughly normal, mean 0 and spread about 0.5, from three draws. */
const gauss = (random: () => number) => random() + random() + random() - 1.5;

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
}

interface Run {
  x: number;
  y: number;
  heading: number;
}

interface Pass {
  x: number;
  y: number;
  dx: number;
  dy: number;
  length: number;
  /** How bright it gets at its brightest, 0 to 1. */
  bright: number;
  /** Whether this pass flares halfway across, as a flat panel catching the sun. */
  flare: boolean;
}

export const createDivide: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);

  // 1950: one warm tone from near black to the cream of an old print.
  const cream = lerp(text, accent, 0.3);
  const sepiaInk = lerp(BLACK, accent, 0.08);
  const tone = (t: number) => lerp(sepiaInk, cream, t);
  const flashCore = lerp(WHITE, accent, 0.1);

  // Today: cold, clear and sharp.
  const nowTop = lerp(ground, BLACK, 0.25);
  const nowMid = lerp(ground, ink2, 0.35);
  const nowGlow = lerp(ink2, text, 0.45);
  const nowRidge = lerp(ground, BLACK, 0.6);
  const nowStar = lerp(text, WHITE, 0.6);
  const beacon = lerp(accent, [230, 40, 30], 0.65);
  const windowLight = lerp(text, accent, 0.4);

  const labelFont =
    getComputedStyle(canvas).getPropertyValue('--font-lostlight-label').trim() ||
    'ui-monospace, Menlo, monospace';

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = OPEN_AT;
  let pointer: { x: number; y: number } | null = null;

  // The layout, set on resize.
  let horizon = 0;
  let hill = 0;
  let dome = { x: 0, r: 0 };
  let mast = { x: 0, h: 0 };
  let unit = 1;
  /** Where the 1950 glints may come. */
  let field = { x: 0, y: 0, w: 1, h: 1 };
  /** Where today's satellites cross. */
  let lanes = { x: 0, y: 0, w: 1, h: 1 };
  /** The line between the skies: where it rests, how far it goes, where it is. */
  let rest = 0;
  let span = { min: 0, max: 1 };
  let divide = -1;
  let handleY = 0;
  let lineEnd = 0;
  /** The middle of the film's frame, for its vignette, and how far it reaches. */
  let frame = { x: 0, y: 0, r: 1 };
  /** The Milky Way's line, as a curve from `a` through `b` to `c`, and its width. */
  let band = { a: [0, 0], b: [0, 0], c: [0, 0], w: 1 };

  // Each sky, with its ridge and buildings, is drawn once per size; so is the
  // film's grain, a few tiles of it.
  const then = document.createElement('canvas');
  const now = document.createElement('canvas');
  const grain: HTMLCanvasElement[] = [];
  let grainPatterns: (CanvasPattern | null)[] = [];

  /** The ridge's top at `x`. */
  const ridgeAt = (x: number) =>
    horizon -
    hill *
      (0.45 +
        0.25 * Math.sin(x * 0.0047 + 0.7) +
        0.14 * Math.sin(x * 0.012 + 2.1) +
        0.05 * Math.sin(x * 0.041) +
        0.02 * Math.sin(x * 0.13));

  /** A point on the Milky Way's line, and the way across it. */
  const bandAt = (u: number) => {
    const v = 1 - u;
    const x = v * v * band.a[0] + 2 * v * u * band.b[0] + u * u * band.c[0];
    const y = v * v * band.a[1] + 2 * v * u * band.b[1] + u * u * band.c[1];
    const tx = 2 * v * (band.b[0] - band.a[0]) + 2 * u * (band.c[0] - band.b[0]);
    const ty = 2 * v * (band.b[1] - band.a[1]) + 2 * u * (band.c[1] - band.b[1]);
    const len = Math.hypot(tx, ty) || 1;
    return { x, y, nx: -ty / len, ny: tx / len };
  };

  const sizeLayer = (layer: HTMLCanvasElement) => {
    layer.width = Math.max(1, Math.round(width * dpr));
    layer.height = Math.max(1, Math.round(height * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return c;
  };

  /**
   * The Milky Way: a soft glow, thousands of faint stars crowded along its
   * line, and a dark lane of dust down one side of it.
   */
  const drawMilkyWay = (c: CanvasRenderingContext2D, colour: RGB, strength: number) => {
    const random = mulberry(57);
    for (let i = 0; i < 70; i++) {
      const p = bandAt(random());
      const off = gauss(random) * band.w * 0.6;
      const x = p.x + p.nx * off;
      const y = p.y + p.ny * off;
      const reach = band.w * (0.5 + random() * 0.7);
      const blob = c.createRadialGradient(x, y, 0, x, y, reach);
      blob.addColorStop(0, css(colour, (0.03 + random() * 0.03) * strength));
      blob.addColorStop(1, css(colour, 0));
      c.fillStyle = blob;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    const count = Math.round(Math.min(11000, (width * height) / (phone ? 70 : 110)));
    for (let i = 0; i < count; i++) {
      const p = bandAt(random());
      const off = gauss(random) * band.w;
      // The dust lane: few stars show through it.
      const inLane = off > band.w * 0.04 && off < band.w * 0.3;
      const keep = random();
      if (inLane && keep < 0.75) continue;
      const x = p.x + p.nx * off;
      const y = p.y + p.ny * off;
      const a = (0.06 + Math.pow(random(), 3) * 0.5) * strength;
      const s = (0.5 + random() * 0.6) / Math.max(1, dpr * 0.75);
      c.fillStyle = css(colour, Math.min(1, a));
      c.fillRect(x - s / 2, y - s / 2, s, s);
    }
  };

  /** 1950, as a print of the film: sepia, soft bright stars, dark corners. */
  const drawThen = (stars: Star[]) => {
    const c = sizeLayer(then);
    if (!c) return;
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, css(tone(0.05)));
    sky.addColorStop(0.7, css(tone(0.13)));
    sky.addColorStop(1, css(tone(0.3)));
    c.fillStyle = sky;
    c.fillRect(0, 0, width, height);

    drawMilkyWay(c, cream, 1.9);

    // Every star, the bright ones spread a little in the emulsion.
    for (const s of stars) {
      if (s.y > ridgeAt(s.x)) continue;
      if (s.size > 1.5) {
        const reach = s.size * 3.2;
        const halo = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, reach);
        halo.addColorStop(0, css(cream, 0.28 * s.alpha));
        halo.addColorStop(1, css(cream, 0));
        c.fillStyle = halo;
        c.fillRect(s.x - reach, s.y - reach, reach * 2, reach * 2);
      }
      c.fillStyle = css(lerp(cream, WHITE, 0.3), Math.min(1, s.alpha));
      c.beginPath();
      c.arc(s.x, s.y, Math.max(0.45, s.size * 0.62), 0, Math.PI * 2);
      c.fill();
    }

    drawObservatory(c, false);
    drawRidge(c, css(tone(0.015)));

    // The print's own texture, fixed: a faint mottle in the emulsion.
    const random = mulberry(411);
    for (let i = 0; i < 160; i++) {
      const x = random() * width;
      const y = random() * height;
      const reach = (phone ? 30 : 60) + random() * 140;
      const blot = c.createRadialGradient(x, y, 0, x, y, reach);
      const light = random() < 0.5;
      blot.addColorStop(0, css(light ? cream : BLACK, light ? 0.018 : 0.05));
      blot.addColorStop(1, css(light ? cream : BLACK, 0));
      c.fillStyle = blot;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }

    // Dark corners, as an old lens and projector leave them.
    const vignette = c.createRadialGradient(
      frame.x,
      frame.y,
      frame.r * 0.35,
      frame.x,
      frame.y,
      frame.r
    );
    vignette.addColorStop(0, css(BLACK, 0));
    vignette.addColorStop(1, css(BLACK, 0.5));
    c.fillStyle = vignette;
    c.fillRect(0, 0, width, height);
  };

  /** Today: a cold, clear sky, washed from below by a city's light. */
  const drawNow = (stars: Star[]) => {
    const c = sizeLayer(now);
    if (!c) return;
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, css(nowTop));
    sky.addColorStop(0.65, css(nowMid));
    sky.addColorStop(1, css(lerp(nowMid, nowGlow, 0.55)));
    c.fillStyle = sky;
    c.fillRect(0, 0, width, height);

    // The city's glow, banked up over the far ridge.
    const up = (phone ? screen : height) * 0.42;
    const glow = c.createLinearGradient(0, horizon, 0, horizon - up);
    glow.addColorStop(0, css(nowGlow, 0.34));
    glow.addColorStop(0.35, css(nowGlow, 0.12));
    glow.addColorStop(1, css(nowGlow, 0));
    c.fillStyle = glow;
    c.fillRect(0, horizon - up, width, up + hill);

    // The Milky Way, barely there.
    drawMilkyWay(c, text, 0.22);

    // The same stars, sharp; the faint ones are lost in the glow.
    for (const s of stars) {
      if (s.y > ridgeAt(s.x)) continue;
      if (s.size < 0.9) continue;
      const lift = clamp01((horizon - s.y) / ((phone ? screen : height) * 0.5));
      const a = Math.min(1, s.alpha * (s.size < 1.4 ? 0.55 : 0.95) * (0.35 + 0.65 * lift));
      c.fillStyle = css(nowStar, a);
      const px = 1 / dpr;
      const size = Math.max(px, Math.round(s.size * 0.85 * dpr) / dpr);
      c.fillRect(Math.round(s.x * dpr) / dpr, Math.round(s.y * dpr) / dpr, size, size);
    }

    drawObservatory(c, true);
    drawRidge(c, css(nowRidge));

    // The town's lights along the foot of the ridge, steady.
    const random = mulberry(88);
    const from = phone ? width * 0.45 : width * 0.72;
    for (let i = 0; i < (phone ? 22 : 46); i++) {
      const x = from + random() * (width - from);
      const y = ridgeAt(x) + 3 + random() * hill * 0.55;
      const warm = random() < 0.55;
      c.fillStyle = css(warm ? windowLight : nowStar, 0.55 + random() * 0.4);
      const s = 0.8 + random() * 1.1;
      c.fillRect(x, y, s, s);
    }

    // The mast, a thin lattice against the glow.
    const foot = ridgeAt(mast.x) + 2;
    c.strokeStyle = css(nowRidge);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(mast.x - mast.h * 0.05, foot);
    c.lineTo(mast.x, foot - mast.h);
    c.lineTo(mast.x + mast.h * 0.05, foot);
    for (let k = 1; k < 6; k++) {
      const y = foot - (mast.h * k) / 6;
      const half = mast.h * 0.05 * (1 - k / 6);
      c.moveTo(mast.x - half, y);
      c.lineTo(mast.x + half, y);
    }
    c.stroke();
  };

  /** The observatory: a dome on its drum, a door, and a low hut beside it. */
  const drawObservatory = (c: CanvasRenderingContext2D, today: boolean) => {
    const r = dome.r;
    if (r < 1) return;
    const base = Math.min(ridgeAt(dome.x - r * 1.9), ridgeAt(dome.x), ridgeAt(dome.x + r)) + 3;
    const drumH = r * 0.5;
    const cy = base - drumH;
    const wall = today ? lerp(nowRidge, nowMid, 0.4) : tone(0.2);
    const wallShade = today ? lerp(nowRidge, nowMid, 0.15) : tone(0.09);
    const lit = today ? lerp(nowMid, nowGlow, 0.55) : tone(0.62);
    const dark = today ? lerp(nowRidge, nowMid, 0.3) : tone(0.16);
    const edge = today ? nowStar : cream;

    // The hut, low, to one side.
    const hutW = r * 1.05;
    const hutH = r * 0.42;
    const hutX = dome.x - r * 1.95;
    c.fillStyle = css(wallShade);
    c.fillRect(hutX, base - hutH, hutW, hutH + hill);
    c.fillStyle = css(wall);
    c.fillRect(hutX - r * 0.04, base - hutH - r * 0.05, hutW + r * 0.08, r * 0.06);

    // The drum, lit from the left, with a ledge where the dome sits.
    const drum = c.createLinearGradient(dome.x - r, 0, dome.x + r, 0);
    drum.addColorStop(0, css(wall));
    drum.addColorStop(1, css(wallShade));
    c.fillStyle = drum;
    c.fillRect(dome.x - r * 0.97, cy, r * 1.94, drumH + hill);
    c.fillStyle = css(lerp(wall, edge, 0.15));
    c.fillRect(dome.x - r * 1.02, cy - r * 0.02, r * 2.04, r * 0.05);
    c.fillStyle = css(today ? nowRidge : tone(0.02));
    c.fillRect(dome.x + r * 0.28, cy + drumH * 0.32, r * 0.22, drumH * 0.68 + 2);

    // The hemisphere, with its closed shutter up the middle.
    const shell = c.createRadialGradient(
      dome.x - r * 0.45,
      cy - r * 0.7,
      r * 0.05,
      dome.x,
      cy - r * 0.3,
      r * 1.25
    );
    shell.addColorStop(0, css(lit));
    shell.addColorStop(1, css(dark));
    c.beginPath();
    c.arc(dome.x, cy, r, Math.PI, 0);
    c.closePath();
    c.fillStyle = shell;
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = css(BLACK, today ? 0.35 : 0.3);
    c.lineWidth = Math.max(1, r * 0.018);
    for (const off of [-0.1, 0.1]) {
      c.beginPath();
      c.moveTo(dome.x + r * off, cy);
      c.quadraticCurveTo(dome.x + r * off * 0.9, cy - r * 0.9, dome.x + r * off * 0.2, cy - r);
      c.stroke();
    }
    // Faint panel seams round the dome.
    c.strokeStyle = css(edge, 0.08);
    c.lineWidth = 1;
    for (const k of [0.35, 0.68]) {
      c.beginPath();
      c.ellipse(dome.x, cy, r, r * k, 0, Math.PI, 0);
      c.stroke();
    }
    c.restore();
    // The sky's light along its upper rim.
    c.beginPath();
    c.arc(dome.x, cy, Math.max(0, r - 0.6), Math.PI * 1.06, Math.PI * 1.55);
    c.strokeStyle = css(edge, today ? 0.55 : 0.35);
    c.lineWidth = 1.2;
    c.stroke();
  };

  const drawRidge = (c: CanvasRenderingContext2D, fill: string) => {
    c.beginPath();
    c.moveTo(-10, height + 10);
    for (let x = -10; x <= width + 10; x += 4) c.lineTo(x, ridgeAt(x));
    c.lineTo(width + 10, height + 10);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };

  /** A few tiles of grain at the screen's own pixels: dark and light specks. */
  const makeGrain = () => {
    grain.length = 0;
    const size = 256;
    const random = mulberry(1957);
    for (let k = 0; k < GRAIN_TILES; k++) {
      const tile = document.createElement('canvas');
      tile.width = size;
      tile.height = size;
      const c = tile.getContext('2d');
      if (!c) continue;
      const image = c.createImageData(size, size);
      for (let i = 0; i < size * size; i++) {
        const n = random();
        const light = n > 0.5;
        const v = light ? 255 : 0;
        image.data[i * 4] = light ? cream[0] : v;
        image.data[i * 4 + 1] = light ? cream[1] : v;
        image.data[i * 4 + 2] = light ? cream[2] : v;
        image.data[i * 4 + 3] = Math.round(Math.pow(Math.abs(n - 0.5) * 2, 2.2) * 120);
      }
      c.putImageData(image, 0, 0);
      grain.push(tile);
    }
    grainPatterns = grain.map((tile) => ctx.createPattern(tile, 'repeat'));
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      horizon = screen * 0.37;
      hill = screen * 0.035;
      dome = { x: width * 0.24, r: Math.min(screen * 0.05, width * 0.1) };
      mast = { x: width * 0.86, h: screen * 0.07 };
      unit = Math.min(width, screen * 0.5);
      field = { x: width * 0.1, y: screen * 0.12, w: width * 0.22, h: screen * 0.1 };
      lanes = { x: 0, y: screen * 0.06, w: width, h: screen * 0.24 };
      rest = width * 0.5;
      span = { min: width * 0.08, max: width * 0.92 };
      handleY = screen * 0.24;
      lineEnd = horizon + hill * 0.5;
      frame = { x: width * 0.28, y: screen * 0.2, r: Math.hypot(width * 0.6, screen * 0.3) };
      band = {
        a: [-width * 0.1, screen * 0.36],
        b: [width * 0.45, screen * 0.12],
        c: [width * 1.1, screen * 0.02],
        w: screen * 0.045,
      };
    } else {
      horizon = height * 0.88;
      hill = height * 0.06;
      dome = { x: width * 0.66, r: Math.min(height * 0.085, width * 0.052) };
      mast = { x: width * 0.93, h: height * 0.16 };
      unit = Math.min(width * 0.42, height);
      field = { x: width * 0.58, y: height * 0.2, w: width * 0.09, h: height * 0.26 };
      lanes = { x: width * 0.7, y: height * 0.08, w: width * 0.3, h: height * 0.6 };
      rest = width * 0.755;
      span = { min: width * 0.54, max: width * 0.96 };
      handleY = height * 0.58;
      lineEnd = height;
      frame = { x: width * 0.63, y: height * 0.45, r: Math.hypot(width * 0.36, height * 0.6) };
      band = {
        a: [width * 0.3, height * 1.05],
        b: [width * 0.66, height * 0.5],
        c: [width * 1.08, -height * 0.08],
        w: height * 0.085,
      };
    }
    divide = rest;
    runs.clear();
    passes.clear();

    const random = mulberry(1950);
    const count = Math.min(3200, Math.round((width * height) / (phone ? 900 : 1100)));
    const stars: Star[] = Array.from({ length: count }, () => {
      const bright = Math.pow(random(), 9);
      return {
        x: random() * width,
        y: random() * height,
        size: 0.45 + bright * 2.1 + random() * 0.35,
        alpha: 0.3 + bright * 0.7 + random() * 0.25,
      };
    });
    drawThen(stars);
    drawNow(stars);
    if (grain.length === 0) makeGrain();
  };

  /** The run of glints for cycle `k`, seeded. */
  const runs = new Map<number, Run>();
  const runFor = (k: number): Run => {
    const cached = runs.get(k);
    if (cached) return cached;
    const random = mulberry(300 + k * 41);
    const run = {
      x: field.x + random() * field.w,
      y: field.y + random() * field.h,
      heading: -0.7 + random() * 0.9,
    };
    runs.set(k, run);
    if (runs.size > 4) runs.delete(Math.min(...runs.keys()));
    return run;
  };

  /**
   * Satellite `i`'s pass number `k`: a straight line through the lanes, at
   * a slant, crossed in seven to thirteen seconds.
   */
  const passes = new Map<string, Pass>();
  const passFor = (i: number, k: number): Pass => {
    const key = `${i}:${k}`;
    const cached = passes.get(key);
    if (cached) return cached;
    const random = mulberry(7000 + i * 131 + k * 977);
    const angle = (random() < 0.5 ? 0 : Math.PI) + (-0.75 + random() * 1.5);
    const pass = {
      x: lanes.x + (0.15 + random() * 0.7) * lanes.w,
      y: lanes.y + (0.1 + random() * 0.8) * lanes.h,
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      length: (phone ? width * 1.1 : Math.max(320, lanes.w * 1.5)) * (0.8 + random() * 0.4),
      bright: 0.75 + random() * 0.25,
      // About one pass in three flares: one somewhere every few seconds.
      flare: (i + k) % 3 === 0,
    };
    passes.set(key, pass);
    if (passes.size > 40) passes.delete(passes.keys().next().value as string);
    return pass;
  };

  /** The nine 1950 glints: bright points that bloom a little in the emulsion. */
  const drawGlints = () => {
    const k = Math.floor(time / CYCLE);
    const t = time - k * CYCLE;
    const run = runFor(k);
    const spacing = unit * (phone ? 0.034 : 0.032);
    for (let i = 0; i < 9; i++) {
      const since = t - (0.4 + i * 0.16);
      if (since < 0) continue;
      const b = Math.min(1, since / 0.06) * Math.exp(-since / 1.2);
      if (b < 0.01) continue;
      const along = (i - 4) * spacing;
      const x = run.x + Math.cos(run.heading) * along;
      const y = run.y + Math.sin(run.heading) * along;
      const size = 1.6 + b * 1.4;
      const reach = size * 6;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, reach);
      halo.addColorStop(0, css(lerp(cream, accent, 0.35), 0.6 * b));
      halo.addColorStop(1, css(cream, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      ctx.fillStyle = css(flashCore, Math.min(1, b * 1.4));
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /**
   * The film itself, over the 1950 side: grain that changes every frame, a
   * flicker in the light, a scratch now and then, a speck of dust, and the
   * frame's edge darkening toward the line.
   */
  const drawFilm = (cut: number, n: number) => {
    const random = mulberry(9000 + n);
    // Flicker: the whole frame a shade lighter or darker.
    const flicker = random();
    ctx.fillStyle =
      flicker < 0.5 ? css(BLACK, 0.06 + flicker * 0.08) : css(cream, (flicker - 0.5) * 0.05);
    ctx.fillRect(0, 0, cut, height);

    // Grain, at the screen's own pixels, shifted every frame.
    const pattern = grainPatterns[n % grainPatterns.length];
    if (pattern) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(Math.floor(random() * 256), Math.floor(random() * 256));
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = pattern;
      ctx.fillRect(-256, -256, cut * dpr + 512, height * dpr + 512);
      ctx.restore();
    }

    // A scratch down the frame, for a few frames at a time.
    const shot = Math.floor(n / 7);
    const scratch = mulberry(5000 + shot);
    if (scratch() < 0.55) {
      const x = cut * (0.45 + scratch() * 0.5);
      const wob = (random() - 0.5) * 1.2;
      ctx.strokeStyle = css(cream, 0.1 + scratch() * 0.14);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x + wob, 0);
      ctx.lineTo(x - wob, height * (0.6 + scratch() * 0.4));
      ctx.stroke();
    }

    // Now and then a speck of dust or a hair, for one frame.
    if (random() < 0.1) {
      const x = cut * (0.4 + random() * 0.58);
      const y = random() * (phone ? screen * 0.36 : height * 0.85);
      ctx.strokeStyle = css(BLACK, 0.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 6, y - 4, x + 4 + random() * 8, y + 3 + random() * 6);
      ctx.stroke();
    }

    // The frame's edge: the film darkens just before the line.
    const edge = phone ? 22 : 36;
    const burn = ctx.createLinearGradient(cut - edge, 0, cut, 0);
    burn.addColorStop(0, css(BLACK, 0));
    burn.addColorStop(1, css(BLACK, 0.45));
    ctx.fillStyle = burn;
    ctx.fillRect(cut - edge, 0, edge, height);
  };

  const drawSatellites = () => {
    for (let i = 0; i < SATELLITES; i++) {
      const period = 7 + ((i * 2.7) % 6);
      const clock = time + i * 3.1;
      const k = Math.floor(clock / period);
      // Each crosses for most of its period, then the sky is empty of it.
      const u = (clock - k * period) / (period * 0.92);
      if (u >= 1) continue;
      const pass = passFor(i, k);
      const along = (u - 0.5) * pass.length;
      const x = pass.x + pass.dx * along;
      const y = pass.y + pass.dy * along;
      // It comes out of Earth's shadow and goes back into it.
      let b = pass.bright * Math.pow(Math.sin(Math.PI * u), 0.4);
      b *= clamp01((ridgeAt(x) - y - 6) / 30);
      if (b < 0.02) continue;
      const tail = pass.length * 0.06;
      const line = ctx.createLinearGradient(x, y, x - pass.dx * tail, y - pass.dy * tail);
      line.addColorStop(0, css(nowStar, 0.7 * b));
      line.addColorStop(1, css(nowStar, 0));
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - pass.dx * tail, y - pass.dy * tail);
      ctx.stroke();

      // A flat panel catching the sun: a slow swell of light, and back.
      const flare = pass.flare ? Math.exp(-Math.pow((u - 0.5) / 0.07, 2)) : 0;
      if (flare > 0.02) {
        const reach = unit * 0.045 * flare;
        const g = ctx.createRadialGradient(x, y, 0, x, y, reach);
        g.addColorStop(0, css(nowStar, 0.85 * flare));
        g.addColorStop(1, css(nowStar, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, reach, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = css(WHITE, Math.min(1, b + flare));
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + flare * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /** A plane now and then, low, with a white strobe and a red light. */
  const drawPlane = () => {
    const period = 16;
    const u = ((time + 5) % period) / (period * 0.75);
    if (u >= 1) return;
    const y0 = phone ? screen * 0.27 : height * 0.62;
    const x = width + 40 - u * (width - (phone ? 0 : lanes.x) + 80);
    const y = y0 - u * (phone ? screen * 0.04 : height * 0.08);
    if (y > ridgeAt(x) - 4) return;
    const blink = (time * 1.1) % 1;
    const strobe = blink < 0.05 || (blink > 0.12 && blink < 0.17) ? 1 : 0;
    ctx.fillStyle = css(beacon, 0.9);
    ctx.beginPath();
    ctx.arc(x + 4, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(nowStar, 0.5);
    ctx.fillRect(x - 3, y - 0.5, 2, 1);
    if (strobe) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, css(WHITE, 0.95));
      g.addColorStop(1, css(WHITE, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 9, y - 9, 18, 18);
    }
  };

  /** The mast's beacon, slowly on and off. */
  const drawBeacon = () => {
    const on = 0.5 + 0.5 * Math.cos(time * Math.PI * 0.9);
    const x = mast.x;
    const y = ridgeAt(mast.x) + 2 - mast.h;
    const reach = 8 * (0.5 + on);
    const g = ctx.createRadialGradient(x, y, 0, x, y, reach);
    g.addColorStop(0, css(beacon, 0.8 * on));
    g.addColorStop(1, css(beacon, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    ctx.fillStyle = css(beacon, 0.35 + 0.65 * on);
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawDivide = () => {
    const x = Math.round(divide * dpr) / dpr + 0.5 / dpr;
    const r = phone ? 13 : 15;
    const line = ctx.createLinearGradient(0, 0, 0, lineEnd);
    line.addColorStop(0, css(text, 0.25));
    line.addColorStop(0.15, css(text, 0.75));
    line.addColorStop(0.85, css(text, 0.75));
    line.addColorStop(1, css(text, 0));
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, handleY - r);
    ctx.moveTo(x, handleY + r);
    ctx.lineTo(x, lineEnd);
    ctx.stroke();

    // The handle: a ring with a notch either way.
    ctx.fillStyle = css(lerp(ground, BLACK, 0.2), 0.88);
    ctx.beginPath();
    ctx.arc(x, handleY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = css(text, 0.9);
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = css(text, 0.95);
    const a = r * 0.34;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * a * 1.55, handleY);
      ctx.lineTo(x + side * a * 0.45, handleY - a);
      ctx.lineTo(x + side * a * 0.45, handleY + a);
      ctx.closePath();
      ctx.fill();
    }

    // The two years, either side of the line, near the top: the old one in
    // the film's cream, today's in plain white.
    const size = phone ? 11 : 12;
    ctx.font = `700 ${size}px ${labelFont}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(size * 0.14).toFixed(1)}px`;
    ctx.textBaseline = 'middle';
    const y = phone ? Math.max(86, screen * 0.1) : height * 0.15;
    const gap = phone ? 12 : 16;
    for (const [word, side, colour] of [
      ['1950', -1, cream],
      ['TODAY', 1, nowStar],
    ] as const) {
      const w = ctx.measureText(word).width;
      const room = side < 0 ? x - gap : width - (x + gap);
      const fade = clamp01((room - w - 8) / 24);
      if (fade <= 0) continue;
      ctx.textAlign = side < 0 ? 'right' : 'left';
      ctx.fillStyle = css(colour, 0.85 * fade);
      ctx.fillText(word, x + side * gap, y);
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  };

  const scene: Scene = {
    // Seconds into its play (which opens at OPEN_AT): the nine glints showing.
    stillAt: 1.7,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      time += dt;
      // The pointer drags the line, but only over the sky the figure owns;
      // left alone, it drifts a little about its rest, as if to be taken.
      const over = pointer && (phone ? pointer.y < horizon + hill : pointer.x > width * 0.46);
      const target = over
        ? Math.min(span.max, Math.max(span.min, pointer!.x))
        : rest + Math.sin(time * 0.55) * width * (phone ? 0.03 : 0.012);
      divide += (target - divide) * Math.min(1, dt * (over ? 9 : 2.2));
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      const cut = Math.max(0, Math.min(width, divide));
      const px = Math.round(cut * dpr);
      const n = Math.floor(time * FILM_FPS);

      // 1950: the print, weaving a little in the gate.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (px > 0) {
        const weave = Math.round((mulberry(n)() - 0.5) * 1.6 * dpr);
        ctx.fillStyle = css(tone(0.02));
        ctx.fillRect(0, 0, px, now.height);
        ctx.drawImage(then, 0, 0, px, then.height, 0, weave, px, then.height);
      }
      if (px < now.width) {
        ctx.drawImage(now, px, 0, now.width - px, now.height, px, 0, now.width - px, now.height);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cut, height);
      ctx.clip();
      drawGlints();
      drawFilm(cut, n);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(cut, 0, width - cut, height);
      ctx.clip();
      drawSatellites();
      drawPlane();
      drawBeacon();
      ctx.restore();

      drawDivide();
    },
  };

  const handle = play(canvas, scene, options);
  // The years are set in the page's label face; draw again once it has loaded.
  document.fonts?.ready.then(() => scene.draw()).catch(() => undefined);
  return handle;
};
