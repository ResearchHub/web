import { figureBox } from './place';
import { clamp01, mulberry, play, ramp, type HeroLabel, type HeroStart, type Scene } from './scene';

/**
 * Option C, the glass leg: the body itself. A frosted-glass model of a
 * lower leg and foot stands on a stone plinth on a lab bench, lit from
 * inside, in front of a soft window. Inside it, faint bones and the calf
 * muscle, and one thing drawn bright: the Achilles tendon, a white band
 * from the calf to the heel bone, torn a little above the heel. A vial of
 * BPC-157 stands beside it on the bench, its peptide glowing (the accent,
 * and the only warm thing in the scene).
 *
 * The figure's play is the page's question. A warm light leaves the vial,
 * arcs over and sinks into the tear; the torn fibres reach across and knit,
 * amber while they grow, cooling to white (the benefit). Then what the call
 * asks about shows round the repair: the mended part thickens into a dull
 * scar, and a few small red vessels grow out of it (the risk). It holds,
 * eases back to the tear, and begins again.
 *
 * The visitor gives the dose: hovering (or tapping) the leg lights the tear
 * and sends the peptide at once; hovering the vial makes it glow and send
 * it. A repair runs its course, rests, and runs again while the cursor stays
 * and moves.
 *
 * Seeded and scripted, so it plays the same on every visit. `stillAt` is a
 * moment with the tear mended and the red vessels growing.
 */

type RGB = [number, number, number];
/**
 * A point on the leg in leg units: the leg is 1 tall from sole to knee; x
 * runs across it with the toes to the left, h up from the sole.
 */
type P = readonly [number, number];
type XY = [number, number];

/** The leg seen from its outer side: down the shin, along the sole, round the heel, up the calf. */
const OUTLINE: P[] = [
  [-0.105, 1.0],
  [-0.122, 0.955],
  [-0.112, 0.905],
  [-0.103, 0.86],
  [-0.094, 0.75],
  [-0.084, 0.6],
  [-0.074, 0.45],
  [-0.066, 0.32],
  [-0.062, 0.22],
  [-0.066, 0.17],
  [-0.088, 0.151],
  [-0.14, 0.133],
  [-0.21, 0.108],
  [-0.28, 0.084],
  [-0.33, 0.07],
  [-0.366, 0.06],
  [-0.389, 0.047],
  [-0.4, 0.029],
  [-0.396, 0.011],
  [-0.38, 0.002],
  [-0.3, 0.0],
  [-0.08, 0.003],
  [0.02, 0.0],
  [0.075, 0.006],
  [0.106, 0.03],
  [0.113, 0.062],
  [0.103, 0.1],
  [0.084, 0.14],
  [0.074, 0.19],
  [0.071, 0.25],
  [0.075, 0.31],
  [0.086, 0.38],
  [0.104, 0.45],
  [0.13, 0.53],
  [0.153, 0.62],
  [0.165, 0.71],
  [0.158, 0.79],
  [0.138, 0.86],
  [0.118, 0.92],
  [0.11, 1.0],
];

/** The shin bone, the ankle's talus, the heel bone and the rest of the foot. */
const TIBIA: P[] = [
  [-0.09, 0.95],
  [-0.082, 0.88],
  [-0.074, 0.75],
  [-0.066, 0.55],
  [-0.058, 0.35],
  [-0.054, 0.22],
  [-0.05, 0.16],
  [-0.038, 0.142],
  [-0.012, 0.14],
  [0.006, 0.152],
  [0.008, 0.19],
  [-0.006, 0.3],
  [-0.018, 0.5],
  [-0.022, 0.7],
  [-0.016, 0.84],
  [0.004, 0.885],
  [0.03, 0.905],
  [0.034, 0.94],
  [-0.02, 0.952],
];
const FIBULA: P[] = [
  [0.042, 0.9],
  [0.037, 0.75],
  [0.028, 0.5],
  [0.017, 0.28],
  [0.012, 0.135],
];
const TALUS: P[] = [
  [-0.048, 0.13],
  [-0.02, 0.15],
  [0.012, 0.142],
  [0.022, 0.115],
  [0.0, 0.092],
  [-0.04, 0.094],
  [-0.06, 0.11],
];
const HEEL_BONE: P[] = [
  [-0.035, 0.095],
  [0.02, 0.106],
  [0.064, 0.102],
  [0.09, 0.078],
  [0.093, 0.04],
  [0.072, 0.02],
  [0.02, 0.016],
  [-0.04, 0.03],
  [-0.068, 0.055],
  [-0.058, 0.082],
];
const FOOT_BONES: P[] = [
  [-0.055, 0.114],
  [-0.1, 0.112],
  [-0.165, 0.097],
  [-0.235, 0.078],
  [-0.3, 0.058],
  [-0.352, 0.044],
  [-0.38, 0.031],
  [-0.377, 0.016],
  [-0.35, 0.016],
  [-0.3, 0.022],
  [-0.235, 0.03],
  [-0.165, 0.036],
  [-0.09, 0.04],
  [-0.06, 0.06],
];
/** The calf muscle, which narrows into the tendon. */
const MUSCLE: P[] = [
  [0.055, 0.93],
  [0.098, 0.9],
  [0.13, 0.82],
  [0.146, 0.72],
  [0.141, 0.63],
  [0.122, 0.55],
  [0.097, 0.485],
  [0.076, 0.44],
  [0.058, 0.445],
  [0.04, 0.5],
  [0.028, 0.6],
  [0.026, 0.72],
  [0.032, 0.83],
];
/** The one curved highlight, down the front of the shin. */
const HIGHLIGHT: P[] = [
  [-0.09, 0.88],
  [-0.079, 0.74],
  [-0.069, 0.57],
  [-0.06, 0.42],
  [-0.054, 0.31],
];

/** The Achilles tendon from the calf to the heel bone: its middle (x, h) and half its width. */
const TENDON: readonly (readonly [number, number, number])[] = [
  [0.084, 0.52, 0.034],
  [0.066, 0.45, 0.026],
  [0.048, 0.38, 0.022],
  [0.037, 0.32, 0.022],
  [0.034, 0.26, 0.023],
  [0.035, 0.2, 0.023],
  [0.042, 0.145, 0.023],
  [0.056, 0.105, 0.023],
  [0.068, 0.076, 0.024],
];

/** Where the fine lines between the tendon's bundles run, across its width. */
const FIBRES = [-0.6, -0.2, 0.2, 0.6];
/** The torn stretch of the tendon, which the figure draws bundle by bundle, and the tear's middle. */
const ZONE_HI = 0.265;
const ZONE_LO = 0.152;
const TEAR_H = 0.207;

function catmull(a: number, b: number, c: number, d: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
  );
}

