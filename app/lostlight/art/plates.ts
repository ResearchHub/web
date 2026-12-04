import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The hero, "Two plates": two glass plates of the same patch of sky, held
 * up side by side under the night they were taken in, each lit from
 * behind. They are negatives, as the plates in the plate room were: dark
 * specks of stars on pale grey-green emulsion. The left is dated 12 April
 * 1950 on a paper tab and has nine points on it, each ringed in amber
 * grease pencil; the right, taken six days later, has the same stars and
 * nine faint dashed rings where the points were, empty. Behind them, the
 * Milky Way over a ridge, and an observatory's dome on it.
 *
 * A loupe looks at one spot on a plate, and a second lens shows the same
 * spot on the other plate, the two joined by a dashed line: a point here,
 * nothing there. By itself the loupe visits the nine one by one, and each
 * ring brightens as it arrives; the pointer takes the loupe over, on either
 * plate, and settles it on a ring when near one.
 *
 * What it says: nine points of light are on the 1950 plate and not on a
 * plate of the same sky six days later. Nothing about what they are.
 */

type RGB = [number, number, number];
type Point = { u: number; v: number };
type Star = Point & { r: number; d: number };

/** Where the nine sit on the emulsion, in its own 0–1 coordinates. */
const NINE: Point[] = [
  { u: 0.27, v: 0.27 },
  { u: 0.53, v: 0.2 },
  { u: 0.77, v: 0.3 },
  { u: 0.17, v: 0.52 },
  { u: 0.46, v: 0.47 },
  { u: 0.72, v: 0.56 },
  { u: 0.29, v: 0.78 },
  { u: 0.55, v: 0.75 },
  { u: 0.8, v: 0.8 },
];
const RING_START = 0.6;
const RING_STEP = 0.24;
const RING_DRAW = 0.5;
const EMPTY_AT = RING_START + RING_STEP * 8 + RING_DRAW;

/** The loupe's round of the nine: the order, the time it gives each, and when it starts. */
const ORDER = [4, 1, 2, 5, 8, 7, 6, 3, 0];
const TOUR_AT = 4;
const STEP = 2.9;
const DWELL = 2.05 / STEP;
const ZOOM = 2.1;

const LABELS = ['12 April 1950', 'Six days later'];
const CAPTION = 'Nine points of light, on one plate only';

function rgb(hex: string): RGB {
  const h = hex.trim().replace('#', '');
  if (!/^[0-9a-f]{3,6}$/i.test(h)) return [242, 149, 74];
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const lerp = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];
const GLOW: RGB = [240, 233, 214];
const WARM: RGB = [255, 214, 160];
const EMULSION: RGB = [178, 188, 176];
const SKY_TOP: RGB = [6, 10, 26];
const SKY_LOW: RGB = [22, 34, 62];
const PAPER: RGB = [222, 211, 180];

const TYPED_FALLBACK = '"Courier New", Courier, monospace';

interface Geo {
  /** Each plate's middle and its tilt (degrees); `side` is a plate's width. */
  plates: { x: number; y: number; tilt: number; phase: number }[];
  side: number;
  /** The glass margin around the emulsion. */
  edge: number;
  horizon: number;
  /** Where the dome stands, and its radius. */
  dome: { x: number; r: number };
  caption: { x: number; y: number; size: number } | null;
}

interface Pose {
  x: number;
  y: number;
  a: number;
}

