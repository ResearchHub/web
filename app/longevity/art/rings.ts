import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * A candidate figure for the hero: a human life recorded the way a tree
 * records its own. A cut slab lies on the sheet, seen from a little above,
 * with one growth ring for every year: wide in the growing years, narrow in
 * the hard ones, pinched where something healed over. Its last ring, and so
 * its edge, is the 122nd: the longest human life on record. Past the edge
 * the rings go on across the sheet in the accent colour, as a draughtsman
 * would project them: a hairline a year and a dashed line every ten. They
 * are years no one has lived yet, which is the page's question.
 *
 * The rings draw outward from the middle. Then a soft light travels out
 * through the years, rests on the edge, and carries on into the dashed
 * rings, again and again. The pointer picks a ring: it lights, and its age
 * shows beside it (ages are the only words in the figure).
 *
 * The rings are grown once from a seed and laid out once per size, as paths
 * and as layers the size of the figure; a frame lays the layers down and
 * strokes only the rings the light is on. Everything but the pointer is a
 * function of the time, so any moment can be drawn as a still.
 */

type Rgb = readonly [number, number, number];

const TAU = Math.PI * 2;

/** The longest human life on record, in years: the slab's last ring. */
const LIVED = 122;
/** The last dashed ring drawn; by here they have faded out. */
const DRAWN = 174;
/** The furthest ring the pointer can find. */
const REACH = 228;
/** Points around each ring. */
const AROUND = 240;

/**
 * Where the scale crosses the rings, in radians round the slab: up and to
 * the right, away from the text, or up and to the left where the slab runs
 * off the right edge of a narrower screen.
 */
const SCALE_RIGHT = -0.62;
const SCALE_LEFT = -(Math.PI - 0.62);

/**
 * The light. It crosses the lived years at `RATE` rings a second, rests on
 * the edge for `HOLD` seconds, then goes on through the dashed rings at
 * `RATE_ON`, and starts again from the middle after `REST`. The first time
 * round it draws the rings as it goes, starting with `BEGUN` already drawn.
 */
const RATE = 15;
const HOLD = 2.6;
const RATE_ON = 8;
const REST = 1.4;
const BEGUN = 34;
const LAST = DRAWN + 5;
const T_EDGE = LIVED / RATE;
const T_ON = T_EDGE + HOLD;
const T_END = T_ON + (LAST - LIVED) / RATE_ON;
const CYCLE = T_END + REST;
const FIRST = BEGUN / RATE;

/** The ring the light is on, `u` seconds into a pass. */
const front = (u: number) =>
  u < T_EDGE ? u * RATE : u < T_ON ? LIVED : Math.min(LAST, LIVED + (u - T_ON) * RATE_ON);

/** How far into a pass the light reaches ring `i`. */
const reached = (i: number) => (i <= LIVED ? i / RATE : T_ON + (i - LIVED) / RATE_ON);

/** How brightly ring `i` is lit, `u` seconds into a pass: a little ahead of the light, and cooling behind it. */
function glow(i: number, u: number): number {
  const at = reached(i);
  if (u < at) {
    const ahead = i - front(u);
    return ahead < 7 ? Math.exp(-((ahead / 2.6) ** 2)) : 0;
  }
  // The edge stays lit for as long as the light rests on it.
  const age = i === LIVED ? Math.max(0, u - T_ON) : u - at;
  return Math.exp(-age / (i <= LIVED ? 0.9 : 2.6));
}

/** How strongly a dashed ring is drawn: they thin out with the years. */
const fade = (i: number) =>
  i <= LIVED ? 1 : Math.max(0, 1 - ((i - LIVED) / (DRAWN - LIVED)) ** 1.6);

/* The rings ------------------------------------------------------------------ */

/** Runs of hard years: `[from, to, share of a usual ring's width]`. */
const HARD: readonly (readonly [number, number, number])[] = [
  [31, 34, 0.5],
  [58, 60, 0.6],
  [77, 81, 0.55],
  [103, 105, 0.62],
];

/**
 * Wounds the rings closed over: the year, where around the slab, how deep
 * (in ring widths) and how wide (in radians). The rings after it pinch
 * together there, then round out again.
 */
const SCARS = [
  { year: 27, at: 2.5, depth: 2.4, wide: 0.3 },
  { year: 49, at: 5.45, depth: 3.6, wide: 0.17 },
  { year: 88, at: 0.75, depth: 3, wide: 0.12 },
];

/**
 * Every ring's radius at each point around, as a share of the slab's
 * (`[0]` is the pith, a point). Neighbours never cross.
 */