/** The tendon sampled finely, top to bottom, so any height has its middle and width. */
const TENDON_FINE: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  const n = TENDON.length;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = TENDON[Math.max(0, i - 1)];
    const p1 = TENDON[i];
    const p2 = TENDON[i + 1];
    const p3 = TENDON[Math.min(n - 1, i + 2)];
    for (let s = 0; s < 12; s += 1) {
      const t = s / 12;
      out.push([
        catmull(p0[0], p1[0], p2[0], p3[0], t),
        catmull(p0[1], p1[1], p2[1], p3[1], t),
        catmull(p0[2], p1[2], p2[2], p3[2], t),
      ]);
    }
  }
  out.push([TENDON[n - 1][0], TENDON[n - 1][1], TENDON[n - 1][2]]);
  return out;
})();

function tendonAt(h: number): { x: number; w: number } {
  const first = TENDON_FINE[0];
  const last = TENDON_FINE[TENDON_FINE.length - 1];
  if (h >= first[1]) return { x: first[0], w: first[2] };
  if (h <= last[1]) return { x: last[0], w: last[2] };
  for (let i = 0; i < TENDON_FINE.length - 1; i += 1) {
    const a = TENDON_FINE[i];
    const b = TENDON_FINE[i + 1];
    if (h <= a[1] && h >= b[1]) {
      const t = (a[1] - h) / (a[1] - b[1] || 1);
      return { x: a[0] + (b[0] - a[0]) * t, w: a[2] + (b[2] - a[2]) * t };
    }
  }
  return { x: last[0], w: last[2] };
}

/**
 * The torn fibres, in five bundles across the band: how ragged each one's
 * two ends are, where they meet when mended, and how far they bend apart.
 */
const BUNDLES = (() => {
  const rnd = mulberry(157);
  return Array.from({ length: 5 }, (_, i) => {
    const f = ((i + 0.5) / 5 - 0.5) * 2;
    return {
      f,
      top: 0.231 + rnd() * 0.022,
      bottom: 0.163 + rnd() * 0.02,
      meet: 0.2 + rnd() * 0.014,
      splayTop: f * 0.011 + (rnd() - 0.5) * 0.008,
      splayBottom: f * 0.009 + (rnd() - 0.5) * 0.008,
      delay: rnd() * 0.3,
      shade: rnd(),
    };
  });
})();

/**
 * The new vessels the call worries about: where each leaves the scar
 * (its height, on the scar's front), which way it grows, how far, how much
 * it bends, and its one branch.
 */
const VESSELS = [
  { h: 0.226, dx: -1, dh: 0.45, len: 0.072, bend: 0.5, at: 0.55, turn: -0.8, branch: 0.4 },
  { h: 0.19, dx: -1, dh: -0.35, len: 0.06, bend: -0.5, at: 0.5, turn: 0.75, branch: 0.42 },
  { h: 0.25, dx: -0.4, dh: 1, len: 0.062, bend: -0.5, at: 0.6, turn: -0.7, branch: 0.38 },
];

/** The repair's script, in seconds of a 14-second cycle. */
const CYCLE = 14;
const LAUNCH = 1.0; // the peptide leaves the vial
const ARRIVE = 2.0; // it reaches the tear
const KNIT0 = 2.1;
const KNIT1 = 4.6;
const COOL0 = 4.3;
const COOL1 = 6.0;
const SCAR0 = 6.3;
const SCAR1 = 8.0;
const VES0 = 6.9;
const VES1 = 9.2;
const BACK0 = 11.0; // easing back to the tear
const REST = 12.8;
/** The play opens with the peptide already on its way. */
const START = 1.3;

const WHITE: RGB = [255, 255, 255];

function parse(colour: string, fallback: RGB): RGB {
  const c = colour.trim();
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((x) => x + x).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
  }
  const rgb = c.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return fallback;
}
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const rgba = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x));

/** A smooth closed (or open) curve through points already in pixels. */
function curve(points: XY[], closed: boolean): Path2D {
  const path = new Path2D();
  const n = points.length;
  const get = (i: number) =>
    closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
  path.moveTo(points[0][0], points[0][1]);
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i += 1) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    path.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
      p2[0],
      p2[1]
    );
  }
  if (closed) path.closePath();
  return path;
}

/** A closed path along one side of a list of points and back along the other. */
function ribbon(left: XY[], right: XY[]): Path2D {
  const path = new Path2D();
  path.moveTo(left[0][0], left[0][1]);
  for (const p of left) path.lineTo(p[0], p[1]);
  for (let i = right.length - 1; i >= 0; i -= 1) path.lineTo(right[i][0], right[i][1]);
  path.closePath();
  return path;
}