export const createPlates: HeroStart = (canvas, options) => {
  const c = canvas.getContext('2d');
  if (!c) throw new Error('No 2D context');
  const accent = rgb(options.accent || '#f2954a');
  const accentDeep = lerp(accent, [120, 50, 10], 0.45);
  const ground = rgb(options.ground || '#0a1222');
  const style = getComputedStyle(canvas);
  const typed = style.getPropertyValue('--ll-label').trim() || TYPED_FALLBACK;

  let width = 1;
  let height = 1;
  let dpr = 1;
  let screenH = 1;
  let phone = false;
  let t = 0;
  let geo: Geo | null = null;

  // The sky, drawn once per size, a little larger than the canvas so it can lean.
  const MARGIN = 14;
  let sky: HTMLCanvasElement | null = null;
  // Each plate, drawn once per size at the loupe's magnification.
  let plateArt: HTMLCanvasElement[] = [];
  let plateScale = 1;

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: -1e4, py: -1e4, on: false };
  const lift = NINE.map(() => 0);
  const lens = { u: NINE[4].u, v: NINE[4].v, side: 0 as 0 | 1, set: false };

  // The field: the same stars on both plates.
  const random = mulberry(1950412);
  const field: Star[] = [];
  for (let i = 0; i < 400 && field.length < 190; i++) {
    const u = 0.03 + random() * 0.94;
    const v = 0.03 + random() * 0.94;
    const big = random();
    const s: Star = { u, v, r: 0.0022 + Math.pow(big, 5) * 0.0105, d: 0.55 + random() * 0.4 };
    if (NINE.some((p) => Math.hypot(p.u - u, p.v - v) < 0.07)) continue;
    field.push(s);
  }
  const nineSize = NINE.map(() => 0.0058 + random() * 0.0018);
  const ringSeed = NINE.map(() => random() * Math.PI * 2);

  const skyRandom = mulberry(1952);
  const skyStars = Array.from({ length: 110 }, () => ({
    u: skyRandom(),
    v: skyRandom(),
    r: 0.4 + Math.pow(skyRandom(), 4) * 1.4,
    phase: skyRandom() * Math.PI * 2,
    speed: 0.6 + skyRandom() * 1.6,
  }));

  const layout = (): Geo => {
    if (phone) {
      const side = Math.min(width * 0.41, screenH * 0.25, 210);
      const gap = side * 0.16;
      const cx = width / 2;
      const y = Math.max(84 + side * 0.6, screenH * 0.22);
      return {
        plates: [
          { x: cx - side / 2 - gap / 2, y, tilt: -4, phase: 0 },
          { x: cx + side / 2 + gap / 2, y, tilt: 4, phase: 2.1 },
        ],
        side,
        edge: side * 0.05,
        horizon: screenH * 0.37,
        dome: { x: width * 0.82, r: Math.max(14, width * 0.045) },
        caption: null,
      };
    }
    const textRight = Math.min(780, width * 0.58);
    const left = textRight + 16;
    const right = width - Math.max(36, width * 0.035);
    const region = right - left;
    const side = Math.max(120, Math.min(region / 2.14, height * 0.4, 420));
    const gap = side * 0.14;
    const cx = left + region / 2;
    const y = Math.min(Math.max(height * 0.46, 110 + side * 0.62), height - side * 0.85 - 70);
    return {
      plates: [
        { x: cx - side / 2 - gap / 2, y, tilt: -4, phase: 0 },
        { x: cx + side / 2 + gap / 2, y, tilt: 4, phase: 2.1 },
      ],
      side,
      edge: side * 0.05,
      horizon: height * 0.9,
      dome: { x: cx + side * 0.95, r: Math.max(26, side * 0.13) },
      caption: { x: cx, y: y + side * 0.5 + side * 0.24, size: Math.max(11, side * 0.05) },
    };
  };

  /** Where a plate floats at time `t`: it rises and falls a little and rocks on its tilt. */
  const pose = (i: 0 | 1, at: number): Pose => {
    const G = geo!;
    const p = G.plates[i];
    const amp = G.side * 0.018;
    return {
      x: p.x,
      y: p.y + amp * Math.sin(at * 0.5 + p.phase),
      a: ((p.tilt + 0.7 * Math.sin(at * 0.37 + p.phase * 1.7)) * Math.PI) / 180,
    };
  };

  /** A point of the canvas, in a plate's emulsion units (0–1 across the emulsion). */
  const toPlate = (q: Pose, x: number, y: number) => {
    const G = geo!;
    const dx = x - q.x;
    const dy = y - q.y;
    const cos = Math.cos(-q.a);
    const sin = Math.sin(-q.a);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const es = G.side - G.edge * 2;
    return { u: (lx + es / 2) / es, v: (ly + es / 2) / es };
  };

  /** A point of a plate's emulsion, on the canvas. */
  const toCanvas = (q: Pose, u: number, v: number) => {
    const G = geo!;
    const es = G.side - G.edge * 2;
    const lx = (u - 0.5) * es;
    const ly = (v - 0.5) * es;
    return {
      x: q.x + lx * Math.cos(q.a) - ly * Math.sin(q.a),
      y: q.y + lx * Math.sin(q.a) + ly * Math.cos(q.a),
    };
  };

  /* ------------------------------------------------------------------ */
  /* The sky: night, the Milky Way, the ridge and the dome.              */
  /* ------------------------------------------------------------------ */

  const drawSky = (g: CanvasRenderingContext2D, G: Geo) => {
    const W = width + MARGIN * 2;
    const H = height + MARGIN * 2;
    const grad = g.createLinearGradient(0, -MARGIN, 0, G.horizon);
    grad.addColorStop(0, css(lerp(SKY_TOP, ground, 0.4)));
    grad.addColorStop(1, css(SKY_LOW));
    g.fillStyle = grad;
    g.fillRect(-MARGIN, -MARGIN, W, H);

    // The Milky Way: a soft diagonal band of glow and fine stars, rising
    // from the lower left to the upper right behind the plates.
    const band = (s: number) => ({
      x: -MARGIN + W * (0.1 + s * 0.95),
      y: G.horizon * (1.02 - s * 0.95),
    });
    const span = Math.min(W, 1600);
    const mr = mulberry(31);
    for (let i = 0; i < 70; i++) {
      const s = mr();
      const p = band(s);
      const off = (mr() - 0.5) * span * 0.08;
      const rad = span * (0.04 + mr() * 0.06);
      const x = p.x + off;
      const y = p.y + off * 0.6;
      const glow = g.createRadialGradient(x, y, 0, x, y, rad);
      glow.addColorStop(0, `rgba(190, 200, 230, ${0.03 + mr() * 0.03})`);
      glow.addColorStop(1, 'rgba(190, 200, 230, 0)');
      g.fillStyle = glow;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 1600; i++) {
      const s = mr();
      const p = band(s);
      const spread = (mr() + mr() + mr() - 1.5) * span * 0.07;
      g.fillStyle = `rgba(225, 230, 245, ${0.1 + mr() * 0.32})`;
      g.fillRect(p.x + spread, p.y + spread * 0.7, 0.8, 0.8);
    }
    for (let i = 0; i < 36; i++) {
      const s = 0.15 + mr() * 0.7;
      const p = band(s);
      const rad = span * (0.012 + mr() * 0.02);
      const lane = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
      lane.addColorStop(0, css(SKY_TOP, 0.35));
      lane.addColorStop(1, css(SKY_TOP, 0));
      g.fillStyle = lane;
      g.fillRect(p.x - rad, p.y - rad, rad * 2, rad * 2);
    }
    // Faint fixed stars over the whole sky.
    const fr = mulberry(77);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(230, 235, 248, ${0.08 + fr() * 0.3})`;
      g.fillRect(-MARGIN + fr() * W, -MARGIN + fr() * G.horizon, 0.9, 0.9);
    }

    // Ridge, trees and the dome.
    const hz = G.horizon;
    const amp = Math.min(60, height * 0.05);
    const ridge = (x: number) =>
      hz - amp * (0.6 + 0.4 * Math.sin(x * 0.004 + 1) + 0.2 * Math.sin(x * 0.017));
    g.beginPath();
    g.moveTo(-MARGIN, H);
    for (let x = -MARGIN; x <= W; x += 4) g.lineTo(x, ridge(x));
    g.lineTo(W, H);
    g.closePath();
    g.fillStyle = '#05070f';
    g.fill();
    const { x: dx, r: dr } = G.dome;
    const tr = mulberry(9);
    for (let i = 0; i < 28; i++) {
      const x = -MARGIN + tr() * W;
      if (Math.abs(x - dx) < dr * 1.6) continue;
      const th = dr * (0.5 + tr() * 0.6);
      const base = ridge(x) + 2;
      g.beginPath();
      g.moveTo(x - th * 0.28, base);
      g.lineTo(x, base - th);
      g.lineTo(x + th * 0.28, base);
      g.fillStyle = '#04060c';
      g.fill();
    }
    const dbase = ridge(dx) - dr * 0.1;
    g.fillStyle = '#121826';
    g.fillRect(dx - dr, dbase - dr * 0.55, dr * 2, dr * 0.75);
    const dome = g.createRadialGradient(
      dx - dr * 0.4,
      dbase - dr * 1.2,
      dr * 0.1,
      dx,
      dbase - dr * 0.55,
      dr * 1.1
    );
    dome.addColorStop(0, '#465068');
    dome.addColorStop(1, '#161c2b');
    g.beginPath();
    g.arc(dx, dbase - dr * 0.55, dr, Math.PI, 0);
    g.closePath();
    g.fillStyle = dome;
    g.fill();
    g.save();
    g.beginPath();
    g.arc(dx, dbase - dr * 0.55, dr, Math.PI, 0);
    g.closePath();
    g.clip();
    g.fillStyle = 'rgba(8, 6, 10, 0.95)';
    g.fillRect(dx + dr * 0.1, dbase - dr * 1.7, dr * 0.16, dr * 1.2);
    g.fillStyle = 'rgba(120, 30, 24, 0.5)';
    g.fillRect(dx + dr * 0.14, dbase - dr * 0.95, dr * 0.08, dr * 0.35);
    g.restore();
    g.strokeStyle = 'rgba(120, 135, 165, 0.35)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(dx - dr * 1.2, dbase - dr * 0.4);
    g.lineTo(dx + dr * 1.2, dbase - dr * 0.4);
    g.stroke();
  };

  /* ------------------------------------------------------------------ */
  /* A plate, in its own units, drawn once at the loupe's magnification. */
  /* ------------------------------------------------------------------ */

  /**
   * Plate `which`, drawn into `g` with its top-left at 0, 0 and `P` wide:
   * clear glass lit from behind, the emulsion with its grain and stars, a
   * hair, and a chip off one corner. The paper tab and the rings are drawn
   * per frame.
   */
  const paintPlate = (g: CanvasRenderingContext2D, P: number, which: 0 | 1) => {
    const e = P * 0.05;
    const es = P - e * 2;
    g.fillStyle = css(lerp(GLOW, [176, 205, 188], 0.45));
    g.fillRect(0, 0, P, P);
    g.strokeStyle = 'rgba(40, 80, 60, 0.55)';
    g.lineWidth = P * 0.004;
    g.strokeRect(P * 0.002, P * 0.002, P * 0.996, P * 0.996);
    g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    g.lineWidth = P * 0.0025;
    g.strokeRect(P * 0.008, P * 0.008, P * 0.984, P * 0.984);
    const tone = which === 0 ? EMULSION : lerp(EMULSION, BLACK, 0.04);
    const base = g.createRadialGradient(
      e + es * 0.5,
      e + es * 0.46,
      es * 0.1,
      e + es / 2,
      e + es / 2,
      es * 0.75
    );
    base.addColorStop(0, css(lerp(tone, WHITE, 0.12)));
    base.addColorStop(1, css(lerp(tone, BLACK, 0.16)));
    g.fillStyle = base;
    g.fillRect(e, e, es, es);
    g.save();
    g.beginPath();
    g.rect(e, e, es, es);
    g.clip();
    const mr = mulberry(500 + which);
    for (let i = 0; i < 46; i++) {
      const mx = e + mr() * es;
      const my = e + mr() * es;
      const s = es * (0.05 + mr() * 0.14);
      const grad = g.createRadialGradient(mx, my, 0, mx, my, s);
      grad.addColorStop(0, mr() < 0.55 ? 'rgba(30, 40, 34, 0.05)' : 'rgba(255, 255, 255, 0.05)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = grad;
      g.fillRect(mx - s, my - s, s * 2, s * 2);
    }
    const grain = Math.max(1, P / 500);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = mr() < 0.5 ? 'rgba(20, 28, 24, 0.08)' : 'rgba(255, 255, 255, 0.07)';
      g.fillRect(e + mr() * es, e + mr() * es, grain, grain);
    }
    const star = (s: Star) => {
      const sx = e + s.u * es;
      const sy = e + s.v * es;
      const r = Math.max(P * 0.0016, s.r * es);
      if (r > P * 0.005) {
        const halo = g.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 2.6);
        halo.addColorStop(0, `rgba(18, 24, 22, ${0.3 * s.d})`);
        halo.addColorStop(1, 'rgba(18, 24, 22, 0)');
        g.fillStyle = halo;
        g.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6);
      }
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fillStyle = `rgba(14, 18, 18, ${Math.min(1, s.d + 0.15)})`;
      g.fill();
    };
    for (const s of field) star(s);
    if (which === 0) NINE.forEach((p, i) => star({ ...p, r: nineSize[i], d: 0.95 }));
    // A hair, different on each.
    g.strokeStyle = 'rgba(30, 36, 34, 0.25)';
    g.lineWidth = P * 0.002;
    g.beginPath();
    const hx = e + es * (which === 0 ? 0.86 : 0.1);
    const hy = e + es * (which === 0 ? 0.08 : 0.9);
    g.moveTo(hx, hy);
    g.quadraticCurveTo(hx + es * 0.03, hy + es * 0.05, hx + es * 0.01, hy + es * 0.09);
    g.stroke();
    g.restore();
    // A chip off one corner of the older plate.
    if (which === 0) {
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.moveTo(P, P - e * 1.6);
      g.lineTo(P - e * 1.1, P);
      g.lineTo(P, P);
      g.fill();
      g.restore();
    }
  };

  const renderPlates = () => {
    const G = geo!;
    plateScale = Math.min(dpr * ZOOM, 4);
    const px = Math.round(G.side * plateScale);
    plateArt = ([0, 1] as const).map((which) => {
      const el = document.createElement('canvas');
      el.width = px;
      el.height = px;
      const g = el.getContext('2d');
      if (g) paintPlate(g, px, which);
      return el;
    });
  };

  /* ------------------------------------------------------------------ */
  /* Per frame.                                                          */
  /* ------------------------------------------------------------------ */

  /** A grease-pencil ring: wobbly, slightly oval, overshooting where it starts. */
  const ring = (x: number, y: number, r: number, progress: number, seed: number, up: number) => {
    if (progress <= 0) return;
    const total = Math.PI * 2 * 1.12;
    const end = total * progress;
    const path = () => {
      c.beginPath();
      for (let a = 0; a <= end; a += 0.12) {
        const rr =
          r *
          (1 + 0.07 * Math.sin(a * 2 + seed) + 0.035 * Math.sin(a * 5 + seed * 2)) *
          (1 + a * 0.012);
        const px = x + Math.cos(a + seed) * rr * 1.06;
        const py = y + Math.sin(a + seed) * rr * 0.94;
        if (a === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
    };
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (up > 0.01) {
      c.save();
      c.shadowColor = css(accent, 0.8);
      c.shadowBlur = r * 0.8 * up;
      path();
      c.strokeStyle = css(accent, 0.55 * up);
      c.lineWidth = r * (0.22 + up * 0.14);
      c.stroke();
      c.restore();
    }
    path();
    c.strokeStyle = css(accentDeep, 0.6);
    c.lineWidth = Math.max(2.2, r * 0.22) + up * r * 0.06;
    c.stroke();
    path();
    c.strokeStyle = css(lerp(accent, WHITE, up * 0.3), 0.96);
    c.lineWidth = Math.max(1.5, r * 0.14) + up * r * 0.05;
    c.stroke();
  };

  const emptyRing = (x: number, y: number, r: number, alpha: number, up: number) => {
    if (alpha <= 0) return;
    c.save();
    c.setLineDash([r * 0.28, r * 0.3]);
    c.beginPath();
    c.arc(x, y, r * 1.02, 0, Math.PI * 2);
    c.strokeStyle = css(accentDeep, (0.7 + up * 0.3) * alpha);
    c.lineWidth = Math.max(1.2, r * 0.1) + up * r * 0.04;
    c.stroke();
    c.restore();
  };

  /** The date on a paper tab over the plate's top edge, in the plate's own frame. */
  const tab = (P: number, label: string, tilt: number) => {
    const fs = Math.max(9, P * 0.056);
    c.font = `700 ${fs}px ${typed}`;
    const text = label.toUpperCase();
    const spaced = text.split('').join(String.fromCharCode(8202));
    const w = c.measureText(spaced).width + fs * 2.2;
    const h = fs * 2.1;
    c.save();
    c.translate(0, -P / 2 - h * 0.18);
    c.rotate((tilt * Math.PI) / 180);
    c.shadowColor = 'rgba(0, 0, 0, 0.45)';
    c.shadowBlur = fs * 0.8;
    c.shadowOffsetY = fs * 0.25;
    c.fillStyle = css(PAPER);
    c.fillRect(-w / 2, -h / 2, w, h);
    c.shadowColor = 'transparent';
    // Lit from behind too: brighter at the middle, foxed at the edges.
    const paper = c.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 0.6);
    paper.addColorStop(0, 'rgba(255, 248, 228, 0.35)');
    paper.addColorStop(1, 'rgba(120, 96, 60, 0.18)');
    c.fillStyle = paper;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.strokeStyle = 'rgba(80, 64, 40, 0.45)';
    c.lineWidth = 0.8;
    c.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
    // Two strips of tape holding it on.
    c.fillStyle = 'rgba(240, 236, 220, 0.35)';
    c.fillRect(-w / 2 - fs * 0.3, h * 0.05, fs * 1.4, h * 0.55);
    c.fillRect(w / 2 - fs * 1.1, h * 0.05, fs * 1.4, h * 0.55);
    c.fillStyle = 'rgba(36, 30, 24, 0.9)';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(spaced, 0, h * 0.04);
    c.restore();
  };

  /**
   * Plate `i` at pose `q`: its backlit glass, the rings (drawn so far, and
   * lifted by the loupe), and its date. `tabs` is false inside a lens.
   */
  const drawPlate = (i: 0 | 1, q: Pose, tabs: boolean) => {
    const G = geo!;
    const P = G.side;
    const es = P - G.edge * 2;
    c.save();
    c.translate(q.x, q.y);
    c.rotate(q.a);
    c.drawImage(plateArt[i], -P / 2, -P / 2, P, P);
    const r = es * 0.052;
    const empty = ramp(t, EMPTY_AT - 0.4, EMPTY_AT + 0.6);
    NINE.forEach((p, k) => {
      const x = (p.u - 0.5) * es;
      const y = (p.v - 0.5) * es;
      if (i === 0) {
        const prog = clamp01((t - (RING_START + k * RING_STEP)) / RING_DRAW);
        ring(x, y, r, 1 - Math.pow(1 - prog, 2), ringSeed[k], lift[k]);
      } else {
        emptyRing(x, y, r, empty, lift[k]);
      }
    });
    if (tabs) tab(P, LABELS[i], i === 0 ? -1.5 : 1.2);
    c.restore();
  };

  /** What a lens shows: both plates, drawn again larger about the lens's middle, cut to its circle. */
  const magnified = (x: number, y: number, R: number, poses: Pose[]) => {
    c.save();
    c.beginPath();
    c.arc(x, y, R, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = css(SKY_LOW);
    c.fillRect(x - R, y - R, R * 2, R * 2);
    c.translate(x, y);
    c.scale(ZOOM, ZOOM);
    c.translate(-x, -y);
    drawPlate(0, poses[0], false);
    drawPlate(1, poses[1], false);
    c.restore();
    // The glass: darker toward its rim, and a highlight across its top left.
    const v = c.createRadialGradient(x, y, R * 0.55, x, y, R);
    v.addColorStop(0, 'rgba(0, 0, 0, 0)');
    v.addColorStop(1, 'rgba(10, 12, 20, 0.35)');
    c.fillStyle = v;
    c.beginPath();
    c.arc(x, y, R, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    c.lineWidth = R * 0.06;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y, R * 0.8, Math.PI * 1.1, Math.PI * 1.42);
    c.stroke();
  };

  /** A lens's metal rim: dark, catching the warm light on one side. */
  const rim = (x: number, y: number, R: number, thick: number) => {
    const metal = c.createLinearGradient(x - R, y - R, x + R, y + R);
    metal.addColorStop(0, '#6a6870');
    metal.addColorStop(0.35, '#2c2b31');
    metal.addColorStop(0.7, '#1a1a1f');
    metal.addColorStop(1, '#45434b');
    c.strokeStyle = metal;
    c.lineWidth = thick;
    c.beginPath();
    c.arc(x, y, R + thick / 2, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = css(WARM, 0.55);
    c.lineWidth = Math.max(1, thick * 0.18);
    c.beginPath();
    c.arc(x, y, R + thick * 0.85, Math.PI * 1.05, Math.PI * 1.55);
    c.stroke();
  };

  /** The loupe's handle: turned dark wood with a brass ferrule, out from the rim at `angle`. */
  const handle = (x: number, y: number, R: number, angle: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const w = R * 0.3;
    const from = R * 1.08;
    const len = R * 1.35;
    c.shadowColor = 'rgba(0, 0, 0, 0.5)';
    c.shadowBlur = R * 0.25;
    c.shadowOffsetY = R * 0.08;
    const brass = c.createLinearGradient(0, -w / 2, 0, w / 2);
    brass.addColorStop(0, '#e0b872');
    brass.addColorStop(0.5, '#a07535');
    brass.addColorStop(1, '#5e4220');
    c.fillStyle = brass;
    c.fillRect(from, -w * 0.42, R * 0.24, w * 0.84);
    const wood = c.createLinearGradient(0, -w / 2, 0, w / 2);
    wood.addColorStop(0, '#6b4528');
    wood.addColorStop(0.45, '#3a2414');
    wood.addColorStop(1, '#1c110a');
    c.fillStyle = wood;
    c.beginPath();
    c.moveTo(from + R * 0.24, -w * 0.4);
    c.lineTo(from + len, -w / 2);
    c.quadraticCurveTo(from + len + w * 0.55, 0, from + len, w / 2);
    c.lineTo(from + R * 0.24, w * 0.4);
    c.closePath();
    c.fill();
    c.restore();
  };

  /** Where the loupe is on its own round of the nine, on the 1950 plate. */
  const tourAt = (at: number) => {
    const steps = Math.max(0, at - TOUR_AT) / STEP;
    const n = Math.floor(steps);
    const f = steps - n;
    const a = NINE[ORDER[n % 9]];
    if (f < DWELL) return { u: a.u, v: a.v, k: ORDER[n % 9] };
    const b = NINE[ORDER[(n + 1) % 9]];
    const k = (f - DWELL) / (1 - DWELL);
    const e = k * k * (3 - 2 * k);
    return { u: mix(a.u, b.u, e), v: mix(a.v, b.v, e), k: -1 };
  };

  /** The plate the pointer is over, and where on it; near one of the nine, that one. */
  const pointed = (poses: Pose[]) => {
    if (!pointer.on) return null;
    for (const side of [0, 1] as const) {
      const at = toPlate(poses[side], pointer.px, pointer.py);
      if (at.u > -0.06 && at.u < 1.06 && at.v > -0.06 && at.v < 1.06) {
        let best = 0.09;
        let near = -1;
        NINE.forEach((p, k) => {
          const d = Math.hypot(p.u - at.u, p.v - at.v);
          if (d < best) {
            best = d;
            near = k;
          }
        });
        if (near >= 0) return { side, u: NINE[near].u, v: NINE[near].v, k: near };
        return {
          side,
          u: Math.min(0.94, Math.max(0.06, at.u)),
          v: Math.min(0.94, Math.max(0.06, at.v)),
          k: -1,
        };
      }
    }
    return null;
  };

  const draw = () => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    const G = geo;
    if (!G || !sky || plateArt.length < 2 || plateArt[0].width === 0) return;
    const sx = -pointer.x * 5 - MARGIN;
    const sy = -pointer.y * 3 - MARGIN;
    c.drawImage(sky, sx, sy, width + MARGIN * 2, height + MARGIN * 2);

    // The sky's stars twinkle.
    for (const s of skyStars) {
      const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      c.globalAlpha = 0.25 + 0.6 * tw;
      c.fillStyle = '#eef1f8';
      c.beginPath();
      c.arc(sx + MARGIN + s.u * width, sy + MARGIN + s.v * G.horizon * 0.92, s.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    const poses = [pose(0, t), pose(1, t)];
    // Each plate's light, behind it, and its soft shadow.
    for (const i of [0, 1] as const) {
      const q = poses[i];
      const R = G.side * 0.95;
      const glow = c.createRadialGradient(q.x, q.y, G.side * 0.2, q.x, q.y, R);
      glow.addColorStop(0, css(WARM, 0.32));
      glow.addColorStop(0.5, css(WARM, 0.1));
      glow.addColorStop(1, css(WARM, 0));
      c.fillStyle = glow;
      c.fillRect(q.x - R, q.y - R, R * 2, R * 2);
    }
    for (const i of [0, 1] as const) {
      const q = poses[i];
      c.save();
      c.translate(q.x + G.side * 0.03, q.y + G.side * 0.05);
      c.rotate(q.a);
      c.shadowColor = 'rgba(0, 0, 0, 0.6)';
      c.shadowBlur = G.side * 0.08;
      c.fillStyle = 'rgba(0, 0, 0, 0.35)';
      c.fillRect(-G.side / 2, -G.side / 2, G.side, G.side);
      c.restore();
    }
    drawPlate(0, poses[0], true);
    drawPlate(1, poses[1], true);

    if (G.caption) {
      const { x, y, size } = G.caption;
      c.font = `400 ${size}px ${typed}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const text = CAPTION.toUpperCase().split('').join(String.fromCharCode(8202));
      const w = c.measureText(text).width;
      c.fillStyle = 'rgba(222, 228, 236, 0.82)';
      c.fillText(text, x, y);
      c.strokeStyle = 'rgba(222, 228, 236, 0.3)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x - w / 2 - size * 3.2, y);
      c.lineTo(x - w / 2 - size * 1.1, y);
      c.moveTo(x + w / 2 + size * 1.1, y);
      c.lineTo(x + w / 2 + size * 3.2, y);
      c.stroke();
    }

    // The loupe and its twin.
    if (t < TOUR_AT - 1.2 && !lens.set) return;
    const show = lens.set ? 1 : ramp(t, TOUR_AT - 1.2, TOUR_AT - 0.2);
    const R = G.side * 0.17;
    const main = toCanvas(poses[lens.side], lens.u, lens.v);
    const twin = toCanvas(poses[lens.side === 0 ? 1 : 0], lens.u, lens.v);
    c.save();
    c.globalAlpha = show;
    const gap = Math.hypot(twin.x - main.x, twin.y - main.y) || 1;
    const ux = (twin.x - main.x) / gap;
    const uy = (twin.y - main.y) / gap;
    const out = R * 1.18;
    c.setLineDash([2, R * 0.2]);
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(245, 232, 210, 0.75)';
    c.lineWidth = Math.max(1.6, R * 0.04);
    c.beginPath();
    c.moveTo(main.x + ux * out, main.y + uy * out);
    c.lineTo(twin.x - ux * out, twin.y - uy * out);
    c.stroke();
    c.setLineDash([]);
    // The twin: a bare lens over the same spot on the other plate.
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.5)';
    c.shadowBlur = R * 0.4;
    c.shadowOffsetY = R * 0.12;
    c.fillStyle = '#000';
    c.beginPath();
    c.arc(twin.x, twin.y, R, 0, Math.PI * 2);
    c.fill();
    c.restore();
    magnified(twin.x, twin.y, R, poses);
    rim(twin.x, twin.y, R, R * 0.08);
    // The loupe: shadow, handle, lens, rim.
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.55)';
    c.shadowBlur = R * 0.5;
    c.shadowOffsetX = R * 0.12;
    c.shadowOffsetY = R * 0.22;
    c.fillStyle = '#000';
    c.beginPath();
    c.arc(main.x, main.y, R * 1.1, 0, Math.PI * 2);
    c.fill();
    c.restore();
    handle(main.x, main.y, R, lens.side === 0 ? 0.68 : Math.PI - 0.68);
    magnified(main.x, main.y, R, poses);
    rim(main.x, main.y, R, R * 0.14);
    c.restore();
  };

  const scene: Scene = {
    stillAt: TOUR_AT,
    resize(w, h, ratio, scr) {
      width = w;
      height = h;
      dpr = ratio;
      screenH = scr;
      phone = w < 768;
      geo = layout();
      const el = document.createElement('canvas');
      el.width = Math.max(1, Math.round((w + MARGIN * 2) * dpr));
      el.height = Math.max(1, Math.round((h + MARGIN * 2) * dpr));
      const g = el.getContext('2d');
      if (g) {
        g.setTransform(dpr, 0, 0, dpr, MARGIN * dpr, MARGIN * dpr);
        drawSky(g, geo);
      }
      sky = el;
      renderPlates();
    },
    step(dt) {
      t += dt;
      const ease = 1 - Math.pow(0.02, dt);
      pointer.x += (pointer.tx - pointer.x) * ease;
      pointer.y += (pointer.ty - pointer.y) * ease;
      if (!geo) return;
      const poses = [pose(0, t), pose(1, t)];
      const over = pointed(poses);
      const target = over ?? { side: 0 as const, ...tourAt(t) };
      if (!lens.set) {
        lens.u = target.u;
        lens.v = target.v;
      }
      // The loupe glides where it is wanted: quickly under the pointer, slowly on its round.
      const k = 1 - Math.exp(-dt * (over ? 16 : 5));
      if (target.side !== lens.side) {
        lens.side = target.side;
        lens.u = target.u;
        lens.v = target.v;
      } else {
        lens.u = mix(lens.u, target.u, k);
        lens.v = mix(lens.v, target.v, k);
      }
      if (over) lens.set = true;
      // The ring under the lens lifts, on both plates.
      const here = Math.hypot(lens.u - target.u, lens.v - target.v) < 0.02 ? target.k : -1;
      const lk = 1 - Math.pow(0.002, dt);
      lift.forEach((v, i) => {
        lift[i] = v + ((i === here && t > TOUR_AT - 0.4 ? 1 : 0) - v) * lk;
      });
    },
    draw,
    pointer(x, y) {
      pointer.on = true;
      pointer.px = x;
      pointer.py = y;
      pointer.tx = clamp01(x / width) * 2 - 1;
      pointer.ty = clamp01(y / height) * 2 - 1;
    },
    pointerOut() {
      pointer.on = false;
      pointer.tx = 0;
      pointer.ty = 0;
    },
  };

  // The tabs' typewriter face may arrive after the first frame.
  document.fonts?.ready.then(() => scene.draw()).catch(() => undefined);

  return play(canvas, scene, options);
};