function grow(): Float32Array[] {
  const rnd = mulberry(1875);

  const widths: number[] = [0];
  let weather = 0;
  for (let i = 1; i <= REACH; i++) {
    if (i > LIVED) {
      // No one has lived these: they are ruled, not grown.
      widths.push(0.84);
      continue;
    }
    const youth = 1 + 0.85 * Math.exp(-(i - 1) / 10);
    const late = 1 - 0.24 * ramp(i, 84, 120);
    weather = 0.84 * weather + 0.16 * (rnd() * 2 - 1);
    const year = 1 + 1.15 * weather + 0.2 * (rnd() * 2 - 1);
    widths.push(Math.max(0.45, youth * late * year));
  }
  for (const [from, to, k] of HARD) for (let i = from; i <= to; i++) widths[i] *= k;
  let lived = 0;
  for (let i = 1; i <= LIVED; i++) lived += widths[i];

  const lobes = [
    { k: 2, a: 0.026 },
    { k: 3, a: 0.018 },
    { k: 4, a: 0.011 },
    { k: 5, a: 0.008 },
    { k: 7, a: 0.0045 },
  ].map((l) => ({ ...l, p: rnd() * TAU, d: (rnd() - 0.5) * 1.4 }));
  /** The side that grew fastest. */
  const lean = 0.85;

  const rad: Float32Array[] = [new Float32Array(AROUND)];
  let rho = 0;
  for (let i = 1; i <= REACH; i++) {
    rho += widths[i] / lived;
    const s = Math.min(1.25, rho);
    const row = new Float32Array(AROUND);
    for (let j = 0; j < AROUND; j++) {
      const a = (j / AROUND) * TAU;
      let f = 1 + 0.06 * s * Math.cos(a - lean);
      for (const l of lobes) f += l.a * (0.25 + 0.75 * s) * Math.cos(l.k * a + l.p + l.d * rho);
      let r = rho * f;
      for (const scar of SCARS) {
        const n = i - scar.year;
        if (n < 0) continue;
        const off = ((a - scar.at + Math.PI * 3) % TAU) - Math.PI;
        const heal = (n / 2.5) * Math.exp(1 - n / 2.5);
        r -= (scar.depth / LIVED) * Math.exp(-((off / scar.wide) ** 2)) * heal;
      }
      // A ring lies outside the one before it, by at least a sliver.
      row[j] = Math.max(r, rad[i - 1][j] + (0.3 * widths[i]) / lived);
    }
    rad.push(row);
  }
  return rad;
}

function channels(hex: string): Rgb {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h.padEnd(6, '0');
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0) as unknown as Rgb;
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

