import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The hero's figure: an engineer's blueprint of a human. A body stands in
 * its circle and square, as in Leonardo's drawing, with a second pose of the
 * arms and legs ghosted behind it, its joints marked as pivots and a cell
 * and a strand of DNA drawn out as details. A hand of light sweeps the
 * circle like the hand of a clock. Whatever it passes turns warm (renewed),
 * then cools back to white as the hand moves on, until it comes round
 * again. The pointer renews what is near it.
 *
 * The drawing is made once per size, in head units (the body is eight heads
 * tall), onto layers the size of the figure; each frame only lays the warm
 * copy over the white one through a wedge behind the hand. Everything is a
 * function of the time, so any moment can be drawn as a still.
 */

type Pt = readonly [number, number];
type Tf = (p: Pt) => Pt;

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** The drawing's extent in head units: x from the centre line, y from the top of the head. */
const BOX = { l: -5.45, r: 5.45, t: -2.25, b: 8.95 };
/** The circle: centred on the navel, touching the soles. */
const NAVEL: Pt = [0, 3.1];
const RADIUS = 4.9;

/**
 * The hand. On a wide screen it turns like a clock's, once in `TURN`
 * seconds, starting past the head and the heart, so the first frame
 * already has them warm. On a phone only the bust shows, so
 * it swings like a metronome's across the top of the circle and back, once
 * in `SWING` seconds. What it crosses stays warm for `HOLD` seconds and has
 * cooled by `COOL`.
 */
const START = -36 * DEG;
const TURN = 18;
const SPEED = TAU / TURN;
const SWING = 11;
const SWING_MID = -90 * DEG;
const SWING_REACH = 100 * DEG;
const SWING_START = Math.acos(-(START - SWING_MID) / SWING_REACH);
const HOLD = 3.2;
const COOL = 8.4;

/** Where the hand points, which way it is moving, and how long ago it crossed any direction. */
interface Sweep {
  angle: number;
  dir: 1 | -1;
  /** Seconds since the hand last crossed the direction `phi`; Infinity if it never does. */
  since: (phi: number) => number;
}

const wrap = (a: number) => ((a % TAU) + TAU) % TAU;

function sweepAt(time: number, swings: boolean): Sweep {
  if (!swings) {
    const angle = START + time * SPEED;
    return { angle, dir: 1, since: (phi) => wrap(angle - phi) / SPEED };
  }
  const theta = wrap(SWING_START + (time / SWING) * TAU);
  return {
    angle: SWING_MID - SWING_REACH * Math.cos(theta),
    dir: Math.sin(theta) >= 0 ? 1 : -1,
    since: (phi) => {
      const off = wrap(phi - SWING_MID + Math.PI) - Math.PI;
      const x = off / SWING_REACH;
      if (Math.abs(x) > 1) return Infinity;
      const rightward = Math.acos(-x);
      const age = (Math.min(wrap(theta - rightward), wrap(theta + rightward)) / TAU) * SWING;
      // Toward the ends of the swing the wake thins out, so it has no hard edge there.
      return age + COOL * ramp(Math.abs(x), 0.8, 1);
    },
  };
}

/** How warm something is that the hand crossed `age` seconds ago. */
const heat = (age: number) => (Number.isFinite(age) ? 1 - ramp(age, HOLD, COOL) : 0);

/* Geometry ------------------------------------------------------------------ */

const flip: Tf = ([x, y]) => [-x, y];

/** Turn about `c` by `a` (negative lifts an arm, or swings a right leg out), then shift. */
function turn(c: Pt, a: number, shift: Pt = [0, 0]): Tf {
  const s = Math.sin(a);
  const k = Math.cos(a);
  return ([x, y]) => [
    c[0] + (x - c[0]) * k - (y - c[1]) * s + shift[0],
    c[1] + (x - c[0]) * s + (y - c[1]) * k + shift[1],
  ];
}

/** A closed, smooth curve through `pts`. */
function blob(pts: readonly Pt[], tf?: Tf): Path2D {
  const p = tf ? pts.map(tf) : pts;
  const n = p.length;
  const path = new Path2D();
  path.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = p[(i + n - 1) % n];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[(i + 2) % n];
    path.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
      p2[0],
      p2[1]
    );
  }
  path.closePath();
  return path;
}

/**
 * The outline of one segment of a limb from `a` to `b`: half-widths along
 * it on one side (`wa`) and the other (`wb`), with rounded ends.
 */
