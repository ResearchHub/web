import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option P, "Pixel arcade": the 1950 sky as the title screen of a pixel
 * game. A pixel observatory sits on its hill above a lit town, its slit open
 * and its telescope (an open truss on a fork) turning after a crosshair.
 * Flashes pop in the sky one at a time, crisp pixel stars that last a moment;
 * catch one and it stays, amber, until the row of nine is complete.
 *
 * Everything is drawn into a small offscreen canvas of "art pixels" and
 * scaled up by a whole number with smoothing off, so every pixel is a hard
 * square. The pointer moves the crosshair and a press catches a flash; left
 * alone (and in a still) the game plays itself, like an arcade cabinet's
 * attract mode.
 */

type RGB = [number, number, number];

function hex(value: string, fallback: string): RGB {
  const parse = (s: string): RGB | null => {
    let v = s.trim().replace('#', '');
    if (v.length === 3) v = v.replace(/./g, (c) => c + c);
    if (!/^[0-9a-f]{6}$/i.test(v)) return null;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  };
  return parse(value) ?? (parse(fallback) as RGB);
}
const mix = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
const css = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];

/** The game's own palette: a deep night, cool moonlit greys, warm lights. */
const SKY = [
  '#060818',
  '#0a0e26',
  '#0f1534',
  '#151d45',
  '#1d2758',
  '#27316b',
  '#343c7d',
  '#454a8e',
  '#5b5699',
].map((c) => hex(c, c));
const P = {
  backFill: hex('#191e48', ''),
  backRim: hex('#3a448c', ''),
  backRim2: hex('#283068', ''),
  midFill: hex('#0f1338', ''),
  midRim: hex('#283070', ''),
  frontRim: hex('#2a3368', ''),
  frontRim2: hex('#1a2048', ''),
  starDim: hex('#46549a', ''),
  starMid: hex('#8a9de0', ''),
  starBright: hex('#e6ecff', ''),
  dome: ['#262b50', '#454e80', '#727db0', '#a9b4d8', '#dde4f5'].map((c) => hex(c, c)),
  drum: ['#1a1f40', '#2e3560', '#4b5386', '#7079aa'].map((c) => hex(c, c)),
  ledge: hex('#10132c', ''),
  warm: hex('#ffcf6e', ''),
  warmPale: hex('#fff1c4', ''),
  slit: hex('#04061a', ''),
  slitEdge: hex('#c3cbe6', ''),
  rail: hex('#d9e0f2', ''),
  railDark: hex('#7881ae', ''),
  panel: hex('#070a20', ''),
  panelEdge: hex('#2c366f', ''),
  panelHi: hex('#4c5296', ''),
  label: hex('#8a9de0', ''),
  ink: hex('#eef1fb', ''),
  shadow: hex('#03040f', ''),
};

/** An ordered (Bayer) dither: the threshold for a pixel, 0 to 1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x: number, y: number, seed: number) =>
  noise(x, y, seed) * 0.55 +
  noise(x * 2.1, y * 2.1, seed + 7) * 0.3 +
  noise(x * 4.3, y * 4.3, seed + 13) * 0.15;

/** A 3×5 pixel font (M and N wider), enough for the HUD. */
const GLYPHS: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  L: ['100', '100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001', '10001'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  O: ['111', '101', '101', '101', '111'],
  P: ['110', '101', '110', '100', '100'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '011', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '/': ['001', '001', '010', '100', '100'],
  '+': ['000', '010', '111', '010', '000'],
  '·': ['0', '0', '1', '0', '0'],
  '>': ['100', '010', '001', '010', '100'],
  '<': ['001', '010', '100', '010', '001'],
  ' ': ['00', '00', '00', '00', '00'],
};
const glyph = (ch: string) => GLYPHS[ch] ?? GLYPHS[' '];
function textWidth(text: string): number {
  let w = 0;
  for (const ch of text) w += glyph(ch)[0].length + 1;
  return Math.max(0, w - 1);
}

const NINE = 9;
/** How long a flash shows before it is gone. */
const FLASH_LIFE = 1.6;
/** In attract mode: the pause between flashes, and when the crosshair fires. */
const ATTRACT_GAP = 0.4;
const ATTRACT_FIRE = 0.7;
const BANNER = 2.6;

interface Flash {
  slot: number;
  age: number;
}
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}
interface Float {
  x: number;
  y: number;
  age: number;
}
interface Twinkle {
  x: number;
  y: number;
  speed: number;
  phase: number;
}

