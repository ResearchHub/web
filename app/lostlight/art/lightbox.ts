import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Hero option U, "Plate room": an observatory's plate room at night. On a
 * wooden desk stands a tilted light box, its glow the room's main light, and
 * on it two glass plates of the same patch of sky lie side by side: 1950 and
 * 1952, negatives, dark specks of stars on pale grey-green emulsion, dated
 * by hand on their margins. On the 1950 plate nine points are ringed in
 * amber grease pencil; on the 1952 plate faint dashed rings mark the same
 * places, empty. Behind, a tall window shows the night they were taken of:
 * the Milky Way over a ridge and the next dome along. A loupe, a plate
 * sleeve and an open logbook lie on the desk; a lamp stands off.
 *
 * The room fills the hero, behind the text too, darker there. The rings
 * draw on one by one, then hold. The pointer leans the room a little, and
 * the ring nearest it brightens on both plates.
 */

type RGB = [number, number, number];
type Point = { u: number; v: number };
type Star = Point & { r: number; d: number };

/** Where the nine sit on the emulsion, in its own 0–1 coordinates. */
const NINE: Point[] = [
  { u: 0.29, v: 0.31 },
  { u: 0.5, v: 0.23 },
  { u: 0.71, v: 0.34 },
  { u: 0.22, v: 0.55 },
  { u: 0.46, v: 0.49 },
  { u: 0.68, v: 0.58 },
  { u: 0.34, v: 0.75 },
  { u: 0.56, v: 0.77 },
  { u: 0.79, v: 0.73 },
];
const RING_START = 0.8;
const RING_STEP = 0.32;
const RING_DRAW = 0.55;
const EMPTY_AT = RING_START + RING_STEP * 8 + RING_DRAW + 0.1;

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

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];
const GLOW: RGB = [240, 233, 214];
const WARM: RGB = [255, 214, 160];
const WOOD: RGB = [92, 58, 34];
const WOOD_DARK: RGB = [34, 22, 15];
const EMULSION: RGB = [178, 188, 176];
const INK: RGB = [28, 30, 44];
const SKY_TOP: RGB = [6, 10, 26];
const SKY_LOW: RGB = [22, 34, 62];

const HAND = '"Bradley Hand", "Segoe Print", "Noteworthy", "Comic Sans MS", cursive';
const TYPED = '"Courier New", Courier, monospace';

interface Geo {
  /** The light box's face (the glowing panel with its frame). */
  box: { x: number; y: number; w: number; h: number; f: number };
  /** The two plates, top-left corners, and their side. */
  plates: { x: number; y: number }[];
  side: number;
  /** The glass margin around the emulsion. */
  edge: number;
  window: { x: number; y: number; w: number; h: number; horizon: number };
  desk: number;
  ring: number;
}