function limb(a: Pt, b: Pt, wa: readonly number[], wb: readonly number[] = wa): Pt[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const n = wa.length;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * len;
    pts.push([a[0] + ux * t + nx * wa[i], a[1] + uy * t + ny * wa[i]]);
  }
  const end = ((wa[n - 1] + wb[n - 1]) / 2) * 0.9;
  pts.push([b[0] + ux * end, b[1] + uy * end]);
  for (let i = n - 1; i >= 0; i--) {
    const t = (i / (n - 1)) * len;
    pts.push([a[0] + ux * t - nx * wb[i], a[1] + uy * t - ny * wb[i]]);
  }
  const start = ((wa[0] + wb[0]) / 2) * 0.9;
  pts.push([a[0] - ux * start, a[1] - uy * start]);
  return pts;
}

/* The body, right side (the viewer's right); the left is its mirror --------- */

const SHOULDER: Pt = [0.9, 1.56];
const ELBOW: Pt = [2.3, 1.56];
const WRIST: Pt = [3.38, 1.56];
const HIP: Pt = [0.4, 3.98];
const KNEE: Pt = [0.37, 5.85];
const ANKLE: Pt = [0.33, 7.6];

const HEAD: Pt[] = [
  [0, 0],
  [0.2, 0.025],
  [0.335, 0.16],
  [0.385, 0.4],
  [0.37, 0.62],
  [0.31, 0.8],
  [0.2, 0.94],
  [0.08, 1.0],
  [0, 1.01],
  [-0.08, 1.0],
  [-0.2, 0.94],
  [-0.31, 0.8],
  [-0.37, 0.62],
  [-0.385, 0.4],
  [-0.335, 0.16],
  [-0.2, 0.025],
];

const NECK = limb([0, 0.82], [0, 1.36], [0.2, 0.2, 0.23]);

const TORSO_SIDE: Pt[] = [
  [0.19, 1.08],
  [0.24, 1.24],
  [0.46, 1.345],
  [0.76, 1.4],
  [0.98, 1.52],
  [1.0, 1.74],
  [0.88, 1.94],
  [0.8, 2.18],
  [0.75, 2.5],
  [0.67, 2.86],
  [0.62, 3.15],
  [0.655, 3.48],
  [0.735, 3.82],
  [0.76, 4.12],
  [0.56, 4.38],
  [0.22, 4.34],
];
const TORSO: Pt[] = [...TORSO_SIDE, [0, 4.24], ...TORSO_SIDE.map(flip).reverse(), [0, 1.04]];

const finger = (y: number, len: number, angle: number, half = 0.034): Pt[] => {
  const from: Pt = [3.66, 1.56 + y];
  const to: Pt = [from[0] + Math.cos(angle) * len, from[1] + Math.sin(angle) * len];
  return limb(from, to, [half, half, half * 0.94]);
};

/** An arm held straight out, palm forward, thumb up. */
const ARM: Pt[][] = [
  limb(
    SHOULDER,
    ELBOW,
    [0.3, 0.275, 0.245, 0.21, 0.18, 0.165],
    [0.235, 0.235, 0.215, 0.19, 0.17, 0.155]
  ),
  limb(
    ELBOW,
    WRIST,
    [0.165, 0.19, 0.175, 0.145, 0.12, 0.105],
    [0.155, 0.182, 0.165, 0.138, 0.114, 0.1]
  ),
  [
    [3.33, 1.455],
    [3.5, 1.42],
    [3.68, 1.425],
    [3.74, 1.56],
    [3.68, 1.695],
    [3.5, 1.705],
    [3.33, 1.665],
  ],
  finger(-0.105, 0.26, -5 * DEG),
  finger(-0.035, 0.33, -1.5 * DEG),
  finger(0.035, 0.31, 2 * DEG),
  finger(0.105, 0.235, 6 * DEG, 0.031),
  limb([3.42, 1.47], [3.6, 1.265], [0.044, 0.044, 0.04]),
];

/** A leg standing straight, the foot seen from the front. */
const LEG: Pt[][] = [
  limb(HIP, KNEE, [0.37, 0.345, 0.305, 0.262, 0.218, 0.19], [0.36, 0.372, 0.345, 0.3, 0.25, 0.212]),
  limb(
    KNEE,
    ANKLE,
    [0.188, 0.212, 0.2, 0.16, 0.12, 0.096],
    [0.212, 0.242, 0.236, 0.19, 0.136, 0.102]
  ),
  [
    [0.235, 7.54],
    [0.21, 7.8],
    [0.215, 7.95],
    [0.3, 8.0],
    [0.5, 8.0],
    [0.6, 7.975],
    [0.615, 7.88],
    [0.51, 7.72],
    [0.43, 7.54],
  ],
];

/** The second pose: arms raised to the height of the head, legs apart. */
const RAISE = turn(SHOULDER, -33 * DEG, [0.05, -0.13]);
const SPREAD = turn(HIP, -24 * DEG);