export const createHero: HeroStart = (canvas, options) => {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D canvas');
  const ctx: CanvasRenderingContext2D = context;

  /* The page's colours, and the few the figure mixes from them. */
  const ground = parse(options.ground, [233, 238, 241]);
  const ground2 = parse(options.ground2, [219, 227, 233]);
  const ink = parse(options.text, [19, 32, 43]);
  const accent = parse(options.accent, [173, 74, 7]);
  const steel = parse(options.ink2, [91, 127, 158]);
  const glow = parse(options.glow ?? '', mix(accent, [255, 190, 110], 0.6));
  const C = {
    wallLight: mix(ground, WHITE, 0.62),
    benchFar: mix(ground2, ink, 0.05),
    benchNear: mix(ground, WHITE, 0.38),
    benchFace: mix(ground2, ink, 0.12),
    shadow: mix(ground2, ink, 0.55),
    stone: mix(ink, steel, 0.12),
    stoneHi: mix(ink, steel, 0.55),
    steelHi: mix(steel, WHITE, 0.86),
    steelLight: mix(steel, WHITE, 0.6),
    steelMid: mix(steel, WHITE, 0.28),
    steelDark: mix(steel, ink, 0.42),
    steelEdge: mix(ink, steel, 0.25),
    glassIn: mix(WHITE, ground, 0.28),
    glassEdge: mix(steel, ground, 0.3),
    glassLine: mix(steel, ink, 0.25),
    deepInside: mix(steel, ground, 0.42),
    bone: mix(steel, WHITE, 0.55),
    boneEdge: mix(steel, ink, 0.1),
    muscle: mix(steel, WHITE, 0.6),
    tendon: WHITE,
    tendonEdge: mix(steel, ink, 0.35),
    fibre: mix(steel, WHITE, 0.55),
    scar: mix(ground2, steel, 0.24),
    // The one colour the page does not have: the red of a vessel, for the risk.
    risk: mix(accent, [176, 28, 58], 0.9),
    paper: mix(ground, WHITE, 0.86),
    glass: mix(ground, WHITE, 0.5),
    vialEdge: mix(steel, ink, 0.15),
    accent,
    glow,
    deep: mix(accent, ink, 0.35),
  };

  /* Layout, set by resize. The leg is U tall from sole to knee. */
  let width = 1;
  let height = 1;
  let dpr = 1;
  let U = 400;
  let ax = 0; // under the ankle
  let sy = 0; // the sole, on the plinth
  let by = 0; // the bench line
  let vw = 60; // the vial's width
  let vx = 0; // the vial's middle
  let leg = new Path2D();
  let overRect = { x: 0, y: 0, w: 1, h: 1 };

  const X = (x: number) => ax + x * U;
  const Y = (h: number) => sy - h * U;
  const px = (list: readonly P[]): XY[] => list.map(([x, h]) => [X(x), Y(h)]);

  /* State. */
  let time = 0;
  /** Where the repair is in its cycle. */
  let c = START;
  /** Hurrying back to the tear so a visitor's dose can start. */
  let rushing = false;
  let hover: 'leg' | 'vial' | null = null;
  let lastMove = -10;
  let legLit = 0;
  let vialLit = 0;

  const resting = () => c >= REST || c < LAUNCH;
  /** The visitor gives a dose: now if the leg is torn, or once it has eased back. */
  const dose = () => {
    if (rushing) return;
    if (resting()) c = LAUNCH;
    else if (c >= VES1) {
      c = Math.max(c, BACK0);
      rushing = true;
    }
  };

  const vialBox = () => {
    const w = vw;
    const h = 2.2 * vw;
    const bottom = by - 0.018 * U;
    return { x: vx - w / 2, y: bottom - h, w, h, bottom };
  };

  const tear = (): XY => [X(tendonAt(TEAR_H).x), Y(TEAR_H)];

  const labels = (): HeroLabel[] => {
    const v = vialBox();
    return [
      {
        id: 'vial',
        text: 'BPC-157',
        printed: true,
        x: vx,
        y: v.bottom - 0.245 * v.h,
        size: Math.max(8.5, Math.min(12.5, 0.18 * vw)),
      },
    ];
  };

  const onLeg = (x: number, y: number) => {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const inside = ctx.isPointInPath(leg, x * dpr, y * dpr);
    ctx.restore();
    if (inside) return true;
    // The tear's surroundings count too, so it is easy to find with a finger.
    const [tx, ty] = tear();
    return Math.hypot(x - tx, y - ty) < 0.13 * U;
  };

  const scene: Scene = {
    stillAt: 8.6 - START,
    resize(w, h, ratio, screen) {
      width = w;
      height = h;
      dpr = ratio;
      const box = figureBox(width, height, screen);
      if (width < 768) {
        // A phone's band is wide and low: the leg stands larger, its knee
        // running up out of the band, so the tear and the foot fill it.
        U = Math.min((box.r - box.l) / 0.92, (box.b - box.t) / 0.7);
        by = box.b;
      } else {
        U = Math.min((box.r - box.l) / 0.92, (box.b - box.t) / 1.14, 640);
        by = (box.t + box.b) / 2 + 0.55 * U;
      }
      sy = by - 0.056 * U;
      vw = Math.max(46, Math.min(76, 0.11 * U));
      // Across: from the toes to the vial's far side, centred in the box.
      const toes = -0.42 * U;
      const gap = 0.36 * U;
      ax = (box.l + box.r) / 2 - (toes + gap + vw / 2) / 2;
      vx = ax + gap;
      leg = curve(px(OUTLINE), true);
      const x0 = Math.max(0, Math.floor((X(-0.45) - 2) * dpr));
      const y0 = Math.max(0, Math.floor((Y(1.08) - 2) * dpr));
      const x1 = Math.min(Math.round(width * dpr), Math.ceil((X(0.2) + 2) * dpr));
      const y1 = Math.min(Math.round(height * dpr), Math.ceil((Y(-0.02) + 2) * dpr));
      overRect = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
      buildStatic();
      buildTendon();
      options.onLabels?.(labels());
    },
    step(dt) {
      time += dt;
      legLit += ((hover === 'leg' ? 1 : 0) - legLit) * Math.min(1, dt * 8);
      vialLit += ((hover === 'vial' ? 1 : 0) - vialLit) * Math.min(1, dt * 6);
      // While the cursor stays and moves, a finished repair runs again.
      if (hover && time - lastMove < 1.2 && resting() && !rushing) c = LAUNCH;
      c += dt * (rushing ? 5 : 1);
      if (rushing && c >= REST) {
        rushing = false;
        c = LAUNCH;
      }
      if (c >= CYCLE) c -= CYCLE;
    },
    pointer(x, y) {
      lastMove = time;
      const v = vialBox();
      let over: typeof hover = null;
      if (
        x > v.x - 0.3 * v.w &&
        x < v.x + 1.3 * v.w &&
        y > v.y - 0.25 * v.h &&
        y < v.bottom + 0.06 * v.h
      ) {
        over = 'vial';
      } else if (onLeg(x, y)) {
        over = 'leg';
      }
      if (over && over !== hover) dose();
      hover = over;
      canvas.style.cursor = over ? 'pointer' : '';
    },
    pointerOut() {
      hover = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (room) ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawInside();
      if (over) {
        const r = overRect;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(over, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      drawVial();
      drawOrb();
    },
  };

  /* ---------------------------------------------------------------------
     The still parts, drawn once for each size: the room and the bench, the
     plinth, and the glass leg in two layers, what is inside it (under) and
     its frosted skin (over), so the moving parts sit between the two. */
  let room: HTMLCanvasElement | null = null;
  let over: HTMLCanvasElement | null = null;

  function buildStatic() {
    room = room ?? document.createElement('canvas');
    over = over ?? document.createElement('canvas');
    for (const layer of [room, over]) {
      layer.width = Math.max(1, Math.round(width * dpr));
      layer.height = Math.max(1, Math.round(height * dpr));
    }
    const g = room.getContext('2d');
    const o = over.getContext('2d');
    if (!g || !o) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    o.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRoom(g);
    drawPlinth(g);
    drawLegInside(g);
    drawLegSkin(o);
  }

  function softEllipse(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    colour: RGB,
    alpha: number
  ) {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, rgba(colour, alpha));
    grad.addColorStop(0.55, rgba(colour, alpha * 0.45));
    grad.addColorStop(1, rgba(colour, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /** Daylight through a tall window behind the leg, and the bench it stands on. */
  function drawRoom(g: CanvasRenderingContext2D) {
    g.fillStyle = rgba(ground);
    g.fillRect(0, 0, width, height);

    const wx0 = X(-0.5);
    const wx1 = X(0.4);
    const wy0 = Y(1.26);
    const wy1 = Y(0.42);
    const soft = Math.max(1, 0.01 * U);
    g.save();
    g.filter = `blur(${soft * 2.2}px)`;
    const recess = g.createLinearGradient(wx0, 0, wx1, 0);
    recess.addColorStop(0, rgba(mix(ground2, ink, 0.1)));
    recess.addColorStop(1, rgba(mix(ground2, ink, 0.04)));
    g.fillStyle = recess;
    g.fillRect(wx0 - 0.035 * U, wy0 - 0.035 * U, wx1 - wx0 + 0.07 * U, wy1 - wy0 + 0.05 * U);
    g.restore();
    g.save();
    g.filter = `blur(${soft}px)`;
    const day = g.createLinearGradient(0, wy0, 0, wy1);
    day.addColorStop(0, rgba(mix(WHITE, steel, 0.1)));
    day.addColorStop(0.55, rgba(WHITE));
    day.addColorStop(1, rgba(mix(WHITE, ground, 0.35)));
    g.fillStyle = day;
    g.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
    // Two glazing bars, either side of the leg.
    g.fillStyle = rgba(mix(ground, ground2, 0.5));
    const bar = 0.02 * U;
    g.fillRect(X(-0.27) - bar / 2, wy0, bar, wy1 - wy0);
    g.fillRect(X(0.25) - bar / 2, wy0, bar, wy1 - wy0);
    g.restore();
    const spill = g.createRadialGradient(X(-0.05), Y(0.8), 0.2 * U, X(-0.05), Y(0.8), 1.1 * U);
    spill.addColorStop(0, rgba(C.wallLight, 0.6));
    spill.addColorStop(1, rgba(C.wallLight, 0));
    g.fillStyle = spill;
    g.fillRect(0, 0, width, by);
    const meet = g.createLinearGradient(0, by - 0.18 * U, 0, by - 0.06 * U);
    meet.addColorStop(0, rgba(C.benchFar, 0));
    meet.addColorStop(1, rgba(C.benchFar, 0.55));
    g.fillStyle = meet;
    g.fillRect(0, by - 0.18 * U, width, 0.12 * U);

    // The bench's top, seen from a little above, then its front edge.
    const top0 = by - 0.06 * U;
    const top1 = by + 0.05 * U;
    const top = g.createLinearGradient(0, top0, 0, top1);
    top.addColorStop(0, rgba(C.benchFar));
    top.addColorStop(1, rgba(C.benchNear));
    g.fillStyle = top;
    g.fillRect(0, top0, width, top1 - top0);
    const pool = g.createRadialGradient(X(0), by, 0, X(0), by, 0.7 * U);
    pool.addColorStop(0, rgba(WHITE, 0.45));
    pool.addColorStop(1, rgba(WHITE, 0));
    g.save();
    g.beginPath();
    g.rect(0, top0, width, top1 - top0);
    g.clip();
    g.translate(0, by);
    g.scale(1, 0.18);
    g.translate(0, -by);
    g.fillStyle = pool;
    g.fillRect(X(0) - 0.8 * U, by - 0.8 * U, 1.6 * U, 1.6 * U);
    g.restore();
    g.fillStyle = rgba(WHITE, 0.75);
    g.fillRect(0, top1, width, Math.max(1, 0.004 * U));
    const face = g.createLinearGradient(0, top1, 0, top1 + 0.12 * U);
    face.addColorStop(0, rgba(C.benchFace));
    face.addColorStop(1, rgba(ground));
    g.fillStyle = face;
    g.fillRect(0, top1 + 0.004 * U, width, height - top1);
  }

  /** A low stone plinth for the foot, seen from a little above. */
  function drawPlinth(g: CanvasRenderingContext2D) {
    const x = X(-0.47);
    const w = 0.66 * U;
    const h = 0.045 * U;
    const depth = 0.022 * U;
    const y = by - h;
    softEllipse(g, x + w / 2 + 0.03 * U, by + 0.004 * U, 0.48 * U, 0.04 * U, C.shadow, 0.42);
    const front = g.createLinearGradient(x, 0, x + w, 0);
    front.addColorStop(0, rgba(mix(C.stone, C.stoneHi, 0.55)));
    front.addColorStop(0.22, rgba(mix(C.stone, C.stoneHi, 0.85)));
    front.addColorStop(0.6, rgba(mix(C.stone, C.stoneHi, 0.35)));
    front.addColorStop(1, rgba(C.stone));
    g.fillStyle = front;
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(h * 0.3, 0.01 * U));
    g.fill();
    const top = g.createLinearGradient(0, y - depth, 0, y);
    top.addColorStop(0, rgba(mix(C.stoneHi, WHITE, 0.2)));
    top.addColorStop(1, rgba(mix(C.stone, C.stoneHi, 0.75)));
    g.fillStyle = top;
    g.beginPath();
    g.moveTo(x + depth * 0.9, y - depth);
    g.lineTo(x + w - depth * 0.9, y - depth);
    g.lineTo(x + w, y);
    g.lineTo(x, y);
    g.closePath();
    g.fill();
    g.strokeStyle = rgba(WHITE, 0.35);
    g.lineWidth = Math.max(0.75, 0.0025 * U);
    g.beginPath();
    g.moveTo(x + 0.004 * U, y + 0.5);
    g.lineTo(x + w - 0.004 * U, y + 0.5);
    g.stroke();
    // The foot's shadow on the plinth's top.
    softEllipse(g, X(-0.14), sy + 0.004 * U, 0.27 * U, 0.011 * U, C.shadow, 0.45);
  }

  /** The tendon's two edges between two heights, in pixels. */
  function tendonSides(hTop: number, hBottom: number, extra = 0): [XY[], XY[]] {
    const steps = Math.max(2, Math.ceil(Math.abs(hTop - hBottom) / 0.004));
    const left: XY[] = [];
    const right: XY[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const h = hTop - ((hTop - hBottom) * i) / steps;
      const t = tendonAt(h);
      left.push([X(t.x - t.w - extra), Y(h)]);
      right.push([X(t.x + t.w + extra), Y(h)]);
    }
    return [left, right];
  }

  /** The tendon above and below its torn stretch, built for each size and drawn every frame, so the peptide's light sits behind it. */
  let tendonStill: { fill: Path2D; edges: Path2D; fibres: Path2D }[] = [];
  let tendonFade: { fill: CanvasGradient; edge: CanvasGradient; fibre: CanvasGradient } | null =
    null;

  function buildTendon() {
    tendonStill = [
      [0.53, ZONE_HI],
      [ZONE_LO, 0.07],
    ].map(([hTop, hBottom]) => {
      const [left, right] = tendonSides(hTop, hBottom);
      const edges = new Path2D();
      for (const side of [left, right]) {
        side.forEach((p, i) => (i ? edges.lineTo(p[0], p[1]) : edges.moveTo(p[0], p[1])));
      }
      const fibres = new Path2D();
      const steps = left.length - 1;
      for (const f of FIBRES) {
        for (let i = 0; i <= steps; i += 1) {
          const h = hTop - ((hTop - hBottom) * i) / steps;
          const t = tendonAt(h);
          if (i) fibres.lineTo(X(t.x + f * t.w), Y(h));
          else fibres.moveTo(X(t.x + f * t.w), Y(h));
        }
      }
      return { fill: ribbon(left, right), edges, fibres };
    });
    // Its top fades into the muscle.
    const fade = (colour: RGB, alpha: number) => {
      const grad = ctx.createLinearGradient(0, Y(0.53), 0, Y(0.42));
      grad.addColorStop(0, rgba(colour, 0));
      grad.addColorStop(1, rgba(colour, alpha));
      return grad;
    };
    tendonFade = {
      fill: fade(C.tendon, 1),
      edge: fade(C.tendonEdge, 0.75),
      fibre: fade(C.fibre, 0.7),
    };
  }

  const edgeWidth = () => Math.max(1, 0.0032 * U);
  const fibreWidth = () => Math.max(0.6, 0.0016 * U);

  function drawTendonStill() {
    if (!tendonFade) return;
    for (const part of tendonStill) {
      ctx.fillStyle = tendonFade.fill;
      ctx.fill(part.fill);
      ctx.strokeStyle = tendonFade.edge;
      ctx.lineWidth = edgeWidth();
      ctx.stroke(part.edges);
      ctx.strokeStyle = tendonFade.fibre;
      ctx.lineWidth = fibreWidth();
      ctx.stroke(part.fibres);
    }
  }

  /** What is inside the glass: its pale lit interior, the bones, and the calf muscle. */
  function drawLegInside(g: CanvasRenderingContext2D) {
    g.save();
    g.fillStyle = rgba(C.glassIn, 0.9);
    g.fill(leg);
    g.clip(leg);
    const light = g.createRadialGradient(X(-0.03), Y(0.6), 0, X(-0.03), Y(0.6), 0.55 * U);
    light.addColorStop(0, rgba(WHITE, 0.55));
    light.addColorStop(1, rgba(WHITE, 0));
    g.fillStyle = light;
    g.fillRect(X(-0.5), Y(1.1), 0.7 * U, 1.12 * U);

    // Bones, faint: the glass is a model, and these say what of.
    const bone = (shape: Path2D, alpha: number) => {
      g.fillStyle = rgba(C.bone, alpha);
      g.fill(shape);
      g.strokeStyle = rgba(C.boneEdge, alpha * 0.55);
      g.lineWidth = Math.max(0.7, 0.0022 * U);
      g.stroke(shape);
    };
    bone(curve(px(FOOT_BONES), true), 0.28);
    bone(curve(px(TALUS), true), 0.32);
    bone(curve(px(TIBIA), true), 0.3);
    g.strokeStyle = rgba(C.bone, 0.34);
    g.lineWidth = 0.016 * U;
    g.lineCap = 'round';
    g.stroke(curve(px(FIBULA), false));
    g.beginPath();
    g.arc(X(0.012), Y(0.122), 0.014 * U, 0, Math.PI * 2);
    g.fillStyle = rgba(C.bone, 0.34);
    g.fill();
    bone(curve(px(HEEL_BONE), true), 0.42);
    // Where the long bones of the foot meet the toes, and the middle of the foot.
    g.strokeStyle = rgba(C.boneEdge, 0.14);
    g.lineWidth = Math.max(0.7, 0.002 * U);
    for (const [x, h0, h1] of [
      [-0.3, 0.024, 0.055],
      [-0.165, 0.037, 0.094],
    ]) {
      g.beginPath();
      g.moveTo(X(x), Y(h0));
      g.lineTo(X(x + 0.006), Y(h1));
      g.stroke();
    }

    // The calf muscle, and its fibres gathering into the tendon.
    const muscle = curve(px(MUSCLE), true);
    g.fillStyle = rgba(C.muscle, 0.5);
    g.fill(muscle);
    g.strokeStyle = rgba(C.fibre, 0.35);
    g.lineWidth = Math.max(0.7, 0.0022 * U);
    g.stroke(muscle);
    g.save();
    g.clip(muscle);
    g.strokeStyle = rgba(C.fibre, 0.3);
    g.lineWidth = Math.max(0.6, 0.0016 * U);
    for (const [x, h] of [
      [0.06, 0.92],
      [0.1, 0.88],
      [0.128, 0.8],
      [0.14, 0.7],
      [0.04, 0.84],
      [0.034, 0.72],
    ]) {
      g.beginPath();
      g.moveTo(X(x), Y(h));
      g.quadraticCurveTo(X((x + 0.07) / 2 + 0.02), Y((h + 0.45) / 2), X(0.066), Y(0.44));
      g.stroke();
    }
    g.restore();

    // The space behind the ankle, a little deeper, so the white tendon stands out.
    softEllipse(g, X(0.035), Y(0.27), 0.085 * U, 0.24 * U, C.deepInside, 0.55);
    softEllipse(g, X(0.03), Y(TEAR_H), 0.06 * U, 0.08 * U, C.deepInside, 0.35);

    g.restore();
  }

  /** The glass's frosted skin: a haze over what is inside, darker toward its edges, a bright rim, one highlight, and the steel cap at the knee. */
  function drawLegSkin(o: CanvasRenderingContext2D) {
    o.save();
    o.clip(leg);
    o.fillStyle = rgba(WHITE, 0.1);
    o.fill(leg);
    // Toward its edges the glass is thicker to the eye: shade it in soft steps.
    o.lineJoin = 'round';
    for (let i = 0; i < 7; i += 1) {
      o.strokeStyle = rgba(C.glassEdge, 0.07);
      o.lineWidth = (0.12 - i * 0.016) * U;
      o.stroke(leg);
    }
    o.strokeStyle = rgba(WHITE, 0.85);
    o.lineWidth = Math.max(1.6, 0.009 * U);
    o.stroke(leg);
    o.restore();
    o.strokeStyle = rgba(C.glassLine, 0.5);
    o.lineWidth = Math.max(0.9, 0.0032 * U);
    o.stroke(leg);

    // One long curved highlight down the shin.
    const streak = curve(px(HIGHLIGHT), false);
    const along = o.createLinearGradient(0, Y(0.9), 0, Y(0.3));
    along.addColorStop(0, rgba(WHITE, 0));
    along.addColorStop(0.3, rgba(WHITE, 0.85));
    along.addColorStop(0.7, rgba(WHITE, 0.7));
    along.addColorStop(1, rgba(WHITE, 0));
    o.strokeStyle = along;
    o.lineCap = 'round';
    o.lineWidth = Math.max(2, 0.012 * U);
    o.stroke(streak);

    // The steel cap over the cut at the knee.
    const l = X(-0.118);
    const r = X(0.122);
    const y0 = Y(1.04);
    const y1 = Y(0.985);
    const ry = 0.022 * U;
    const metal = o.createLinearGradient(l, 0, r, 0);
    metal.addColorStop(0, rgba(C.steelMid));
    metal.addColorStop(0.22, rgba(C.steelHi));
    metal.addColorStop(0.55, rgba(C.steelLight));
    metal.addColorStop(1, rgba(C.steelDark));
    o.fillStyle = metal;
    o.beginPath();
    o.moveTo(l, y0);
    o.lineTo(l, y1);
    o.ellipse((l + r) / 2, y1, (r - l) / 2, ry, 0, Math.PI, 0, true);
    o.lineTo(r, y0);
    o.closePath();
    o.fill();
    o.beginPath();
    o.ellipse((l + r) / 2, y0, (r - l) / 2, ry, 0, 0, Math.PI * 2);
    const face = o.createLinearGradient(0, y0 - ry, 0, y0 + ry);
    face.addColorStop(0, rgba(C.steelLight));
    face.addColorStop(1, rgba(C.steelHi));
    o.fillStyle = face;
    o.fill();
    o.strokeStyle = rgba(C.steelEdge, 0.45);
    o.lineWidth = Math.max(0.75, 0.0025 * U);
    o.stroke();
  }

  /* ---------------------------------------------------------------------
     The moving parts. */

  /** The repair, at this moment of its cycle. */
  function state() {
    return {
      /** The peptide at work: the tear warms while the fibres grow, then cools. */
      heat: (1 - ramp(c, COOL0, COOL1)) * ramp(c, ARRIVE - 0.2, ARRIVE + 0.4),
      warm: ramp(c, ARRIVE - 0.15, ARRIVE + 0.45) * (1 - ramp(c, 5.0, 7.0)),
      knit: c >= BACK0 + 1.5 ? 0 : ramp(c, KNIT0, KNIT1),
      /** Easing back: the mended stretch gives way to the torn one. */
      mended: 1 - ramp(c, BACK0 + 0.3, BACK0 + 1.5),
      scar: ramp(c, SCAR0, SCAR1) * (1 - ramp(c, BACK0 + 0.2, BACK0 + 1.2)),
      vessels: ramp(c, VES0, VES1),
      vesselsFade: 1 - ramp(c, BACK0, BACK0 + 0.9),
    };
  }

  type Paint = { fill: CanvasGradient; edge: CanvasGradient; fibre: CanvasGradient };

  /** The torn stretch's colours: the tendon's own, warmed toward the tear while the peptide works. */
  function zonePaint(heat: number): Paint {
    const hot = mix(C.glow, WHITE, 0.15);
    const top = ZONE_HI + 0.01;
    const span = ZONE_HI - ZONE_LO + 0.02;
    const at = (h: number) => clamp01((top - h) / span);
    const make = (base: RGB, warm: RGB, alpha: number) => {
      const grad = ctx.createLinearGradient(0, Y(top), 0, Y(top - span));
      grad.addColorStop(0, rgba(base, alpha));
      grad.addColorStop(at(TEAR_H + 0.042), rgba(mix(base, warm, heat * 0.5), alpha));
      grad.addColorStop(at(TEAR_H), rgba(mix(base, warm, heat), alpha));
      grad.addColorStop(at(TEAR_H - 0.042), rgba(mix(base, warm, heat * 0.5), alpha));
      grad.addColorStop(1, rgba(base, alpha));
      return grad;
    };
    return {
      fill: make(C.tendon, hot, 1),
      edge: make(C.tendonEdge, mix(C.glow, C.tendonEdge, 0.35), 0.75),
      fibre: make(C.fibre, C.glow, 0.7),
    };
  }

  /**
   * One end of a torn bundle, from the edge of the torn stretch to its free
   * tip: narrower, rounded and bent outward near the tip while torn,
   * straight and full once knit.
   */
  function drawBundle(
    b: (typeof BUNDLES)[number],
    index: number,
    k: number,
    upper: boolean,
    paint: Paint
  ) {
    const edge = upper ? ZONE_HI + 0.003 : ZONE_LO - 0.003;
    const rest = upper ? b.top : b.bottom;
    const tip = rest + (b.meet - rest) * k;
    const splay = (upper ? b.splayTop : b.splayBottom) * (1 - k);
    const n = 10;
    const left: XY[] = [];
    const right: XY[] = [];
    for (let i = 0; i <= n; i += 1) {
      const d = i / n;
      const h = edge + (tip - edge) * d;
      const t = tendonAt(h);
      const half = t.w * 0.21 * (1 - 0.45 * (1 - k) * d ** 3);
      const mid = t.x + b.f * t.w + splay * d * d;
      left.push([X(mid - half), Y(h)]);
      right.push([X(mid + half), Y(h)]);
    }
    // The free tip is rounded while torn, and flat once it meets its other half.
    const l = left[n];
    const r = right[n];
    const bulge = (r[0] - l[0]) * 0.7 * (1 - k) * (upper ? 1 : -1);
    const outline = new Path2D();
    outline.moveTo(left[0][0], left[0][1]);
    for (const p of left) outline.lineTo(p[0], p[1]);
    outline.quadraticCurveTo((l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + bulge, r[0], r[1]);
    for (let i = n - 1; i >= 0; i -= 1) outline.lineTo(right[i][0], right[i][1]);
    const shape = new Path2D(outline);
    shape.closePath();
    ctx.fillStyle = paint.fill;
    ctx.fill(shape);
    // Inner sides are fine fibre lines; the band's two outer sides keep its edge.
    ctx.strokeStyle = paint.fibre;
    ctx.lineWidth = fibreWidth();
    ctx.stroke(outline);
    if (index === 0 || index === BUNDLES.length - 1) {
      const side = index === 0 ? left : right;
      ctx.strokeStyle = paint.edge;
      ctx.lineWidth = edgeWidth();
      ctx.beginPath();
      side.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }
  }

  /** The torn stretch at one stage of knitting, and once knit, drawn whole so no seam shows. */
  function drawZone(knit: number, paint: Paint) {
    BUNDLES.forEach((b, i) => {
      const k = ramp(knit, b.delay, b.delay + 0.68);
      drawBundle(b, i, k, true, paint);
      drawBundle(b, i, k, false, paint);
    });
    const whole = ramp(knit, 0.88, 1);
    if (whole < 0.01) return;
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * whole;
    const top = ZONE_HI + 0.004;
    const bottom = ZONE_LO - 0.004;
    const [left, right] = tendonSides(top, bottom);
    ctx.fillStyle = paint.fill;
    ctx.fill(ribbon(left, right));
    ctx.strokeStyle = paint.edge;
    ctx.lineWidth = edgeWidth();
    for (const side of [left, right]) {
      ctx.beginPath();
      side.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }
    ctx.strokeStyle = paint.fibre;
    ctx.lineWidth = fibreWidth();
    ctx.beginPath();
    for (const f of FIBRES) {
      for (let i = 0; i <= 12; i += 1) {
        const h = top - ((top - bottom) * i) / 12;
        const t = tendonAt(h);
        if (i) ctx.lineTo(X(t.x + f * t.w), Y(h));
        else ctx.moveTo(X(t.x + f * t.w), Y(h));
      }
    }
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }

  function drawInside() {
    const s = state();
    const [tx, ty] = tear();
    ctx.save();
    ctx.clip(leg);

    // The cursor's light on the tear, and the peptide's warmth once it
    // arrives, both behind the tendon.
    if (legLit > 0.01) softEllipse(ctx, tx, ty, 0.13 * U, 0.17 * U, WHITE, 0.9 * legLit);
    if (s.warm > 0.01) {
      softEllipse(ctx, tx - 0.01 * U, ty, 0.22 * U, 0.26 * U, C.glow, 0.45 * s.warm);
      softEllipse(ctx, tx, ty, 0.075 * U, 0.1 * U, mix(C.glow, WHITE, 0.35), 0.6 * s.warm);
    }

    drawTendonStill();

    // The torn stretch: the two ragged ends reach across and knit, warm
    // while the peptide works, white once they have set. Easing back, the
    // mended stretch gives way to the torn one.
    const paint = zonePaint(s.heat);
    if (s.mended < 1 && s.knit > 0) {
      ctx.globalAlpha = 1 - s.mended;
      drawZone(0, paint);
      ctx.globalAlpha = s.mended;
      drawZone(s.knit, paint);
      ctx.globalAlpha = 1;
    } else {
      drawZone(s.knit, paint);
    }

    // The scar: the mended stretch thickens, more toward the front, and dulls.
    if (s.scar > 0.01) {
      const lo = 0.16;
      const hi = 0.258;
      const front: XY[] = [];
      const back: XY[] = [];
      for (let i = 0; i <= 18; i += 1) {
        const h = hi - ((hi - lo) * i) / 18;
        const e = Math.sin((Math.PI * (h - lo)) / (hi - lo)) ** 0.8;
        const t = tendonAt(h);
        front.push([X(t.x - t.w - 0.017 * e * s.scar), Y(h)]);
        back.push([X(t.x + t.w + 0.006 * e * s.scar), Y(h)]);
      }
      const lump = ribbon(front, back);
      // Fill it greyer toward its middle, fading out where it meets the tendon.
      const dull = ctx.createLinearGradient(0, Y(hi), 0, Y(lo));
      dull.addColorStop(0, rgba(C.scar, 0));
      dull.addColorStop(0.3, rgba(C.scar, 0.75 * s.scar));
      dull.addColorStop(0.7, rgba(C.scar, 0.75 * s.scar));
      dull.addColorStop(1, rgba(C.scar, 0));
      ctx.fillStyle = dull;
      ctx.fill(lump);
      ctx.strokeStyle = rgba(C.tendonEdge, 0.75 * s.scar);
      ctx.lineWidth = edgeWidth();
      for (const side of [front, back]) {
        ctx.beginPath();
        side.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      }
    }

    // New vessels, small and red, growing out of the scar into the leg.
    if (s.vessels > 0.001 && s.vesselsFade > 0.001) {
      VESSELS.forEach((v, j) => {
        const p = ramp(s.vessels, j * 0.2, j * 0.2 + 0.6);
        if (p <= 0) return;
        const t = tendonAt(v.h);
        const e = Math.sin((Math.PI * (v.h - 0.16)) / 0.098) ** 0.8;
        const root: XY = [t.x - t.w - 0.014 * e + 0.003, v.h];
        drawVessel(root, v, p, s.vesselsFade);
      });
    }
    ctx.restore();
  }

  /** One vessel: a curved line that grows from its root, thinning, with one branch. */
  function drawVessel(root: XY, v: (typeof VESSELS)[number], p: number, alpha: number) {
    const len = Math.hypot(v.dx, v.dh);
    const dir: XY = [v.dx / len, v.dh / len];
    const normal: XY = [-dir[1], dir[0]];
    const end: XY = [root[0] + dir[0] * v.len, root[1] + dir[1] * v.len];
    const mid: XY = [
      (root[0] + end[0]) / 2 + normal[0] * v.bend * v.len * 0.5,
      (root[1] + end[1]) / 2 + normal[1] * v.bend * v.len * 0.5,
    ];
    const at = (t: number): XY => {
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const d = t * t;
      return [a * root[0] + b * mid[0] + d * end[0], a * root[1] + b * mid[1] + d * end[1]];
    };
    const thick = Math.max(1.5, 0.0046 * U);
    const thin = Math.max(0.8, 0.0015 * U);
    ctx.lineCap = 'round';
    const pieces = 10;
    const reach = easeInOut(clamp01(p / 0.8));
    const trace = () => {
      ctx.beginPath();
      for (let i = 0; i <= pieces; i += 1) {
        const a = at((i / pieces) * reach);
        if (i) ctx.lineTo(X(a[0]), Y(a[1]));
        else ctx.moveTo(X(a[0]), Y(a[1]));
      }
    };
    ctx.strokeStyle = rgba(C.risk, 0.1 * alpha);
    ctx.lineWidth = thick * 3;
    trace();
    ctx.stroke();
    ctx.strokeStyle = rgba(C.risk, 0.85 * alpha);
    for (let i = 0; i < pieces; i += 1) {
      const a = at((i / pieces) * reach);
      const b = at(((i + 1) / pieces) * reach);
      ctx.lineWidth = thick + (thin - thick) * (i / pieces);
      ctx.beginPath();
      ctx.moveTo(X(a[0]), Y(a[1]));
      ctx.lineTo(X(b[0]), Y(b[1]));
      ctx.stroke();
    }
    // Its branch, once the vessel has grown past it.
    const bp = ramp(p, 0.55, 1);
    if (bp > 0) {
      const base = at(v.at);
      const next = at(v.at + 0.02);
      const ang = Math.atan2(next[1] - base[1], next[0] - base[0]) + v.turn;
      const bl = v.branch * v.len * bp;
      const tip: XY = [base[0] + Math.cos(ang) * bl, base[1] + Math.sin(ang) * bl];
      const bend: XY = [
        (base[0] + tip[0]) / 2 + Math.cos(ang + Math.PI / 2) * bl * 0.18,
        (base[1] + tip[1]) / 2 + Math.sin(ang + Math.PI / 2) * bl * 0.18,
      ];
      ctx.lineWidth = (thick + thin) / 2.2;
      ctx.beginPath();
      ctx.moveTo(X(base[0]), Y(base[1]));
      ctx.quadraticCurveTo(X(bend[0]), Y(bend[1]), X(tip[0]), Y(tip[1]));
      ctx.stroke();
    }
  }

  /** The peptide on its way: a warm light that leaves the vial, arcs over and sinks into the tear. */
  function drawOrb() {
    if (c < LAUNCH || c > ARRIVE + 0.2) return;
    const v = vialBox();
    const p0: XY = [vx, v.y - 0.2 * v.h];
    const p2 = tear();
    const p1: XY = [(p0[0] + p2[0]) / 2 + 0.04 * U, Math.min(p0[1], p2[1]) - 0.3 * U];
    const along = (t: number): XY => {
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const d = t * t;
      return [a * p0[0] + b * p1[0] + d * p2[0], a * p0[1] + b * p1[1] + d * p2[1]];
    };
    const raw = clamp01((c - LAUNCH) / (ARRIVE - LAUNCH));
    const fade = ramp(c - LAUNCH, 0, 0.18) * (1 - ramp(c, ARRIVE - 0.05, ARRIVE + 0.2));
    // A short fading tail behind it.
    for (let i = 5; i >= 1; i -= 1) {
      const q = along(easeInOut(clamp01(raw - i * 0.035)));
      softEllipse(ctx, q[0], q[1], 0.03 * U, 0.03 * U, C.glow, 0.16 * fade * (1 - i / 6));
    }
    const q = along(easeInOut(raw));
    softEllipse(ctx, q[0], q[1], 0.08 * U, 0.08 * U, C.glow, 0.42 * fade);
    const r = Math.max(4, 0.017 * U);
    const bead = ctx.createRadialGradient(q[0] - r * 0.35, q[1] - r * 0.35, 0, q[0], q[1], r);
    bead.addColorStop(0, rgba(mix(C.glow, WHITE, 0.75), fade));
    bead.addColorStop(0.55, rgba(C.glow, fade));
    bead.addColorStop(1, rgba(C.accent, 0.9 * fade));
    ctx.fillStyle = bead;
    ctx.beginPath();
    ctx.arc(q[0], q[1], r, 0, Math.PI * 2);
    ctx.fill();
  }

  /** The vial of BPC-157: glass, a crimped cap, and the peptide glowing inside. */
  function drawVial() {
    const v = vialBox();
    const { x, w, h, bottom } = v;
    const mid = x + w / 2;
    const breath = 0.88 + 0.12 * Math.sin(time * 1.3);
    const flash = ramp(c, LAUNCH - 0.25, LAUNCH) * (1 - ramp(c, LAUNCH + 0.1, LAUNCH + 0.9));
    const power = breath + 0.45 * vialLit + 0.55 * flash;

    softEllipse(
      ctx,
      mid,
      bottom - 0.4 * h,
      1.15 * w + 0.4 * w * vialLit,
      1.1 * w,
      C.glow,
      0.2 * power
    );
    softEllipse(ctx, mid + 0.15 * w, bottom + 0.004 * U, 0.7 * w, 0.1 * w, C.shadow, 0.5);

    const neckW = w * 0.56;
    const shoulder = bottom - h * 0.66;
    const neckTop = bottom - h * 0.84;
    const body = new Path2D();
    const r = w * 0.16;
    body.moveTo(x, shoulder);
    body.lineTo(x, bottom - r);
    body.quadraticCurveTo(x, bottom, x + r, bottom);
    body.lineTo(x + w - r, bottom);
    body.quadraticCurveTo(x + w, bottom, x + w, bottom - r);
    body.lineTo(x + w, shoulder);
    body.bezierCurveTo(
      x + w,
      shoulder - h * 0.1,
      mid + neckW / 2,
      shoulder - h * 0.08,
      mid + neckW / 2,
      neckTop + h * 0.04
    );
    body.lineTo(mid + neckW / 2, neckTop);
    body.lineTo(mid - neckW / 2, neckTop);
    body.lineTo(mid - neckW / 2, neckTop + h * 0.04);
    body.bezierCurveTo(mid - neckW / 2, shoulder - h * 0.08, x, shoulder - h * 0.1, x, shoulder);
    body.closePath();

    ctx.fillStyle = rgba(C.glass, 0.5);
    ctx.fill(body);

    const level = bottom - h * 0.6;
    ctx.save();
    ctx.clip(body);
    const liquid = ctx.createRadialGradient(
      mid - w * 0.1,
      bottom - h * 0.36,
      0,
      mid,
      bottom - h * 0.3,
      h * 0.5
    );
    liquid.addColorStop(0, rgba(mix(C.glow, WHITE, 0.35 * Math.min(1, power - 0.6))));
    liquid.addColorStop(0.45, rgba(C.glow));
    liquid.addColorStop(1, rgba(C.accent));
    ctx.fillStyle = liquid;
    ctx.fillRect(x, level, w, bottom - level);
    ctx.beginPath();
    ctx.ellipse(mid, level, w / 2, w * 0.09, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(mix(C.glow, WHITE, 0.45));
    ctx.fill();
    const swirl = mid + Math.sin(time * 0.8) * w * 0.22;
    softEllipse(
      ctx,
      swirl,
      bottom - h * 0.46,
      w * 0.28,
      h * 0.1,
      mix(C.glow, WHITE, 0.6),
      0.35 + 0.35 * vialLit + 0.3 * flash
    );
    ctx.restore();

    // The paper label round its middle, for its name.
    const l0 = bottom - h * 0.36;
    const l1 = bottom - h * 0.13;
    ctx.save();
    ctx.clip(body);
    const paper = ctx.createLinearGradient(x, 0, x + w, 0);
    paper.addColorStop(0, rgba(mix(C.paper, C.steelLight, 0.35)));
    paper.addColorStop(0.3, rgba(C.paper));
    paper.addColorStop(1, rgba(mix(C.paper, C.steelMid, 0.45)));
    ctx.fillStyle = paper;
    ctx.fillRect(x, l0, w, l1 - l0);
    ctx.fillStyle = rgba(C.deep, 0.85);
    const rule = Math.max(1, 0.004 * U);
    ctx.fillRect(x, l0 + (l1 - l0) * 0.08, w, rule);
    ctx.fillRect(x, l1 - (l1 - l0) * 0.08 - rule, w, rule);
    ctx.restore();

    ctx.strokeStyle = rgba(C.vialEdge, 0.55);
    ctx.lineWidth = Math.max(0.9, 0.0035 * U);
    ctx.stroke(body);
    ctx.save();
    ctx.clip(body);
    const shine = ctx.createLinearGradient(x, 0, x + w, 0);
    shine.addColorStop(0, rgba(WHITE, 0));
    shine.addColorStop(0.14, rgba(WHITE, 0.75));
    shine.addColorStop(0.26, rgba(WHITE, 0));
    shine.addColorStop(0.82, rgba(WHITE, 0));
    shine.addColorStop(0.9, rgba(WHITE, 0.35));
    shine.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = shine;
    ctx.fillRect(x, neckTop, w, bottom - neckTop);
    ctx.restore();

    // The crimped cap: an aluminium band, then the flip-off top in the accent.
    const capW = w * 0.66;
    const band0 = neckTop - h * 0.1;
    const band = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    band.addColorStop(0, rgba(C.steelMid));
    band.addColorStop(0.25, rgba(C.steelHi));
    band.addColorStop(0.7, rgba(C.steelLight));
    band.addColorStop(1, rgba(C.steelDark));
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.roundRect(mid - capW / 2, band0, capW, neckTop - band0 + h * 0.02, w * 0.04);
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelEdge, 0.4);
    ctx.lineWidth = Math.max(0.75, 0.0025 * U);
    ctx.stroke();
    const flip = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    flip.addColorStop(0, rgba(mix(C.accent, WHITE, 0.15)));
    flip.addColorStop(0.3, rgba(mix(C.glow, WHITE, 0.25)));
    flip.addColorStop(1, rgba(C.deep));
    ctx.fillStyle = flip;
    ctx.beginPath();
    ctx.roundRect(mid - capW * 0.46, band0 - h * 0.055, capW * 0.92, h * 0.065, w * 0.08);
    ctx.fill();
  }

  return play(canvas, scene, options);
};