export const createArcade: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D context');

  const accent = hex(options.accent, '#f2954a');
  const accentLight = mix(accent, WHITE, 0.5);
  const accentDark = mix(accent, BLACK, 0.4);
  const ground = hex(options.ground, '#0a1222');

  const art = document.createElement('canvas');
  const actx = art.getContext('2d');
  const bg = document.createElement('canvas');
  if (!actx) throw new Error('No 2D context');

  // Sizes, in art pixels unless named otherwise.
  let width = 1;
  let dpr = 1;
  let k = 1;
  let AW = 1;
  let AH = 1;
  let phone = false;
  let cssPerArt = 1;
  const field = { x0: 0, y0: 0, x1: 1, y1: 1 };
  const hud = { x0: 0, x1: 1, y: 0 };
  const hint = { x: 0, y: 0 };
  let ox = 0;
  let oy = 0;
  let r = 10;
  let slots: { x: number; y: number }[] = [];
  let twinkles: Twinkle[] = [];

  // The game.
  let time = 0;
  let attract = true;
  const caught: boolean[] = new Array(NINE).fill(false);
  let found = 0;
  let score = 0;
  let hi = 2450;
  let queue: number[] = [];
  let flash: Flash | null = null;
  let gap = ATTRACT_GAP;
  let banner = 0;
  let round = 0;
  let bits: Bit[] = [];
  let floats: Float[] = [];
  let puff: { x: number; y: number; age: number } | null = null;
  const cross = { x: 0, y: 0 };
  const aimAt = { x: 0, y: 0 };
  let aim = -Math.PI * 0.62;
  let placed = false;

  const shuffle = (seed: number) => {
    const rand = mulberry(seed);
    const order = Array.from({ length: NINE }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  };
  const reset = () => {
    caught.fill(false);
    found = 0;
    score = 0;
    round++;
    queue = shuffle(1950 + round * 31);
    flash = null;
    gap = ATTRACT_GAP + 0.2;
  };
  queue = shuffle(1950);

  const gapRand = mulberry(77);

  function build() {
    art.width = AW;
    art.height = AH;
    bg.width = AW;
    bg.height = AH;
    const bctx = bg.getContext('2d');
    if (!bctx) return;
    const img = bctx.createImageData(AW, AH);
    const data = img.data;
    const put = (x: number, y: number, c: RGB) => {
      if (x < 0 || y < 0 || x >= AW || y >= AH) return;
      const i = (y * AW + x) * 4;
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
    };

    const unit = phone ? AH_screen : AH;
    const horizon = phone ? unit * 0.31 : unit * 0.72;

    // The hills, as a height for every column.
    const back: number[] = [];
    const mid: number[] = [];
    const front: number[] = [];
    const crest = oy + dh();
    const spread = phone ? AW * 0.26 : AW * 0.15;
    for (let x = 0; x < AW; x++) {
      const peaks = Math.max(0, fbm(x * (phone ? 0.035 : 0.018), 1.3, 3) - 0.35) * 1.6;
      back[x] = Math.round(horizon - unit * (0.015 + peaks * (phone ? 0.09 : 0.11)));
      mid[x] = Math.round(horizon + unit * 0.02 - unit * 0.035 * fbm(x * 0.03, 7.1, 5));
      const dx = Math.max(0, Math.abs(x - ox) - r * 1.15) / spread;
      const shoulder = dx * dx * unit * 0.12;
      front[x] = Math.round(crest + shoulder + (fbm(x * 0.08, 2.2, 9) - 0.5) * 2);
    }

    // The sky, dithered between bands, with the Milky Way across it.
    const m0 = phone ? { x: -0.1 * AW, y: unit * 0.4 } : { x: AW * 0.42, y: AH * 1.0 };
    const m1 = phone ? { x: AW * 1.1, y: unit * 0.0 } : { x: AW * 1.05, y: -AH * 0.05 };
    const mdx = m1.x - m0.x;
    const mdy = m1.y - m0.y;
    const mlen = Math.hypot(mdx, mdy);
    const band = unit * (phone ? 0.075 : 0.1);
    const milky = new Float32Array(AW * AH);
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const d = ((x - m0.x) * mdy - (y - m0.y) * mdx) / mlen;
        const glow = Math.exp(-((d / band) ** 2)) * (0.35 + 0.85 * fbm(x * 0.05, y * 0.05, 21));
        const dust =
          0.6 *
          Math.exp(-(((d - band * 0.12) / (band * 0.22)) ** 2)) *
          clamp01((fbm(x * 0.08, y * 0.08, 33) - 0.35) * 2.5);
        const m = clamp01(glow - dust);
        milky[y * AW + x] = m;
        const t = clamp01(y / horizon);
        const v = Math.pow(t, 1.8) * 6.4 + m * 2.6;
        const idx = Math.max(0, Math.min(SKY.length - 1, Math.floor(v + bayer(x, y) - 0.25)));
        put(x, y, SKY[idx]);
      }
    }

    // Stars: thicker in the Milky Way, a few bright crosses.
    const rand = mulberry(1950);
    const bright: { x: number; y: number }[] = [];
    const count = Math.round(AW * AH * 0.006);
    for (let i = 0; i < count; i++) {
      const x = Math.floor(rand() * AW);
      const y = Math.floor(rand() * AH);
      const b = rand();
      if (y >= back[x] - 2) continue;
      if (rand() > 0.28 + 0.9 * milky[y * AW + x]) continue;
      if (b < 0.6) put(x, y, P.starDim);
      else if (b < 0.86) put(x, y, P.starMid);
      else if (b < 0.965) {
        put(x, y, P.starBright);
        bright.push({ x, y });
      } else {
        put(x, y, WHITE);
        put(x - 1, y, P.starMid);
        put(x + 1, y, P.starMid);
        put(x, y - 1, P.starMid);
        put(x, y + 1, P.starMid);
        bright.push({ x, y });
      }
    }
    // A few of the bright ones twinkle; none inside the HUD or the field's row.
    const near = (s: { x: number; y: number }) =>
      (s.y > hud.y - 3 && s.y < hud.y + 20 && s.x > hud.x0 - 3 && s.x < hud.x1 + 3) ||
      slots.some((p) => Math.abs(p.x - s.x) < 6 && Math.abs(p.y - s.y) < 6);
    twinkles = bright
      .filter((s) => !near(s))
      .slice(0, phone ? 7 : 14)
      .map((s, i) => ({ x: s.x, y: s.y, speed: 0.18 + rand() * 0.2, phase: i * 0.37 + rand() }));

    // Far mountains, the town's hill, then the near hill under the dome.
    for (let x = 0; x < AW; x++) {
      for (let y = Math.max(0, back[x]); y < AH; y++) {
        const depth = y - back[x];
        let c = P.backFill;
        if (depth === 0) c = P.backRim;
        else if (depth === 1 && (x + y) % 2 === 0) c = P.backRim2;
        put(x, y, c);
      }
    }
    for (let x = 0; x < AW; x++) {
      for (let y = Math.max(0, mid[x]); y < AH; y++) {
        const depth = y - mid[x];
        put(x, y, depth === 0 ? P.midRim : P.midFill);
      }
    }
    // The town on the plain between the hills: little houses, lit windows.
    const townRand = mulberry(1951);
    const town = phone
      ? { from: AW * 0.03, to: AW * 0.5, base: Math.round(horizon + unit * 0.045) }
      : { from: AW * 0.56, to: AW * 0.69, base: Math.round(AH * 0.805) };
    const houseFill = mix(P.midFill, P.midRim, 0.45);
    const roofFill = mix(P.midFill, P.midRim, 0.9);
    for (let x = Math.round(town.from); x < town.to; ) {
      const w = 3 + Math.floor(townRand() * 4);
      const h = 2 + Math.floor(townRand() * (phone ? 3 : 4));
      const base = town.base + Math.round((townRand() - 0.5) * 2);
      const top = base - h;
      const ok = (cx: number) => cx >= 0 && cx < AW && base < front[cx] - 1 && top > mid[cx] + 1;
      if (ok(x) && ok(x + w - 1)) {
        for (let cx = x; cx < x + w; cx++) {
          for (let cy = top; cy <= base; cy++) put(cx, cy, cy === top ? roofFill : houseFill);
        }
        for (let cx = x + 1; cx < x + w - 1; cx += 2) {
          for (let cy = top + 2; cy < base; cy += 2) {
            const pick = townRand();
            if (pick < 0.6) put(cx, cy, pick < 0.4 ? P.warm : accent);
          }
        }
      }
      x += w + (townRand() < 0.3 ? 2 : 1);
    }
    for (let x = 0; x < AW; x++) {
      for (let y = Math.max(0, front[x]); y < AH; y++) {
        const depth = y - front[x];
        let c = ground;
        if (depth === 0) c = x < ox ? P.frontRim : P.frontRim2;
        else if (depth === 1 && (x + y) % 2 === 0 && x < ox) c = P.frontRim2;
        put(x, y, c);
      }
    }

    // A shed beside the dome, its window lit.
    const shedW = Math.round(r * 0.75);
    const shedH = Math.round(r * 0.5);
    const shedX = Math.round(ox - r - shedW + 1);
    const shedBase = crest;
    for (let x = shedX; x < shedX + shedW; x++) {
      const roof = shedBase - shedH - Math.round(((x - shedX) / shedW) * 2);
      for (let y = roof; y < shedBase + 2; y++) {
        const c = y === roof ? P.drum[2] : (x + y) % 2 === 0 ? P.drum[0] : P.drum[1];
        put(x, y, c);
      }
    }
    const winX = shedX + Math.round(shedW * 0.3);
    const winY = shedBase - Math.round(shedH * 0.6);
    for (let x = winX; x < winX + 2; x++) for (let y = winY; y < winY + 2; y++) put(x, y, P.warm);

    // The drum, shaded like a cylinder lit from the upper left.
    const drumH = dh();
    for (let y = oy + 1; y <= oy + drumH + 1; y++) {
      for (let x = ox - r; x <= ox + r; x++) {
        const nx = (x + 0.5 - ox) / r;
        const lum = 0.62 - 0.55 * nx - Math.max(0, Math.abs(nx) - 0.8) * 1.2;
        const idx = Math.max(0, Math.min(3, Math.floor(lum * 3.6 + bayer(x, y) - 0.3)));
        put(x, y, y === oy + 1 ? P.ledge : P.drum[idx]);
      }
    }
    // The door stands open; lamplight inside and on the ground.
    const doorW = Math.max(3, Math.round(r * 0.2));
    const doorH = Math.max(4, Math.round(drumH * 0.6));
    const doorX = Math.round(ox + r * 0.22);
    for (let x = doorX; x < doorX + doorW; x++) {
      for (let y = oy + drumH + 1 - doorH; y <= oy + drumH + 1; y++) {
        const edge = x === doorX || y === oy + drumH + 1 - doorH;
        put(x, y, edge ? accent : P.warm);
      }
    }
    for (let i = 1; i <= 3; i++) {
      for (let x = doorX - i; x < doorX + doorW + i; x++) {
        if (bayer(x, oy + drumH + 1 + i) < 0.55 - i * 0.14) put(x, oy + drumH + 1 + i, accentDark);
      }
    }

    // The dome: a hemisphere in five greys, dithered.
    const L = { x: -0.55, y: -0.5, z: 0.67 };
    for (let y = oy - r; y <= oy; y++) {
      for (let x = ox - r; x <= ox + r; x++) {
        const dx = x + 0.5 - ox;
        const dy = y + 0.5 - oy;
        const d2 = dx * dx + dy * dy;
        if (d2 > r * r) continue;
        const nx = dx / r;
        const ny = dy / r;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const lum = Math.max(0, nx * L.x + ny * L.y + nz * L.z);
        let idx = Math.max(0, Math.min(4, Math.floor(lum * 4.6 + bayer(x, y) - 0.45)));
        if (d2 > (r - 1) * (r - 1)) idx = Math.max(0, idx - 1);
        put(x, y, y === oy ? P.dome[0] : P.dome[idx]);
      }
    }

    bctx.putImageData(img, 0, 0);
  }

  // Phone sizes lean on the first screen, not the whole hero.
  let AH_screen = 1;
  const dh = () => Math.round(r * 0.62);

  function layout() {
    if (phone) {
      const S = AH_screen;
      hud.x0 = Math.round(AW * 0.05);
      hud.x1 = Math.round(AW * 0.95);
      hud.y = Math.round(S * 0.1);
      field.x0 = Math.round(AW * 0.06);
      field.x1 = Math.round(AW * 0.64);
      field.y0 = Math.round(S * 0.19);
      field.y1 = Math.round(S * 0.3);
      r = Math.round(Math.min(S * 0.075, AW * 0.15));
      ox = Math.round(AW * 0.79);
      oy = Math.round(S * 0.305);
      hint.x = Math.round(AW * 0.3);
      hint.y = Math.round(S * 0.365);
    } else {
      hud.x0 = Math.round(AW * 0.585);
      hud.x1 = Math.round(AW * 0.955);
      hud.y = Math.round(AH * 0.13);
      field.x0 = Math.round(AW * 0.595);
      field.x1 = Math.round(AW * 0.95);
      field.y0 = Math.round(AH * 0.27);
      field.y1 = Math.round(AH * 0.6);
      r = Math.round(Math.min(AH * 0.11, AW * 0.07));
      ox = Math.round(AW * 0.8);
      oy = Math.round(AH * 0.735);
      hint.x = ox;
      hint.y = Math.round(AH * 0.885);
    }
    // The nine lie in a row across the sky, as on the plate.
    const fw = field.x1 - field.x0;
    const fh = field.y1 - field.y0;
    const a = { x: field.x0 + fw * 0.06, y: field.y0 + fh * 0.82 };
    const b = { x: field.x0 + fw * 0.94, y: field.y0 + fh * 0.18 };
    const jitter = mulberry(9);
    slots = Array.from({ length: NINE }, (_, i) => {
      const t = i / (NINE - 1);
      return {
        x: Math.round(a.x + (b.x - a.x) * t + (jitter() - 0.5) * 2),
        y: Math.round(a.y + (b.y - a.y) * t + (jitter() - 0.5) * 3),
      };
    });
    if (!placed) {
      cross.x = Math.round((field.x0 + field.x1) / 2);
      cross.y = Math.round((field.y0 + field.y1) / 2);
      placed = true;
    }
  }

  // Drawing helpers on the art canvas.
  const px = (x: number, y: number, c: RGB, w = 1, h = 1) => {
    actx.fillStyle = css(c);
    actx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const text = (
    s: string,
    x: number,
    y: number,
    c: RGB,
    align: 'left' | 'right' | 'center' = 'left'
  ) => {
    const w = textWidth(s);
    let cx = Math.round(align === 'left' ? x : align === 'right' ? x - w : x - w / 2);
    const cy = Math.round(y);
    for (const ch of s) {
      const g = glyph(ch);
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < g[row].length; col++) {
          if (g[row][col] !== '1') continue;
          px(cx + col + 1, cy + row + 1, P.shadow);
        }
      }
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < g[row].length; col++) {
          if (g[row][col] === '1') px(cx + col, cy + row, c);
        }
      }
      cx += g[0].length + 1;
    }
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: RGB) => {
    let ax = Math.round(x0);
    let ay = Math.round(y0);
    const bx = Math.round(x1);
    const by = Math.round(y1);
    const dx = Math.abs(bx - ax);
    const dy = -Math.abs(by - ay);
    const sx = ax < bx ? 1 : -1;
    const sy = ay < by ? 1 : -1;
    let err = dx + dy;
    actx.fillStyle = css(c);
    for (let guard = 0; guard < 2000; guard++) {
      actx.fillRect(ax, ay, 1, 1);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        ax += sx;
      }
      if (e2 <= dx) {
        err += dx;
        ay += sy;
      }
    }
  };
  const panel = (x0: number, y0: number, x1: number, y1: number, edge: RGB) => {
    px(x0 + 1, y0 + 1, P.panel, x1 - x0 - 1, y1 - y0 - 1);
    px(x0 + 1, y0, edge, x1 - x0 - 1, 1);
    px(x0 + 1, y1, edge, x1 - x0 - 1, 1);
    px(x0, y0 + 1, edge, 1, y1 - y0 - 1);
    px(x1, y0 + 1, edge, 1, y1 - y0 - 1);
  };

  /** A crisp pixel star: a white core and arms of `arm` pixels. */
  const star = (x: number, y: number, arm: number, core: RGB, inner: RGB, outer: RGB) => {
    px(x, y, core);
    for (let i = 1; i <= arm; i++) {
      const c = i === 1 ? inner : outer;
      px(x - i, y, c);
      px(x + i, y, c);
      px(x, y - i, c);
      px(x, y + i, c);
    }
  };

  function catchFlash() {
    if (!flash) return;
    const s = slots[flash.slot];
    caught[flash.slot] = true;
    found++;
    score += 100 + 10 * Math.round(5 * clamp01(1 - flash.age / FLASH_LIFE));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      bits.push({ x: s.x, y: s.y, vx: Math.cos(a) * 26, vy: Math.sin(a) * 26, age: 0 });
    }
    floats.push({ x: s.x, y: s.y - 4, age: 0 });
    flash = null;
    gap = attract ? ATTRACT_GAP : 0.3 + gapRand() * 0.4;
    if (found >= NINE) {
      banner = BANNER;
      hi = Math.max(hi, score);
    }
  }

  const scene: Scene = {
    stillAt: 5.35,
    resize(w, h, ratio, screen) {
      width = w;
      dpr = ratio;
      phone = w < 768;
      k = Math.max(1, Math.round((phone ? 2.5 : 3) * dpr));
      cssPerArt = k / dpr;
      AW = Math.ceil((w * dpr) / k);
      AH = Math.ceil((h * dpr) / k);
      AH_screen = Math.max(1, (screen * dpr) / k);
      layout();
      build();
    },
    step(dt) {
      time += dt;
      // Bursts and scores drift and fade.
      for (const b of bits) {
        b.age += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.9;
        b.vy *= 0.9;
      }
      bits = bits.filter((b) => b.age < 0.45);
      for (const f of floats) {
        f.age += dt;
        f.y -= dt * 9;
      }
      floats = floats.filter((f) => f.age < 0.9);
      if (puff) {
        puff.age += dt;
        if (puff.age > 0.3) puff = null;
      }

      if (banner > 0) {
        banner -= dt;
        if (banner <= 0) reset();
      } else if (flash) {
        flash.age += dt;
        if (flash.age >= FLASH_LIFE) {
          queue.push(flash.slot);
          flash = null;
          gap = attract ? ATTRACT_GAP : 0.35 + gapRand() * 0.35;
        }
      } else {
        gap -= dt;
        if (gap <= 0 && queue.length) flash = { slot: queue.shift() as number, age: 0 };
      }

      // The crosshair: the pointer's, or the cabinet's own.
      if (attract) {
        let tx = (field.x0 + field.x1) / 2 + Math.sin(time * 0.7) * (field.x1 - field.x0) * 0.2;
        let ty = (field.y0 + field.y1) / 2 + Math.cos(time * 0.5) * (field.y1 - field.y0) * 0.15;
        if (flash && flash.age > 0.12) {
          tx = slots[flash.slot].x;
          ty = slots[flash.slot].y;
        }
        const e = 1 - Math.exp(-dt * (flash ? 9 : 2));
        cross.x += (tx - cross.x) * e;
        cross.y += (ty - cross.y) * e;
        if (flash && flash.age >= ATTRACT_FIRE) {
          const s = slots[flash.slot];
          if (Math.hypot(s.x - cross.x, s.y - cross.y) < 2.5) catchFlash();
        }
      } else {
        const e = 1 - Math.exp(-dt * 30);
        cross.x += (aimAt.x - cross.x) * e;
        cross.y += (aimAt.y - cross.y) * e;
      }

      // The telescope turns after the crosshair, never below the horizon.
      const pivot = { x: ox, y: oy - Math.round(r * 0.28) };
      let want = Math.atan2(cross.y - pivot.y, cross.x - pivot.x);
      if (want > 0) want = want > Math.PI / 2 ? -Math.PI + 0.5 : -0.5;
      want = Math.min(-0.5, Math.max(-Math.PI + 0.5, want));
      aim += (want - aim) * (1 - Math.exp(-dt * 5));
    },
    draw() {
      actx.drawImage(bg, 0, 0);

      // Twinkling stars.
      for (const s of twinkles) {
        const p = (time * s.speed + s.phase) % 1;
        if (p < 0.1) star(s.x, s.y, p < 0.05 ? 2 : 1, WHITE, P.starMid, P.starDim);
      }

      // The ones caught so far, and the row's faint guide once a few are in.
      const blink = banner > 0 && Math.floor(time * 6) % 2 === 0;
      slots.forEach((s, i) => {
        if (!caught[i]) return;
        const shine = (time * 0.6 + i * 0.29) % 1 < 0.08;
        star(
          s.x,
          s.y,
          1,
          blink || shine ? WHITE : accentLight,
          blink ? accentLight : accent,
          accent
        );
      });

      // The live flash: a pop, a ring, a steady star, a blinking fade.
      if (flash) {
        const s = slots[flash.slot];
        const a = flash.age;
        const fading = a > FLASH_LIFE - 0.45;
        const visible = !fading || Math.floor(a * 14) % 2 === 0;
        if (a < 0.32) {
          const ring = Math.round(2 + (a / 0.32) * 5);
          const steps = ring * 8;
          actx.fillStyle = css(a < 0.16 ? accent : accentDark);
          for (let i = 0; i < steps; i++) {
            const t = (i / steps) * Math.PI * 2;
            actx.fillRect(
              Math.round(s.x + Math.cos(t) * ring),
              Math.round(s.y + Math.sin(t) * ring),
              1,
              1
            );
          }
        }
        if (visible) {
          if (a < 0.08) {
            px(s.x - 1, s.y - 1, WHITE, 3, 3);
            star(s.x, s.y, 4, WHITE, WHITE, accentLight);
          } else {
            const arm = fading ? 2 : 3;
            star(s.x, s.y, arm, WHITE, accentLight, accent);
            if (Math.floor(a * 5) % 2 === 0) {
              px(s.x - 2, s.y - 2, accentDark);
              px(s.x + 2, s.y - 2, accentDark);
              px(s.x - 2, s.y + 2, accentDark);
              px(s.x + 2, s.y + 2, accentDark);
            }
          }
        }
      }

      // The dome's slit opens along the telescope, and the telescope sits in it.
      const u = { x: Math.cos(aim), y: Math.sin(aim) };
      const n = { x: -u.y, y: u.x };
      const pivot = { x: ox + 0.5, y: oy - Math.round(r * 0.28) + 0.5 };
      const hw = Math.max(2, Math.round(r * 0.09));
      const reach = r * 1.15;
      const half = hw + 2.5;
      for (let y = oy - r; y < oy; y++) {
        for (let x = ox - r; x <= ox + r; x++) {
          const dx = x + 0.5 - ox;
          const dy = y + 0.5 - oy;
          if (dx * dx + dy * dy > r * r) continue;
          const rx = x + 0.5 - pivot.x;
          const ry = y + 0.5 - pivot.y;
          const along = rx * u.x + ry * u.y;
          const across = Math.abs(rx * n.x + ry * n.y);
          if (along < -r * 0.3) continue;
          if (across <= half) px(x, y, P.slit);
          else if (across <= half + 1) px(x, y, P.slitEdge);
        }
      }
      // A slender tube on a fork: each pixel is read off the tube's own axes,
      // so the shape stays clean at any angle.
      const tubeMid = mix(P.railDark, P.rail, 0.45);
      const box = Math.ceil(reach + hw + 4);
      for (let y = Math.floor(pivot.y - box); y <= pivot.y + box; y++) {
        for (let x = Math.floor(pivot.x - box); x <= pivot.x + box; x++) {
          const rx = x + 0.5 - pivot.x;
          const ry = y + 0.5 - pivot.y;
          const along = rx * u.x + ry * u.y;
          const o = rx * n.x + ry * n.y;
          const side = o * (u.x < 0 ? 1 : -1);
          const ao = Math.abs(o);
          let c: RGB | null = null;
          if (along >= reach - 3 && along <= reach && ao <= hw + 1) {
            // The dew shield at the front, wider and lit.
            c = along > reach - 1 ? WHITE : side > 0 ? P.rail : tubeMid;
          } else if (along >= -1 && along < reach - 3 && ao <= hw) {
            if (Math.abs(along - reach * 0.5) < 0.6) c = P.rail;
            else if (side > hw - 1) c = P.rail;
            else if (side < -hw + 1) c = P.railDark;
            else c = tubeMid;
          } else if (along >= -4 && along < -1 && ao <= hw + 1) {
            // The cell at the back.
            c = along < -3 ? P.rail : P.railDark;
          } else if (
            along >= reach * 0.42 &&
            along <= reach * 0.7 &&
            side > hw &&
            side <= hw + 1.6
          ) {
            c = P.rail;
          } else if (Math.abs(along + 1) <= 1.5 && ao > hw + 0.5 && ao <= hw + 2) {
            // The fork's arms, holding the tube.
            c = P.dome[1];
          }
          if (c) px(x, y, c);
        }
      }

      // Burst bits and the "+1"s.
      for (const b of bits) {
        const t = b.age / 0.45;
        px(
          b.x,
          b.y,
          t < 0.3 ? WHITE : t < 0.65 ? accentLight : accent,
          t < 0.25 ? 2 : 1,
          t < 0.25 ? 2 : 1
        );
      }
      for (const f of floats) {
        if (f.age > 0.6 && Math.floor(f.age * 12) % 2 === 0) continue;
        text('+1', f.x, f.y - 7, accentLight, 'center');
      }
      if (puff) {
        const d = 1 + Math.round(puff.age * 10);
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          px(puff.x + sx * d, puff.y + sy * d, P.label);
      }

      // The crosshair: amber when it is on a flash.
      const cx = Math.round(cross.x);
      const cy = Math.round(cross.y);
      const onFlash =
        flash !== null &&
        Math.hypot(slots[flash.slot].x - cross.x, slots[flash.slot].y - cross.y) <= hitRadius();
      const cc = onFlash ? accent : P.ink;
      const o = onFlash && Math.floor(time * 8) % 2 === 0 ? 7 : 8;
      for (const [sx, sy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        for (let i = 5; i <= 6; i++) px(cx + sx * i + 1, cy + sy * i + 1, P.shadow);
        for (let i = 5; i <= 6; i++) px(cx + sx * i, cy + sy * i, cc);
      }
      for (const [sx, sy] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        px(cx + sx * o, cy + sy * o, cc);
        px(cx + sx * o - sx, cy + sy * o, cc);
        px(cx + sx * o, cy + sy * o - sy, cc);
      }

      // The HUD: a panel with the plate's year, the count, the scores and nine pips.
      const top = hud.y;
      panel(hud.x0, top, hud.x1, top + 17, P.panelEdge);
      px(hud.x0 + 1, top + 1, P.panelHi, hud.x1 - hud.x0 - 1, 1);
      const left = hud.x0 + 4;
      text('1950', left, top + 3, accent);
      const after = left + textWidth('1950') + 3;
      text('·', after, top + 3, P.label);
      text('FOUND', after + 4, top + 3, P.label);
      text(`${found}/9`, after + 4 + textWidth('FOUND') + 3, top + 3, P.ink);
      text(`SCORE ${String(score).padStart(4, '0')}`, hud.x1 - 4, top + 3, P.ink, 'right');
      for (let i = 0; i < NINE; i++) {
        const x = left + i * 5;
        const y = top + 11;
        if (i < found) {
          px(x, y, accent, 3, 3);
          px(x + 1, y + 1, accentLight);
        } else {
          px(x, y, P.panelEdge, 3, 3);
          px(x + 1, y + 1, P.panel);
        }
      }
      text(`HI ${String(hi).padStart(4, '0')}`, hud.x1 - 4, top + 10, P.label, 'right');

      // "Press start": the invitation blinks under the scene.
      if (banner <= 0 && time % 1.2 < 0.8) text('> TAP A FLASH <', hint.x, hint.y, P.ink, 'center');

      if (banner > 0) {
        const msg = 'PLATE COMPLETE';
        const w = textWidth(msg) + 12;
        const bx = Math.round((field.x0 + field.x1) / 2 - w / 2);
        const by = Math.round(field.y0 - 2);
        panel(bx, by, bx + w, by + 12, accent);
        text(msg, bx + 6, by + 4, Math.floor(time * 5) % 2 === 0 ? accentLight : WHITE);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(art, 0, 0, AW * k, AH * k);
    },
    pointer(x, y) {
      // On a desktop the left is the text's; the crosshair stays out of it.
      if (!phone && x < width * 0.5) return;
      attract = false;
      aimAt.x = Math.min(field.x1 + 8, Math.max(field.x0 - 8, x / cssPerArt));
      aimAt.y = Math.min(field.y1 + 8, Math.max(field.y0 - 8, y / cssPerArt));
    },
    pointerOut() {
      attract = true;
    },
    tap(x, y) {
      if (!phone && x < width * 0.5) return;
      const ax = x / cssPerArt;
      const ay = y / cssPerArt;
      if (ax < field.x0 - 14 || ax > field.x1 + 14 || ay < field.y0 - 14 || ay > field.y1 + 14)
        return;
      attract = false;
      aimAt.x = ax;
      aimAt.y = ay;
      cross.x = ax;
      cross.y = ay;
      if (banner > 0) return;
      if (flash) {
        const s = slots[flash.slot];
        if (Math.hypot(s.x - ax, s.y - ay) <= hitRadius()) {
          catchFlash();
          return;
        }
      }
      puff = { x: ax, y: ay, age: 0 };
    },
  };

  const hitRadius = () => Math.max(6, 24 / cssPerArt);

  return play(canvas, scene, options);
};