const both = (shapes: Pt[][], tf?: Tf): Path2D[] => [
  ...shapes.map((s) => blob(s, tf)),
  ...shapes.map((s) => blob(s, tf ? (p) => flip(tf(p)) : flip)),
];

/** Each joint, marked as a pivot, and what else can be renewed: where its glow sits. */
interface Part {
  x: number;
  y: number;
  /** How far its glow reaches, in head units. */
  r: number;
}

const JOINTS: Pt[] = [SHOULDER, ELBOW, WRIST, HIP, KNEE, ANKLE].flatMap((j) => [j, flip(j)]);
const HEART: Pt = [0.14, 2.0];
const CELL: Pt = [2.78, 5.22];
const HELIX: Pt = [-2.78, 5.22];
const DETAIL_R = 0.86;

const PARTS: Part[] = [
  { x: 0, y: 0.34, r: 0.62 },
  { x: HEART[0], y: HEART[1], r: 0.5 },
  { x: 0.31, y: 2.95, r: 0.3 },
  { x: -0.31, y: 2.95, r: 0.3 },
  { x: CELL[0], y: CELL[1], r: 1.0 },
  { x: HELIX[0], y: HELIX[1], r: 1.0 },
  ...JOINTS.map(([x, y]) => ({ x, y, r: 0.34 })),
];

/* Colour -------------------------------------------------------------------- */

function channels(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h.padEnd(6, '0');
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0) as [number, number, number];
}

/* The scene ----------------------------------------------------------------- */

