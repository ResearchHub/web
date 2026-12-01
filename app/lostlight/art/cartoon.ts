import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option T, "Cartoon telescope": the search as a casual game. A big,
 * friendly brass-and-cream refractor on a sturdy tripod stands on a round
 * mint hill under a violet night, a tiny observatory on the hill behind,
 * chunky clouds, a crescent moon and a few fat twinkle stars. Everything is
 * drawn the way a mobile game draws it: thick dark outlines, flat fills with
 * one cel-shade tone and a white highlight, and squash and stretch.
 *
 * The game: a glowing ring in the sky marks where the next of the nine
 * points will be. The telescope aims at the pointer; a tap takes a plate,
 * the telescope kicks back with a bounce and a flash, and a glass plate pops
 * out of its back, spins and lands in a stack on the hill, showing the patch
 * of sky it caught. Caught on target, the point stays in the sky in amber
 * and the "Nine points" bar fills with a bounce. After nine, one big
 * sparkle, then the sky clears and the round starts again. Left alone (and
 * in a still), the telescope plays by itself.
 */

// The palette: a playful night, its own, with the page's accent for the nine.
const INK = '#1b1240';
const SKY_TOP = '#170f48';
const SKY_MID = '#2f2484';
const SKY_LOW = '#6544b4';
const HORIZON = '#c46bc4';
const STAR = '#fff5da';
const CREAM = '#fff1d2';
const CREAM_SHADE = '#ecc996';
const BRASS = '#f2b544';
const BRASS_SHADE = '#c3832a';
const BRASS_LIGHT = '#ffe39a';
const PINK = '#ff6fa8';
const PINK_SHADE = '#d6498a';
const WOOD = '#c27a44';
const WOOD_SHADE = '#8f5532';
const DARK = '#3c2e7c';
const DARK_SHADE = '#271d5c';
const GLASS = '#8fe6ff';
const MINT = '#47d6b1';
const MINT_SHADE = '#2ea990';
const MINT_LIGHT = '#9bf5d9';
const FAR = '#4a3aa6';
const FAR_SHADE = '#3a2d8e';
const FAR_LIGHT = '#6a5bc8';
const BUSH = '#2b9a86';
const BUSH_SHADE = '#1f7a6d';
const CLOUD = '#7a68d8';
const CLOUD_LIGHT = '#a396f0';
const LAVENDER = '#d9d0ff';
const PLATE_TOP = '#170f48';
const PLATE_LOW = '#3a2c92';
const FONT = '"Arial Rounded MT Bold", "Nunito", ui-rounded, system-ui, sans-serif';

/** Seconds before the first plate a round takes by itself, and between plates. */
const FIRST_SNAP = 0.7;
const IDLE_GAP = 1.9;
/** Seconds a plate is in the air. */
const FLIGHT = 0.95;
/** Seconds of celebration after the ninth, and of the sky clearing after. */
const CELEBRATE_FOR = 2.8;
const CLEAR_FOR = 0.6;
/** Seconds after the pointer leaves before the telescope plays by itself. */
const IDLE_RESUME = 1.2;
/** Plates kept in the stack. */
const STACK = 5;

interface Pt {
  x: number;
  y: number;
}

interface Hill {
  cx: number;
  top: number;
  spread: number;
  drop: number;
}

interface Plate {
  seed: number;
  hit: boolean;
  /** Seconds since it popped out. */
  t: number;
  from: Pt;
  to: Pt;
  spin: number;
  tilt: number;
}

interface Cloud {
  x: number;
  y: number;
  s: number;
  speed: number;
}

interface Sparkle {
  x: number;
  y: number;
  r: number;
  phase: number;
}

const hillY = (h: Hill, x: number) => h.top + ((x - h.cx) / h.spread) ** 2 * h.drop;

/** A damped bounce: 0 at the start, settling to 0, first swing positive. */
const bounce = (t: number, rate = 7, freq = 20) =>
  t < 0 || t > 1.6 ? 0 : Math.exp(-t * rate) * Math.cos(t * freq);

/** Springs in from 0 to 1, overshooting a little. */
const springIn = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-t * 9) * Math.cos(t * 13));

/** A rounded rectangle, added to the current path. */
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

/** A four-point twinkle star, added to the current path. */
function sparklePath(c: CanvasRenderingContext2D, x: number, y: number, r: number, pinch = 0.2) {
  const k = r * pinch;
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + k, y - k, x + r, y);
  c.quadraticCurveTo(x + k, y + k, x, y + r);
  c.quadraticCurveTo(x - k, y + k, x - r, y);
  c.quadraticCurveTo(x - k, y - k, x, y - r);
  c.closePath();
}

/** Fills the path `path` adds, then outlines it in ink. */
function inked(c: CanvasRenderingContext2D, lw: number, fill: string, path: () => void) {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.stroke();
}

/**
 * A tube along the x axis from `x0` to `x1` about `cy`, radius `r`: a flat
 * fill, a cel shade underneath, a highlight along the top, an ink outline.
 */
function tube(
  c: CanvasRenderingContext2D,
  lw: number,
  x0: number,
  x1: number,
  cy: number,
  r: number,
  fill: string,
  shade: string,
  light: string
) {
  c.beginPath();
  rr(c, x0, cy - r, x1 - x0, 2 * r, r * 0.4);
  c.fillStyle = fill;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = shade;
  c.fillRect(x0 - 1, cy + r * 0.32, x1 - x0 + 2, r);
  c.restore();
  const inset = r * 0.55 + lw;
  if (x1 - x0 > inset * 2 + r * 0.2) {
    c.beginPath();
    c.moveTo(x0 + inset, cy - r * 0.48);
    c.lineTo(x1 - inset, cy - r * 0.48);
    c.lineCap = 'round';
    c.lineWidth = r * 0.2;
    c.strokeStyle = light;
    c.stroke();
  }
  c.beginPath();
  rr(c, x0, cy - r, x1 - x0, 2 * r, r * 0.4);
  c.lineWidth = lw;
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.stroke();
}