export const createLightbox: HeroStart = (canvas, options) => {
  const c = canvas.getContext('2d');
  if (!c) throw new Error('No 2D context');
  const accent = rgb(options.accent || '#f2954a');
  const accentDeep = lerp(accent, [120, 50, 10], 0.45);
  const ground = rgb(options.ground || '#0a1222');

  let width = 1;
  let height = 1;
  let dpr = 1;
  let phone = false;
  let t = 0;
  let geo: Geo | null = null;

  // Layers drawn once per size, larger than the canvas so the room can lean.
  const MARGIN = 14;
  let back: HTMLCanvasElement | null = null;
  let front: HTMLCanvasElement | null = null;

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: -1e4, py: -1e4, on: false };
  const hover = NINE.map(() => 0);

  // The field: the same stars on both plates.
  const random = mulberry(1950412);
  const field: Star[] = [];
  for (let i = 0; i < 420 && field.length < 230; i++) {
    const u = 0.03 + random() * 0.94;
    const v = 0.03 + random() * 0.94;
    const big = random();
    const s: Star = { u, v, r: 0.0022 + Math.pow(big, 5) * 0.012, d: 0.55 + random() * 0.4 };
    if (NINE.some((p) => Math.hypot(p.u - u, p.v - v) < 0.06)) continue;
    field.push(s);
  }
  const nineSize = NINE.map(() => 0.0042 + random() * 0.0016);
  const ringSeed = NINE.map(() => random() * Math.PI * 2);

  // Window stars and dust.
  const skyRandom = mulberry(1952);
  const skyStars = Array.from({ length: 70 }, () => ({
    u: skyRandom(),
    v: skyRandom(),
    r: 0.4 + Math.pow(skyRandom(), 4) * 1.4,
    phase: skyRandom() * Math.PI * 2,
    speed: 0.6 + skyRandom() * 1.6,
  }));
  const dust = Array.from({ length: 11 }, () => ({
    u: skyRandom(),
    v: skyRandom(),
    s: 0.4 + skyRandom() * 0.8,
    phase: skyRandom() * Math.PI * 2,
  }));

  const layer = (w: number, h: number) => {
    const el = document.createElement('canvas');
    el.width = Math.max(1, Math.round((w + MARGIN * 2) * dpr));
    el.height = Math.max(1, Math.round((h + MARGIN * 2) * dpr));
    const g = el.getContext('2d');
    if (!g) throw new Error('No 2D context');
    g.setTransform(dpr, 0, 0, dpr, MARGIN * dpr, MARGIN * dpr);
    return { el, g };
  };

  const layout = (): Geo => {
    if (phone) {
      const bw = Math.min(width * 0.92, 460);
      const f = bw * 0.032;
      const inner = bw - f * 2;
      const gap = inner * 0.045;
      const side = (inner - gap * 3) / 2;
      const bh = side + gap * 2.4 + f * 2;
      const bx = (width - bw) / 2;
      const by = Math.max(78, Math.min(screenH * 0.37 - bh, 110));
      return {
        box: { x: bx, y: by, w: bw, h: bh, f },
        plates: [
          { x: bx + f + gap, y: by + f + gap },
          { x: bx + f + gap * 2 + side, y: by + f + gap },
        ],
        side,
        edge: side * 0.04,
        window: {
          x: width * 0.08,
          y: -20,
          w: width * 0.84,
          h: by + bh * 0.5 + 20,
          horizon: by * 0.86,
        },
        desk: by + bh * 0.84,
        ring: side * 0.058,
      };
    }
    const bw = Math.min(width * 0.42, height * 0.8, 760);
    const f = bw * 0.03;
    const inner = bw - f * 2;
    const gap = inner * 0.045;
    const side = (inner - gap * 3) / 2;
    const bh = side + gap * 2.4 + f * 2;
    const right = Math.max(width * 0.045, 40);
    const bx = width - right - bw;
    const by = Math.max(height * 0.42, height * 0.79 - bh);
    const ww = bw * 1.04;
    return {
      box: { x: bx, y: by, w: bw, h: bh, f },
      plates: [
        { x: bx + f + gap, y: by + f + gap },
        { x: bx + f + gap * 2 + side, y: by + f + gap },
      ],
      side,
      edge: side * 0.035,
      window: {
        x: bx + bw / 2 - ww / 2,
        y: height * 0.05,
        w: ww,
        h: by + bh * 0.4 - height * 0.05,
        horizon: by - height * 0.04,
      },
      desk: by + bh * 0.86,
      ring: side * 0.05,
    };
  };

  let screenH = 1;

  /* ------------------------------------------------------------------ */
  /* The back layer: wall and window.                                    */
  /* ------------------------------------------------------------------ */

  const drawBack = (g: CanvasRenderingContext2D, G: Geo) => {
    const W = width + MARGIN * 2;
    const H = height + MARGIN * 2;
    // Wall: dark plaster, warmer low down.
    const wall = g.createLinearGradient(0, -MARGIN, 0, G.desk);
    wall.addColorStop(0, css(lerp(ground, BLACK, 0.25)));
    wall.addColorStop(1, css(lerp(lerp(ground, WOOD_DARK, 0.55), BLACK, 0.1)));
    g.fillStyle = wall;
    g.fillRect(-MARGIN, -MARGIN, W, H);
    // Plaster mottle.
    const r = mulberry(77);
    for (let i = 0; i < 90; i++) {
      const x = -MARGIN + r() * W;
      const y = -MARGIN + r() * G.desk;
      const s = 30 + r() * 120;
      const grad = g.createRadialGradient(x, y, 0, x, y, s);
      const tone = r() < 0.5 ? BLACK : WHITE;
      grad.addColorStop(0, css(tone, 0.018));
      grad.addColorStop(1, css(tone, 0));
      g.fillStyle = grad;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }

    // Warm spill from the light box on the wall.
    const cx = G.box.x + G.box.w / 2;
    const cy = G.box.y + G.box.h * 0.4;
    const spill = g.createRadialGradient(cx, cy, G.box.w * 0.2, cx, cy, G.box.w * 1.05);
    spill.addColorStop(0, css(WARM, 0.2));
    spill.addColorStop(0.5, css(WARM, 0.06));
    spill.addColorStop(1, css(WARM, 0));
    g.fillStyle = spill;
    g.fillRect(-MARGIN, -MARGIN, W, G.desk + MARGIN);
    // An archive shelf of plate boxes along the wall, in the dark.
    if (!phone) {
      const shelfY = height * 0.165;
      const end = G.window.x - G.window.w * 0.06;
      const ar = mulberry(1093);
      let x = -MARGIN + 6;
      while (x < end) {
        const bw = 26 + ar() * 22;
        if (x + bw > end) break;
        const bh = height * (0.06 + ar() * 0.018);
        const lit = clamp01((x - width * 0.2) / (end - width * 0.2));
        const tone = lerp(lerp([22, 26, 30], [58, 46, 36], ar()), WARM, 0.05 + lit * 0.08);
        g.fillStyle = css(lerp(tone, BLACK, 0.35));
        g.fillRect(x, shelfY - bh, bw - 2, bh);
        g.fillStyle = css(lerp(tone, WHITE, 0.03));
        g.fillRect(x, shelfY - bh, bw - 2, 1);
        // Label slot.
        g.fillStyle = `rgba(210, 196, 160, ${0.12 + lit * 0.2})`;
        g.fillRect(x + bw * 0.2, shelfY - bh * 0.62, bw * 0.52, bh * 0.16);
        x += bw;
      }
      g.fillStyle = '#120e0c';
      g.fillRect(-MARGIN, shelfY, end + MARGIN + 8, 5);
      g.fillStyle = css(WARM, 0.06);
      g.fillRect(-MARGIN, shelfY, end + MARGIN + 8, 1);
      const shadow = g.createLinearGradient(0, shelfY + 5, 0, shelfY + 26);
      shadow.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
      shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = shadow;
      g.fillRect(-MARGIN, shelfY + 5, end + MARGIN + 8, 21);
    }
    // Window.
    const win = G.window;
    const frame = Math.max(5, win.w * 0.03);
    const arch = win.w * 0.08;
    const glass = { x: win.x + frame, y: win.y + frame, w: win.w - frame * 2, h: win.h - frame };
    const outline = (inset: number) => {
      g.beginPath();
      g.moveTo(win.x + inset, win.y + win.h);
      g.lineTo(win.x + inset, win.y + arch + inset);
      g.quadraticCurveTo(
        win.x + win.w / 2,
        win.y - arch + inset * 1.6,
        win.x + win.w - inset,
        win.y + arch + inset
      );
      g.lineTo(win.x + win.w - inset, win.y + win.h);
      g.closePath();
    };
    // Reveal: the wall's thickness, a shade lighter, then the frame.
    g.save();
    outline(-frame * 0.9);
    g.fillStyle = css(lerp(ground, BLACK, 0.45));
    g.fill();
    outline(0);
    g.fillStyle = css(lerp(WOOD_DARK, BLACK, 0.35));
    g.fill();
    outline(frame);
    g.clip();
    // The night outside.
    const sky = g.createLinearGradient(0, win.y, 0, win.horizon);
    sky.addColorStop(0, css(SKY_TOP));
    sky.addColorStop(1, css(SKY_LOW));
    g.fillStyle = sky;
    g.fillRect(glass.x, win.y - arch, glass.w, win.h + arch);
    // Milky Way: a soft diagonal band of glow and fine stars.
    const band = (s: number) => ({
      x: glass.x + glass.w * (0.05 + s * 0.95),
      y: win.y + (win.horizon - win.y) * (0.95 - s * 0.85),
    });
    const mr = mulberry(31);
    for (let i = 0; i < 46; i++) {
      const s = mr();
      const p = band(s);
      const off = (mr() - 0.5) * glass.w * 0.12;
      const rad = glass.w * (0.05 + mr() * 0.08);
      const grad = g.createRadialGradient(
        p.x + off,
        p.y + off * 0.6,
        0,
        p.x + off,
        p.y + off * 0.6,
        rad
      );
      grad.addColorStop(0, `rgba(190, 200, 230, ${0.035 + mr() * 0.03})`);
      grad.addColorStop(1, 'rgba(190, 200, 230, 0)');
      g.fillStyle = grad;
      g.fillRect(p.x + off - rad, p.y + off * 0.6 - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 900; i++) {
      const s = mr();
      const p = band(s);
      const spread = (mr() + mr() + mr() - 1.5) * glass.w * 0.09;
      g.fillStyle = `rgba(225, 230, 245, ${0.12 + mr() * 0.35})`;
      g.fillRect(p.x + spread, p.y + spread * 0.7, 0.7, 0.7);
    }
    // Dust lane.
    for (let i = 0; i < 24; i++) {
      const s = 0.2 + mr() * 0.6;
      const p = band(s);
      const rad = glass.w * (0.018 + mr() * 0.025);
      const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
      grad.addColorStop(0, css(SKY_TOP, 0.35));
      grad.addColorStop(1, css(SKY_TOP, 0));
      g.fillStyle = grad;
      g.fillRect(p.x - rad, p.y - rad, rad * 2, rad * 2);
    }
    // Ridge, trees and the next dome along.
    const hz = win.horizon;
    const ridge = (x: number) =>
      hz - glass.w * (0.03 + 0.02 * Math.sin(x * 0.011 + 1) + 0.012 * Math.sin(x * 0.037));
    g.beginPath();
    g.moveTo(glass.x - 5, win.y + win.h + 5);
    for (let x = glass.x - 5; x <= glass.x + glass.w + 5; x += 4) g.lineTo(x, ridge(x));
    g.lineTo(glass.x + glass.w + 5, win.y + win.h + 5);
    g.closePath();
    g.fillStyle = '#05070f';
    g.fill();
    const tr = mulberry(9);
    for (let i = 0; i < 14; i++) {
      const x = glass.x + tr() * glass.w;
      if (Math.abs(x - (glass.x + glass.w * 0.3)) < glass.w * 0.1) continue;
      const th = glass.w * (0.025 + tr() * 0.03);
      const base = ridge(x) + 2;
      g.beginPath();
      g.moveTo(x - th * 0.28, base);
      g.lineTo(x, base - th);
      g.lineTo(x + th * 0.28, base);
      g.fillStyle = '#04060c';
      g.fill();
    }
    const dx = glass.x + glass.w * 0.3;
    const dr = glass.w * 0.075;
    const dbase = ridge(dx) - dr * 0.1;
    // Drum.
    g.fillStyle = '#121826';
    g.fillRect(dx - dr, dbase - dr * 0.55, dr * 2, dr * 0.75);
    // Dome, faintly lit by the sky.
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
    // Its slit, open, a dim red inside.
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
    // A catwalk rail around the drum.
    g.strokeStyle = 'rgba(120, 135, 165, 0.35)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(dx - dr * 1.2, dbase - dr * 0.4);
    g.lineTo(dx + dr * 1.2, dbase - dr * 0.4);
    g.stroke();
    // Glass sheen and the light box's reflection in the panes.
    const sheen = g.createLinearGradient(glass.x, glass.y, glass.x + glass.w, glass.y + glass.h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.42, 'rgba(255, 255, 255, 0.035)');
    sheen.addColorStop(0.47, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.6, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(0.66, 'rgba(255, 255, 255, 0)');
    g.fillStyle = sheen;
    g.fillRect(glass.x, win.y - arch, glass.w, win.h + arch);
    const rx = G.box.x + G.box.w / 2;
    const ry = G.box.y;
    const refl = g.createRadialGradient(rx, ry, 0, rx, ry, G.box.w * 0.55);
    refl.addColorStop(0, css(WARM, 0.09));
    refl.addColorStop(1, css(WARM, 0));
    g.fillStyle = refl;
    g.fillRect(glass.x, win.y - arch, glass.w, win.h + arch);
    g.restore();

    // Mullions and transom.
    const mull = Math.max(2, win.w * 0.011);
    const wood = css(lerp(WOOD_DARK, BLACK, 0.25));
    g.save();
    outline(frame);
    g.clip();
    g.fillStyle = wood;
    for (let i = 1; i < 3; i++)
      g.fillRect(glass.x + (glass.w * i) / 3 - mull / 2, win.y - arch, mull, win.h + arch);
    const rows = phone ? 2 : 3;
    for (let i = 1; i <= rows; i++) {
      const y = win.y + arch + ((win.h - arch) * i) / (rows + 0.6);
      g.fillRect(glass.x, y - mull / 2, glass.w, mull);
    }
    g.restore();
    // The frame's inner edge, caught by the light box below.
    outline(frame);
    g.strokeStyle = css(WARM, 0.12);
    g.lineWidth = 1;
    g.stroke();

    // Shadow where the wall meets the desk.
    const foot = g.createLinearGradient(0, G.desk - 30, 0, G.desk);
    foot.addColorStop(0, 'rgba(0, 0, 0, 0)');
    foot.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    g.fillStyle = foot;
    g.fillRect(-MARGIN, G.desk - 30, W, 30);
  };

  /* ------------------------------------------------------------------ */
  /* The front layer: desk, lamp, light box, plates and the desk things. */
  /* ------------------------------------------------------------------ */

  const drawPlate = (g: CanvasRenderingContext2D, G: Geo, which: 0 | 1) => {
    const { x, y } = G.plates[which];
    const P = G.side;
    const e = G.edge;
    const es = P - e * 2;
    // Clear glass, lit from behind: pale and faintly green, darker at its ground edges.
    g.fillStyle = css(lerp(GLOW, [176, 205, 188], 0.45));
    g.fillRect(x, y, P, P);
    g.strokeStyle = 'rgba(40, 80, 60, 0.55)';
    g.lineWidth = 1.2;
    g.strokeRect(x + 0.6, y + 0.6, P - 1.2, P - 1.2);
    g.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    g.lineWidth = 0.7;
    g.strokeRect(x + 2, y + 2, P - 4, P - 4);
    // A chip off one corner.
    if (which === 0) {
      g.fillStyle = css(GLOW);
      g.beginPath();
      g.moveTo(x + P, y + P - e * 1.4);
      g.lineTo(x + P - e * 0.9, y + P);
      g.lineTo(x + P, y + P);
      g.fill();
    }

    // Emulsion.
    const ex = x + e;
    const ey = y + e;
    const tone = which === 0 ? EMULSION : lerp(EMULSION, BLACK, 0.04);
    const base = g.createRadialGradient(
      ex + es * 0.5,
      ey + es * 0.48,
      es * 0.1,
      ex + es / 2,
      ey + es / 2,
      es * 0.75
    );
    base.addColorStop(0, css(lerp(tone, WHITE, 0.08)));
    base.addColorStop(1, css(lerp(tone, BLACK, 0.16)));
    g.fillStyle = base;
    g.fillRect(ex, ey, es, es);
    g.save();
    g.beginPath();
    g.rect(ex, ey, es, es);
    g.clip();
    // Mottle and grain of the emulsion.
    const mr = mulberry(500 + which);
    for (let i = 0; i < 40; i++) {
      const mx = ex + mr() * es;
      const my = ey + mr() * es;
      const s = es * (0.05 + mr() * 0.14);
      const grad = g.createRadialGradient(mx, my, 0, mx, my, s);
      const dark = mr() < 0.55;
      grad.addColorStop(0, dark ? 'rgba(30, 40, 34, 0.05)' : 'rgba(255, 255, 255, 0.05)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = grad;
      g.fillRect(mx - s, my - s, s * 2, s * 2);
    }
    for (let i = 0; i < es * es * 0.02; i++) {
      g.fillStyle = mr() < 0.5 ? 'rgba(20, 28, 24, 0.09)' : 'rgba(255, 255, 255, 0.08)';
      g.fillRect(ex + mr() * es, ey + mr() * es, 0.6, 0.6);
    }
    // Stars: dark specks, the bright ones with soft halos.
    const star = (s: Star, scale: number) => {
      const sx = ex + s.u * es;
      const sy = ey + s.v * es;
      const r = Math.max(0.45, s.r * es * scale);
      if (r > 1.6) {
        const halo = g.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 2.6);
        halo.addColorStop(0, `rgba(18, 24, 22, ${0.3 * s.d})`);
        halo.addColorStop(1, 'rgba(18, 24, 22, 0)');
        g.fillStyle = halo;
        g.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6);
      }
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fillStyle = `rgba(14, 18, 18, ${Math.min(1, s.d + (r > 1.2 ? 0.3 : 0))})`;
      g.fill();
    };
    for (const s of field) star(s, which === 0 ? 1 : 0.96);
    if (which === 0) {
      NINE.forEach((p, i) => star({ ...p, r: nineSize[i], d: 0.92 }, 1));
    }
    // A couple of plate defects: a hair and a dust spot, different on each.
    g.strokeStyle = 'rgba(30, 36, 34, 0.25)';
    g.lineWidth = 0.6;
    g.beginPath();
    const hx = ex + es * (which === 0 ? 0.82 : 0.12);
    const hy = ey + es * (which === 0 ? 0.12 : 0.88);
    g.moveTo(hx, hy);
    g.quadraticCurveTo(hx + es * 0.03, hy + es * 0.05, hx + es * 0.01, hy + es * 0.09);
    g.stroke();
    // Handwritten date, in ink, on the emulsion's margin.
    g.fillStyle = css(INK, 0.82);
    g.font = `${Math.round(es * 0.085)}px ${HAND}`;
    g.textBaseline = 'top';
    g.fillText(which === 0 ? '1950' : '1952', ex + es * 0.045, ey + es * 0.03);
    g.font = `${Math.max(7, Math.round(es * 0.045))}px ${HAND}`;
    g.fillStyle = css(INK, 0.6);
    g.textAlign = 'right';
    g.fillText(which === 0 ? 'red · 50 min' : 'red · 50 min', ex + es * 0.955, ey + es * 0.04);
    g.textAlign = 'left';
    g.restore();

    // A paper label on the glass, darker for the light behind it.
    const lw = P * 0.3;
    const lh = Math.max(9, P * 0.07);
    const lx = x + P * 0.06;
    const ly = y + P - lh - e * 0.25;
    g.fillStyle = '#cbbf9f';
    g.fillRect(lx, ly, lw, lh);
    g.strokeStyle = 'rgba(80, 64, 40, 0.5)';
    g.lineWidth = 0.6;
    g.strokeRect(lx + 0.3, ly + 0.3, lw - 0.6, lh - 0.6);
    g.fillStyle = 'rgba(40, 34, 28, 0.85)';
    g.font = `600 ${Math.max(6, Math.round(lh * 0.62))}px ${TYPED}`;
    g.textBaseline = 'middle';
    g.fillText(which === 0 ? 'No. 1093' : 'No. 1514', lx + lh * 0.35, ly + lh * 0.55);
  };

  const drawFront = (g: CanvasRenderingContext2D, G: Geo) => {
    const W = width + MARGIN * 2;
    const H = height + MARGIN * 2;
    const { box } = G;
    const cx = box.x + box.w / 2;

    // Desk: dark wood, grain running across, lit near the box.
    g.fillStyle = css(WOOD_DARK);
    g.fillRect(-MARGIN, G.desk, W, H - G.desk);
    const gr = mulberry(12);
    for (let i = 0; i < 140; i++) {
      const s = gr();
      const y = G.desk + Math.pow(s, 1.6) * (H - G.desk);
      const amp = 1 + s * 4;
      g.strokeStyle = gr() < 0.5 ? 'rgba(0, 0, 0, 0.18)' : css(WOOD, 0.18);
      g.lineWidth = 0.5 + s * 1.4;
      g.beginPath();
      const ph = gr() * 10;
      for (let x = -MARGIN; x <= width + MARGIN; x += 12) {
        const yy = y + Math.sin(x * 0.006 + ph) * amp + Math.sin(x * 0.021 + ph * 2) * amp * 0.3;
        if (x === -MARGIN) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    const pool = g.createRadialGradient(
      cx,
      box.y + box.h,
      box.w * 0.05,
      cx,
      box.y + box.h,
      box.w * 0.85
    );
    pool.addColorStop(0, css(lerp(WOOD, WARM, 0.35), 0.7));
    pool.addColorStop(0.45, css(WOOD, 0.35));
    pool.addColorStop(1, css(WOOD, 0));
    g.save();
    g.translate(cx, box.y + box.h);
    g.scale(1, 0.45);
    g.translate(-cx, -(box.y + box.h));
    g.fillStyle = pool;
    g.fillRect(cx - box.w, box.y + box.h - box.w, box.w * 2, box.w * 2);
    g.restore();
    // The desk's back edge.
    g.fillStyle = css(lerp(WOOD, WARM, 0.2), 0.35);
    g.fillRect(-MARGIN, G.desk, W, 1.2);

    // Lamp, switched off, standing behind the box on its left.
    const lampBase = { x: box.x - box.w * (phone ? -0.02 : 0.06), y: G.desk + 6 };
    if (!phone) {
      g.fillStyle = '#121012';
      g.beginPath();
      g.ellipse(lampBase.x, lampBase.y, box.w * 0.06, box.w * 0.016, 0, 0, Math.PI * 2);
      g.fill();
      const top = { x: box.x + box.w * 0.12, y: box.y - box.h * 0.32 };
      g.strokeStyle = '#1a171a';
      g.lineWidth = Math.max(2.5, box.w * 0.008);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(lampBase.x, lampBase.y);
      g.bezierCurveTo(
        lampBase.x - box.w * 0.04,
        box.y - box.h * 0.2,
        top.x - box.w * 0.18,
        top.y - box.h * 0.2,
        top.x,
        top.y
      );
      g.stroke();
      g.strokeStyle = css(WARM, 0.18);
      g.lineWidth = 0.8;
      g.stroke();
      // Shade: a cone pointing down at the box, its rim caught by the glow.
      g.save();
      g.translate(top.x, top.y);
      g.rotate(-0.55);
      const sw = box.w * 0.085;
      g.beginPath();
      g.moveTo(-sw * 0.25, -sw * 0.15);
      g.lineTo(sw * 0.25, -sw * 0.15);
      g.lineTo(sw * 0.62, sw * 0.7);
      g.lineTo(-sw * 0.62, sw * 0.7);
      g.closePath();
      const shade = g.createLinearGradient(-sw, 0, sw, 0);
      shade.addColorStop(0, '#0e0d10');
      shade.addColorStop(0.6, '#242026');
      shade.addColorStop(1, '#141216');
      g.fillStyle = shade;
      g.fill();
      g.beginPath();
      g.ellipse(0, sw * 0.7, sw * 0.62, sw * 0.12, 0, 0, Math.PI * 2);
      g.fillStyle = '#0a090b';
      g.fill();
      g.strokeStyle = css(WARM, 0.35);
      g.lineWidth = 0.9;
      g.beginPath();
      g.ellipse(0, sw * 0.7, sw * 0.62, sw * 0.12, 0, 0.1, Math.PI - 0.1);
      g.stroke();
      g.restore();
    }

    // The light box: legs behind, a frame, the glowing face, a ledge.
    g.strokeStyle = '#100d0c';
    g.lineWidth = Math.max(3, box.w * 0.012);
    g.beginPath();
    g.moveTo(box.x + box.w * 0.12, box.y + box.h * 0.3);
    g.lineTo(box.x + box.w * 0.1, G.desk + box.h * 0.08);
    g.moveTo(box.x + box.w * 0.88, box.y + box.h * 0.3);
    g.lineTo(box.x + box.w * 0.9, G.desk + box.h * 0.08);
    g.stroke();
    // Its shadow on the desk.
    const sh = g.createRadialGradient(
      cx,
      box.y + box.h + 4,
      0,
      cx,
      box.y + box.h + 4,
      box.w * 0.55
    );
    sh.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.save();
    g.translate(cx, box.y + box.h + 4);
    g.scale(1, 0.12);
    g.translate(-cx, -(box.y + box.h + 4));
    g.fillStyle = sh;
    g.fillRect(cx - box.w, box.y + box.h + 4 - box.w, box.w * 2, box.w * 2);
    g.restore();
    // The side: the box tilts back, so its right side shows as a thin wedge.
    const depth = box.w * 0.03;
    g.fillStyle = '#17120f';
    g.beginPath();
    g.moveTo(box.x + box.w, box.y);
    g.lineTo(box.x + box.w + depth * 0.6, box.y - depth * 0.6);
    g.lineTo(box.x + box.w + depth, box.y + box.h - depth * 0.2);
    g.lineTo(box.x + box.w, box.y + box.h);
    g.closePath();
    g.fill();
    // The top: a sliver lit by the room.
    g.fillStyle = '#2a221d';
    g.beginPath();
    g.moveTo(box.x, box.y);
    g.lineTo(box.x + depth * 0.6, box.y - depth * 0.6);
    g.lineTo(box.x + box.w + depth * 0.6, box.y - depth * 0.6);
    g.lineTo(box.x + box.w, box.y);
    g.closePath();
    g.fill();
    // Frame.
    const frame = g.createLinearGradient(0, box.y, 0, box.y + box.h);
    frame.addColorStop(0, '#2b231e');
    frame.addColorStop(1, '#1a1411');
    g.fillStyle = frame;
    g.fillRect(box.x, box.y, box.w, box.h);
    // Face.
    const fx = box.x + box.f;
    const fy = box.y + box.f;
    const fw = box.w - box.f * 2;
    const fh = box.h - box.f * 2;
    const face = g.createRadialGradient(cx, fy + fh * 0.45, fw * 0.1, cx, fy + fh / 2, fw * 0.62);
    face.addColorStop(0, css(lerp(GLOW, WHITE, 0.25)));
    face.addColorStop(1, css(lerp(GLOW, [200, 186, 160], 0.45)));
    g.fillStyle = face;
    g.fillRect(fx, fy, fw, fh);
    // Faint tube lines behind the diffuser.
    for (let i = 1; i <= 4; i++) {
      const ty = fy + (fh * i) / 5;
      const tube = g.createLinearGradient(0, ty - fh * 0.06, 0, ty + fh * 0.06);
      tube.addColorStop(0, 'rgba(255, 255, 255, 0)');
      tube.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
      tube.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = tube;
      g.fillRect(fx, ty - fh * 0.06, fw, fh * 0.12);
    }
    // The frame's inner bevel, lit by the face.
    g.strokeStyle = css(WARM, 0.35);
    g.lineWidth = 1;
    g.strokeRect(fx - 0.5, fy - 0.5, fw + 1, fh + 1);

    // The plates, each casting a thin shadow on the diffuser.
    for (const which of [0, 1] as const) {
      const p = G.plates[which];
      g.fillStyle = 'rgba(60, 50, 30, 0.14)';
      g.fillRect(p.x + 2, p.y + 3, G.side, G.side);
      drawPlate(g, G, which);
    }

    // The ledge the plates rest on.
    const ledgeH = Math.max(5, box.h * 0.035);
    const ledge = g.createLinearGradient(0, box.y + box.h - ledgeH, 0, box.y + box.h + ledgeH);
    ledge.addColorStop(0, '#4a3b30');
    ledge.addColorStop(0.4, '#2a2019');
    ledge.addColorStop(1, '#130e0b');
    g.fillStyle = ledge;
    g.fillRect(box.x - box.w * 0.01, box.y + box.h - ledgeH * 0.4, box.w * 1.02, ledgeH * 1.4);
    g.fillStyle = css(WARM, 0.4);
    g.fillRect(box.x - box.w * 0.01, box.y + box.h - ledgeH * 0.4, box.w * 1.02, 1);

    // Things on the desk, in front.
    const fy0 = box.y + box.h + ledgeH;
    const scale = box.w;
    // Plate sleeve: a kraft paper envelope lying at an angle, left.
    {
      const ex = box.x + scale * (phone ? 0.02 : 0.04);
      const ey = fy0 + scale * (phone ? 0.06 : 0.07);
      const ew = scale * 0.3;
      const eh = scale * 0.11;
      const skew = scale * 0.05;
      g.save();
      g.fillStyle = 'rgba(0, 0, 0, 0.35)';
      g.beginPath();
      g.moveTo(ex + skew + 4, ey + 4);
      g.lineTo(ex + skew + ew + 4, ey + 2);
      g.lineTo(ex + ew + 4, ey + eh + 4);
      g.lineTo(ex + 4, ey + eh + 6);
      g.fill();
      const paper = g.createLinearGradient(ex, ey, ex + ew, ey + eh);
      paper.addColorStop(0, '#8d6c47');
      paper.addColorStop(1, '#5e4630');
      g.fillStyle = paper;
      g.beginPath();
      g.moveTo(ex + skew, ey);
      g.lineTo(ex + skew + ew, ey - 2);
      g.lineTo(ex + ew, ey + eh);
      g.lineTo(ex, ey + eh + 2);
      g.closePath();
      g.fill();
      // Printed label.
      g.fillStyle = 'rgba(232, 220, 190, 0.8)';
      const lx = ex + skew * 0.6 + ew * 0.1;
      const ly = ey + eh * 0.28;
      g.beginPath();
      g.moveTo(lx, ly);
      g.lineTo(lx + ew * 0.42, ly - 0.8);
      g.lineTo(lx + ew * 0.42 - skew * 0.25, ly + eh * 0.42);
      g.lineTo(lx - skew * 0.25, ly + eh * 0.42 + 0.8);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(50, 40, 30, 0.55)';
      g.lineWidth = 0.7;
      for (let i = 0; i < 3; i++) {
        const yy = ly + eh * (0.1 + i * 0.11);
        g.beginPath();
        g.moveTo(lx + ew * 0.04 - i * 0.5, yy);
        g.lineTo(lx + ew * (0.36 - i * 0.07), yy - 0.5);
        g.stroke();
      }
      g.restore();
    }
    // Loupe: a clear cylinder with a metal rim, right.
    {
      const lx = box.x + scale * (phone ? 0.86 : 0.84);
      const ly = fy0 + scale * (phone ? 0.12 : 0.13);
      const rx = scale * 0.045;
      const ry = rx * 0.38;
      const hgt = rx * 1.15;
      g.fillStyle = 'rgba(0, 0, 0, 0.4)';
      g.beginPath();
      g.ellipse(lx + rx * 0.4, ly + ry * 0.3, rx * 1.25, ry * 1.1, 0, 0, Math.PI * 2);
      g.fill();
      // Body: clear acrylic, its edges bright with the light it carries.
      const body = g.createLinearGradient(lx - rx, 0, lx + rx, 0);
      body.addColorStop(0, 'rgba(255, 236, 205, 0.5)');
      body.addColorStop(0.18, 'rgba(255, 236, 205, 0.12)');
      body.addColorStop(0.7, 'rgba(255, 236, 205, 0.08)');
      body.addColorStop(1, 'rgba(255, 236, 205, 0.4)');
      g.beginPath();
      g.moveTo(lx - rx, ly - hgt);
      g.lineTo(lx - rx, ly);
      g.ellipse(lx, ly, rx, ry, 0, Math.PI, 0, true);
      g.lineTo(lx + rx, ly - hgt);
      g.closePath();
      g.fillStyle = body;
      g.fill();
      g.beginPath();
      g.ellipse(lx, ly, rx, ry, 0, 0, Math.PI);
      g.strokeStyle = 'rgba(255, 230, 190, 0.55)';
      g.lineWidth = 1;
      g.stroke();
      // Metal rim and lens.
      g.fillStyle = '#2c2a2e';
      g.fillRect(lx - rx, ly - hgt - ry * 0.4, rx * 2, ry * 0.9);
      g.beginPath();
      g.ellipse(lx, ly - hgt - ry * 0.4, rx, ry, 0, 0, Math.PI * 2);
      g.fillStyle = '#3c3a40';
      g.fill();
      const lens = g.createRadialGradient(
        lx - rx * 0.3,
        ly - hgt - ry * 0.6,
        0,
        lx,
        ly - hgt - ry * 0.4,
        rx * 0.85
      );
      lens.addColorStop(0, 'rgba(255, 240, 215, 0.85)');
      lens.addColorStop(0.5, 'rgba(160, 150, 140, 0.5)');
      lens.addColorStop(1, 'rgba(30, 30, 40, 0.9)');
      g.beginPath();
      g.ellipse(lx, ly - hgt - ry * 0.4, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
      g.fillStyle = lens;
      g.fill();
      g.strokeStyle = 'rgba(255, 225, 180, 0.6)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(lx, ly - hgt - ry * 0.4, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
      g.stroke();
    }
    // Logbook: an open book with ruled pages and a pencil, front middle.
    if (!phone) {
      const bx = box.x + scale * 0.4;
      const by = fy0 + scale * 0.09;
      const bw = scale * 0.34;
      const bh = scale * 0.13;
      const skew = scale * 0.04;
      g.fillStyle = 'rgba(0, 0, 0, 0.4)';
      g.beginPath();
      g.moveTo(bx + skew, by + 5);
      g.lineTo(bx + skew + bw, by + 5);
      g.lineTo(bx + bw + 4, by + bh + 7);
      g.lineTo(bx - 2, by + bh + 7);
      g.fill();
      g.fillStyle = '#3a1e18';
      g.beginPath();
      g.moveTo(bx + skew - 3, by - 2);
      g.lineTo(bx + skew + bw + 3, by - 2);
      g.lineTo(bx + bw + 4, by + bh + 3);
      g.lineTo(bx - 4, by + bh + 3);
      g.closePath();
      g.fill();
      for (const side of [0, 1]) {
        const px = bx + (bw / 2) * side;
        const page = g.createLinearGradient(px, by, px + bw / 2, by);
        page.addColorStop(side ? 0 : 1, '#9d917b');
        page.addColorStop(side ? 1 : 0, '#d3c7ab');
        g.fillStyle = page;
        g.beginPath();
        g.moveTo(px + skew - (skew * side) / 2 + (side ? 0 : 0), by);
        g.lineTo(px + bw / 2 + skew - (skew * (side + 1)) / 2 + (side ? skew / 2 : 0), by);
        g.lineTo(px + bw / 2 - (side ? 0 : skew / 2) + (side ? 0 : skew / 2), by + bh);
        g.lineTo(px, by + bh);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(70, 80, 110, 0.35)';
        g.lineWidth = 0.5;
        for (let i = 1; i < 7; i++) {
          const yy = by + (bh * i) / 7;
          const off = skew * (1 - i / 7);
          g.beginPath();
          g.moveTo(px + off * (side ? 0.5 : 1) + 3, yy);
          g.lineTo(px + bw / 2 + off * (side ? 1 : 0.5) - 3, yy);
          g.stroke();
        }
        // Scribbled entries.
        g.strokeStyle = 'rgba(30, 32, 50, 0.55)';
        g.lineWidth = 0.6;
        const sr = mulberry(40 + side);
        for (let i = 1; i < 6; i++) {
          const yy = by + (bh * i) / 7 - 1.2;
          const off = skew * (1 - i / 7);
          let xx = px + off * (side ? 0.5 : 1) + 5;
          const end = xx + (bw / 2 - 14) * (0.45 + sr() * 0.5);
          g.beginPath();
          g.moveTo(xx, yy);
          while (xx < end) {
            xx += 2 + sr() * 2.5;
            g.lineTo(xx, yy - sr() * 2.2);
          }
          g.stroke();
        }
      }
      // Gutter.
      g.strokeStyle = 'rgba(40, 30, 20, 0.5)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(bx + bw / 2 + skew / 2, by);
      g.lineTo(bx + bw / 2, by + bh);
      g.stroke();
      // Pencil.
      g.save();
      g.translate(bx + bw * 0.86, by + bh * 0.55);
      g.rotate(-0.35);
      g.fillStyle = '#b8862e';
      g.fillRect(-bw * 0.22, -1.6, bw * 0.4, 3.2);
      g.fillStyle = '#e0c9a0';
      g.beginPath();
      g.moveTo(bw * 0.18, -1.6);
      g.lineTo(bw * 0.23, 0);
      g.lineTo(bw * 0.18, 1.6);
      g.fill();
      g.restore();
    }

    // Left side of the room in shadow, so the words read.
    if (!phone) {
      const dark = g.createLinearGradient(0, 0, box.x, 0);
      dark.addColorStop(0, css(ground, 0.55));
      dark.addColorStop(0.7, css(ground, 0.2));
      dark.addColorStop(1, css(ground, 0));
      g.fillStyle = dark;
      g.fillRect(-MARGIN, G.desk, box.x + MARGIN, H - G.desk);
    }
  };

  /* ------------------------------------------------------------------ */
  /* Per frame.                                                          */
  /* ------------------------------------------------------------------ */

  /** A grease-pencil ring: wobbly, slightly oval, overshooting where it starts. */
  const ring = (x: number, y: number, r: number, progress: number, seed: number, lift: number) => {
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
    if (lift > 0.01) {
      c.save();
      c.shadowColor = css(accent, 0.8);
      c.shadowBlur = 10 * lift;
      path();
      c.strokeStyle = css(accent, 0.6 * lift);
      c.lineWidth = 3 + lift * 2;
      c.stroke();
      c.restore();
    }
    path();
    c.strokeStyle = css(accentDeep, 0.55);
    c.lineWidth = Math.max(2.4, r * 0.24) + lift * 1.2;
    c.stroke();
    path();
    c.strokeStyle = css(lerp(accent, WHITE, lift * 0.25), 0.95);
    c.lineWidth = Math.max(1.6, r * 0.16) + lift * 1;
    c.stroke();
  };

  const emptyRing = (x: number, y: number, r: number, alpha: number, lift: number) => {
    if (alpha <= 0) return;
    c.save();
    c.setLineDash([3, 3.2]);
    c.lineDashOffset = 0;
    c.beginPath();
    c.arc(x, y, r * 1.02, 0, Math.PI * 2);
    c.strokeStyle = css(accentDeep, (0.6 + lift * 0.35) * alpha);
    c.lineWidth = 1.3 + lift * 0.8;
    c.stroke();
    c.restore();
  };

  const draw = () => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    const G = geo;
    if (!G || !back || !front) return;
    const bx = -pointer.x * 4 - MARGIN;
    const by = -pointer.y * 3 - MARGIN;
    const fx = pointer.x * 3 - MARGIN;
    const fy = pointer.y * 2 - MARGIN;
    c.drawImage(back, bx, by, width + MARGIN * 2, height + MARGIN * 2);

    // Window stars twinkling.
    const win = G.window;
    c.save();
    c.beginPath();
    c.rect(win.x + bx + MARGIN, win.y + by + MARGIN, win.w, win.horizon - win.y - win.w * 0.04);
    c.clip();
    for (const s of skyStars) {
      const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      c.globalAlpha = 0.35 + 0.65 * tw;
      c.fillStyle = '#eef1f8';
      const x = win.x + bx + MARGIN + s.u * win.w;
      const y = win.y + by + MARGIN + s.v * (win.horizon - win.y);
      c.beginPath();
      c.arc(x, y, s.r, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.globalAlpha = 1;

    c.drawImage(front, fx, fy, width + MARGIN * 2, height + MARGIN * 2);
    const ox = fx + MARGIN;
    const oy = fy + MARGIN;

    // The light box breathes a little.
    const flick =
      0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1) + (Math.sin(t * 23) > 0.995 ? 0.6 : 0);
    const { box } = G;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = css(WARM, 0.012 + flick * 0.018);
    c.fillRect(box.x + box.f + ox, box.y + box.f + oy, box.w - box.f * 2, box.h - box.f * 2);
    c.restore();

    // Rings.
    const P = G.side;
    const es = P - G.edge * 2;
    const empty = ramp(t, EMPTY_AT, EMPTY_AT + 0.9);
    NINE.forEach((p, i) => {
      const start = RING_START + i * RING_STEP;
      const prog = clamp01((t - start) / RING_DRAW);
      const eased = 1 - Math.pow(1 - prog, 2);
      const lift = hover[i];
      for (const which of [0, 1] as const) {
        const pl = G.plates[which];
        const x = pl.x + G.edge + p.u * es + ox;
        const y = pl.y + G.edge + p.v * es + oy;
        if (which === 0) ring(x, y, G.ring, eased, ringSeed[i], lift);
        else emptyRing(x, y, G.ring, empty, lift);
      }
    });

    // Dust in the light, few and slow.
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const d of dust) {
      const x = box.x + ox + (d.u * 1.1 - 0.05) * box.w + Math.sin(t * 0.21 + d.phase) * 14;
      const yy = (d.v + t * 0.008 * d.s) % 1;
      const y = box.y + oy - box.h * 0.25 + yy * box.h * 1.1;
      const a = 0.22 * Math.sin(yy * Math.PI) * (0.5 + 0.5 * Math.sin(t * 0.7 + d.phase));
      c.fillStyle = css(WARM, Math.max(0, a));
      c.beginPath();
      c.arc(x, y, d.s * 1.1, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };

  const scene: Scene = {
    stillAt: 5.2,
    resize(w, h, ratio, scr) {
      width = w;
      height = h;
      dpr = ratio;
      screenH = scr;
      phone = w < 768;
      geo = layout();
      const b = layer(w, h);
      drawBack(b.g, geo);
      back = b.el;
      const f = layer(w, h);
      drawFront(f.g, geo);
      front = f.el;
    },
    step(dt) {
      t += dt;
      const ease = 1 - Math.pow(0.02, dt);
      pointer.x += (pointer.tx - pointer.x) * ease;
      pointer.y += (pointer.ty - pointer.y) * ease;
      // The ring nearest the pointer, on either plate, lifts.
      let nearest = -1;
      if (pointer.on && geo) {
        const es = geo.side - geo.edge * 2;
        let best = Math.max(60, geo.ring * 4);
        NINE.forEach((p, i) => {
          for (const pl of geo!.plates) {
            const x = pl.x + geo!.edge + p.u * es;
            const y = pl.y + geo!.edge + p.v * es;
            const dd = Math.hypot(pointer.px - x, pointer.py - y);
            if (dd < best) {
              best = dd;
              nearest = i;
            }
          }
        });
      }
      const k = 1 - Math.pow(0.0005, dt);
      hover.forEach((v, i) => {
        hover[i] = v + ((i === nearest ? 1 : 0) - v) * k;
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

  return play(canvas, scene, options);
};