export const createHero: HeroStart = (canvas, options) => {
  const found = canvas.getContext('2d');
  if (!found) throw new Error('No 2D canvas');
  const ctx: CanvasRenderingContext2D = found;

  const white = channels(options.text || '#ffffff');
  const warmth = channels(options.accent || '#ffad66');
  const ink = (a: number) => `rgb(${white[0]} ${white[1]} ${white[2]} / ${a})`;
  const fire = (a: number) => `rgb(${warmth[0]} ${warmth[1]} ${warmth[2]} / ${a})`;

  const mainPaths = [blob(TORSO), blob(HEAD), blob(NECK), ...both(ARM), ...both(LEG)];
  const ghostPaths = [...both(ARM, RAISE), ...both(LEG, SPREAD)];

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  /** One head unit in CSS pixels, the centre line, and the top of the head. */
  let unit = 1;
  let cx = 0;
  let top = 0;

  /** The white drawing, its warm copy, and a scratch layer to cut the warm copy with. */
  let base: HTMLCanvasElement | null = null;
  let warm: HTMLCanvasElement | null = null;
  let scratch: HTMLCanvasElement | null = null;
  let built = '';

  let pointer: { x: number; y: number } | null = null;
  const near = { x: 0, y: 0, reach: 0 };

  const sheet = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const pen = (c: HTMLCanvasElement) => {
    const g = c.getContext('2d');
    if (!g) throw new Error('No 2D canvas');
    return g;
  };

  /** Draws every layer for the current size. */
  function build() {
    const scale = unit * dpr;
    const w = Math.ceil((BOX.r - BOX.l) * scale);
    const h = Math.ceil((BOX.b - BOX.t) * scale);
    /** Draw in head units from here on. */
    const inUnits = (g: CanvasRenderingContext2D) => {
      g.setTransform(scale, 0, 0, scale, -BOX.l * scale, -BOX.t * scale);
      g.lineCap = 'round';
      g.lineJoin = 'round';
    };
    const inPixels = (g: CanvasRenderingContext2D) => g.setTransform(1, 0, 0, 1, 0, 0);
    /** A line width or a dash given in CSS pixels. */
    const px = (n: number) => n / unit;

    // The body as one solid shape: to tint it, and to rub out what is behind it.
    const solid = sheet(w, h);
    const sg = pen(solid);
    inUnits(sg);
    sg.fillStyle = '#fff';
    for (const path of mainPaths) sg.fill(path);

    // An outline of several overlapping shapes: stroke them all, then rub
    // out their insides, and only the outer edge is left.
    const outline = (paths: Path2D[], weight: number, clear?: Path2D[]) => {
      const c = sheet(w, h);
      const g = pen(c);
      inUnits(g);
      g.strokeStyle = '#fff';
      g.lineWidth = px(weight * 2);
      for (const path of paths) g.stroke(path);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      for (const path of paths) g.fill(path);
      if (clear) {
        g.lineWidth = px(3);
        for (const path of clear) {
          g.fill(path);
          g.stroke(path);
        }
      }
      return c;
    };
    const body = outline(mainPaths, 1.5);
    const ghost = outline(ghostPaths, 1.05, mainPaths);

    const lines = sheet(w, h);
    const g = pen(lines);
    inUnits(g);
    const line = (alpha: number, weight: number, dash?: number[]) => {
      g.strokeStyle = ink(alpha);
      g.lineWidth = px(weight);
      g.setLineDash(dash ? dash.map(px) : []);
    };
    const seg = (x1: number, y1: number, x2: number, y2: number) => {
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    };
    const ring = (x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.stroke();
    };
    const AXIS = [16, 5, 2, 5];
    const DOTS = [1.5, 6];

    // Construction: the circle with its dial, the square, the axes.
    line(0.66, 1.15);
    ring(NAVEL[0], NAVEL[1], RADIUS);
    line(0.22, 0.8);
    ring(NAVEL[0], NAVEL[1], RADIUS + 0.14);
    for (let k = 0; k < 72; k++) {
      const a = k * 5 * DEG;
      const long = k % 6 === 0;
      line(long ? 0.5 : 0.3, long ? 1 : 0.8);
      const r1 = RADIUS + 0.14;
      const r2 = RADIUS + (long ? 0.36 : 0.24);
      seg(
        NAVEL[0] + Math.cos(a) * r1,
        NAVEL[1] + Math.sin(a) * r1,
        NAVEL[0] + Math.cos(a) * r2,
        NAVEL[1] + Math.sin(a) * r2
      );
    }
    line(0.66, 1.15);
    g.strokeRect(-4, 0, 8, 8);
    line(0.16, 0.8, DOTS);
    seg(-4, 0, 4, 8);
    seg(4, 0, -4, 8);
    for (const y of [1, 2, 4, 6]) seg(-4, y, 4, y);
    line(0.34, 0.8, AXIS);
    seg(0, BOX.t + 0.2, 0, BOX.b - 0.2);
    seg(-RADIUS - 0.5, NAVEL[1], RADIUS + 0.5, NAVEL[1]);

    // Corner marks, and two dimension lines with their arrows.
    line(0.5, 1);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const x = sx * 4.2;
        const y = 4 + sy * 4.2;
        g.beginPath();
        g.moveTo(x - sx * 0.34, y);
        g.lineTo(x, y);
        g.lineTo(x, y - sy * 0.34);
        g.stroke();
      }
    }
    const arrow = (x: number, y: number, dx: number, dy: number) => {
      const s = 0.16;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - dx * s - dy * s * 0.36, y - dy * s + dx * s * 0.36);
      g.lineTo(x - dx * s + dy * s * 0.36, y - dy * s - dx * s * 0.36);
      g.closePath();
      g.fill();
    };
    g.fillStyle = ink(0.6);
    line(0.42, 0.8);
    seg(4.62, 0, 4.62, 8);
    seg(4.36, 0, 4.76, 0);
    seg(4.36, 8, 4.76, 8);
    arrow(4.62, 0, 0, -1);
    arrow(4.62, 8, 0, 1);
    seg(-4, 8.5, 4, 8.5);
    seg(-4, 8.3, -4, 8.66);
    seg(4, 8.3, 4, 8.66);
    arrow(-4, 8.5, -1, 0);
    arrow(4, 8.5, 1, 0);
    line(0.34, 0.8);
    for (let i = -3; i <= 3; i++) seg(i, 8.5, i, 8.5 - (i === 0 ? 0.17 : 0.09));

    // The two details: a ring on the thigh, a leader, and a larger ring to draw in.
    for (const [x, y] of [CELL, HELIX]) {
      const side = Math.sign(x);
      const from: Pt = [side * 0.6, 4.72];
      const d = Math.hypot(x - from[0], y - from[1]);
      const ux = (x - from[0]) / d;
      const uy = (y - from[1]) / d;
      line(0.5, 0.9);
      seg(from[0] + ux * 0.095, from[1] + uy * 0.095, x - ux * DETAIL_R, y - uy * DETAIL_R);
      line(0.72, 1.15);
      ring(x, y, DETAIL_R);
      line(0.24, 0.8);
      ring(x, y, DETAIL_R + 0.09);
    }

    // The body stands in front of all of that.
    g.setLineDash([]);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    for (const path of mainPaths) g.fill(path);
    g.globalCompositeOperation = 'source-over';
    inPixels(g);
    g.globalAlpha = 0.46;
    g.drawImage(ghost, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(body, 0, 0);
    inUnits(g);

    // Inside the body: its axis, the ears, a few landmarks.
    line(0.26, 0.8, AXIS);
    seg(0, 1.08, 0, 4.2);
    line(0.5, 1);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 0.385, 0.45);
      g.quadraticCurveTo(s * 0.45, 0.47, s * 0.42, 0.6);
      g.quadraticCurveTo(s * 0.4, 0.66, s * 0.37, 0.64);
      g.stroke();
    }
    line(0.36, 0.9);
    for (const s of [-1, 1]) {
      // Collar bone, the line under the chest, the crease of the hip.
      g.beginPath();
      g.moveTo(s * 0.07, 1.46);
      g.quadraticCurveTo(s * 0.42, 1.52, s * 0.8, 1.43);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 0.08, 2.2);
      g.quadraticCurveTo(s * 0.46, 2.34, s * 0.78, 2.06);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 0.66, 3.7);
      g.quadraticCurveTo(s * 0.42, 4.06, s * 0.08, 4.2);
      g.stroke();
    }
    ring(0, NAVEL[1], 0.04);

    // What can be renewed. The brain: two halves and their folds.
    line(0.62, 1);
    const random = mulberry(11);
    for (const s of [-1, 1]) {
      const half: Pt[] = [
        [0.02, 0.09],
        [0.15, 0.065],
        [0.265, 0.16],
        [0.31, 0.31],
        [0.27, 0.44],
        [0.15, 0.47],
        [0.02, 0.44],
      ];
      g.stroke(blob(half, s < 0 ? flip : undefined));
      for (let i = 0; i < 3; i++) {
        const y = 0.17 + i * 0.095;
        const x = s * (0.07 + random() * 0.03);
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(
          x + s * 0.05,
          y - 0.05,
          x + s * 0.09,
          y + 0.05,
          x + s * (0.15 + random() * 0.03),
          y + (random() - 0.5) * 0.03
        );
        g.stroke();
      }
    }
    // The lungs, behind; the heart, with the two great vessels.
    line(0.3, 0.9);
    const lung: Pt[] = [
      [0.27, 1.74],
      [0.44, 1.72],
      [0.6, 1.92],
      [0.655, 2.22],
      [0.6, 2.5],
      [0.42, 2.5],
      [0.36, 2.3],
      [0.37, 2.02],
    ];
    g.stroke(blob(lung));
    g.stroke(blob(lung, flip));
    line(0.72, 1.1);
    g.beginPath();
    g.moveTo(0.14, 1.87);
    g.bezierCurveTo(0.09, 1.79, -0.03, 1.83, 0.0, 1.97);
    g.bezierCurveTo(0.03, 2.08, 0.13, 2.13, 0.2, 2.21);
    g.bezierCurveTo(0.25, 2.13, 0.33, 2.06, 0.32, 1.94);
    g.bezierCurveTo(0.31, 1.82, 0.19, 1.8, 0.14, 1.87);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.moveTo(0.1, 1.84);
    g.bezierCurveTo(0.09, 1.74, 0.21, 1.72, 0.23, 1.81);
    g.moveTo(0.17, 1.83);
    g.bezierCurveTo(0.19, 1.77, 0.27, 1.77, 0.29, 1.83);
    g.stroke();
    // The kidneys.
    line(0.6, 1);
    const kidney: Pt[] = [
      [0.265, 2.82],
      [0.36, 2.83],
      [0.405, 2.95],
      [0.365, 3.07],
      [0.275, 3.08],
      [0.295, 2.95],
    ];
    g.stroke(blob(kidney));
    g.stroke(blob(kidney, flip));
    // Each joint, as an engineer marks a pivot.
    for (const [x, y] of JOINTS) {
      line(0.8, 1);
      ring(x, y, 0.075);
      line(0.5, 0.8);
      seg(x - 0.15, y, x + 0.15, y);
      seg(x, y - 0.15, x, y + 0.15);
    }
    line(0.6, 1);
    ring(0.6, 4.72, 0.085);
    ring(-0.6, 4.72, 0.085);

    // Detail one: a cell, with its nucleus and what else it holds.
    g.save();
    g.beginPath();
    g.arc(CELL[0], CELL[1], DETAIL_R - 0.05, 0, TAU);
    g.clip();
    const wall: Pt[] = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      const r = 0.6 + (random() - 0.5) * 0.09;
      return [CELL[0] + Math.cos(a) * r, CELL[1] + Math.sin(a) * r * 0.94] as Pt;
    });
    line(0.7, 1.1);
    g.stroke(blob(wall));
    ring(CELL[0] - 0.09, CELL[1] + 0.03, 0.21);
    g.fillStyle = ink(0.62);
    g.beginPath();
    g.arc(CELL[0] - 0.13, CELL[1] + 0.0, 0.055, 0, TAU);
    g.fill();
    line(0.5, 0.9);
    for (const [mx, my, ma] of [
      [0.28, -0.26, 28],
      [0.3, 0.24, -34],
      [-0.26, -0.33, -18],
    ]) {
      const a = ma * DEG;
      const from: Pt = [CELL[0] + mx - Math.cos(a) * 0.1, CELL[1] + my - Math.sin(a) * 0.1];
      const to: Pt = [CELL[0] + mx + Math.cos(a) * 0.1, CELL[1] + my + Math.sin(a) * 0.1];
      g.stroke(blob(limb(from, to, [0.055, 0.06, 0.055])));
      seg(from[0], from[1], to[0], to[1]);
    }
    g.beginPath();
    g.arc(CELL[0] - 0.09, CELL[1] + 0.03, 0.3, 0.2, 1.7);
    g.stroke();
    g.beginPath();
    g.arc(CELL[0] - 0.09, CELL[1] + 0.03, 0.37, 0.45, 1.5);
    g.stroke();
    for (let i = 0; i < 7; i++) {
      const a = random() * TAU;
      const r = 0.34 + random() * 0.18;
      g.beginPath();
      g.arc(CELL[0] + Math.cos(a) * r, CELL[1] + Math.sin(a) * r * 0.94, 0.018, 0, TAU);
      g.fill();
    }
    g.restore();

    // Detail two: a strand of DNA, with the marks a clock is read from.
    g.save();
    g.beginPath();
    g.arc(HELIX[0], HELIX[1], DETAIL_R - 0.05, 0, TAU);
    g.clip();
    const lean = -38 * DEG;
    const along: Pt = [Math.cos(lean), Math.sin(lean)];
    const across: Pt = [-along[1], along[0]];
    const strand = (sign: number, s: number): Pt => {
      const d = (s - 0.5) * 1.9;
      const off = Math.sin(s * TAU * 2.4) * 0.2 * sign;
      return [HELIX[0] + along[0] * d + across[0] * off, HELIX[1] + along[1] * d + across[1] * off];
    };
    line(0.4, 0.85);
    for (let i = 0; i <= 30; i++) {
      const s = i / 30;
      if (Math.abs(Math.sin(s * TAU * 2.4)) < 0.3) continue;
      const a = strand(1, s);
      const b = strand(-1, s);
      seg(a[0], a[1], b[0], b[1]);
    }
    for (const sign of [1, -1]) {
      line(0.78, 1.15);
      g.beginPath();
      for (let i = 0; i <= 80; i++) {
        const p = strand(sign, i / 80);
        if (i === 0) g.moveTo(p[0], p[1]);
        else g.lineTo(p[0], p[1]);
      }
      g.stroke();
    }
    line(0.7, 0.9);
    g.fillStyle = ink(0.7);
    for (const s of [0.24, 0.45, 0.555, 0.76]) {
      const sign = Math.sin(s * TAU * 2.4) > 0 ? 1 : -1;
      const p = strand(sign, s);
      const tip: Pt = [p[0] + across[0] * 0.13 * sign, p[1] + across[1] * 0.13 * sign];
      seg(p[0], p[1], tip[0], tip[1]);
      g.beginPath();
      g.arc(tip[0], tip[1], 0.032, 0, TAU);
      g.fill();
    }
    g.restore();

    // The white drawing: squared paper that fades toward its edges, the
    // body a shade lighter than the print, then the lines.
    base = sheet(w, h);
    const b = pen(base);
    inUnits(b);
    const fade = b.createRadialGradient(NAVEL[0], NAVEL[1], RADIUS * 0.3, NAVEL[0], NAVEL[1], 5.8);
    fade.addColorStop(0, ink(0.085));
    fade.addColorStop(1, ink(0));
    b.strokeStyle = fade;
    b.lineWidth = px(0.8);
    b.beginPath();
    for (let x = Math.ceil(BOX.l * 2) / 2; x <= BOX.r; x += 0.5) {
      b.moveTo(x, BOX.t);
      b.lineTo(x, BOX.b);
    }
    for (let y = Math.ceil(BOX.t * 2) / 2; y <= BOX.b; y += 0.5) {
      b.moveTo(BOX.l, y);
      b.lineTo(BOX.r, y);
    }
    b.stroke();
    inPixels(b);
    b.globalAlpha = 0.075;
    b.drawImage(solid, 0, 0);
    b.globalAlpha = 1;
    b.drawImage(lines, 0, 0);

    // The warm copy: the same lines in the accent, with a soft halo, over
    // a body tinted warm.
    const tint = (source: HTMLCanvasElement) => {
      const c = sheet(w, h);
      const t = pen(c);
      t.drawImage(source, 0, 0);
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = fire(1);
      t.fillRect(0, 0, w, h);
      return c;
    };
    const warmLines = tint(lines);
    warm = sheet(w, h);
    const wg = pen(warm);
    wg.globalAlpha = 0.2;
    wg.drawImage(tint(solid), 0, 0);
    wg.globalAlpha = 1;
    wg.shadowColor = fire(0.85);
    wg.shadowBlur = 9 * dpr;
    wg.drawImage(warmLines, 0, 0);
    wg.shadowBlur = 0;
    wg.shadowColor = 'transparent';
    wg.drawImage(warmLines, 0, 0);

    scratch = sheet(w, h);
  }

  /**
   * The hand's wake as a gradient round the circle's centre: full just
   * behind the hand, cooling with the time since it passed.
   */
  function wake(
    g: CanvasRenderingContext2D,
    sweep: Sweep,
    x: number,
    y: number,
    colour: (a: number) => string,
    peak: number
  ): CanvasGradient | null {
    if (typeof g.createConicGradient !== 'function') return null;
    const gradient = g.createConicGradient(0, x, y);
    const stops: [number, number][] = [];
    const samples = 72;
    for (let i = 0; i < samples; i++) {
      stops.push([i / samples, heat(sweep.since((i / samples) * TAU))]);
    }
    // The hand's own edge is sharp: warm just behind it, and just ahead
    // whatever is left from its last pass.
    const at = wrap(sweep.angle) / TAU;
    const edge = 0.0006;
    stops.push([wrap((at - sweep.dir * edge) * TAU) / TAU, 1]);
    stops.push([
      wrap((at + sweep.dir * edge) * TAU) / TAU,
      heat(sweep.since(sweep.angle + sweep.dir * 0.03)),
    ]);
    stops.sort((p, q) => p[0] - q[0]);
    for (const [position, warmthThere] of stops) {
      gradient.addColorStop(position, colour(peak * warmthThere));
    }
    gradient.addColorStop(1, colour(peak * stops[0][1]));
    return gradient;
  }

  const scene: Scene = {
    stillAt: 1.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      if (width < 768) {
        // A phone: the bust fills the top of the first screen, arms from
        // edge to edge, and the legs run on under the text.
        unit = (0.92 * width) / 8;
        cx = width / 2;
        top = 0.1 * screen;
      } else {
        // Wider: the whole figure, right of the text column and clear of
        // it. The column is 58% of the width, 780px at most, less its
        // padding; the dial's ticks stand a little outside the circle.
        const edge = Math.max(20, 0.02 * width);
        const column = Math.min(780, 0.58 * width) - (width >= 1440 ? 64 : 40);
        const room = width - edge - column - 18;
        const across = Math.min(room / (1 + 0.36 / RADIUS), 0.8 * height, 0.47 * width);
        unit = across / (2 * RADIUS);
        cx = width - edge - 0.36 * unit - across / 2;
        top = 0.5 * height - 3.45 * unit;
      }
      // Start the drawing on a whole device pixel, so its layers stay sharp.
      cx = Math.round((cx + BOX.l * unit) * dpr) / dpr - BOX.l * unit;
      top = Math.round((top + BOX.t * unit) * dpr) / dpr - BOX.t * unit;
      const key = `${unit.toFixed(3)}:${dpr}`;
      if (key !== built) {
        built = key;
        build();
      }
    },
    step(dt) {
      time += dt;
      if (pointer) {
        const ease = near.reach < 0.02 ? 1 : Math.min(1, dt * 10);
        near.x += (pointer.x - near.x) * ease;
        near.y += (pointer.y - near.y) * ease;
      }
      near.reach += ((pointer ? 1 : 0) - near.reach) * Math.min(1, dt * 4);
    },
    pointer(x, y) {
      const left = cx + BOX.l * unit;
      const upper = top + BOX.t * unit;
      const inside = x > left && x < cx + BOX.r * unit && y > upper && y < top + BOX.b * unit;
      pointer = inside ? { x, y } : null;
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = options.ground;
      ctx.fillRect(0, 0, width, height);
      if (!base || !warm || !scratch) return;

      const left = cx + BOX.l * unit;
      const upper = top + BOX.t * unit;
      const w = base.width / dpr;
      const h = base.height / dpr;
      const ny = top + NAVEL[1] * unit;
      const reach = RADIUS * unit;
      const sweep = sweepAt(time, width < 768);
      const hand = sweep.angle;
      const at = (x: number, y: number): [number, number] => [cx + x * unit, top + y * unit];

      // The print is a little lighter where the drawing is.
      const halo = ctx.createRadialGradient(cx, ny, 0, cx, ny, reach * 1.5);
      halo.addColorStop(0, ink(0.1));
      halo.addColorStop(0.6, ink(0.035));
      halo.addColorStop(1, ink(0));
      ctx.fillStyle = halo;
      ctx.fillRect(cx - reach * 1.5, ny - reach * 1.5, reach * 3, reach * 3);

      // The hand's wake, as light on the paper inside the circle.
      const glow = wake(ctx, sweep, cx, ny, fire, 0.075);
      if (glow) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, ny, reach, 0, TAU);
        ctx.clip();
        ctx.fillStyle = glow;
        ctx.fillRect(cx - reach, ny - reach, reach * 2, reach * 2);
        ctx.restore();
      }

      ctx.drawImage(base, left, upper, w, h);

      // The warm copy, cut to the wake, and to a round patch under the pointer.
      const s = scratch.getContext('2d');
      if (s) {
        const cut = (mask: CanvasGradient) => {
          s.setTransform(1, 0, 0, 1, 0, 0);
          s.globalCompositeOperation = 'source-over';
          s.clearRect(0, 0, scratch!.width, scratch!.height);
          s.drawImage(warm!, 0, 0);
          s.globalCompositeOperation = 'destination-in';
          s.fillStyle = mask;
          s.fillRect(0, 0, scratch!.width, scratch!.height);
          ctx.drawImage(scratch!, left, upper, w, h);
        };
        const mask = wake(
          s,
          sweep,
          -BOX.l * unit * dpr,
          (NAVEL[1] - BOX.t) * unit * dpr,
          (a) => `rgb(0 0 0 / ${a})`,
          1
        );
        if (mask) cut(mask);
        if (near.reach > 0.01) {
          const mx = (near.x - left) * dpr;
          const my = (near.y - upper) * dpr;
          const patch = s.createRadialGradient(mx, my, 0, mx, my, 1.7 * unit * dpr);
          patch.addColorStop(0, `rgb(0 0 0 / ${near.reach})`);
          patch.addColorStop(0.55, `rgb(0 0 0 / ${near.reach * 0.85})`);
          patch.addColorStop(1, 'rgb(0 0 0 / 0)');
          cut(patch);
        }
      }

      // Each part glows as it is renewed, and sends out one ring as the hand crosses it.
      ctx.globalCompositeOperation = 'lighter';
      for (const part of PARTS) {
        const [x, y] = at(part.x, part.y);
        const age = sweep.since(Math.atan2(part.y - NAVEL[1], part.x - NAVEL[0]));
        const close =
          near.reach * (1 - ramp(Math.hypot(near.x - x, near.y - y), 0.5 * unit, 1.7 * unit));
        const lit = Math.max(heat(age), close);
        if (lit > 0.01) {
          const r = part.r * unit * 1.5;
          const bloom = ctx.createRadialGradient(x, y, 0, x, y, r);
          bloom.addColorStop(0, fire(0.42 * lit));
          bloom.addColorStop(0.45, fire(0.14 * lit));
          bloom.addColorStop(1, fire(0));
          ctx.fillStyle = bloom;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        if (age < 1.7) {
          const k = age / 1.7;
          ctx.strokeStyle = fire(0.75 * (1 - k) * (1 - k));
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, part.r * unit * (0.45 + 1.5 * k), 0, TAU);
          ctx.stroke();
        }
      }

      // The heart beats all the while: white when it is cold, warm when renewed.
      {
        const [x, y] = at(HEART[0] + 0.02, HEART[1]);
        const beat = (time % 1.2) / 1.2;
        const hot = heat(sweep.since(Math.atan2(HEART[1] - NAVEL[1], HEART[0] - NAVEL[0])));
        for (const delay of [0, 0.16]) {
          const k = beat - delay;
          if (k < 0 || k > 0.7) continue;
          const f = k / 0.7;
          ctx.strokeStyle = hot > 0.4 ? fire(0.5 * (1 - f)) : ink(0.3 * (1 - f));
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, unit * (0.2 + 0.42 * f), 0, TAU);
          ctx.stroke();
        }
      }

      // The hand itself: a line of light from the navel to the rim, and its bright end.
      const hx = cx + Math.cos(hand) * reach;
      const hy = ny + Math.sin(hand) * reach;
      const beam = ctx.createLinearGradient(cx, ny, hx, hy);
      beam.addColorStop(0, fire(0));
      beam.addColorStop(0.18, fire(0.3));
      beam.addColorStop(1, fire(1));
      ctx.strokeStyle = beam;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, ny);
      ctx.lineTo(
        cx + Math.cos(hand) * (reach + 0.36 * unit),
        ny + Math.sin(hand) * (reach + 0.36 * unit)
      );
      ctx.stroke();
      const tip = ctx.createRadialGradient(hx, hy, 0, hx, hy, 0.6 * unit);
      tip.addColorStop(0, fire(0.9));
      tip.addColorStop(0.25, fire(0.35));
      tip.addColorStop(1, fire(0));
      ctx.fillStyle = tip;
      ctx.fillRect(hx - unit, hy - unit, unit * 2, unit * 2);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = ink(0.95);
      ctx.beginPath();
      ctx.arc(hx, hy, 2.6, 0, TAU);
      ctx.fill();
    },
  };

  return play(canvas, scene, options);
};