/** A thick round leg from `a` to `b`: ink first, then the wood over it. */
function leg(
  c: CanvasRenderingContext2D,
  lw: number,
  a: Pt,
  b: Pt,
  w: number,
  fill: string,
  shade: string
) {
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.strokeStyle = INK;
  c.lineWidth = w + lw * 2;
  c.stroke();
  c.strokeStyle = fill;
  c.lineWidth = w;
  c.stroke();
  // A shade down one side of it.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * w * 0.22;
  const ny = (dx / len) * w * 0.22;
  c.beginPath();
  c.moveTo(a.x - nx, a.y - ny);
  c.lineTo(b.x - nx, b.y - ny);
  c.strokeStyle = shade;
  c.lineWidth = w * 0.4;
  c.stroke();
}

/** A cartoon cloud of round puffs on a flat base, centred on (x, y), `s` wide-ish. */
function cloud(c: CanvasRenderingContext2D, lw: number, x: number, y: number, s: number) {
  const puffs: [number, number, number][] = [
    [-1.15, 0.12, 0.5],
    [-0.45, -0.28, 0.72],
    [0.38, -0.14, 0.62],
    [1.08, 0.14, 0.46],
  ];
  const shape = () => {
    for (const [px, py, pr] of puffs) {
      c.moveTo(x + (px + pr) * s, y + py * s);
      c.arc(x + px * s, y + py * s, pr * s, 0, Math.PI * 2);
    }
    rr(c, x - 1.55 * s, y + 0.0 * s, 3.05 * s, 0.6 * s, 0.3 * s);
  };
  // Ink round the union: stroke every part, then fill them over it.
  c.beginPath();
  shape();
  c.lineWidth = lw * 2;
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.stroke();
  c.fillStyle = CLOUD;
  c.fill();
  // Lit from the moon, up and to the left.
  c.save();
  c.beginPath();
  shape();
  c.clip();
  c.translate(-0.1 * s, -0.16 * s);
  c.beginPath();
  shape();
  c.fillStyle = CLOUD_LIGHT;
  c.fill();
  c.restore();
}