const tone = (c: Rgb, a = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`;

/* The scene ------------------------------------------------------------------ */

export const createHero: HeroStart = (canvas, options) => {
  const found = canvas.getContext('2d');
  if (!found) throw new Error('No 2D canvas');
  const ctx: CanvasRenderingContext2D = found;

  const white = channels(options.text || '#f3f7ff');
  const warm = channels(options.accent || '#ffad66');
  const sheet = channels(options.ground || '#133e8e');
  const deep = channels(options.ground2 || '#103679');
  const black: Rgb = [3, 10, 34];
  const ink = (a: number) => tone(white, a);
  const fire = (a: number) => tone(warm, a);

  // The page's label face, for the ages. It is read from the page, like the
  // colours, and the figure is laid out again once it has loaded.
  const family =
    getComputedStyle(canvas).getPropertyValue('--lv-label').trim() ||
    'ui-monospace, Menlo, monospace';
  const type = (px: number, weight = 400) => `${weight} ${px}px ${family}`;

  /** The dashes of every tenth ring past the edge; the years between are hairlines. */
  const dashes = () => (phone ? [5, 4] : [9, 6]);

  /**
   * How to stroke a hairline among rings `gap` CSS pixels apart, as
   * `[width, strength]`. It is never thinner than a device pixel, and where
   * the rings are too close for the screen to keep them apart it is widened
   * to `share` of the gap, so that they run together as a tone instead of
   * beating against the pixels. The ink laid down stays the same.
   */
  function hairline(width: number, strength: number, gap: number, share = 0.62): [number, number] {
    let w = Math.max(width, 1 / dpr);
    if (gap * dpr < 3.4) w = Math.max(w, share * gap);
    return [w, (strength * width) / w];
  }

  const rad = grow();
  const rnd = mulberry(122);
  /** How dense each lived ring's line is, 0 to 1, and where each dashed ring's dashes start. */
  const grain = Array.from({ length: REACH + 1 }, () => rnd());

  /** Whether to show the finished drawing (reduced motion) rather than a moment of its play. */
  const finished = Boolean(options.still) && options.at == null;

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;

  /** The slab: its radius, how far the view squashes it, its turn, its thickness on screen, its centre. */
  let R = 1;
  let ky = 0.82;
  let roll = 0;
  let cosR = 1;
  let sinR = 0;
  let thick = 0;
  let cx = 0;
  let cy = 0;
  let phone = false;
  let scaleAt = SCALE_RIGHT;
  /** How far apart the rings past the edge are, in CSS pixels. */
  let gapBeyond = 1;
  /** Where the text ends: the pointer picks rings only clear of it. */
  let textEdge = 0;
  let textTop = Infinity;

  /** Each drawn ring's line, in the slab's own frame (origin at its centre, before the turn). */
  let lines: Path2D[] = [];
  let edge = new Path2D();
  let wall = new Path2D();
  /** Everything but the slab, to keep what lies on the sheet from showing through it. */
  let around = new Path2D();
  /** The slab's lower outline, right to left: `[x, y]` on its top edge. */
  let below: [number, number][] = [];

  /** The layers, and where their top left corner sits on the canvas. */
  let body: HTMLCanvasElement | null = null;
  let marks: HTMLCanvasElement | null = null;
  let beyond: HTMLCanvasElement | null = null;
  let whole: HTMLCanvasElement | null = null;
  let lx = 0;
  let ly = 0;
  let built = '';

  let target: { x: number; y: number } | null = null;
  const near = { x: 0, y: 0, reach: 0 };

  /* Geometry ----------------------------------------------------------------- */

  /** Ring `i` (it may be a fraction) at `a` radians round, as a share of the slab's radius. */
  function radius(i: number, a: number): number {
    const at = (((a / TAU) % 1) + 1) % 1;
    const j = at * AROUND;
    const j0 = Math.floor(j) % AROUND;
    const j1 = (j0 + 1) % AROUND;
    const fj = j - Math.floor(j);
    const i0 = Math.min(REACH, Math.max(0, Math.floor(i)));
    const i1 = Math.min(REACH, i0 + 1);
    const fi = clamp01(i - i0);
    const r0 = rad[i0][j0] + (rad[i0][j1] - rad[i0][j0]) * fj;
    const r1 = rad[i1][j0] + (rad[i1][j1] - rad[i1][j0]) * fj;
    return r0 + (r1 - r0) * fi;
  }

  /** A point of ring `i` in the slab's frame: on its top, or on the sheet it lies on. */
  function point(i: number, a: number, onSheet = false): [number, number] {
    const r = radius(i, a) * R;
    return [r * Math.cos(a), r * ky * Math.sin(a) + (onSheet ? thick : 0)];
  }

  /** The line of ring `i` (it may be a fraction). Rings past the edge lie on the sheet. */
  function line(i: number, onSheet = i > LIVED): Path2D {
    const i0 = Math.min(REACH, Math.max(0, Math.floor(i)));
    const i1 = Math.min(REACH, i0 + 1);
    const f = clamp01(i - i0);
    const lift = onSheet ? thick : 0;
    const path = new Path2D();
    for (let j = 0; j < AROUND; j++) {
      const a = (j / AROUND) * TAU;
      const r = (rad[i0][j] + (rad[i1][j] - rad[i0][j]) * f) * R;
      const x = r * Math.cos(a);
      const y = r * ky * Math.sin(a) + lift;
      if (j === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  }

  /** From the slab's frame to the canvas, in CSS pixels. */
  const place = (x: number, y: number): [number, number] => [
    cx + x * cosR - y * sinR,
    cy + x * sinR + y * cosR,
  ];

  /** Draw in the slab's frame on `c`, whose top left corner is at (`ox`, `oy`) on the canvas. */
  function frame(c: CanvasRenderingContext2D, ox = 0, oy = 0) {
    c.setTransform(
      dpr * cosR,
      dpr * sinR,
      -dpr * sinR,
      dpr * cosR,
      dpr * (cx - ox),
      dpr * (cy - oy)
    );
  }

  /** Draw upright on `c`, in CSS pixels. */
  function upright(c: CanvasRenderingContext2D, ox = 0, oy = 0) {
    c.setTransform(dpr, 0, 0, dpr, -dpr * ox, -dpr * oy);
  }

  /** The ring a point of the canvas is on, or null where there is none to pick. */
  function ringAt(px: number, py: number): number | null {
    const dx = px - cx;
    const dy = py - cy;
    const x = dx * cosR + dy * sinR;
    const y = -dx * sinR + dy * cosR;
    const find = (rho: number, a: number) => {
      let lo = 1;
      let hi = REACH;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (radius(mid, a) >= rho) hi = mid;
        else lo = mid + 1;
      }
      return lo;
    };
    const a = Math.atan2(y / ky, x);
    const rho = Math.hypot(x, y / ky) / R;
    if (rho <= radius(LIVED, a)) return find(rho, a);
    const b = Math.atan2((y - thick) / ky, x);
    const out = Math.hypot(x, (y - thick) / ky) / R;
    if (out <= radius(LIVED, b)) return LIVED;
    return out <= radius(REACH, b) ? find(out, b) : null;
  }

  /* The layers --------------------------------------------------------------- */

  function layer(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const el = document.createElement('canvas');
    el.width = Math.max(1, Math.round(w * dpr));
    el.height = Math.max(1, Math.round(h * dpr));
    const c = el.getContext('2d');
    if (!c) throw new Error('No 2D canvas');
    return [el, c];
  }

  /** A number set upright at a point of the slab's frame, with the ground cleared around it. */
  function number(
    c: CanvasRenderingContext2D,
    text: string,
    at: [number, number],
    fill: string,
    under: string,
    px: number,
    weight = 400,
    align: CanvasTextAlign = 'center'
  ) {
    const [x, y] = place(at[0], at[1]);
    c.font = type(px, weight);
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = px * 0.5;
    c.strokeStyle = under;
    c.strokeText(text, x, y);
    c.fillStyle = fill;
    c.fillText(text, x, y);
  }

  /** The scale's direction on the slab's top, and across it. */
  function scale() {
    const dx = Math.cos(scaleAt);
    const dy = ky * Math.sin(scaleAt);
    const len = Math.hypot(dx, dy);
    return { along: [dx / len, dy / len] as const, across: [dy / len, -dx / len] as const };
  }

  function build() {
    lines = [];
    for (let i = 1; i <= DRAWN; i++) lines[i] = line(i);
    edge = lines[LIVED];

    // The slab's outline: its top edge over the back, its foot round the front.
    const top: [number, number][] = [];
    for (let j = 0; j < AROUND; j++) top.push(point(LIVED, (j / AROUND) * TAU));
    let left = 0;
    let right = 0;
    for (let j = 0; j < AROUND; j++) {
      if (top[j][0] < top[left][0]) left = j;
      if (top[j][0] > top[right][0]) right = j;
    }
    below = [];
    for (let j = right; ; j = (j + 1) % AROUND) {
      below.push(top[j]);
      if (j === left) break;
    }
    wall = new Path2D();
    below.forEach(([x, y], n) => (n === 0 ? wall.moveTo(x, y) : wall.lineTo(x, y)));
    for (let n = below.length - 1; n >= 0; n--) wall.lineTo(below[n][0], below[n][1] + thick);
    wall.closePath();
    const outline = new Path2D();
    for (let j = left, n = 0; ; j = (j + 1) % AROUND, n++) {
      if (n === 0) outline.moveTo(top[j][0], top[j][1]);
      else outline.lineTo(top[j][0], top[j][1]);
      if (j === right) break;
    }
    for (const [x, y] of below) outline.lineTo(x, y + thick);
    outline.closePath();
    around = new Path2D();
    around.rect(-6 * R, -6 * R, 12 * R, 12 * R);
    around.addPath(outline);

    // The layers cover the figure's box on the canvas, on whole device pixels.
    const far = 1.02 * R * rad[DRAWN].reduce((m, r) => Math.max(m, r), 0);
    const corners = [
      place(-far, -far * ky),
      place(far, -far * ky),
      place(far, far * ky + thick + 0.12 * R),
      place(-far, far * ky + thick + 0.12 * R),
    ];
    const snap = (v: number, f: (n: number) => number) => f(v * dpr) / dpr;
    lx = snap(Math.max(0, Math.min(...corners.map((p) => p[0]))), Math.floor);
    ly = snap(Math.max(0, Math.min(...corners.map((p) => p[1]))), Math.floor);
    const w = snap(Math.min(width, Math.max(...corners.map((p) => p[0]))), Math.ceil) - lx;
    const h = snap(Math.min(height, Math.max(...corners.map((p) => p[1]))), Math.ceil) - ly;
    if (w < 2 || h < 2) {
      body = marks = beyond = whole = null;
      return;
    }

    const thin = phone ? 0.78 : 1;
    const top0 = mix(sheet, white, 0.1);
    const top1 = mix(sheet, white, 0.02);
    const mid = mix(sheet, white, 0.05);
    const { across } = scale();

    // The slab itself: its shadow on the sheet, its side, its top.
    const [bodyEl, b] = layer(w, h);
    frame(b, lx, ly);
    b.save();
    b.translate(0.075 * R, thick + 0.045 * R);
    b.scale(1, ky);
    const shade = b.createRadialGradient(0, 0, 0.72 * R, 0, 0, 1.25 * R);
    shade.addColorStop(0, tone(black, 0.46));
    shade.addColorStop(0.45, tone(black, 0.3));
    shade.addColorStop(1, tone(black, 0));
    b.fillStyle = shade;
    b.beginPath();
    b.arc(0, 0, 1.25 * R, 0, TAU);
    b.fill();
    b.restore();

    const side = b.createLinearGradient(-R, 0, R, 0);
    side.addColorStop(0, tone(mix(sheet, white, 0.34)));
    side.addColorStop(0.42, tone(mix(sheet, white, 0.16)));
    side.addColorStop(0.78, tone(mix(deep, black, 0.12)));
    side.addColorStop(1, tone(mix(deep, black, 0.34)));
    b.fillStyle = side;
    b.fill(wall);
    // The bark: fine upright strokes, closer together where the side turns away.
    b.lineWidth = 0.7 * thin;
    for (let n = 1; n < below.length - 1; n += 2) {
      const [x, y] = below[n];
      const lit = clamp01(0.5 - (0.5 * x) / R);
      b.strokeStyle = ink(0.07 + 0.16 * lit * grain[n % REACH]);
      b.beginPath();
      b.moveTo(x, y + 0.14 * thick);
      b.lineTo(x, y + (0.62 + 0.38 * grain[(n * 7) % REACH]) * thick);
      b.stroke();
    }
    // Its foot, where it meets the sheet.
    b.strokeStyle = ink(0.3);
    b.lineWidth = 0.8;
    b.beginPath();
    below.forEach(([x, y], n) => (n === 0 ? b.moveTo(x, y + thick) : b.lineTo(x, y + thick)));
    b.stroke();

    const face = b.createLinearGradient(-0.75 * R, -0.75 * R * ky, 0.75 * R, 0.75 * R * ky);
    face.addColorStop(0, tone(top0));
    face.addColorStop(1, tone(top1));
    b.fillStyle = face;
    b.fill(edge);
    // Light from the upper left catches the near side of the top.
    b.save();
    b.clip(edge);
    b.translate(-0.42 * R, -0.4 * R * ky);
    b.scale(1, ky);
    const sheen = b.createRadialGradient(0, 0, 0, 0, 0, 0.95 * R);
    sheen.addColorStop(0, ink(0.085));
    sheen.addColorStop(1, ink(0));
    b.fillStyle = sheen;
    b.fillRect(-R, -R, 2 * R, 2 * R);
    b.restore();

    // The years lived: a line for each, heavier on the tens, and the edge.
    const [marksEl, m] = layer(w, h);
    frame(m, lx, ly);
    m.lineJoin = 'round';
    const gap = R / LIVED;
    gapBeyond = 0.8 * gap;
    for (let i = 1; i < LIVED; i++) {
      const [w, a] =
        i % 10 === 0
          ? [1.05 * thin, 0.6]
          : hairline((0.55 + 0.4 * grain[i]) * thin, 0.17 + 0.2 * grain[i], gap);
      m.lineWidth = w;
      m.strokeStyle = ink(a);
      m.stroke(lines[i]);
    }
    m.lineWidth = 1.7 * thin;
    m.strokeStyle = ink(0.95);
    m.stroke(edge);
    m.fillStyle = ink(0.85);
    m.beginPath();
    m.arc(0, 0, 1.5, 0, TAU);
    m.fill();

    // The scale: a line from the middle to the edge, ticked every ten years.
    const [ex, ey] = point(LIVED, scaleAt);
    m.strokeStyle = ink(0.5);
    m.lineWidth = 0.9;
    m.beginPath();
    m.moveTo(0, 0);
    m.lineTo(ex, ey);
    m.stroke();
    m.strokeStyle = ink(0.85);
    m.lineWidth = 1;
    for (let i = 10; i < LIVED && !phone; i += 10) {
      const [x, y] = point(i, scaleAt);
      const half = 3.5;
      m.beginPath();
      m.moveTo(x - across[0] * half, y - across[1] * half);
      m.lineTo(x + across[0] * half, y + across[1] * half);
      m.stroke();
    }
    if (!phone) {
      upright(m, lx, ly);
      const every = R >= 250 ? 20 : 40;
      for (let i = every; i <= 100; i += every) {
        const [x, y] = point(i, scaleAt);
        number(
          m,
          String(i),
          [x + across[0] * 11, y + across[1] * 11],
          ink(0.82),
          tone(mid, 0.92),
          R >= 250 ? 10.5 : 9.5
        );
      }
    }

    // The years no one has lived: dashed, on the sheet, thinning out.
    const [beyondEl, g] = layer(w, h);
    frame(g, lx, ly);
    g.save();
    g.clip(around, 'evenodd');
    for (let i = LIVED + 1; i <= DRAWN; i++) {
      const k = 0.08 + 0.92 * fade(i);
      // Thin and strong, so they stay the accent's colour; lighter where they run together.
      const [w, a] = hairline(0.5, (gapBeyond * dpr < 3.4 ? 0.45 : 0.8) * k, gapBeyond, 1);
      g.setLineDash([]);
      g.lineWidth = w;
      g.strokeStyle = fire(a);
      g.stroke(lines[i]);
      if (i % 10 !== 0) continue;
      g.setLineDash(dashes());
      g.lineDashOffset = grain[i] * 40;
      g.lineWidth = 1.4 * thin;
      g.strokeStyle = fire(Math.min(1, 0.95 * k));
      g.stroke(lines[i]);
    }
    g.setLineDash([]);
    const from = point(LIVED + 9, scaleAt, true);
    const to = point(DRAWN - 6, scaleAt, true);
    const run = g.createLinearGradient(from[0], from[1], to[0], to[1]);
    run.addColorStop(0, fire(0.55));
    run.addColorStop(1, fire(0));
    g.strokeStyle = run;
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(from[0], from[1]);
    g.lineTo(to[0], to[1]);
    g.stroke();
    for (let i = 130; i < DRAWN - 6; i += 10) {
      const [x, y] = point(i, scaleAt, true);
      g.strokeStyle = fire(0.25 + 0.7 * fade(i));
      g.beginPath();
      g.moveTo(x - across[0] * 3.5, y - across[1] * 3.5);
      g.lineTo(x + across[0] * 3.5, y + across[1] * 3.5);
      g.stroke();
    }
    g.restore();
    upright(g, lx, ly);
    for (const i of phone || scaleAt === SCALE_LEFT ? [] : [140, 160]) {
      const [x, y] = point(i, scaleAt, true);
      number(
        g,
        String(i),
        [x - across[0] * 12, y - across[1] * 12],
        fire(0.35 + 0.6 * fade(i)),
        tone(sheet, 0.9),
        phone ? 9.5 : 10.5
      );
    }

    body = bodyEl;
    marks = marksEl;
    beyond = beyondEl;
    whole = null;
  }

  /** The three layers as one, for every frame after the rings are drawn. */
  function flatten(): HTMLCanvasElement | null {
    if (whole || !body || !marks || !beyond) return whole;
    const [el, c] = layer(body.width / dpr, body.height / dpr);
    c.drawImage(body, 0, 0);
    c.drawImage(beyond, 0, 0);
    c.drawImage(marks, 0, 0);
    whole = el;
    return whole;
  }

  /* A frame ------------------------------------------------------------------ */

  /** Stroke lived ring `i` at strength `k`: a soft halo, then the line. */
  function light(i: number, k: number) {
    ctx.lineWidth = phone ? 2.6 : 3.4;
    ctx.strokeStyle = ink(0.12 * k);
    ctx.stroke(lines[i]);
    ctx.lineWidth = (i % 10 === 0 || i === LIVED ? 1.35 : 1) * (phone ? 0.85 : 1);
    ctx.strokeStyle = ink(0.8 * k);
    ctx.stroke(lines[i]);
  }

  /** Stroke ring `i` past the edge at strength `k`: the line alone, so the years stay apart. */
  function lightBeyond(i: number, k: number) {
    const [w, a] = hairline(phone ? 0.75 : 0.9, 0.8 * k, gapBeyond, 1);
    ctx.setLineDash([]);
    ctx.lineWidth = w;
    ctx.strokeStyle = fire(a);
    ctx.stroke(lines[i]);
    if (i % 10 !== 0) return;
    ctx.setLineDash(dashes());
    ctx.lineDashOffset = grain[i] * 40;
    ctx.lineWidth = phone ? 1.4 : 1.7;
    ctx.strokeStyle = fire(k);
    ctx.stroke(lines[i]);
  }

  const scene: Scene = {
    stillAt: 11.4,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      phone = width < 768;
      if (phone) {
        // A phone: the whole slab in the top of the first screen, above
        // the text, with the dashed rings running out to the sides.
        ky = 0.68;
        roll = -0.07;
        const top = 0.092 * screen;
        const foot = 0.338 * screen;
        R = Math.min(0.4 * width, (foot - top) / (2 * ky + 0.085));
        thick = 0.085 * R;
        cx = width / 2;
        cy = top + R * ky + 0.02 * R;
        scaleAt = SCALE_RIGHT;
        textEdge = 0;
        textTop = 0.4 * screen;
      } else {
        // Wider: right of the text column and clear of it. The column is
        // 58% of the width, 780px at most, less its padding.
        ky = 0.79;
        roll = -0.1;
        const column = Math.min(780, 0.58 * width) - (width >= 1440 ? 64 : 40);
        const gap = 0.03 * width;
        const room = width - column - gap;
        // How much narrower than a full desktop: the slab then moves right
        // and off the edge, to stay clear of the text.
        const narrow = clamp01((1360 - width) / 592);
        const margin = (1 - narrow) * 0.045 * width;
        const tall = Math.min(height, screen);
        R = Math.min((room - margin) / (2 - 0.34 * narrow), 0.37 * tall);
        thick = 0.085 * R;
        cx =
          column + gap + (narrow > 0 ? R * (1 + 0.16 * narrow) : Math.max(R, (room - margin) / 2));
        cy = 0.5 * tall - 0.2 * thick;
        scaleAt = narrow > 0.25 ? SCALE_LEFT : SCALE_RIGHT;
        textEdge = column;
        textTop = Infinity;
      }
      cosR = Math.cos(roll);
      sinR = Math.sin(roll);
      // Centre it on a whole device pixel, so the layers stay sharp.
      cx = Math.round(cx * dpr) / dpr;
      cy = Math.round(cy * dpr) / dpr;
      const key = [width, height, R.toFixed(2), cx, cy, dpr].join(':');
      if (key !== built) {
        built = key;
        build();
      }
    },
    step(dt) {
      time += dt;
      if (target) {
        if (near.reach < 0.02) {
          near.x = target.x;
          near.y = target.y;
        }
        const k = 1 - Math.exp(-dt * 16);
        near.x += (target.x - near.x) * k;
        near.y += (target.y - near.y) * k;
        near.reach += (1 - near.reach) * (1 - Math.exp(-dt * 9));
      } else {
        near.reach += (0 - near.reach) * (1 - Math.exp(-dt * 3.5));
      }
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!body || !marks || !beyond) return;

      const run = time + FIRST;
      const pass = Math.floor(run / CYCLE);
      const u = run - pass * CYCLE;
      const at = front(u);
      /** How far the rings are drawn: the first pass draws them as it goes. */
      const drawn = finished || pass > 0 || u >= T_END ? Infinity : at;
      const ox = Math.round(lx * dpr);
      const oy = Math.round(ly * dpr);

      if (drawn === Infinity) {
        const flat = flatten();
        if (flat) ctx.drawImage(flat, ox, oy);
      } else {
        ctx.drawImage(body, ox, oy);
        if (drawn > LIVED) {
          ctx.save();
          frame(ctx);
          ctx.clip(line(drawn, true));
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(beyond, ox, oy);
          ctx.restore();
        }
        ctx.save();
        frame(ctx);
        ctx.clip(line(Math.min(drawn, LIVED), false));
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(marks, ox, oy);
        ctx.restore();
      }

      frame(ctx);
      ctx.lineJoin = 'round';
      ctx.setLineDash([]);

      // The pointer is a lamp held over the slab.
      const picked = near.reach > 0.02 ? ringAt(near.x, near.y) : null;
      const clear = near.x >= textEdge - 8 && near.y <= textTop;
      if (near.reach > 0.02) {
        const dx = near.x - cx;
        const dy = near.y - cy;
        const x = dx * cosR + dy * sinR;
        const y = -dx * sinR + dy * cosR;
        ctx.save();
        ctx.clip(edge);
        const lamp = ctx.createRadialGradient(x, y, 0, x, y, 0.62 * R);
        lamp.addColorStop(0, ink(0.13 * near.reach));
        lamp.addColorStop(1, ink(0));
        ctx.fillStyle = lamp;
        ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
        ctx.restore();
      }

      // The light on the years it is passing, and cooling on those behind it.
      const strength = pass > 0 ? ramp(u, 0, 0.7) : 1;
      const lit = (i: number) =>
        i > drawn ? 0 : strength * Math.max(glow(i, u), pass > 0 ? glow(i, u + CYCLE) : 0);
      for (let i = Math.max(1, Math.floor(at) - 50); i <= Math.min(LIVED, at + 7); i++) {
        const k = lit(i);
        if (k > 0.02) light(i, k);
      }
      ctx.save();
      ctx.clip(around, 'evenodd');
      for (let i = LIVED + 1; i <= DRAWN; i++) {
        const k = lit(i) * (0.2 + 0.8 * fade(i));
        if (k > 0.02) lightBeyond(i, k);
      }
      ctx.setLineDash([]);
      // A soft band of light where it is now.
      if (at > 1 && at < LAST) {
        const onSheet = at > LIVED;
        const band = line(at, onSheet);
        const colour = onSheet ? fire : ink;
        const k = strength * (onSheet ? 0.3 + 0.7 * fade(at) : 1);
        if (!onSheet) {
          ctx.restore();
          ctx.save();
          ctx.clip(edge);
        }
        ctx.lineWidth = 0.1 * R;
        ctx.strokeStyle = colour(0.045 * k);
        ctx.stroke(band);
        ctx.lineWidth = 0.04 * R;
        ctx.strokeStyle = colour(0.07 * k);
        ctx.stroke(band);
      }
      ctx.restore();

      // Resting on the edge: the last ring lived, lit.
      const rest = u >= T_EDGE && u < T_ON ? Math.sin((Math.PI * (u - T_EDGE)) / HOLD) : 0;
      /** The edge's age fades in as the rings reach it. */
      const arrived = drawn === Infinity ? 1 : ramp(u, T_EDGE - 0.1, T_EDGE + 0.6);
      if (rest > 0.01) {
        ctx.lineWidth = phone ? 5 : 7;
        ctx.strokeStyle = ink(0.16 * rest * strength);
        ctx.stroke(edge);
        ctx.fillStyle = ink(0.07 * rest * strength);
        ctx.fill(wall);
      }

      // The picked ring, brightest by the pointer, and its two neighbours either side.
      let label: { text: string; x: number; y: number; gold: boolean } | null = null;
      if (picked != null && clear) {
        const gold = picked > LIVED;
        const colour = gold ? fire : ink;
        const oyRing = gold ? thick : 0;
        const dx = near.x - cx;
        const dy = near.y - cy;
        const x = dx * cosR + dy * sinR;
        const y = -dx * sinR + dy * cosR - oyRing;
        const toward = Math.atan2(y, x);
        const stroke = (a: number) => {
          if (typeof ctx.createConicGradient !== 'function') return colour(a * 0.7);
          const sweep = ctx.createConicGradient(toward, 0, oyRing);
          sweep.addColorStop(0, colour(a));
          sweep.addColorStop(0.09, colour(a * 0.6));
          sweep.addColorStop(0.3, colour(a * 0.2));
          sweep.addColorStop(0.5, colour(a * 0.1));
          sweep.addColorStop(0.7, colour(a * 0.2));
          sweep.addColorStop(0.91, colour(a * 0.6));
          sweep.addColorStop(1, colour(a));
          return sweep;
        };
        ctx.save();
        if (gold) ctx.clip(around, 'evenodd');
        for (const [off, k] of [
          [-2, 0.2],
          [-1, 0.42],
          [1, 0.42],
          [2, 0.2],
        ] as const) {
          const i = picked + off;
          if (i < 1 || i > REACH || i > LIVED !== gold) continue;
          ctx.lineWidth = phone ? 0.85 : 1;
          ctx.strokeStyle = stroke(k * near.reach);
          ctx.stroke(i <= DRAWN ? lines[i] : line(i));
        }
        const path = picked <= DRAWN ? lines[picked] : line(picked);
        ctx.lineWidth = phone ? 4 : 6;
        ctx.strokeStyle = stroke(0.24 * near.reach);
        ctx.stroke(path);
        ctx.lineWidth = phone ? 1.4 : 1.8;
        ctx.strokeStyle = stroke(near.reach);
        ctx.stroke(path);
        ctx.restore();
        // A bead on the ring where the pointer is, and the age beside it.
        const [bx, by] = point(picked, Math.atan2(y / ky, x), gold);
        ctx.fillStyle = colour(near.reach);
        ctx.beginPath();
        ctx.arc(bx, by, phone ? 2.4 : 3, 0, TAU);
        ctx.fill();
        const [sx, sy] = place(bx, by);
        label = { text: String(picked), x: sx, y: sy, gold };
      }

      // The ages: 122 at the edge, and the picked ring's.
      upright(ctx);
      if (arrived > 0.01) {
        const { along } = scale();
        const [ex, ey] = point(LIVED, scaleAt);
        const out = phone ? 15 : 19;
        number(
          ctx,
          String(LIVED),
          [ex + along[0] * out, ey + along[1] * out - (phone ? 1 : 2)],
          ink((0.92 + 0.08 * rest) * arrived),
          tone(sheet, 0.9 * arrived),
          phone ? 12 : 14,
          700
        );
      }
      if (label) {
        const px = phone ? 12 : 13;
        ctx.font = type(px, 700);
        const w = ctx.measureText(label.text).width + 14;
        const h = px + 10;
        const lift = phone ? 34 : 20;
        const x = Math.min(width - w / 2 - 6, Math.max(w / 2 + 6, label.x + 16));
        const y = Math.max(h / 2 + 6, label.y - lift);
        ctx.globalAlpha = near.reach;
        ctx.fillStyle = tone(mix(deep, black, 0.25), 0.92);
        ctx.strokeStyle = label.gold ? fire(0.8) : ink(0.55);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(x - w / 2, y - h / 2, w, h);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = label.gold ? fire(1) : ink(1);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label.text, x, y + 0.5);
        ctx.globalAlpha = 1;
      }
    },
    pointer(x, y) {
      target = { x, y };
    },
    pointerOut() {
      target = null;
    },
  };

  const handle = play(canvas, scene, options);
  // The ages are set in the page's label face: if it was not in yet, lay the
  // figure out again once it is.
  let gone = false;
  const sample = type(14, 700);
  if (document.fonts && !document.fonts.check(sample)) {
    document.fonts
      .load(sample)
      .then(() => {
        if (gone || !body) return;
        build();
        scene.draw();
      })
      .catch(() => undefined);
  }
  return {
    dispose: () => {
      gone = true;
      handle.dispose();
    },
  };
};
