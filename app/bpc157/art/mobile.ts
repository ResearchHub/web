import { figureBox } from './place';
import { clamp01, play, type HeroLabel, type HeroStart, type Scene } from './scene';

/**
 * Option F, the mobile: BPC-157's benefits and risks hung in balance. A
 * mobile of thin steel wire and flat discs, frosted glass and brushed
 * steel, hangs on a thread in front of a window above a lab bench. At its
 * top, in a wire cradle, hangs a vial of the peptide (the accent, and the
 * only warm thing in the scene); everything else hangs from it. Its long
 * arm has two sides, "Benefits" and "Risks", each carrying a short arm with
 * two discs.
 *
 * Nothing drops and nothing vanishes. The mobile turns slowly on its thread,
 * and the weighing happens by discs changing: now and then one slowly swells
 * (more evidence on that side), its arm tips that way and the arms settle
 * softly; then one swells on the other side and it comes back towards
 * level. Every so often they all ease back and it starts again.
 *
 * The cursor stirs the air: moving over the figure turns the mobile with
 * it. Hovering a disc lights it and makes it swell at once, tipping its
 * arm; hovering the vial makes the peptide glow brighter.
 *
 * Seeded and scripted, so it plays the same on every visit. `stillAt` is a
 * moment tipped towards Benefits, turned enough to look round.
 */

type RGB = [number, number, number];
type Side = 0 | 1; // 0 = Benefits (left), 1 = Risks (right)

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
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/* The mobile's build, in units of S (its size). */
/** The vial; a little squatter on a phone, so its name fits on its label. */
const VIAL = { h: 0.33, w: 0.165 };
const VIAL_NARROW = { h: 0.34, w: 0.19 };
/** From the cradle's foot to the loop of the long arm. */
const HOOK = 0.075;
/** Each side of the long arm. */
const ARM = 0.4;
/** A short arm's reach towards the middle, and outwards. */
const IN = 0.12;
const OUT = 0.24;
/** The wire from the long arm's end down to a short arm. */
const DROP_MIN = 0.2;
const DROP_MAX = 0.42;
/** A disc's hook, from the arm's end to its rim. */
const DANGLE = 0.03;
/** Room left under the discs, and below them to the bench. */
const HANG = 0.4;
const GAP = 0.13;
const GAP_NARROW = 0.08;

interface Piece {
  side: Side;
  outer: boolean;
  /** Radius at rest, in S. */
  r0: number;
  glass: boolean;
  /** How the disc is turned on its hook, against its arm. */
  turn: number;
  /** How much it has swollen (0 = at rest), its speed, and where the play is taking it. */
  swell: number;
  swellV: number;
  to: number;
  /** The cursor's own swelling, and its light. */
  poke: number;
  lit: number;
  /** Where it was last drawn, for the cursor: centre, radii, depth. */
  x: number;
  y: number;
  rx: number;
  ry: number;
  z: number;
}

const PIECES: Pick<Piece, 'side' | 'outer' | 'r0' | 'glass' | 'turn'>[] = [
  { side: 0, outer: false, r0: 0.125, glass: true, turn: 0.12 },
  { side: 0, outer: true, r0: 0.088, glass: false, turn: -0.42 },
  { side: 1, outer: false, r0: 0.125, glass: false, turn: -0.2 },
  { side: 1, outer: true, r0: 0.088, glass: true, turn: 0.46 },
];

/** The weighing's own play: at each second of a 24-second cycle, which disc swells and by how much. */
const CYCLE = 24;
type Cue = { at: number; piece: number; to: number } | { at: number; rest: true };
const SCRIPT: Cue[] = [
  { at: 0.3, piece: 1, to: 0.42 },
  { at: 5.5, piece: 2, to: 0.3 },
  { at: 10.5, piece: 0, to: 0.26 },
  { at: 15.5, piece: 3, to: 0.4 },
  { at: 20.5, rest: true },
];

/** A short arm: how it is turned against the long arm, and how it tips. */
interface Arm {
  yaw: number;
  yawV: number;
  tilt: number;
  tiltV: number;
  period: number;
  phase: number;
}