export const createCartoon: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');
  const accent = options.accent || '#f2954a';

  const sky = document.createElement('canvas');
  const land = document.createElement('canvas');

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = 0;

  // Layout, set on resize.
  let U = 1;
  let lw = 1;
  let hill: Hill = { cx: 0, top: 0, spread: 1, drop: 0 };
  let farHill: Hill = { cx: 0, top: 0, spread: 1, drop: 0 };
  let farHill2: Hill = { cx: 0, top: 0, spread: 1, drop: 0 };
  let pivot: Pt = { x: 0, y: 0 };
  let feetY = 0;
  let nine: Pt[] = [];
  let targetR = 1;
  let pill = { x: 0, y: 0, p: 1 };
  let stackAt: Pt = { x: 0, y: 0 };
  let clouds: Cloud[] = [];
  let sparkles: Sparkle[] = [];
  let cloudSpan = { a: 0, b: 1 };

  // Play.
  let pointer: Pt | null = null;
  let idleFor = Infinity;
  let angle = -Math.PI * 0.32;
  let found = 0;
  let foundAt: number[] = [];
  let snaps = 0;
  let sinceSnap = 0;
  let kickT = 99;
  let flashT = 99;
  let flash: Pt = { x: 0, y: 0 };
  let pillT = 99;
  let targetT = 0;
  let phase: 'play' | 'celebrate' | 'clear' = 'play';
  let phaseT = 0;
  let flying: Plate[] = [];
  let stack: (Plate & { dx: number; landT: number })[] = [];
  let plateSeed = 1;

  const inRegion = (p: Pt) => (phone ? p.y < hill.top + U * 0.2 : p.x > width * 0.5 && p.y < feetY);

  const layout = () => {
    phone = width < 768;
    const S = phone ? screen : height;
    if (phone) {
      U = Math.min(S * 0.033, width * 0.075);
      hill = { cx: width * 0.75, top: S * 0.335, spread: width * 0.7, drop: S * 0.06 };
      farHill = { cx: width * 0.14, top: S * 0.3, spread: width * 0.32, drop: S * 0.12 };
      farHill2 = { cx: width * 1.05, top: S * 0.29, spread: width * 0.3, drop: S * 0.14 };
      pivot = { x: width * 0.74, y: 0 };
      const a = { x: width * 0.06, y: S * 0.25 };
      const b = { x: width * 0.58, y: S * 0.15 };
      nine = Array.from({ length: 9 }, (_, i) => {
        const u = i / 8;
        return {
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * S * 0.022,
        };
      });
      targetR = U * 0.62;
      pill = { x: width * 0.38, y: S * 0.352, p: Math.max(26, U) };
      stackAt = { x: width * 0.93, y: hillY(hill, width * 0.93) - U * 0.5 };
      clouds = [
        { x: width * 0.22, y: S * 0.145, s: U * 0.42, speed: 3 },
        { x: width * 0.56, y: S * 0.285, s: U * 0.46, speed: 4.5 },
      ];
      sparkles = [
        { x: width * 0.93, y: S * 0.235, r: U * 0.3, phase: 0.3 },
        { x: width * 0.34, y: S * 0.135, r: U * 0.22, phase: 1.7 },
      ];
      cloudSpan = { a: -U * 2, b: width + U * 2 };
    } else {
      U = Math.min(S * 0.075, width * 0.05);
      hill = { cx: width * 0.84, top: S * 0.75, spread: width * 0.38, drop: S * 0.26 };
      farHill = { cx: width * 0.6, top: S * 0.69, spread: width * 0.16, drop: S * 0.32 };
      farHill2 = { cx: width * 1.0, top: S * 0.66, spread: width * 0.16, drop: S * 0.3 };
      pivot = { x: width * 0.845, y: 0 };
      const a = { x: width * 0.56, y: S * 0.42 };
      const b = { x: width * 0.81, y: S * 0.13 };
      nine = Array.from({ length: 9 }, (_, i) => {
        const u = i / 8;
        return {
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * S * 0.05,
        };
      });
      targetR = U * 0.6;
      pill = { x: width * 0.79, y: S * 0.885, p: U * 0.85 };
      stackAt = { x: width * 0.955, y: hillY(hill, width * 0.955) - U * 0.55 };
      clouds = [
        { x: width * 0.93, y: S * 0.36, s: U * 0.6, speed: 4 },
        { x: width * 0.66, y: S * 0.6, s: U * 0.46, speed: 3 },
        { x: width * 0.72, y: S * 0.06, s: U * 0.42, speed: 5 },
      ];
      sparkles = [
        { x: width * 0.6, y: S * 0.13, r: U * 0.3, phase: 0.2 },
        { x: width * 0.98, y: S * 0.52, r: U * 0.26, phase: 1.4 },
        { x: width * 0.56, y: S * 0.6, r: U * 0.2, phase: 2.6 },
        { x: width * 0.86, y: S * 0.27, r: U * 0.22, phase: 3.3 },
      ];
      cloudSpan = { a: width * 0.42, b: width + U * 2 };
    }
    lw = Math.max(2, U * 0.085);
    feetY = hillY(hill, pivot.x) + U * 0.08;
    pivot.y = feetY - 2.9 * U;
  };

  /** The sky layer: gradient, small stars, the moon. */
  const paintSky = () => {
    sky.width = Math.round(width * dpr);
    sky.height = Math.round(height * dpr);
    const c = sky.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const S = phone ? screen : height;
    const low = phone ? hill.top + U : hill.top;
    const g = c.createLinearGradient(0, 0, 0, low);
    g.addColorStop(0, SKY_TOP);
    g.addColorStop(0.5, SKY_MID);
    g.addColorStop(0.86, SKY_LOW);
    g.addColorStop(1, HORIZON);
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);

    // Small stars, still: dots and a few tiny crosses.
    const random = mulberry(41);
    const count = phone ? 46 : 120;
    for (let i = 0; i < count; i++) {
      const x = random() * width;
      const y = random() * (low - U);
      const r = 0.7 + random() * random() * 1.8;
      c.globalAlpha = 0.35 + random() * 0.6;
      c.fillStyle = STAR;
      if (r > 1.9) {
        c.beginPath();
        sparklePath(c, x, y, r * 2.2, 0.18);
        c.fill();
      } else {
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;

    // The moon: a fat crescent with an ink rim, drawn on its own and cut.
    const mr = phone ? U * 0.62 : U * 0.78;
    const mx = phone ? width * 0.9 : width * 0.94;
    const my = phone ? S * 0.17 : S * 0.18;
    const m = document.createElement('canvas');
    const size = Math.ceil((mr * 2 + lw * 4) * dpr);
    m.width = size;
    m.height = size;
    const mc = m.getContext('2d');
    if (mc) {
      mc.setTransform(dpr, 0, 0, dpr, 0, 0);
      const o = size / dpr / 2;
      mc.beginPath();
      mc.arc(o, o, mr + lw / 2, 0, Math.PI * 2);
      mc.fillStyle = INK;
      mc.fill();
      mc.beginPath();
      mc.arc(o, o, mr - lw / 2, 0, Math.PI * 2);
      mc.fillStyle = CREAM;
      mc.fill();
      // Its shade, low and left, toward the rim.
      mc.save();
      mc.beginPath();
      mc.arc(o, o, mr - lw / 2, 0, Math.PI * 2);
      mc.clip();
      mc.beginPath();
      mc.arc(o - mr * 0.06, o - mr * 0.08, mr * 0.86, 0, Math.PI * 2);
      mc.rect(o + mr * 2, o - mr * 2, -mr * 4, mr * 4);
      mc.fillStyle = CREAM_SHADE;
      mc.fill('evenodd');
      mc.restore();
      // The cut, with its own ink rim.
      const cx = o + mr * 0.52;
      const cy = o - mr * 0.34;
      mc.globalCompositeOperation = 'destination-out';
      mc.beginPath();
      mc.arc(cx, cy, mr * 0.86, 0, Math.PI * 2);
      mc.fill();
      mc.globalCompositeOperation = 'source-over';
      mc.save();
      mc.beginPath();
      mc.arc(o, o, mr + lw / 2, 0, Math.PI * 2);
      mc.clip();
      mc.beginPath();
      mc.arc(cx, cy, mr * 0.86 + lw / 2, 0, Math.PI * 2);
      mc.lineWidth = lw;
      mc.strokeStyle = INK;
      mc.stroke();
      mc.restore();
      // Two craters.
      mc.fillStyle = CREAM_SHADE;
      for (const [dx, dy, r] of [
        [-0.42, 0.28, 0.14],
        [-0.12, 0.58, 0.09],
      ]) {
        mc.beginPath();
        mc.arc(o + dx * mr, o + dy * mr, r * mr, 0, Math.PI * 2);
        mc.fill();
      }
    }
    const halo = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.2);
    halo.addColorStop(0, 'rgba(255, 241, 210, 0.22)');
    halo.addColorStop(1, 'rgba(255, 241, 210, 0)');
    c.fillStyle = halo;
    c.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    c.drawImage(m, mx - size / dpr / 2, my - size / dpr / 2, size / dpr, size / dpr);
  };

  const hillPath = (c: CanvasRenderingContext2D, h: Hill, dy = 0) => {
    const step = 6;
    c.moveTo(-10, hillY(h, -10) + dy);
    for (let x = -10; x <= width + 10; x += step) c.lineTo(x, hillY(h, x) + dy);
    c.lineTo(width + 10, height + 20);
    c.lineTo(-10, height + 20);
    c.closePath();
  };

  /** One hill: a fill, a darker band below its crest, a rim of light, the ink line. */
  const paintHill = (
    c: CanvasRenderingContext2D,
    h: Hill,
    fill: string,
    shade: string,
    light: string
  ) => {
    c.beginPath();
    hillPath(c, h);
    c.fillStyle = fill;
    c.fill();
    c.save();
    c.beginPath();
    hillPath(c, h);
    c.clip();
    c.beginPath();
    hillPath(c, h, U * 0.55);
    c.fillStyle = shade;
    c.fill();
    // The moonlit rim along the crest.
    c.beginPath();
    let first = true;
    for (let x = h.cx - h.spread * 0.9; x <= h.cx + h.spread * 0.25; x += 6) {
      const y = hillY(h, x) + lw * 1.4;
      if (first) c.moveTo(x, y);
      else c.lineTo(x, y);
      first = false;
    }
    c.lineCap = 'round';
    c.lineWidth = lw * 1.1;
    c.strokeStyle = light;
    c.stroke();
    c.restore();
    c.beginPath();
    let start = true;
    for (let x = -10; x <= width + 10; x += 6) {
      if (start) c.moveTo(x, hillY(h, x));
      else c.lineTo(x, hillY(h, x));
      start = false;
    }
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.stroke();
  };

  /** A tiny round observatory on a far hill. */
  const observatory = (c: CanvasRenderingContext2D, x: number, base: number, s: number) => {
    const w = s * 1.5;
    const drumH = s * 0.8;
    const top = base - drumH;
    const olw = lw * 0.8;
    inked(c, olw, LAVENDER, () => rr(c, x - w / 2, top, w, drumH + s * 0.2, s * 0.08));
    // Its pink door.
    inked(c, olw, PINK, () =>
      rr(c, x - s * 0.18, top + drumH * 0.3, s * 0.36, drumH * 0.7 + s * 0.2, s * 0.16)
    );
    // The dome, with a cel shade and its slit.
    c.beginPath();
    c.arc(x, top, w * 0.55, Math.PI, 0);
    c.closePath();
    c.fillStyle = CREAM;
    c.fill();
    c.save();
    c.clip();
    c.beginPath();
    c.arc(x - w * 0.18, top - w * 0.1, w * 0.62, 0, Math.PI * 2);
    c.rect(x + w, top - w, -w * 2, w * 2);
    c.fillStyle = CREAM_SHADE;
    c.fill('evenodd');
    c.restore();
    c.beginPath();
    c.arc(x, top, w * 0.55, Math.PI, 0);
    c.closePath();
    c.lineWidth = olw;
    c.strokeStyle = INK;
    c.stroke();
    c.beginPath();
    rr(c, x + w * 0.06, top - w * 0.53, w * 0.14, w * 0.53, w * 0.05);
    c.fillStyle = DARK;
    c.fill();
    c.lineWidth = olw * 0.8;
    c.stroke();
    // A warm lit window.
    c.beginPath();
    c.arc(x + w * 0.3, top + drumH * 0.45, s * 0.1, 0, Math.PI * 2);
    c.fillStyle = BRASS_LIGHT;
    c.fill();
    c.lineWidth = olw * 0.7;
    c.stroke();
  };

  /** A round bush of three puffs, sat on the hill at x. */
  const bush = (c: CanvasRenderingContext2D, x: number, s: number) => {
    const y = hillY(hill, x) + s * 0.15;
    const shape = () => {
      for (const [dx, dy, r] of [
        [-0.55, -0.25, 0.5],
        [0.05, -0.55, 0.62],
        [0.6, -0.22, 0.46],
      ]) {
        c.moveTo(x + (dx + r) * s, y + dy * s);
        c.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
      }
    };
    c.beginPath();
    shape();
    c.lineWidth = lw * 2;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = BUSH_SHADE;
    c.fill();
    c.save();
    c.beginPath();
    shape();
    c.clip();
    c.translate(-0.1 * s, -0.14 * s);
    c.beginPath();
    shape();
    c.fillStyle = BUSH;
    c.fill();
    c.restore();
  };

  /** The land layer: far hills with the observatory, the near hill, bushes, tufts. */
  const paintLand = () => {
    land.width = Math.round(width * dpr);
    land.height = Math.round(height * dpr);
    const c = land.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintHill(c, farHill2, FAR, FAR_SHADE, FAR_LIGHT);
    paintHill(c, farHill, FAR, FAR_SHADE, FAR_LIGHT);
    observatory(c, farHill.cx, farHill.top + U * 0.06, U * (phone ? 0.5 : 0.55));
    paintHill(c, hill, MINT, MINT_SHADE, MINT_LIGHT);
    if (phone) {
      bush(c, width * 0.52, U * 0.5);
    } else {
      bush(c, width * 0.62, U * 0.62);
      bush(c, width * 0.67, U * 0.42);
    }
    // Grass tufts.
    const random = mulberry(7);
    const tufts = phone ? 4 : 7;
    for (let i = 0; i < tufts; i++) {
      const x = phone ? width * (0.5 + random() * 0.48) : width * (0.6 + random() * 0.38);
      if (Math.abs(x - pivot.x) < U * 1.8 || Math.abs(x - stackAt.x) < U) continue;
      const y = hillY(hill, x) + U * (0.6 + random() * 0.9);
      const s = U * 0.22;
      c.beginPath();
      c.moveTo(x - s, y);
      c.quadraticCurveTo(x - s * 0.7, y - s * 0.9, x - s * 0.35, y - s * 1.3);
      c.moveTo(x, y);
      c.quadraticCurveTo(x, y - s, x + s * 0.1, y - s * 1.6);
      c.moveTo(x + s, y);
      c.quadraticCurveTo(x + s * 0.7, y - s * 0.9, x + s * 0.45, y - s * 1.2);
      c.lineCap = 'round';
      c.lineWidth = lw * 0.85;
      c.strokeStyle = MINT_SHADE;
      c.stroke();
    }
  };

  /** The telescope's angle toward a point, kept pointing up. */
  const aimAt = (p: Pt) => {
    let a = Math.atan2(p.y - pivot.y, p.x - pivot.x);
    if (a > 0) a = a > Math.PI / 2 ? -Math.PI + 0.3 : -0.3;
    return Math.max(-Math.PI + 0.3, Math.min(-0.3, a));
  };

  /** A point on the tube, in page pixels, `along` units from the pivot. */
  const onTube = (along: number): Pt => ({
    x: pivot.x + Math.cos(angle) * along * U,
    y: pivot.y + Math.sin(angle) * along * U,
  });

  const snap = (hit: boolean) => {
    kickT = 0;
    flashT = 0;
    sinceSnap = 0;
    snaps++;
    flash = onTube(3.05);
    const slot = stack.length;
    flying.push({
      seed: plateSeed++,
      hit,
      t: 0,
      from: onTube(-2.3),
      to: { x: stackAt.x, y: stackAt.y - Math.min(slot, STACK - 1) * U * 0.12 },
      spin: Math.PI * 2 * (1 + (plateSeed % 2) * 0.25) * (Math.cos(angle) > 0 ? -1 : 1),
      tilt: (((plateSeed * 37) % 11) / 11 - 0.5) * 0.5,
    });
    if (hit && found < 9) {
      foundAt[found] = time;
      found++;
      pillT = 0;
      targetT = 0;
      if (found === 9) {
        phase = 'celebrate';
        phaseT = 0;
      }
    }
  };

  const target = () => nine[Math.min(found, 8)];

  // —— Drawing ——

  const drawTelescope = (c: CanvasRenderingContext2D) => {
    const kick = bounce(kickT);
    const intro = springIn(time * 1.1);
    const sx = 1 + 0.07 * kick;
    const sy = (1 - 0.1 * kick) * intro;
    const recoil = Math.max(0, kick) * 0.35;
    const L = lw / U;

    c.save();
    c.translate(pivot.x, feetY);
    c.scale(sx, sy);
    c.translate(0, -2.9 * U);
    c.scale(U, U);
    c.lineJoin = 'round';

    // The tripod: the back leg, then the two front legs, the tray and feet.
    leg(c, L, { x: 0.05, y: 0.75 }, { x: 0.42, y: 2.98 }, 0.24, WOOD_SHADE, DARK_SHADE);
    leg(c, L, { x: -0.18, y: 0.7 }, { x: -1.42, y: 2.9 }, 0.3, WOOD, WOOD_SHADE);
    leg(c, L, { x: 0.18, y: 0.7 }, { x: 1.42, y: 2.9 }, 0.3, WOOD, WOOD_SHADE);
    inked(c, L, PINK, () => rr(c, -0.92, 1.86, 1.84, 0.2, 0.1));
    for (const fx of [-1.42, 1.42]) {
      inked(c, L, PINK, () => rr(c, fx - 0.2, 2.82, 0.4, 0.22, 0.1));
    }
    // The mount's head.
    c.beginPath();
    rr(c, -0.44, 0.1, 0.88, 0.78, 0.18);
    c.fillStyle = BRASS;
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = BRASS_SHADE;
    c.fillRect(0.12, 0, 0.5, 1);
    c.restore();
    c.lineWidth = L;
    c.strokeStyle = INK;
    c.stroke();
    inked(c, L, BRASS, () => c.arc(0, 0, 0.4, 0, Math.PI * 2));

    // The tube, aimed, and kicked back along itself after a plate.
    c.save();
    c.rotate(angle);
    if (Math.cos(angle) < 0) c.scale(1, -1);
    c.translate(-recoil, 0);

    // The finder on its pink brackets, behind the main tube.
    for (const bx of [-0.05, 0.75]) {
      inked(c, L, PINK, () => rr(c, bx - 0.08, -0.72, 0.16, 0.36, 0.05));
    }
    tube(c, L, -0.45, 1.1, -0.82, 0.16, CREAM, CREAM_SHADE, '#ffffff');
    inked(c, L, GLASS, () => c.ellipse(1.1, -0.82, 0.05, 0.14, 0, 0, Math.PI * 2));

    // The eyepiece, up from a diagonal at the back.
    tube(c, L, -2.05, -1.65, -0.42, 0.2, DARK, DARK_SHADE, '#6a5bc8');
    c.save();
    c.translate(-1.85, -0.5);
    c.rotate(-Math.PI / 2);
    tube(c, L, 0, 0.5, 0, 0.12, BRASS, BRASS_SHADE, BRASS_LIGHT);
    tube(c, L, 0.42, 0.68, 0, 0.17, DARK, DARK_SHADE, '#6a5bc8');
    c.restore();
    // The plate holder at the very back, and the focuser.
    tube(c, L, -2.5, -2.12, 0, 0.32, DARK, DARK_SHADE, '#6a5bc8');
    tube(c, L, -2.2, -1.42, 0, 0.22, BRASS, BRASS_SHADE, BRASS_LIGHT);
    // The main tube.
    tube(c, L, -1.55, 1.98, 0, 0.42, CREAM, CREAM_SHADE, '#ffffff');
    // Brass bands and the cradle's rings.
    for (const [x0, w] of [
      [-1.5, 0.14],
      [-0.3, 0.2],
      [0.55, 0.2],
    ]) {
      tube(c, L, x0, x0 + w, 0, 0.47, BRASS, BRASS_SHADE, BRASS_LIGHT);
    }
    // The dew shield and the lens in its cell.
    tube(c, L, 1.86, 3.0, 0, 0.52, BRASS, BRASS_SHADE, BRASS_LIGHT);
    tube(c, L, 2.3, 2.42, 0, 0.53, PINK, PINK_SHADE, '#ffb3d1');
    inked(c, L, GLASS, () => c.ellipse(3.0, 0, 0.13, 0.46, 0, 0, Math.PI * 2));
    c.beginPath();
    c.ellipse(3.0, -0.12, 0.04, 0.18, 0, 0, Math.PI * 2);
    c.fillStyle = '#ffffff';
    c.fill();
    // The focus knob.
    inked(c, L, BRASS, () => c.arc(-1.62, 0.34, 0.15, 0, Math.PI * 2));
    c.beginPath();
    c.arc(-1.62, 0.34, 0.05, 0, Math.PI * 2);
    c.fillStyle = INK;
    c.fill();
    c.restore();

    // The bolt the tube turns on.
    inked(c, L, DARK, () => c.arc(0, 0, 0.17, 0, Math.PI * 2));
    c.beginPath();
    c.arc(-0.04, -0.05, 0.05, 0, Math.PI * 2);
    c.fillStyle = BRASS_LIGHT;
    c.fill();
    c.restore();
  };

  /** A glass plate in a cream mount, centred, `s` times its full size. */
  const drawPlate = (
    c: CanvasRenderingContext2D,
    plate: Plate,
    x: number,
    y: number,
    s: number,
    rot: number
  ) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(U * s, U * s);
    const L = lw / (U * Math.max(s, 0.35));
    c.lineJoin = 'round';
    inked(c, L, CREAM, () => rr(c, -0.75, -0.9, 1.5, 1.8, 0.14));
    // The glass, with its patch of sky.
    c.save();
    c.beginPath();
    rr(c, -0.6, -0.76, 1.2, 1.22, 0.06);
    c.clip();
    const g = c.createLinearGradient(0, -0.76, 0, 0.46);
    g.addColorStop(0, PLATE_TOP);
    g.addColorStop(1, PLATE_LOW);
    c.fillStyle = g;
    c.fillRect(-0.7, -0.8, 1.4, 1.4);
    const random = mulberry(plate.seed * 97 + 3);
    c.fillStyle = STAR;
    for (let i = 0; i < 7; i++) {
      c.globalAlpha = 0.5 + random() * 0.5;
      c.beginPath();
      c.arc(
        -0.52 + random() * 1.04,
        -0.68 + random() * 1.06,
        0.018 + random() * 0.03,
        0,
        Math.PI * 2
      );
      c.fill();
    }
    c.globalAlpha = 1;
    if (plate.hit) {
      const glow = c.createRadialGradient(0, -0.15, 0, 0, -0.15, 0.55);
      glow.addColorStop(0, accent);
      glow.addColorStop(1, 'rgba(242, 149, 74, 0)');
      c.globalAlpha = 0.55;
      c.fillStyle = glow;
      c.fillRect(-0.7, -0.8, 1.4, 1.4);
      c.globalAlpha = 1;
      inked(c, L * 0.8, accent, () => sparklePath(c, 0, -0.15, 0.3, 0.24));
      c.beginPath();
      c.arc(-0.03, -0.19, 0.04, 0, Math.PI * 2);
      c.fillStyle = '#ffffff';
      c.fill();
    }
    // A glint across the glass.
    c.beginPath();
    c.moveTo(-0.6, 0.1);
    c.lineTo(-0.1, -0.76);
    c.lineTo(0.08, -0.76);
    c.lineTo(-0.6, 0.38);
    c.closePath();
    c.fillStyle = 'rgba(255, 255, 255, 0.12)';
    c.fill();
    c.restore();
    c.beginPath();
    rr(c, -0.6, -0.76, 1.2, 1.22, 0.06);
    c.lineWidth = L * 0.8;
    c.strokeStyle = INK;
    c.stroke();
    // Its label.
    c.fillStyle = INK;
    c.font = `0.2px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('1950', 0, 0.68);
    c.restore();
  };

  const drawTarget = (c: CanvasRenderingContext2D) => {
    if (phase !== 'play') return;
    const p = target();
    const pop = springIn(targetT * 1.2);
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    const r = targetR * pop * (1 + 0.06 * pulse);
    const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.8);
    glow.addColorStop(0, `rgba(242, 149, 74, ${0.42 + 0.2 * pulse})`);
    glow.addColorStop(1, 'rgba(242, 149, 74, 0)');
    c.fillStyle = glow;
    c.fillRect(p.x - r * 2, p.y - r * 2, r * 4, r * 4);
    // A dashed ring that turns, ink under amber.
    c.save();
    c.translate(p.x, p.y);
    c.rotate(time * 0.8);
    c.setLineDash([r * 0.42, r * 0.3]);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.lineWidth = lw * 2.4;
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = lw * 1.1;
    c.strokeStyle = accent;
    c.stroke();
    c.restore();
    c.setLineDash([]);
    // The faint point inside, waiting.
    c.globalAlpha = 0.45 + 0.35 * pulse;
    c.beginPath();
    sparklePath(c, p.x, p.y, U * 0.16 * pop, 0.24);
    c.fillStyle = accent;
    c.fill();
    c.globalAlpha = 1;
  };

  const drawNine = (c: CanvasRenderingContext2D) => {
    const fade = phase === 'clear' ? 1 - Math.min(1, phaseT / CLEAR_FOR) : 1;
    if (fade <= 0) return;
    const cheer =
      phase === 'celebrate' ? Math.max(0, Math.sin(Math.min(1, phaseT / 1.2) * Math.PI)) : 0;
    c.globalAlpha = fade;
    for (let i = 0; i < found; i++) {
      const p = nine[i];
      const age = time - foundAt[i];
      const pop = springIn(age * 1.3);
      const tw =
        1 + 0.08 * Math.sin(time * 3 + i * 1.3) + cheer * 0.35 * Math.sin(phaseT * 10 - i * 0.6);
      const r = U * 0.3 * pop * tw;
      const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
      glow.addColorStop(0, 'rgba(242, 149, 74, 0.5)');
      glow.addColorStop(1, 'rgba(242, 149, 74, 0)');
      c.fillStyle = glow;
      c.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6);
      inked(c, lw * 0.9, accent, () => sparklePath(c, p.x, p.y, r, 0.24));
      c.beginPath();
      c.arc(p.x - r * 0.12, p.y - r * 0.16, r * 0.14, 0, Math.PI * 2);
      c.fillStyle = '#ffffff';
      c.fill();
    }
    c.globalAlpha = 1;
  };

  const drawPill = (c: CanvasRenderingContext2D) => {
    const P = pill.p;
    const intro = springIn(time * 1.1 - 0.25);
    const pop = 1 + 0.16 * bounce(pillT, 6, 16);
    const s = intro * pop;
    if (s <= 0.01) return;
    const w = P * 5.1;
    const h = P * 1.02;
    c.save();
    c.translate(pill.x, pill.y);
    c.scale(s, s);
    c.lineJoin = 'round';
    // A drop shadow, then the pill.
    c.beginPath();
    rr(c, -w / 2 + P * 0.06, -h / 2 + P * 0.12, w, h, h / 2);
    c.fillStyle = 'rgba(15, 8, 40, 0.45)';
    c.fill();
    inked(c, lw, DARK, () => rr(c, -w / 2, -h / 2, w, h, h / 2));
    c.beginPath();
    rr(c, -w / 2 + P * 0.18, -h / 2 + P * 0.1, w - P * 0.36, h * 0.3, h * 0.15);
    c.fillStyle = 'rgba(255, 255, 255, 0.08)';
    c.fill();
    // The badge: a cream coin with an amber star.
    const bx = -w / 2 + P * 0.2;
    const br = P * 0.66;
    inked(c, lw, CREAM, () => c.arc(bx, 0, br, 0, Math.PI * 2));
    c.beginPath();
    c.arc(bx, 0, br - lw * 0.5, Math.PI * 0.15, Math.PI * 0.85);
    c.lineWidth = lw * 1.1;
    c.strokeStyle = CREAM_SHADE;
    c.stroke();
    const spin = phase === 'celebrate' ? phaseT * 6 : 0;
    c.save();
    c.translate(bx, -P * 0.02);
    c.rotate(spin);
    inked(c, lw * 0.85, accent, () => sparklePath(c, 0, 0, br * 0.62, 0.26));
    c.restore();
    // The label and the count.
    const all = phase !== 'play' && found === 9;
    c.fillStyle = LAVENDER;
    c.font = `${Math.round(P * 0.27)}px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    const tx = bx + br + P * 0.22;
    c.fillText(all ? 'ALL NINE FOUND!' : 'NINE POINTS', tx, -P * 0.17);
    c.fillStyle = CREAM;
    c.font = `${Math.round(P * 0.42)}px ${FONT}`;
    c.textAlign = 'right';
    c.fillText(`${found}/9`, w / 2 - P * 0.32, P * 0.02);
    // The bar.
    const barX = tx;
    const barW = w / 2 - P * 1.42 - barX;
    const barY = P * 0.1;
    const barH = P * 0.24;
    c.beginPath();
    rr(c, barX, barY, barW, barH, barH / 2);
    c.fillStyle = DARK_SHADE;
    c.fill();
    const shown = Math.min(1, (found - 1 + Math.min(1, springIn(pillT * 1.4))) / 9);
    const fillW = Math.max(0, found === 0 ? 0 : shown) * barW;
    if (fillW > 1) {
      c.beginPath();
      rr(c, barX, barY, Math.max(barH, fillW), barH, barH / 2);
      c.fillStyle = accent;
      c.fill();
      c.beginPath();
      rr(
        c,
        barX + barH * 0.4,
        barY + barH * 0.18,
        Math.max(0, Math.max(barH, fillW) - barH * 0.8),
        barH * 0.24,
        barH * 0.12
      );
      c.fillStyle = 'rgba(255, 255, 255, 0.55)';
      c.fill();
    }
    c.beginPath();
    rr(c, barX, barY, barW, barH, barH / 2);
    c.lineWidth = lw * 0.8;
    c.strokeStyle = INK;
    c.stroke();
    c.restore();
  };

  const drawFlash = (c: CanvasRenderingContext2D) => {
    if (flashT > 0.32) return;
    const u = flashT / 0.32;
    const r = U * (0.5 + u * 1.3);
    c.globalAlpha = 1 - u;
    const glow = c.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, r * 1.6);
    glow.addColorStop(0, 'rgba(255, 250, 230, 0.9)');
    glow.addColorStop(1, 'rgba(255, 250, 230, 0)');
    c.fillStyle = glow;
    c.fillRect(flash.x - r * 2, flash.y - r * 2, r * 4, r * 4);
    c.save();
    c.translate(flash.x, flash.y);
    c.rotate(u * 0.6);
    inked(c, lw, '#ffffff', () => sparklePath(c, 0, 0, r * (1 - u * 0.4), 0.18));
    c.restore();
    c.globalAlpha = 1;
  };

  const drawCelebration = (c: CanvasRenderingContext2D) => {
    if (phase !== 'celebrate') return;
    const u = (phaseT - 0.55) / 1.6;
    if (u <= 0 || u >= 1) return;
    const mid = nine[4];
    const grow = springIn(u * 1.6);
    const r = U * 1.8 * grow;
    c.globalAlpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
    // A ring going out, then the big sparkle.
    c.beginPath();
    c.arc(mid.x, mid.y, U * (0.8 + u * 4.2), 0, Math.PI * 2);
    c.lineWidth = lw * 1.6 * (1 - u);
    c.strokeStyle = CREAM;
    c.stroke();
    c.save();
    c.translate(mid.x, mid.y);
    c.rotate(u * 0.8);
    inked(c, lw * 1.3, CREAM, () => sparklePath(c, 0, 0, r, 0.17));
    inked(c, lw, accent, () => sparklePath(c, 0, 0, r * 0.5, 0.22));
    c.restore();
    c.globalAlpha = 1;
  };

  const drawReticle = (c: CanvasRenderingContext2D) => {
    if (!pointer || !inRegion(pointer) || idleFor > 0.05) return;
    const p = pointer;
    const on = phase === 'play' && Math.hypot(p.x - target().x, p.y - target().y) < targetR * 1.7;
    const r = U * 0.34;
    c.lineCap = 'round';
    for (const [col, wid] of [
      [INK, lw * 2.2],
      [on ? accent : CREAM, lw * 0.95],
    ] as const) {
      c.beginPath();
      c.arc(p.x, p.y, r, 0, Math.PI * 2);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        c.moveTo(p.x + dx * r * 0.55, p.y + dy * r * 0.55);
        c.lineTo(p.x + dx * r * 1.35, p.y + dy * r * 1.35);
      }
      c.lineWidth = wid;
      c.strokeStyle = col;
      c.stroke();
    }
  };

  const scene: Scene = {
    stillAt: 6.82,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      layout();
      paintSky();
      paintLand();
      // Keep plates already in the stack on the new hill.
      stack.forEach((p, i) => {
        p.to = { x: stackAt.x, y: stackAt.y - i * U * 0.12 };
      });
    },
    step(dt) {
      time += dt;
      sinceSnap += dt;
      kickT += dt;
      flashT += dt;
      pillT += dt;
      targetT += dt;
      const user = pointer != null && inRegion(pointer);
      idleFor = user ? 0 : idleFor + dt;
      const auto = idleFor >= IDLE_RESUME;

      // Aim.
      const aimPoint = user && pointer ? pointer : phase === 'play' ? target() : nine[4];
      const want = aimAt(aimPoint);
      const rate = user ? 12 : 5;
      angle += (want - angle) * (1 - Math.exp(-rate * dt));

      // Play by itself when left alone.
      if (auto && phase === 'play' && sinceSnap >= (snaps === 0 ? FIRST_SNAP : IDLE_GAP)) {
        snap(true);
      }

      // Plates in the air, then in the stack.
      for (const p of flying) p.t += dt;
      const landed = flying.filter((p) => p.t >= FLIGHT);
      flying = flying.filter((p) => p.t < FLIGHT);
      for (const p of landed) {
        stack.push({ ...p, dx: (((p.seed * 53) % 13) / 13 - 0.5) * U * 0.4, landT: 0 });
        if (stack.length > STACK) {
          stack.shift();
          stack.forEach((q, i) => {
            q.to = { x: stackAt.x, y: stackAt.y - i * U * 0.12 };
          });
        }
      }
      for (const p of stack) p.landT += dt;

      // The round.
      phaseT += dt;
      if (phase === 'celebrate' && phaseT >= CELEBRATE_FOR) {
        phase = 'clear';
        phaseT = 0;
      } else if (phase === 'clear' && phaseT >= CLEAR_FOR) {
        phase = 'play';
        phaseT = 0;
        found = 0;
        foundAt = [];
        stack = [];
        snaps = 0;
        sinceSnap = 0;
        targetT = 0;
      }
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    tap(x, y) {
      const p = { x, y };
      if (!inRegion(p) || phase !== 'play' || sinceSnap < 0.4) return;
      pointer = p;
      idleFor = 0;
      angle = aimAt(p) * 0.6 + angle * 0.4;
      snap(Math.hypot(p.x - target().x, p.y - target().y) < targetR * 1.7);
    },
    draw() {
      const c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.drawImage(sky, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Big twinkle stars.
      for (const s of sparkles) {
        const tw = 0.82 + 0.22 * Math.sin(time * 2.2 + s.phase * 2);
        c.save();
        c.translate(s.x, s.y);
        c.rotate(Math.sin(time * 0.7 + s.phase) * 0.12);
        inked(c, lw * 0.85, CREAM, () => sparklePath(c, 0, 0, s.r * tw, 0.2));
        c.restore();
      }

      // Clouds, drifting.
      const span = cloudSpan.b - cloudSpan.a;
      for (const cl of clouds) {
        let x = cl.x + time * cl.speed;
        x = cloudSpan.a + ((((x - cloudSpan.a) % span) + span) % span);
        cloud(c, lw * 0.9, x, cl.y, cl.s);
      }

      drawNine(c);
      drawTarget(c);

      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(land, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);

      // The stack of plates on the hill.
      const fade = phase === 'clear' ? 1 - Math.min(1, phaseT / CLEAR_FOR) : 1;
      c.globalAlpha = fade;
      stack.forEach((p, i) => {
        const land = bounce(p.landT, 9, 24);
        const to = { x: stackAt.x + p.dx, y: stackAt.y - i * U * 0.12 };
        c.save();
        c.translate(to.x, to.y + U * 0.5);
        c.scale(1 + 0.1 * land, 1 - 0.12 * land);
        c.translate(0, -U * 0.5);
        drawPlate(c, p, 0, 0, 0.62, p.tilt);
        c.restore();
      });
      c.globalAlpha = 1;

      drawTelescope(c);
      drawFlash(c);

      // Plates in flight: out of the back, up, spinning, down onto the stack.
      for (const p of flying) {
        const u = p.t / FLIGHT;
        const e = u;
        const ctrl = {
          x: (p.from.x + p.to.x) / 2,
          y: Math.min(p.from.y, p.to.y) - U * (phone ? 2.2 : 3.2),
        };
        const x = (1 - e) ** 2 * p.from.x + 2 * (1 - e) * e * ctrl.x + e * e * p.to.x;
        const y = (1 - e) ** 2 * p.from.y + 2 * (1 - e) * e * ctrl.y + e * e * p.to.y;
        const s =
          u < 0.42
            ? 0.3 + (1.12 - 0.3) * springIn(u * 3.2)
            : 1.12 - (1.12 - 0.62) * ((u - 0.42) / 0.58) ** 1.4;
        const rot = p.spin * (1 - (1 - u) ** 2) + p.tilt * u;
        drawPlate(c, p, x, y, s, rot);
      }

      drawCelebration(c);
      drawPill(c);
      drawReticle(c);
    },
  };

  return play(canvas, scene, options);
};
