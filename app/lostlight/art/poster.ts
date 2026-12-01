import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Option H, "Mid-century print": the observatory on its mountain as a 1950s
 * screen print might show it. Flat bands of sky, layered ridges in a few
 * inks, a white dome with its slit open on the summit beside a small
 * building, and broad rays fanning from a sun going down behind the peak.
 * A little paper grain, a halftone glow at the horizon and inks printed a
 * hair out of register give it its age.
 *
 * The verb is "night comes on". The sun sinks, the rays and the warm bands
 * give way to deep blue, the windows and the slit light up, the stars come
 * out a few at a time, the brightest first; last, nine star-like points
 * appear one after another in a short row. It holds, then dusk returns.
 *
 * The pointer's place across the figure sets the hour, dusk on the left and
 * full night on the right; while it is there the cycle waits.
 */

/**
 * Seconds of golden dusk (the sun sinking slowly), then about four to full
 * night, held, and back to dusk: about half of each cycle is dusk.
 */
const DUSK_HOLD = 4.5;
const RISE = 5.7;
const HOLD = 3;
const BACK = 2.2;
/** Where the hour starts and returns to, and where the long dusk ends. */
const DUSK = 0.1;
const DUSK_END = 0.22;
/** The hour at which the first flash lands, and the gap between flashes. */
const FLASH_FROM = 0.8;
const FLASH_STEP = 0.022;
const BANDS = 10;

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` toward `b` by `t`. */
function lerp(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** A colour as CSS, at an opacity. */
function css(c: RGB, alpha = 1): string {
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;
}

interface Star {
  x: number;
  y: number;
  size: number;
  /** The hour of night at which it shows. */
  at: number;
  alpha: number;
  /** A four-point sparkle rather than a dot. */
  sparkle: boolean;
  phase: number;
}

/** One printed ridge: its fill down to the bottom, and its top edge alone. */
interface Ridge {
  fill: Path2D;
  edge: Path2D;
  dusk: RGB;
  night: RGB;
}

type Key = [x: number, y: number, rough: boolean];
type Phase = 'dusk' | 'rise' | 'hold' | 'back';

export const createPoster: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const N = rgb(options.ground);
  const T = rgb(options.text);
  const A = rgb(options.accent);
  const I = rgb(options.ink2);
  const black: RGB = [0, 0, 0];
  const white: RGB = [255, 255, 255];

  // The sky's inks, horizon (0) to top: a sunset at dusk, deep blue at night
  // with a little warmth kept low down.
  const duskBands: RGB[] = [
    lerp(A, T, 0.55),
    lerp(A, T, 0.3),
    A,
    lerp(A, I, 0.38),
    lerp(A, I, 0.62),
    lerp(I, N, 0.18),
    lerp(I, N, 0.38),
    lerp(I, N, 0.55),
    lerp(I, N, 0.7),
    lerp(I, N, 0.82),
  ];
  const nightLow = lerp(lerp(N, I, 0.42), A, 0.1);
  const nightTop = lerp(N, black, 0.3);
  const nightBands = duskBands.map((_, k) =>
    lerp(nightLow, nightTop, Math.pow(k / (BANDS - 1), 0.7))
  );
  const rays = lerp(A, T, 0.6);
  const sunInk = lerp(A, T, 0.5);
  const dotInk = lerp(A, T, 0.62);
  const starInk = lerp(T, A, 0.08);
  const flashCore = lerp(A, white, 0.82);
  const flashHalo = lerp(A, white, 0.35);
  const lamp = lerp(A, T, 0.25);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let unit = 1;
  /** The bottom of the sky's bands, behind the far ridge. */
  let skyFoot = 1;
  let dome = { x: 0, y: 0, r: 0 };
  let sun = { x: 0, y: 0, r: 0 };
  let row = { x: 0, y: 0, heading: 0, spacing: 0 };
  let bandEdges: number[] = [];
  let ridges: Ridge[] = [];
  let stars: Star[] = [];

  // Fixed layers, made once per size: the paper's grain and the halftone
  // dots of the glow at the horizon.
  const grain = document.createElement('canvas');
  const halftone = document.createElement('canvas');

  // The hour: DUSK just after sunset, 1 full night with every flash landed.
  let hour = DUSK;
  let fade = 1;
  let phase: Phase = 'dusk';
  let phaseTime = 0;
  let clock = 0;
  let pointer: { x: number; y: number } | null = null;

  const sizeLayer = (layer: HTMLCanvasElement) => {
    layer.width = Math.max(1, Math.round(width * dpr));
    layer.height = Math.max(1, Math.round(height * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    return c;
  };

  /**
   * A ridge from key points, roughened between the ones marked rough so it
   * reads as rock cut from a block, not a curve.
   */
  const makeRidge = (keys: Key[], seed: number, amp: number, dusk: RGB, night: RGB): Ridge => {
    const random = mulberry(seed);
    let points = keys.map(([x, y, rough]) => ({ x, y, rough }));
    let a = amp;
    for (let pass = 0; pass < 4; pass++) {
      const next: typeof points = [];
      for (let i = 0; i < points.length - 1; i++) {
        const p = points[i];
        const q = points[i + 1];
        next.push(p);
        if (!p.rough) continue;
        const span = Math.abs(q.x - p.x);
        next.push({
          x: (p.x + q.x) / 2 + (random() - 0.5) * span * 0.2,
          y: (p.y + q.y) / 2 + (random() - 0.5) * a * span,
          rough: true,
        });
      }
      next.push(points[points.length - 1]);
      points = next;
      a *= 0.55;
    }
    const edge = new Path2D();
    const fill = new Path2D();
    fill.moveTo(points[0].x, height + 10);
    points.forEach((p, i) => {
      if (i === 0) edge.moveTo(p.x, p.y);
      else edge.lineTo(p.x, p.y);
      fill.lineTo(p.x, p.y);
    });
    fill.lineTo(points[points.length - 1].x, height + 10);
    fill.closePath();
    return { fill, edge, dusk, night };
  };

  const layout = () => {
    phone = width < 768;
    const random = mulberry(1950);
    const L = -0.05 * width;
    const R = 1.05 * width;

    let r: number;
    let x: number;
    let y: number;
    let ranges: { far: Key[]; main: Key[]; near: Key[]; fore: Key[] };
    let starTop: number;

    if (phone) {
      const s = screen;
      unit = Math.min(width, s * 0.5);
      r = Math.min(s * 0.05, width * 0.11);
      x = width * 0.66;
      y = s * 0.245;
      skyFoot = s * 0.31;
      starTop = s * 0.08;
      row = { x: width * 0.33, y: s * 0.135, heading: -0.3, spacing: unit * 0.036 };
      ranges = {
        far: [
          [L, s * 0.29, true],
          [width * 0.2, s * 0.255, true],
          [width * 0.45, s * 0.285, true],
          [width * 0.9, s * 0.25, true],
          [R, s * 0.275, false],
        ],
        main: [
          [L, s * 0.345, true],
          [width * 0.12, s * 0.335, true],
          [x - r * 4, y + r * 1.1, true],
          [x - r * 2.5, y, false],
          [x + r * 1.25, y, true],
          [x + r * 2.6, y + r, true],
          [R, y + r * 1.5, false],
        ],
        near: [
          [L, s * 0.35, true],
          [width * 0.18, s * 0.335, true],
          [width * 0.55, s * 0.355, true],
          [R, s * 0.34, false],
        ],
        fore: [
          [L, s * 0.385, true],
          [width * 0.5, s * 0.375, true],
          [R, s * 0.39, false],
        ],
      };
    } else {
      const h = height;
      unit = Math.min(width * 0.42, h);
      // The observatory is the subject: large, still on its summit.
      r = Math.min(h * 0.119, width * 0.081);
      x = width * 0.8;
      y = h * 0.53;
      skyFoot = h * 0.74;
      starTop = h * 0.04;
      row = { x: width * 0.705, y: h * 0.27, heading: -0.33, spacing: unit * 0.03 };
      ranges = {
        far: [
          [L, h * 0.71, true],
          [width * 0.18, h * 0.67, true],
          [width * 0.42, h * 0.69, true],
          [width * 0.62, h * 0.63, true],
          [width * 0.9, h * 0.6, true],
          [R, h * 0.64, false],
        ],
        main: [
          [L, h * 0.86, true],
          [width * 0.3, h * 0.85, true],
          [x - r * 5.6, h * 0.8, true],
          [x - r * 4.2, y + r * 1.15, true],
          [x - r * 2.55, y, false],
          [x + r * 1.25, y, true],
          [x + r * 2.9, y + r, true],
          [R, y + r * 1.7, false],
        ],
        near: [
          [L, h * 0.88, true],
          [width * 0.45, h * 0.86, true],
          [width * 0.63, h * 0.79, true],
          [width * 0.76, h * 0.84, true],
          [R, h * 0.8, false],
        ],
        fore: [
          [L, h * 0.95, true],
          [width * 0.55, h * 0.93, true],
          [width * 0.82, h * 0.9, true],
          [R, h * 0.94, false],
        ],
      };
    }

    dome = { x, y, r };
    sun = { x: x + r * 2.6, y: y + r * 0.95, r: r * 1.55 };

    // Bands, thin at the horizon and wider up the sky, as a printer cuts them.
    bandEdges = [];
    for (let k = 0; k <= BANDS; k++) {
      bandEdges.push(skyFoot - skyFoot * Math.pow(k / BANDS, 1.5));
    }

    ridges = [
      makeRidge(ranges.far, 11, 0.22, lerp(lerp(I, A, 0.32), N, 0.22), lerp(N, I, 0.3)),
      makeRidge(ranges.main, 23, 0.2, lerp(lerp(I, A, 0.12), N, 0.52), lerp(N, I, 0.18)),
      makeRidge(ranges.near, 37, 0.2, lerp(I, N, 0.74), lerp(N, I, 0.08)),
      makeRidge(ranges.fore, 41, 0.14, lerp(N, black, 0.12), lerp(N, black, 0.32)),
    ];

    // The stars, the brightest out first. None where the row will land.
    const count = phone ? 80 : 150;
    stars = [];
    for (let i = 0; i < count; i++) {
      const sx = random() * width;
      const sy = starTop + Math.pow(random(), 1.25) * (skyFoot - starTop);
      const bright = Math.pow(random(), 2.6);
      const nearRow = Math.hypot(sx - row.x, sy - row.y) < row.spacing * 6;
      if (nearRow) continue;
      stars.push({
        x: sx,
        y: sy,
        size: 0.6 + bright * 1.3,
        at: 0.22 + 0.55 * Math.pow(1 - bright, 1.4) + random() * 0.08,
        alpha: 0.45 + bright * 0.55,
        sparkle: bright > 0.55,
        phase: random() * Math.PI * 2,
      });
    }

    drawGrain();
    drawHalftone();
  };

  /** Paper: fine light and dark specks over everything. */
  const drawGrain = () => {
    const c = sizeLayer(grain);
    if (!c) return;
    const random = mulberry(57);
    const count = Math.round((width * height) / 34);
    for (let i = 0; i < count; i++) {
      const light = random() < 0.5;
      c.fillStyle = light ? css(T, 0.035 + random() * 0.035) : css(black, 0.06 + random() * 0.06);
      const s = random() < 0.85 ? 1 : 1.6;
      c.fillRect(random() * width, random() * height, s, s);
    }
  };

  /** The glow at the horizon as halftone dots, larger toward the sun. */
  const drawHalftone = () => {
    const c = sizeLayer(halftone);
    if (!c) return;
    const step = phone ? 4.5 : 5.5;
    const top = skyFoot * (phone ? 0.42 : 0.5);
    c.fillStyle = css(dotInk);
    let line = 0;
    for (let y = top; y < skyFoot; y += step * 0.866, line++) {
      const depth = clamp01((y - top) / (skyFoot - top));
      for (let x = (line % 2) * (step / 2); x < width; x += step) {
        // Fuller toward the sun's side, as its glow is.
        const toward = 0.55 + 0.45 * clamp01(1 - Math.abs(x - sun.x) / (width * 0.6));
        const rad = step * 0.5 * Math.pow(depth, 1.4) * toward;
        if (rad < 0.25) continue;
        c.beginPath();
        c.arc(x, y, rad, 0, Math.PI * 2);
        c.fill();
      }
    }
  };

  /** How far each band has gone over to night: the top first, the horizon last. */
  const bandNight = (k: number, night: number) => {
    const from = 0.32 * (1 - k / (BANDS - 1));
    const keep = 1 - 0.34 * Math.pow(1 - k / (BANDS - 1), 2);
    return ramp(night, from, from + 0.6) * keep;
  };

  const drawSky = (night: number) => {
    for (let k = 0; k < BANDS; k++) {
      const bottom = k === 0 ? height : bandEdges[k];
      const top = k === BANDS - 1 ? -2 : bandEdges[k + 1];
      ctx.fillStyle = css(lerp(duskBands[k], nightBands[k], bandNight(k, night)));
      ctx.fillRect(-2, top, width + 4, bottom - top + 0.5);
    }

    // The rays, broad and flat, from the sun behind the peak.
    const dusk = 1 - ramp(night, 0, 0.55);
    if (dusk > 0.01) {
      const sunk = sun.y + sun.r * 1.3 * ramp(night, 0, 0.5);
      const reach = Math.hypot(width, height) * 1.2;
      const wedges = 18;
      // Strong by the sun, faint by the time they cross the words.
      // On wide screens they are gone by the middle, where the words begin.
      const rayReach = phone ? reach * 0.55 : Math.max(sun.r * 2, sun.x - width * 0.5);
      const fall = ctx.createRadialGradient(sun.x, sunk, sun.r, sun.x, sunk, rayReach);
      fall.addColorStop(0, css(rays, 0.22 * dusk));
      fall.addColorStop(1, css(rays, phone ? 0.03 * dusk : 0));
      ctx.fillStyle = fall;
      ctx.beginPath();
      for (let i = 0; i < wedges; i++) {
        const a0 = (i / wedges) * Math.PI * 2 + 0.08;
        const a1 = a0 + (Math.PI / wedges) * 0.85;
        ctx.moveTo(sun.x, sunk);
        ctx.lineTo(sun.x + Math.cos(a0) * reach, sunk + Math.sin(a0) * reach);
        ctx.lineTo(sun.x + Math.cos(a1) * reach, sunk + Math.sin(a1) * reach);
        ctx.closePath();
      }
      ctx.fill();

      ctx.globalAlpha = 0.6 * dusk;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(halftone, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;

      // The sun itself, going down, with a second ink a hair off register.
      ctx.fillStyle = css(A, 0.55 * dusk);
      ctx.beginPath();
      ctx.arc(sun.x + 1.5, sunk - 1, sun.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(sunInk, dusk);
      ctx.beginPath();
      ctx.arc(sun.x, sunk, sun.r * 0.94, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawStars = (night: number) => {
    for (const s of stars) {
      // On wide screens the stars thin out behind the words.
      const clear = phone ? 1 : ramp(s.x, width * 0.3, width * 0.55);
      const a =
        ramp(night, s.at, s.at + 0.09) * s.alpha * (s.sparkle ? clear : 0.45 + 0.55 * clear);
      if (a < 0.01) continue;
      ctx.fillStyle = css(starInk, a);
      if (!s.sparkle) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      // A printed four-point star, breathing a little.
      const long = s.size * 3.4 * (1 + 0.08 * Math.sin(clock * 1.3 + s.phase));
      const waist = s.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - long);
      ctx.lineTo(s.x + waist, s.y - waist);
      ctx.lineTo(s.x + long, s.y);
      ctx.lineTo(s.x + waist, s.y + waist);
      ctx.lineTo(s.x, s.y + long);
      ctx.lineTo(s.x - waist, s.y + waist);
      ctx.lineTo(s.x - long, s.y);
      ctx.lineTo(s.x - waist, s.y - waist);
      ctx.closePath();
      ctx.fill();
    }
  };

  /** The nine: crisp points with a warm tint and a fine cross, one by one. */
  const drawFlashes = () => {
    for (let i = 0; i < 9; i++) {
      const since = hour - (FLASH_FROM + i * FLASH_STEP);
      if (since < 0) continue;
      const pop = Math.exp(-since / 0.02);
      const b = ramp(since, 0, 0.004) * fade * (0.85 + 0.3 * pop);
      if (b < 0.01) continue;
      const along = (i - 4) * row.spacing;
      const x = row.x + Math.cos(row.heading) * along;
      const y = row.y + Math.sin(row.heading) * along;
      const size = 1.6 + pop * 0.9 + unit * 0.0016;
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 3.6);
      g.addColorStop(0, css(flashHalo, 0.4 * b));
      g.addColorStop(1, css(flashHalo, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, size * 3.6, 0, Math.PI * 2);
      ctx.fill();
      const spike = size * (3.4 + pop * 2.2);
      ctx.strokeStyle = css(flashCore, 0.6 * Math.min(1, b));
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - spike, y);
      ctx.lineTo(x + spike, y);
      ctx.moveTo(x, y - spike);
      ctx.lineTo(x, y + spike);
      ctx.stroke();
      ctx.fillStyle = css(flashCore, Math.min(1, b));
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /** The dome on the summit, its building, and the light in them at night. */
  const drawObservatory = (night: number, ridgeInk: RGB) => {
    const { x, y, r } = dome;
    if (r < 1) return;
    const n = ramp(night, 0.1, 0.8);
    const lit = lerp(lerp(T, A, 0.1), lerp(T, N, 0.3), n);
    const shade = lerp(lerp(T, N, 0.48), lerp(T, N, 0.62), n);
    const wall = lerp(lerp(T, N, 0.26), lerp(T, N, 0.46), n);
    const wallShade = lerp(lerp(T, N, 0.52), lerp(T, N, 0.66), n);
    const dark = lerp(N, black, 0.25);
    const glow = ramp(night, 0.35, 0.75);

    // The small building to its left, its windows lit once it is dark.
    const bx = x - r * 2.35;
    const bw = r * 1.15;
    const bh = r * 0.58;
    ctx.fillStyle = css(wall);
    ctx.fillRect(bx, y - bh, bw, bh + 2);
    ctx.fillStyle = css(wallShade);
    ctx.fillRect(bx + bw * 0.72, y - bh, bw * 0.28, bh + 2);
    ctx.fillStyle = css(lerp(wallShade, black, 0.2));
    ctx.fillRect(bx - r * 0.06, y - bh - r * 0.07, bw + r * 0.12, r * 0.09);
    for (const wx of [0.2, 0.46]) {
      ctx.fillStyle = css(lerp(dark, lamp, glow));
      ctx.fillRect(bx + bw * wx, y - bh * 0.62, r * 0.15, r * 0.17);
    }

    // The drum under the dome.
    const drumH = r * 0.5;
    ctx.fillStyle = css(wall);
    ctx.fillRect(x - r * 0.98, y - drumH, r * 1.96, drumH + 2);
    ctx.fillStyle = css(wallShade);
    ctx.fillRect(x + r * 0.42, y - drumH, r * 0.56, drumH + 2);
    // A door, lit at night.
    ctx.fillStyle = css(lerp(dark, lamp, glow * 0.85));
    ctx.fillRect(x - r * 0.55, y - drumH * 0.72, r * 0.2, drumH * 0.72);
    // The walkway's rail where drum meets dome.
    ctx.fillStyle = css(lerp(shade, black, 0.35));
    ctx.fillRect(x - r * 1.04, y - drumH - r * 0.05, r * 2.08, r * 0.07);

    const cx0 = x;
    const cy = y - drumH - r * 0.04;
    const hemisphere = () => {
      ctx.beginPath();
      ctx.arc(cx0, cy, r, Math.PI, 0);
      ctx.closePath();
    };
    // The dome: lit ink, then its shadow ink a hair off register.
    hemisphere();
    ctx.fillStyle = css(lit);
    ctx.fill();
    ctx.save();
    hemisphere();
    ctx.clip();
    ctx.fillStyle = css(shade);
    ctx.beginPath();
    ctx.ellipse(cx0 + r * 0.98 + 1.2, cy, r * 0.82, r * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // The slit, open to the sky, with the telescope's frame against the
    // lamp inside once it is night.
    const sw = r * 0.34;
    const sx = cx0 - r * 0.12;
    ctx.fillStyle = css(dark);
    ctx.fillRect(sx - sw / 2, cy - r - 2, sw, r + 2);
    if (glow > 0.01) {
      const g = ctx.createLinearGradient(0, cy, 0, cy - r);
      g.addColorStop(0, css(lamp, 0.9 * glow));
      g.addColorStop(1, css(lamp, 0.15 * glow));
      ctx.fillStyle = g;
      ctx.fillRect(sx - sw / 2, cy - r - 2, sw, r + 2);
    }
    // The open-truss tube, tilted toward the row, seen in the slit.
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx - sw / 2, cy - r - 2, sw, r + 2);
    ctx.clip();
    ctx.translate(sx, cy + r * 0.12);
    ctx.rotate(-0.2);
    const tw = sw * 0.62;
    const top = -r * 1.05;
    const truss = lerp(dark, I, 0.35);
    ctx.strokeStyle = css(truss);
    ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath();
    ctx.moveTo(-tw / 2, 0);
    ctx.lineTo(-tw / 2, top);
    ctx.moveTo(tw / 2, 0);
    ctx.lineTo(tw / 2, top);
    const bays = 3;
    for (let b = 0; b < bays; b++) {
      const y0 = (top * b) / bays;
      const y1 = (top * (b + 1)) / bays;
      ctx.moveTo(-tw / 2, y0);
      ctx.lineTo(tw / 2, y1);
      ctx.moveTo(tw / 2, y0);
      ctx.lineTo(-tw / 2, y1);
    }
    ctx.stroke();
    ctx.fillStyle = css(truss);
    ctx.fillRect(-tw / 2 - 1, top, tw + 2, Math.max(2, r * 0.09));
    ctx.restore();
    ctx.restore();

    // The slit's shutters, a line either side.
    ctx.strokeStyle = css(lerp(shade, black, 0.25));
    ctx.lineWidth = 1;
    ctx.save();
    hemisphere();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(sx - sw / 2 - 0.5, cy);
    ctx.lineTo(sx - sw / 2 - 0.5, cy - r);
    ctx.moveTo(sx + sw / 2 + 0.5, cy);
    ctx.lineTo(sx + sw / 2 + 0.5, cy - r);
    ctx.stroke();
    ctx.restore();

    // The summit it stands on, in front of the building's feet.
    ctx.fillStyle = css(ridgeInk);
    ctx.fillRect(bx - r * 0.2, y, x + r * 1.4 - (bx - r * 0.2), r * 0.08);
  };

  const drawRidges = (night: number) => {
    const n = ramp(night, 0.1, 0.8);
    ridges.forEach((ridge, i) => {
      const ink = lerp(ridge.dusk, ridge.night, n);
      // The ridge's top line, printed a hair up and right in a lighter ink.
      ctx.save();
      ctx.translate(1.4, -1.4);
      ctx.strokeStyle = css(lerp(ink, lerp(A, T, 0.4), 0.45 - n * 0.25), 0.55);
      ctx.lineWidth = 1.6;
      ctx.stroke(ridge.edge);
      ctx.restore();
      ctx.fillStyle = css(ink);
      ctx.fill(ridge.fill);
      if (i === 1) {
        drawObservatory(night, ink);
      }
    });
  };

  /** The hour for the pointer's place across the figure. */
  const hourAt = (x: number) => clamp01(DUSK + ((x - width * 0.08) / (width * 0.84)) * (1 - DUSK));

  const scene: Scene = {
    // Full night, every flash landed, the warm afterglow still low down.
    // Every flash landed, the afterglow still warm at the horizon.
    stillAt: 9.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      if (w < 2 || h < 2) return;
      layout();
    },
    step(dt) {
      clock += dt;
      if (pointer) {
        hour += (hourAt(pointer.x) - hour) * Math.min(1, dt * 3);
        fade += (1 - fade) * Math.min(1, dt * 4);
        phase = 'rise';
        phaseTime = 0;
        return;
      }
      phaseTime += dt;
      if (phase === 'dusk') {
        fade = 1;
        hour = DUSK + (DUSK_END - DUSK) * ramp(phaseTime, 0, DUSK_HOLD);
        if (phaseTime >= DUSK_HOLD) {
          phase = 'rise';
          phaseTime = 0;
        }
      } else if (phase === 'rise') {
        fade += (1 - fade) * Math.min(1, dt * 4);
        // Slow while the sunset lasts, quicker as the stars come.
        hour = Math.min(1, hour + ((0.55 + hour) * dt) / RISE);
        if (hour >= 1) {
          phase = 'hold';
          phaseTime = 0;
        }
      } else if (phase === 'hold') {
        if (phaseTime >= HOLD) {
          phase = 'back';
          phaseTime = 0;
        }
      } else {
        fade = 1 - ramp(phaseTime, 0, 0.8);
        hour = Math.max(DUSK, hour - (dt / BACK) * (1 - DUSK) * 1.1);
        if (hour <= DUSK) {
          hour = DUSK;
          phase = 'dusk';
          phaseTime = 0;
        }
      }
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
      phase = 'rise';
      phaseTime = 0;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (width < 2 || height < 2) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Never quite full night: a warm afterglow stays low down.
      const night = 0.94 * ramp(hour, 0, 0.82);
      drawSky(night);
      drawStars(night);
      drawFlashes();
      drawRidges(night);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(grain, 0, 0);
    },
  };

  return play(canvas, scene, options);
};