/** One step of a damped spring towards `want`: returns [position, speed]. */
function spring(x: number, v: number, want: number, omega: number, zeta: number, dt: number) {
  const a = -omega * omega * (x - want) - 2 * zeta * omega * v;
  const nv = v + a * dt;
  return [x + nv * dt, nv] as const;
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
    wire: mix(ink, steel, 0.22),
    steelHi: mix(steel, WHITE, 0.86),
    steelLight: mix(steel, WHITE, 0.6),
    steelMid: mix(steel, WHITE, 0.28),
    steelDark: mix(steel, ink, 0.42),
    steelEdge: mix(ink, steel, 0.25),
    frost: mix(ground, WHITE, 0.82),
    frostEdge: mix(ground2, steel, 0.3),
    paper: mix(ground, WHITE, 0.86),
    glass: mix(ground, WHITE, 0.5),
    glassEdge: mix(steel, ink, 0.15),
    accent,
    glow,
    deep: mix(accent, ink, 0.35),
  };

  /* Layout, set by resize. Everything is measured in S, the mobile's size. */
  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let S = 300;
  let cx = 0;
  let bench = 0;
  let drop = DROP_MIN;
  let vial = VIAL;
  let gap = GAP;
  /** The long arm's loop, the vial's foot, the ring it hangs from. */
  let pivotY = 0;
  let vialBottom = 0;
  let ringY = 0;

  /* State. */
  const pieces: Piece[] = PIECES.map((p) => ({
    ...p,
    swell: 0,
    swellV: 0,
    to: 0,
    poke: 0,
    lit: 0,
    x: 0,
    y: 0,
    rx: 1,
    ry: 1,
    z: 0,
  }));
  const arms: [Arm, Arm] = [
    { yaw: 0.2, yawV: 0, tilt: 0, tiltV: 0, period: 13, phase: 0.9 },
    { yaw: -0.3, yawV: 0, tilt: 0, tiltV: 0, period: 16.5, phase: 3.6 },
  ];
  /** The long arm's turn on the thread, and its tip (positive: Benefits down). */
  let turn = 0.3;
  let turnV = 0;
  let tip = 0;
  let tipV = 0;
  let time = 0;
  let cue = 0;
  let vialLit = 0;
  let hover: number | 'vial' | null = null;
  let lastX: number | null = null;

  const k = (z: number) => 1 + z / (3.2 * S);

  const vialBox = () => {
    const h = vial.h * S;
    const w = vial.w * S;
    return { x: cx - w / 2, y: vialBottom - h, w, h, bottom: vialBottom };
  };

  const labels = (): HeroLabel[] => {
    // The two sides are named on the bench under where they hang; the
    // vial's name sits on its paper label.
    const v = vialBox();
    const under = bench + 0.035 * S;
    return [
      { id: 'benefits', text: 'Benefits', x: cx - ARM * S * 0.96, y: under },
      { id: 'risks', text: 'Risks', x: cx + ARM * S * 0.96, y: under },
      {
        id: 'vial',
        text: 'BPC-157',
        printed: true,
        x: cx,
        y: v.bottom - 0.245 * v.h,
        size: clamp(0.19 * v.w, 7.5, 12.5),
      },
    ];
  };

  /** Where everything hangs now: the long arm's ends, the short arms' loops and ends, each disc. */
  function rig() {
    const ends = ([0, 1] as Side[]).map((side) => {
      const s = side === 0 ? -1 : 1;
      const reach = ARM * S * Math.cos(tip);
      return {
        x: s * reach * Math.cos(turn),
        z: s * reach * Math.sin(turn),
        y: pivotY + 0.025 * S - s * ARM * S * Math.sin(tip),
      };
    });
    const loops = ends.map((e) => ({ x: e.x, z: e.z, y: e.y + drop * S }));
    const tips = ([0, 1] as Side[]).map((side) => {
      const s = side === 0 ? -1 : 1;
      const q = loops[side];
      const a = arms[side];
      const phi = turn + a.yaw;
      const c = Math.cos(phi);
      const n = Math.sin(phi);
      const cb = Math.cos(a.tilt);
      const sb = Math.sin(a.tilt);
      return {
        phi,
        out: {
          x: q.x + s * OUT * S * cb * c,
          z: q.z + s * OUT * S * cb * n,
          y: q.y + OUT * S * sb,
        },
        in: { x: q.x - s * IN * S * cb * c, z: q.z - s * IN * S * cb * n, y: q.y - IN * S * sb },
      };
    });
    return { ends, loops, tips };
  }

  const radius = (p: Piece) => p.r0 * (1 + p.swell + p.poke) * S;
  const mass = (p: Piece) => (p.r0 * (1 + p.swell + p.poke)) ** 2;

  const scene: Scene = {
    stillAt: 16,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      const box = figureBox(width, height, screen);
      const bw = box.r - box.l;
      const bh = box.b - box.t;
      // From the ring at the top to the bench, leaving out the drop wires.
      const narrow = width < 768;
      vial = narrow ? VIAL_NARROW : VIAL;
      gap = narrow ? GAP_NARROW : GAP;
      const fixed = 0.035 + vial.h + 0.012 + HOOK + 0.025 + HANG + gap;
      S = Math.min(bw / 1.56, bh / (fixed + DROP_MIN), 520);
      drop = clamp(bh / S - fixed, DROP_MIN, DROP_MAX);
      const total = (fixed + drop) * S;
      cx = (box.l + box.r) / 2;
      bench = box.b - Math.max(0, (bh - total) * 0.35);
      pivotY = bench - (gap + HANG + drop + 0.025) * S;
      vialBottom = pivotY - (HOOK + 0.012) * S;
      ringY = vialBottom - (vial.h + 0.035) * S;
      buildRoom();
      options.onLabels?.(labels());
    },
    step(dt) {
      time += dt;

      // The play: discs swell in turn, then all ease back.
      const before = (time - dt) % CYCLE;
      const now = time % CYCLE;
      if (now < before) cue = 0;
      while (cue < SCRIPT.length && SCRIPT[cue].at <= now) {
        const c = SCRIPT[cue];
        if ('rest' in c) for (const p of pieces) p.to = 0;
        else pieces[c.piece].to = c.to;
        cue += 1;
      }

      pieces.forEach((p, i) => {
        // Slow and smooth, with no overshoot.
        [p.swell, p.swellV] = spring(p.swell, p.swellV, p.to, 1.25, 1, dt);
        const on = hover === i ? 1 : 0;
        p.poke += (0.28 * on - p.poke) * (1 - Math.exp(-dt / (on ? 0.14 : 0.9)));
        p.lit += (on - p.lit) * (1 - Math.exp(-dt / 0.12));
      });
      vialLit += ((hover === 'vial' ? 1 : 0) - vialLit) * (1 - Math.exp(-dt / 0.16));

      // Each short arm tips towards its heavier end and settles softly.
      ([0, 1] as Side[]).forEach((side) => {
        const inner = pieces.find((p) => p.side === side && !p.outer) as Piece;
        const outer = pieces.find((p) => p.side === side && p.outer) as Piece;
        const torque = mass(outer) * OUT - mass(inner) * IN;
        const want = clamp((1.0 * torque) / (mass(outer) * OUT + mass(inner) * IN), -0.36, 0.36);
        const a = arms[side];
        [a.tilt, a.tiltV] = spring(a.tilt, a.tiltV, want, 1.7, 0.72, dt);
        const drive = 0.85 * Math.sin((2 * Math.PI * time) / a.period + a.phase);
        [a.yaw, a.yawV] = spring(a.yaw, a.yawV, drive, 0.95, 0.4, dt);
        a.yaw = clamp(a.yaw, -1.4, 1.4);
      });

      // The long arm tips towards the heavier side.
      const left = mass(pieces[0]) + mass(pieces[1]);
      const right = mass(pieces[2]) + mass(pieces[3]);
      const want = clamp((1.9 * (left - right)) / (left + right), -0.24, 0.24);
      [tip, tipV] = spring(tip, tipV, want, 1.3, 0.75, dt);

      // It turns slowly on its thread, back and forth.
      const drive = 0.5 * Math.sin((2 * Math.PI * time) / 21 + 0.5);
      [turn, turnV] = spring(turn, turnV, drive, 0.75, 0.4, dt);
      turn = clamp(turn, -0.95, 0.95);
    },
    pointer(x, y) {
      // The air: moving over the figure turns the mobile with the cursor.
      const inside =
        x > cx - 0.85 * S && x < cx + 0.85 * S && y > ringY - 0.05 * S && y < bench + 0.05 * S;
      if (inside && lastX !== null) {
        const push = clamp((x - lastX) / S, -0.25, 0.25);
        turnV -= push * 1.4;
        arms[0].yawV -= push * 1.1;
        arms[1].yawV += push * 0.8;
      }
      lastX = inside ? x : null;

      let over: typeof hover = null;
      const v = vialBox();
      if (
        x > v.x - 0.04 * S &&
        x < v.x + v.w + 0.04 * S &&
        y > ringY - 0.02 * S &&
        y < v.bottom + 0.03 * S
      ) {
        over = 'vial';
      } else {
        const order = pieces.map((p, i) => i).sort((a, b) => pieces[b].z - pieces[a].z);
        for (const i of order) {
          const p = pieces[i];
          const rx = Math.max(p.rx, 0.55 * p.ry) * 1.12;
          const ry = p.ry * 1.12;
          if (((x - p.x) / rx) ** 2 + ((y - p.y) / ry) ** 2 < 1) {
            over = i;
            break;
          }
        }
      }
      hover = over;
      canvas.style.cursor = over !== null ? 'pointer' : '';
    },
    pointerOut() {
      hover = null;
      lastX = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (room) ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const { ends, loops, tips } = rig();
      // Place each disc under its arm's end, turned with the arm.
      for (const p of pieces) {
        const t = tips[p.side];
        const end = p.outer ? t.out : t.in;
        const r = radius(p);
        const kk = k(end.z);
        const psi = t.phi + p.turn;
        p.x = cx + end.x * kk;
        p.z = end.z;
        p.ry = r * kk;
        p.rx = r * kk * Math.abs(Math.cos(psi));
        p.y = end.y + DANGLE * S + p.ry;
      }

      drawShadows();
      drawThread();
      drawVial();

      const sides = [0, 1] as Side[];
      const back = pieces.filter((p) => p.z < 0).sort((a, b) => a.z - b.z);
      const front = pieces.filter((p) => p.z >= 0).sort((a, b) => a.z - b.z);
      for (const p of back) drawPiece(p, tips[p.side]);

      // The long arm, bowed a little, through its loop under the vial.
      const eL = { x: cx + ends[0].x * k(ends[0].z), y: ends[0].y };
      const eR = { x: cx + ends[1].x * k(ends[1].z), y: ends[1].y };
      wireCurve(eL.x, eL.y, eR.x, eR.y, cx, pivotY, Math.max(1.2, 0.0065 * S));
      loop(cx, pivotY, 0.011 * S);
      // The drops, and each short arm through its own loop.
      for (const side of sides) {
        const e = side === 0 ? eL : eR;
        const q = loops[side];
        const qx = cx + q.x * k(q.z);
        const t = tips[side];
        wireLine(e.x, e.y, qx, q.y, Math.max(0.8, 0.0035 * S));
        loop(e.x, e.y, 0.009 * S);
        const ox = cx + t.out.x * k(t.out.z);
        const ix = cx + t.in.x * k(t.in.z);
        wireBow(qx, q.y, ox, t.out.y, Math.max(1, 0.0052 * S));
        wireBow(qx, q.y, ix, t.in.y, Math.max(1, 0.0052 * S));
        loop(qx, q.y, 0.008 * S);
      }

      for (const p of front) drawPiece(p, tips[p.side]);
    },
  };

  /* The room, drawn once for each size: daylight through a window behind
     the mobile, and the bench under it. Soft and still, so the mobile stays
     the sharpest thing on the screen. */
  let room: HTMLCanvasElement | null = null;
  function buildRoom() {
    room = room ?? document.createElement('canvas');
    room.width = Math.max(1, Math.round(width * dpr));
    room.height = Math.max(1, Math.round(height * dpr));
    const g = room.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = rgba(ground);
    g.fillRect(0, 0, width, height);

    // The window: a deep recess, four tall panes of daylight.
    const wx0 = cx - 0.6 * S;
    const wx1 = cx + 0.6 * S;
    const wy0 = bench - 1.42 * S;
    const wy1 = bench - 0.12 * S;
    const soft = Math.max(1, 0.01 * S);
    g.save();
    g.filter = `blur(${soft * 2.2}px)`;
    const recess = g.createLinearGradient(wx0, 0, wx1, 0);
    recess.addColorStop(0, rgba(mix(ground2, ink, 0.1)));
    recess.addColorStop(1, rgba(mix(ground2, ink, 0.04)));
    g.fillStyle = recess;
    g.fillRect(wx0 - 0.035 * S, wy0 - 0.035 * S, wx1 - wx0 + 0.07 * S, wy1 - wy0 + 0.05 * S);
    g.restore();
    g.save();
    g.filter = `blur(${soft}px)`;
    const day = g.createLinearGradient(0, wy0, 0, wy1);
    day.addColorStop(0, rgba(mix(WHITE, steel, 0.1)));
    day.addColorStop(0.55, rgba(WHITE));
    day.addColorStop(1, rgba(mix(WHITE, ground, 0.35)));
    g.fillStyle = day;
    g.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
    g.fillStyle = rgba(mix(ground, ground2, 0.5));
    const bar = 0.022 * S;
    g.fillRect(cx - bar / 2, wy0, bar, wy1 - wy0);
    g.fillRect(wx0, wy0 + (wy1 - wy0) * 0.42 - bar / 2, wx1 - wx0, bar);
    g.restore();
    const spill = g.createRadialGradient(
      cx,
      bench - 0.75 * S,
      0.2 * S,
      cx,
      bench - 0.75 * S,
      1.25 * S
    );
    spill.addColorStop(0, rgba(C.wallLight, 0.6));
    spill.addColorStop(1, rgba(C.wallLight, 0));
    g.fillStyle = spill;
    g.fillRect(0, 0, width, bench);
    const meet = g.createLinearGradient(0, bench - 0.18 * S, 0, bench - 0.06 * S);
    meet.addColorStop(0, rgba(C.benchFar, 0));
    meet.addColorStop(1, rgba(C.benchFar, 0.55));
    g.fillStyle = meet;
    g.fillRect(0, bench - 0.18 * S, width, 0.12 * S);

    // The bench's top, seen from a little above, then its front edge.
    const top0 = bench - 0.06 * S;
    const top1 = bench + 0.05 * S;
    const top = g.createLinearGradient(0, top0, 0, top1);
    top.addColorStop(0, rgba(C.benchFar));
    top.addColorStop(1, rgba(C.benchNear));
    g.fillStyle = top;
    g.fillRect(0, top0, width, top1 - top0);
    const pool = g.createRadialGradient(cx, bench - 0.01 * S, 0, cx, bench - 0.01 * S, 0.75 * S);
    pool.addColorStop(0, rgba(WHITE, 0.45));
    pool.addColorStop(1, rgba(WHITE, 0));
    g.save();
    g.beginPath();
    g.rect(0, top0, width, top1 - top0);
    g.clip();
    g.translate(0, bench);
    g.scale(1, 0.18);
    g.translate(0, -bench);
    g.fillStyle = pool;
    g.fillRect(cx - 0.85 * S, bench - 0.85 * S, 1.7 * S, 1.7 * S);
    g.restore();
    g.fillStyle = rgba(WHITE, 0.75);
    g.fillRect(0, top1, width, Math.max(1, 0.004 * S));
    const face = g.createLinearGradient(0, top1, 0, top1 + 0.12 * S);
    face.addColorStop(0, rgba(C.benchFace));
    face.addColorStop(1, rgba(ground));
    g.fillStyle = face;
    g.fillRect(0, top1 + 0.004 * S, width, height - top1);
  }

  function softEllipse(x: number, y: number, rx: number, ry: number, colour: RGB, alpha: number) {
    if (rx <= 0 || ry <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(colour, alpha));
    g.addColorStop(0.55, rgba(colour, alpha * 0.45));
    g.addColorStop(1, rgba(colour, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* Each disc's shadow on the bench: the window is behind, so they fall
     towards us, as wide as the disc looks, softer the higher it hangs. */
  function drawShadows() {
    for (const p of pieces) {
      const high = clamp01((bench - p.y) / (0.9 * S));
      softEllipse(
        p.x + 0.02 * S,
        bench + 0.006 * S + (p.z / S) * 0.025 * S,
        Math.max(p.rx, 0.3 * p.ry) * (1.15 + 0.5 * high),
        0.022 * S,
        C.shadow,
        0.3 * (1 - 0.5 * high)
      );
      if (p.lit > 0.01) {
        softEllipse(p.x, bench, p.ry * 1.2, 0.026 * S, C.steelLight, 0.45 * p.lit);
      }
    }
  }

  function wireLine(x0: number, y0: number, x1: number, y1: number, w: number) {
    ctx.strokeStyle = rgba(C.wire, 0.9);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  /** A wire from one end to the other that passes through (mx, my) at its middle. */
  function wireCurve(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    mx: number,
    my: number,
    w: number
  ) {
    const qx = 2 * mx - (x0 + x1) / 2;
    const qy = 2 * my - (y0 + y1) / 2;
    ctx.strokeStyle = rgba(C.wire, 0.92);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(qx, qy, x1, y1);
    ctx.stroke();
    // A thread of light along its top.
    ctx.strokeStyle = rgba(WHITE, 0.35);
    ctx.lineWidth = Math.max(0.5, w * 0.35);
    ctx.beginPath();
    ctx.moveTo(x0, y0 - w * 0.3);
    ctx.quadraticCurveTo(qx, qy - w * 0.3, x1, y1 - w * 0.3);
    ctx.stroke();
  }

  /** A short arm from its loop to an end, bowed upward a little, as hand-bent wire is. */
  function wireBow(x0: number, y0: number, x1: number, y1: number, w: number) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2 - 0.08 * len;
    ctx.strokeStyle = rgba(C.wire, 0.92);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.stroke();
  }

  function loop(x: number, y: number, r: number) {
    ctx.strokeStyle = rgba(C.wire, 0.92);
    ctx.lineWidth = Math.max(0.9, 0.0035 * S);
    ctx.beginPath();
    ctx.arc(x, y - r, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** A disc on its hook: a flat plate seen at its turn, so it narrows as it turns away. */
  function drawPiece(
    p: Piece,
    t: {
      phi: number;
      out: { y: number; z: number; x: number };
      in: { y: number; z: number; x: number };
    }
  ) {
    const end = p.outer ? t.out : t.in;
    const ex = cx + end.x * k(end.z);
    const psi = t.phi + p.turn;
    const { x, y, rx, ry } = p;
    const lit = p.lit;

    // The hook, from the arm's end to the rim.
    ctx.strokeStyle = rgba(C.wire, 0.9);
    ctx.lineWidth = Math.max(0.8, 0.0035 * S);
    ctx.beginPath();
    ctx.moveTo(ex, end.y);
    ctx.lineTo(x, y - ry);
    ctx.stroke();

    if (lit > 0.01) softEllipse(x, y, ry * 1.6, ry * 1.6, mix(steel, WHITE, 0.6), 0.55 * lit);

    // Its edge, showing as it turns: the plate has some thickness.
    const thick = 0.014 * S * k(p.z);
    const off = thick * Math.sin(psi);
    const edge = p.glass ? mix(C.frostEdge, steel, 0.25) : C.steelEdge;
    ctx.fillStyle = rgba(edge, p.glass ? 0.85 : 1);
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + (off * i) / 3, y, Math.max(0.5, rx), ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // The face.
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.5, rx), ry, 0, 0, Math.PI * 2);
    if (p.glass) {
      // Frosted glass with the window behind it: lit through, brightest high up.
      const face = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 0, x, y, ry * 1.05);
      face.addColorStop(0, rgba(mix(WHITE, C.frost, 0.2), 0.97));
      face.addColorStop(0.6, rgba(C.frost, 0.93));
      face.addColorStop(1, rgba(mix(C.frost, C.frostEdge, 0.7), 0.92));
      ctx.fillStyle = face;
      ctx.fill();
      ctx.strokeStyle = rgba(mix(C.frostEdge, steel, 0.4), 0.75);
      ctx.lineWidth = Math.max(0.8, 0.003 * S);
      ctx.stroke();
      // A bright rim inside the edge and one curved highlight.
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0.5, rx * 0.9), ry * 0.9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(WHITE, 0.8);
      ctx.lineWidth = Math.max(0.8, 0.004 * S);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0.5, rx * 0.72), ry * 0.72, 0, Math.PI * 1.08, Math.PI * 1.42);
      ctx.strokeStyle = rgba(WHITE, 0.95);
      ctx.lineWidth = Math.max(1, 0.008 * S);
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      // Brushed steel, lit from behind: darker in the middle, the light catching its upper rim.
      const face = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
      face.addColorStop(0, rgba(C.steelLight));
      face.addColorStop(0.35, rgba(C.steelMid));
      face.addColorStop(0.75, rgba(mix(C.steelMid, C.steelDark, 0.6)));
      face.addColorStop(1, rgba(C.steelDark));
      ctx.fillStyle = face;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = rgba(WHITE, 0.12);
      ctx.lineWidth = Math.max(0.5, 0.002 * S);
      for (let i = -4; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - rx, y + (i * ry) / 4.5);
        ctx.lineTo(x + rx, y + (i * ry) / 4.5 - ry * 0.12);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = rgba(C.steelEdge, 0.7);
      ctx.lineWidth = Math.max(0.8, 0.003 * S);
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0.5, rx), ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0.5, rx * 0.94), ry * 0.94, 0, Math.PI * 1.0, Math.PI * 1.6);
      ctx.strokeStyle = rgba(WHITE, 0.75);
      ctx.lineWidth = Math.max(1, 0.005 * S);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Etched in its middle: a plus on the Benefits side, a minus on the Risks side.
    const arm = ry * 0.3;
    const sx = Math.abs(Math.cos(psi));
    if (sx > 0.25) {
      ctx.strokeStyle = p.glass ? rgba(steel, 0.42) : rgba(C.steelHi, 0.5);
      ctx.lineWidth = Math.max(1.2, 0.13 * arm);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - arm * sx, y);
      ctx.lineTo(x + arm * sx, y);
      if (p.side === 0) {
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
      }
      ctx.stroke();
    }

    if (lit > 0.01) {
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0.5, rx) + 0.016 * S, ry + 0.016 * S, 0, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(steel, 0.7 * lit);
      ctx.lineWidth = Math.max(1.2, 0.006 * S);
      ctx.stroke();
    }
  }

  /** The thread from above, and the ring the cradle hangs from. */
  function drawThread() {
    ctx.strokeStyle = rgba(C.wire, 0.7);
    ctx.lineWidth = Math.max(0.75, 0.0026 * S);
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, ringY - 0.012 * S);
    ctx.stroke();
    loop(cx, ringY + 0.008 * S, 0.01 * S);
  }

  /** The vial of BPC-157 in its wire cradle: glass, a crimped cap, and the peptide glowing inside. */
  function drawVial() {
    const v = vialBox();
    const { x, w, h, bottom } = v;
    const mid = x + w / 2;
    const breath = 0.88 + 0.12 * Math.sin(time * 1.3);
    const power = breath + 0.45 * vialLit;

    // Its warm light in the air round it.
    softEllipse(
      mid,
      bottom - 0.42 * h,
      (0.3 + 0.08 * vialLit) * S,
      (0.3 + 0.06 * vialLit) * S,
      C.glow,
      0.17 * power
    );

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
      swirl,
      bottom - h * 0.46,
      w * 0.28,
      h * 0.1,
      mix(C.glow, WHITE, 0.6),
      0.35 + 0.35 * vialLit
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
    ctx.fillRect(x, l0 + (l1 - l0) * 0.08, w, Math.max(1, 0.004 * S));
    ctx.fillRect(x, l1 - (l1 - l0) * 0.08 - Math.max(1, 0.004 * S), w, Math.max(1, 0.004 * S));
    ctx.restore();

    ctx.strokeStyle = rgba(C.glassEdge, 0.55);
    ctx.lineWidth = Math.max(0.9, 0.0035 * S);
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
    ctx.lineWidth = Math.max(0.75, 0.0025 * S);
    ctx.stroke();
    const flip = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    flip.addColorStop(0, rgba(mix(C.accent, WHITE, 0.15)));
    flip.addColorStop(0.3, rgba(mix(C.glow, WHITE, 0.25)));
    flip.addColorStop(1, rgba(C.deep));
    ctx.fillStyle = flip;
    ctx.beginPath();
    ctx.roundRect(mid - capW * 0.46, band0 - h * 0.055, capW * 0.92, h * 0.065, w * 0.08);
    ctx.fill();

    // The cradle: wires from the ring, down the vial's sides and under its foot, to the hook below.
    const capTop = band0 - h * 0.055;
    const foot = bottom + 0.012 * S;
    const side = w / 2 + 0.006 * S;
    ctx.strokeStyle = rgba(C.wire, 0.82);
    ctx.lineWidth = Math.max(0.8, 0.0032 * S);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(mid + s * 0.006 * S, ringY + 0.008 * S);
      ctx.quadraticCurveTo(mid + s * side, capTop - 0.01 * S, mid + s * side, shoulder);
      ctx.lineTo(mid + s * side, bottom - 0.01 * S);
      ctx.quadraticCurveTo(mid + s * side, foot, mid, foot);
      ctx.stroke();
    }
    // The hook from the cradle's foot to the long arm's loop.
    wireLine(mid, foot, mid, pivotY - 0.022 * S, Math.max(0.8, 0.0035 * S));
  }

  return play(canvas, scene, options);
};
