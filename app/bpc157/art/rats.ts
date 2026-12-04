import { figureBox } from './place';
import { mulberry, play, type HeroLabel, type HeroStart, type Scene } from './scene';

/**
 * Option B, "Two rats": the preclinical test itself, small and gentle. Two
 * round porcelain rats sit in two identical running wheels on a lab bench
 * in daylight, each with a white bandage on the same hind leg. One has had
 * BPC-157 (its vial stands at the foot of that wheel, the peptide glowing:
 * the only warm thing in the scene); the other is the control. Every so
 * often both perk up and run, and a dial at each wheel's hub counts how
 * far. The dosed rat tends to run a little more surely; the control stops
 * to sit up and sniff. The gap changes from round to round and is never
 * large, so it reads as a test being run, not a result. Between rounds
 * they rest: sniff, twitch an ear, blink, sit up.
 *
 * Hovering (or tapping) a wheel lights it; its rat perks up and has a go
 * at once, and its dial starts again from zero, while the other rat stays
 * where it is. Hovering the vial makes the peptide glow brighter. The
 * rounds take over again a few seconds after the cursor has gone.
 *
 * Seeded and scripted, so it plays the same on every visit. `stillAt` is a
 * moment in the first round with the dosed rat mid-run and the control
 * sitting up to sniff.
 */

type RGB = [number, number, number];
type P = [number, number];
type Keys = [number, number][];
type Role = 'dosed' | 'control';

/** One go in the wheel: how fast the rat runs (0 to 1) over its seconds, and when it sits up. */
interface Profile {
  dur: number;
  speed: Keys;
  rear?: Keys;
}

/**
 * Three rounds' worth of goes for each rat. The control runs a little less
 * far and stops once to sit up; how much less changes from round to round
 * (about three quarters as far, then most of the way, then a little over
 * half), so no single round is the answer.
 */
const PROFILES: Record<Role, Profile[]> = {
  dosed: [
    {
      dur: 3.9,
      speed: [
        [0, 0],
        [0.55, 0.98],
        [3.4, 0.92],
        [3.9, 0],
      ],
    },
    {
      dur: 4.0,
      speed: [
        [0, 0],
        [0.5, 0.95],
        [3.5, 0.93],
        [4.0, 0],
      ],
    },
    {
      dur: 4.2,
      speed: [
        [0, 0],
        [0.5, 1],
        [3.7, 0.97],
        [4.2, 0],
      ],
    },
  ],
  control: [
    {
      dur: 4.3,
      speed: [
        [0, 0],
        [0.6, 0.86],
        [2.1, 0.82],
        [2.45, 0],
        [3.05, 0],
        [3.4, 0.78],
        [3.85, 0.76],
        [4.3, 0],
      ],
      rear: [
        [2.4, 0],
        [2.65, 1],
        [2.9, 1],
        [3.1, 0],
      ],
    },
    {
      dur: 4.2,
      speed: [
        [0, 0],
        [0.55, 0.9],
        [2.6, 0.86],
        [2.9, 0],
        [3.2, 0],
        [3.5, 0.84],
        [3.8, 0.84],
        [4.2, 0],
      ],
      rear: [
        [2.85, 0],
        [3.0, 0.6],
        [3.1, 0.6],
        [3.25, 0],
      ],
    },
    {
      dur: 4.4,
      speed: [
        [0, 0],
        [0.6, 0.85],
        [2.0, 0.78],
        [2.4, 0],
        [3.0, 0],
        [3.4, 0.72],
        [3.9, 0.68],
        [4.4, 0],
      ],
      rear: [
        [2.35, 0],
        [2.6, 1],
        [2.85, 1],
        [3.05, 0],
      ],
    },
  ],
};

/** A round of the figure's own play: the dials go back to zero, both rats perk up, then run. */
const ROUND = 11.5;
type Cue = { at: number; act: 'reset' | 'perk' | 'run' | 'sit' };
const CUES: Cue[] = [
  { at: 0.05, act: 'reset' },
  { at: 0.6, act: 'perk' },
  { at: 1.0, act: 'run' },
  { at: 7.6, act: 'sit' },
];

/** The wheel turns this many radians a second at full speed, and a stride this many. */
const OMEGA = 2.6;
const GAIT = 20;
/** Seconds of running at full speed that would fill a dial. */
const GAUGE_FULL = 5;
/** How far up the wheel's curve a running rat rides, in radians. */
const CLIMB = 0.15;
const RUNGS = 24;
const DIAL_FROM = 0.75 * Math.PI;
const DIAL_SPAN = 1.5 * Math.PI;

/**
 * The rat's outline, facing right, in its own units (about one long, from
 * rump to nose), with its feet at the origin and up negative: crouched,
 * then stretched out running, and how much of the head's turn each point
 * takes.
 */
const OUTLINE: [number, number, number, number, number][] = [
  [0.47, -0.19, 0.52, -0.185, 1], // nose
  [0.4, -0.265, 0.45, -0.25, 1], // bridge
  [0.31, -0.335, 0.36, -0.31, 1], // forehead
  [0.21, -0.36, 0.26, -0.33, 1], // crown
  [0.11, -0.355, 0.16, -0.32, 0.4], // nape
  [0.0, -0.395, 0.04, -0.345, 0], // shoulders
  [-0.13, -0.435, -0.12, -0.375, 0], // back
  [-0.27, -0.415, -0.29, -0.355, 0], // rump, top
  [-0.39, -0.285, -0.41, -0.245, 0], // rump, behind
  [-0.38, -0.13, -0.39, -0.125, 0], // rump, low
  [-0.29, -0.075, -0.3, -0.08, 0], // haunch
  [-0.1, -0.035, -0.1, -0.055, 0], // belly
  [0.1, -0.065, 0.12, -0.075, 0], // chest
  [0.23, -0.115, 0.27, -0.115, 0.5], // throat
  [0.34, -0.145, 0.39, -0.15, 1], // chin
  [0.42, -0.165, 0.47, -0.17, 1], // under the snout
];
/** The head turns about the neck; the body sits up about the haunches. */
const NECK: P = [0.2, -0.2];
const HAUNCH: P = [-0.3, -0.05];
const REAR = 0.55;

const WHITE: RGB = [255, 255, 255];
const ROSE: RGB = [221, 156, 167];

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
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A value from keyframes, eased between them. */
function sample(keys: Keys, t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i += 1) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t < t1) {
      const x = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * x * x * (3 - 2 * x);
    }
  }
  return keys[keys.length - 1][1];
}

/** A smooth closed curve through points (Catmull-Rom). */
function smoothClosed(pts: P[]): Path2D {
  const path = new Path2D();
  const n = pts.length;
  path.moveTo(pts[0][0], pts[0][1]);
  for (let k = 0; k < n; k += 1) {
    const p0 = pts[(k - 1 + n) % n];
    const p1 = pts[k];
    const p2 = pts[(k + 1) % n];
    const p3 = pts[(k + 2) % n];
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

interface Go {
  t: number;
  p: Profile;
  visitor: boolean;
}

interface Rat {
  role: Role;
  /** Which way it faces: the dosed rat (left wheel) looks right, the control looks left. */
  dir: 1 | -1;
  /** The wheel's turn, and the rat's running: speed 0 to 1, stride phase, how far up the curve, how stretched out. */
  theta: number;
  speed: number;
  phase: number;
  climb: number;
  run: number;
  /** How far it has run this go, and the dial's needle (0 to 1), which follows it. */
  dist: number;
  gauge: number;
  go: Go | null;
  lastGoStart: number;
  lastGoEnd: number;
  visits: number;
  /** Ears up and head raised, when something is about to happen. */
  perk: number;
  perkUntil: number;
  readyAt: number;
  hoverAt: number;
  /** Sitting up on its haunches. */
  rear: number;
  rearUntil: number;
  sniff: number;
  sniffUntil: number;
  earAt: number;
  blinkAt: number;
  nextIdle: number;
  nextBlink: number;
  /** 0 to 1: how lit its wheel is under the cursor. */
  lit: number;
  rng: () => number;
}

interface Wheel {
  /** The front rim's centre, and where the back rim sits from it. */
  x: number;
  y: number;
  ox: number;
  oy: number;
}

type Hover = 0 | 1 | 'vial' | null;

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
    splash: mix(ground2, steel, 0.16),
    splashHi: mix(ground, WHITE, 0.55),
    benchFar: mix(ground2, ink, 0.05),
    benchNear: mix(ground, WHITE, 0.38),
    benchFace: mix(ground2, ink, 0.12),
    shadow: mix(ground2, ink, 0.55),
    steelHi: mix(steel, WHITE, 0.86),
    steelLight: mix(steel, WHITE, 0.6),
    steelMid: mix(steel, WHITE, 0.28),
    steelDark: mix(steel, ink, 0.42),
    steelEdge: mix(ink, steel, 0.25),
    stone: mix(ink, steel, 0.12),
    stoneHi: mix(ink, steel, 0.55),
    plate: mix(ground, WHITE, 0.7),
    glass: mix(ground, WHITE, 0.5),
    glassEdge: mix(steel, ink, 0.15),
    accent,
    glow,
    deep: mix(accent, ink, 0.35),
    /* The rats: cool white porcelain, shaded toward the page's blue-grey, with pink ears, nose, feet and tail. */
    hi: mix(WHITE, ground, 0.06),
    mid: mix(ground, WHITE, 0.4),
    sh: mix(ground2, steel, 0.45),
    line: mix(steel, ink, 0.45),
    pink: mix(ROSE, ground, 0.12),
    pinkIn: mix(ROSE, WHITE, 0.25),
    foot: mix(mix(WHITE, ground, 0.06), ROSE, 0.42),
    eye: mix(ink, [40, 18, 30], 0.5),
  };

  /* Layout, set by resize. Everything is measured in S, the figure's size. */
  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let S = 300;
  let cx = 0;
  let by = 0; // the bench line, where the wheels stand
  let Rw = 0; // a wheel's radius
  let u = 0; // a rat's size
  let wheels: [Wheel, Wheel] = [
    { x: 0, y: 0, ox: 0, oy: 0 },
    { x: 0, y: 0, ox: 0, oy: 0 },
  ];

  /* State. */
  const rat = (role: Role, dir: 1 | -1, seed: number): Rat => {
    const rng = mulberry(seed);
    return {
      role,
      dir,
      theta: rng() * Math.PI,
      speed: 0,
      phase: 0,
      climb: 0,
      run: 0,
      dist: 0,
      gauge: 0,
      go: null,
      lastGoStart: -10,
      lastGoEnd: -10,
      visits: 0,
      perk: 0,
      perkUntil: -10,
      readyAt: -10,
      hoverAt: -10,
      rear: 0,
      rearUntil: -10,
      sniff: 0,
      sniffUntil: -10,
      earAt: -10,
      blinkAt: -10,
      nextIdle: 1.6 + rng() * 2,
      nextBlink: 1.2 + rng() * 2,
      lit: 0,
      rng,
    };
  };
  const rats: [Rat, Rat] = [rat('dosed', 1, 157), rat('control', -1, 42)];
  let time = 0;
  /** The rounds' clock: it runs only while the figure is playing on its own. */
  let clock = 0;
  let cue = 0;
  let round = 0;
  let vialLit = 0;
  let hover: Hover = null;
  let lastMove = -10;
  let lastHover = -10;
  let touched = false;

  const vialBox = () => {
    const hv = 0.2 * S;
    const wv = 0.088 * S;
    const bottom = by + 0.03 * S;
    const mid = wheels[0].x - 0.98 * Rw;
    return { x: mid - wv / 2, y: bottom - hv, w: wv, h: hv, bottom };
  };

  const labels = (): HeroLabel[] => {
    // Each wheel is named on the bench in front of it.
    const y = by + 0.062 * S;
    return [
      { id: 'dosed', text: 'BPC-157', x: wheels[0].x + wheels[0].ox / 2, y },
      { id: 'control', text: 'Control', x: wheels[1].x + wheels[1].ox / 2, y },
    ];
  };

  const startGo = (r: Rat, visitor: boolean, pick: number) => {
    const list = PROFILES[r.role];
    r.go = { t: 0, p: list[pick % list.length], visitor };
    r.dist = 0;
    r.lastGoStart = time;
    r.sniffUntil = -10;
    r.rearUntil = -10;
  };

  const act = (what: Cue['act']) => {
    if (what === 'reset') for (const r of rats) r.dist = 0;
    if (what === 'perk') for (const r of rats) r.perkUntil = time + 0.45;
    if (what === 'run') for (const r of rats) startGo(r, false, round);
    if (what === 'sit') {
      const r = rats[round % 2];
      if (!r.go) r.rearUntil = time + 1.4;
    }
  };

  const hit = (x: number, y: number): Hover => {
    const v = vialBox();
    if (
      x > v.x - 0.03 * S &&
      x < v.x + v.w + 0.03 * S &&
      y > v.y - 0.05 * S &&
      y < v.bottom + 0.02 * S
    ) {
      return 'vial';
    }
    for (const i of [0, 1] as const) {
      const w = wheels[i];
      const mx = w.x + w.ox / 2;
      const my = w.y + w.oy / 2;
      if (Math.hypot(x - mx, y - my) < 1.12 * Rw) return i;
      if (Math.abs(x - mx) < 0.85 * Rw && y > my && y < by + 0.05 * S) return i;
    }
    return null;
  };

  function update(r: Rat, i: number, dt: number) {
    let target = 0;
    let rearTo = time < r.rearUntil ? 1 : 0;
    if (r.go) {
      r.go.t += dt;
      const { p } = r.go;
      target = sample(p.speed, r.go.t);
      if (p.rear) rearTo = Math.max(rearTo, sample(p.rear, r.go.t));
      if (r.go.t >= p.dur) {
        r.go = null;
        r.lastGoEnd = time;
        target = 0;
      }
    }
    r.speed = target;
    r.theta += r.dir * r.speed * OMEGA * dt;
    r.phase += r.speed * GAIT * dt;
    r.dist += r.speed * dt;
    const k = (rate: number) => Math.min(1, dt * rate);
    r.climb += (CLIMB * r.speed - r.climb) * k(3);
    r.run += (Math.min(1, r.speed * 1.5) - r.run) * k(6);
    r.rear += (rearTo - r.rear) * k(5);
    r.gauge += (Math.min(1, r.dist / GAUGE_FULL) - r.gauge) * k(5);
    r.perk += ((time < r.perkUntil ? 1 : 0) - r.perk) * k(12);
    r.sniff += ((time < r.sniffUntil && !r.go ? 1 : 0) - r.sniff) * k(6);
    r.lit += ((hover === i ? 1 : 0) - r.lit) * k(8);

    // At rest, small things of its own: a sniff, an ear, sitting up; and a blink now and then.
    if (!r.go && time > r.nextIdle) {
      const roll = r.rng();
      if (roll < 0.5) r.sniffUntil = time + 1 + 0.6 * r.rng();
      else if (roll < 0.82) r.earAt = time;
      else r.rearUntil = time + 1.1 + 0.5 * r.rng();
      r.nextIdle = time + 1.6 + 2.4 * r.rng();
    }
    if (time > r.nextBlink) {
      r.blinkAt = time;
      r.nextBlink = time + 2.2 + 3 * r.rng();
    }
  }

  const scene: Scene = {
    stillAt: 3.75,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      const box = figureBox(width, height, screen);
      S = Math.min((box.r - box.l) / 1.16, (box.b - box.t) / 0.78, 520);
      cx = (box.l + box.r) / 2;
      by = (box.t + box.b) / 2 + 0.24 * S;
      Rw = 0.25 * S;
      u = 1.42 * Rw;
      const ox = 0.12 * Rw;
      const oy = -0.14 * Rw;
      const wy = by - 0.055 * S - Rw;
      wheels = [
        { x: cx - 0.29 * S, y: wy, ox, oy },
        { x: cx + 0.29 * S, y: wy, ox: -ox, oy },
      ];
      buildRoom();
      options.onLabels?.(labels());
    },
    step(dt) {
      time += dt;
      const visiting = hover === 0 || hover === 1;
      if (visiting) lastHover = time;

      // The rounds play only while nobody is testing a rat, and a little after.
      const visitorRunning = rats.some((r) => r.go?.visitor);
      if (!visiting && !visitorRunning && time - lastHover > 3.5) {
        if (touched) {
          // After the visitor's turn, start a fresh round.
          touched = false;
          clock = 0;
          cue = 0;
          round += 1;
        }
        clock += dt;
        while (cue < CUES.length && CUES[cue].at <= clock) {
          act(CUES[cue].act);
          cue += 1;
        }
        if (clock >= ROUND) {
          clock -= ROUND;
          cue = 0;
          round += 1;
        }
      }

      // The visitor's test: the rat under the cursor runs at once, and again while they stay and move.
      if (hover === 0 || hover === 1) {
        const r = rats[hover];
        if (!r.go && time >= r.readyAt) {
          const first = r.lastGoStart < r.hoverAt;
          if (first || (time - lastMove < 1.2 && time - r.lastGoEnd > 0.8)) {
            r.visits += 1;
            startGo(r, true, round + r.visits);
            touched = true;
          }
        }
      }

      rats.forEach((r, i) => update(r, i, dt));
      vialLit += ((hover === 'vial' ? 1 : 0) - vialLit) * Math.min(1, dt * 6);
    },
    pointer(x, y) {
      lastMove = time;
      const over = hit(x, y);
      if (over !== hover && (over === 0 || over === 1)) {
        const r = rats[over];
        r.perkUntil = time + 0.45;
        r.readyAt = time + 0.22;
        r.hoverAt = time;
      }
      hover = over;
      canvas.style.cursor = over === null ? '' : 'pointer';
    },
    pointerOut() {
      hover = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (room) ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawShadows();
      for (const i of [0, 1] as const) {
        drawWheelBack(i);
        drawRat(rats[i], i);
        drawWheelFront(i);
      }
      drawVial();
    },
  };

  /* The room, drawn once for each size: daylight through a window above a
     tiled splashback, and the bench the wheels stand on. Soft and still, so
     the rats stay the sharpest things on the screen. */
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

    // The window: a recess, panes of daylight, glazing bars.
    const wx0 = cx - 0.6 * S;
    const wx1 = cx + 0.6 * S;
    const wy0 = by - 1.25 * S;
    const wy1 = by - 0.38 * S;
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
    // Daylight spills onto the wall round it.
    const spill = g.createRadialGradient(cx, by - 0.8 * S, 0.2 * S, cx, by - 0.8 * S, 1.2 * S);
    spill.addColorStop(0, rgba(C.wallLight, 0.6));
    spill.addColorStop(1, rgba(C.wallLight, 0));
    g.fillStyle = spill;
    g.fillRect(0, 0, width, by);

    // The splashback behind the bench, a shade darker, so white things show against it.
    const s0 = by - 0.33 * S;
    const s1 = by - 0.06 * S;
    const splash = g.createLinearGradient(0, s0, 0, s1);
    splash.addColorStop(0, rgba(C.splash, 0.75));
    splash.addColorStop(1, rgba(mix(C.splash, ink, 0.05)));
    g.fillStyle = splash;
    g.fillRect(0, s0, width, s1 - s0);
    g.fillStyle = rgba(C.splashHi, 0.9);
    g.fillRect(0, s0 - Math.max(1, 0.004 * S), width, Math.max(1, 0.004 * S));
    // The window's light falls on it, softly, between the wheels.
    const fall = g.createRadialGradient(cx, s0, 0, cx, s0, 0.7 * S);
    fall.addColorStop(0, rgba(WHITE, 0.32));
    fall.addColorStop(1, rgba(WHITE, 0));
    g.fillStyle = fall;
    g.fillRect(0, s0, width, s1 - s0);
    const meet = g.createLinearGradient(0, by - 0.14 * S, 0, by - 0.06 * S);
    meet.addColorStop(0, rgba(C.benchFar, 0));
    meet.addColorStop(1, rgba(C.benchFar, 0.55));
    g.fillStyle = meet;
    g.fillRect(0, by - 0.14 * S, width, 0.08 * S);

    // The bench's top, seen from a little above, then its front edge.
    const top0 = by - 0.06 * S;
    const top1 = by + 0.05 * S;
    const top = g.createLinearGradient(0, top0, 0, top1);
    top.addColorStop(0, rgba(C.benchFar));
    top.addColorStop(1, rgba(C.benchNear));
    g.fillStyle = top;
    g.fillRect(0, top0, width, top1 - top0);
    const pool = g.createRadialGradient(cx, by - 0.01 * S, 0, cx, by - 0.01 * S, 0.8 * S);
    pool.addColorStop(0, rgba(WHITE, 0.4));
    pool.addColorStop(1, rgba(WHITE, 0));
    g.save();
    g.beginPath();
    g.rect(0, top0, width, top1 - top0);
    g.clip();
    g.translate(0, by);
    g.scale(1, 0.18);
    g.translate(0, -by);
    g.fillStyle = pool;
    g.fillRect(cx - 0.9 * S, by - 0.9 * S, 1.8 * S, 1.8 * S);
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

  function line(x0: number, y0: number, x1: number, y1: number) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  /** A slab seen from a little above: its front face, and a lit strip of its top. */
  function slab(x: number, y: number, w: number, h: number, depth: number, dark: RGB, light: RGB) {
    const front = ctx.createLinearGradient(x, 0, x + w, 0);
    front.addColorStop(0, rgba(mix(dark, light, 0.55)));
    front.addColorStop(0.22, rgba(mix(dark, light, 0.85)));
    front.addColorStop(0.6, rgba(mix(dark, light, 0.35)));
    front.addColorStop(1, rgba(dark));
    ctx.fillStyle = front;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(h * 0.3, 0.01 * S));
    ctx.fill();
    const top = ctx.createLinearGradient(0, y - depth, 0, y);
    top.addColorStop(0, rgba(mix(light, WHITE, 0.2)));
    top.addColorStop(1, rgba(mix(dark, light, 0.75)));
    ctx.fillStyle = top;
    ctx.beginPath();
    const inset = depth * 0.9;
    ctx.moveTo(x + inset, y - depth);
    ctx.lineTo(x + w - inset, y - depth);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }

  /* Shadows on the bench: each wheel's base, and the vial's warm light. */
  function drawShadows() {
    for (const w of wheels) {
      softEllipse(w.x + w.ox / 2 + 0.03 * S, by - 0.01 * S, 0.33 * S, 0.035 * S, C.shadow, 0.38);
    }
  }

  /** A wheel's back half: its stand and base, the back rim and spokes, the dial at its hub, and the rungs. */
  function drawWheelBack(i: 0 | 1) {
    const w = wheels[i];
    const r = rats[i];
    const bx = w.x + w.ox;
    const bY = w.y + w.oy;
    if (r.lit > 0.01) {
      softEllipse(w.x + w.ox / 2, w.y + w.oy / 2, 1.35 * Rw, 1.3 * Rw, C.wallLight, 0.9 * r.lit);
    }

    // The stand: two legs from the hub down to a low base on the bench.
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const fx = bx + side * 0.62 * Rw;
      const fy = by - 0.1 * Rw;
      ctx.strokeStyle = rgba(C.steelDark);
      ctx.lineWidth = 0.055 * Rw;
      line(bx, bY, fx, fy);
      ctx.strokeStyle = rgba(C.steelLight, 0.9);
      ctx.lineWidth = 0.02 * Rw;
      line(bx - 0.01 * Rw, bY, fx - 0.01 * Rw, fy);
    }
    slab(
      w.x + w.ox / 2 - 0.82 * Rw,
      by - 0.075 * Rw,
      1.64 * Rw,
      0.075 * Rw,
      0.09 * Rw,
      C.steelDark,
      C.steelLight
    );

    // The back rim and its spokes, which turn with the wheel.
    ctx.strokeStyle = rgba(C.steelMid);
    ctx.lineWidth = 0.03 * Rw;
    ctx.beginPath();
    ctx.arc(bx, bY, Rw, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(C.steelMid, 0.9);
    ctx.lineWidth = 0.02 * Rw;
    ctx.beginPath();
    for (let k = 0; k < 6; k += 1) {
      const a = r.theta + (k * Math.PI) / 3;
      ctx.moveTo(bx + Math.cos(a) * 0.27 * Rw, bY + Math.sin(a) * 0.27 * Rw);
      ctx.lineTo(bx + Math.cos(a) * Rw, bY + Math.sin(a) * Rw);
    }
    ctx.stroke();
    drawDial(bx, bY, r.gauge);

    // The rungs the rat runs on, from the front rim to the back.
    ctx.beginPath();
    for (let k = 0; k < RUNGS; k += 1) {
      const a = r.theta + (k * Math.PI * 2) / RUNGS;
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.moveTo(w.x + c * Rw, w.y + s * Rw);
      ctx.lineTo(bx + c * Rw, bY + s * Rw);
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(C.steelMid, 0.9);
    ctx.lineWidth = 0.026 * Rw;
    ctx.stroke();
    ctx.strokeStyle = rgba(C.steelHi, 0.95);
    ctx.lineWidth = 0.011 * Rw;
    ctx.stroke();
  }

  /** A dial at the hub that counts how far the rat has run this go. */
  function drawDial(x: number, y: number, value: number) {
    const rr = 0.25 * Rw;
    const plate = ctx.createRadialGradient(x - 0.3 * rr, y - 0.35 * rr, 0, x, y, rr);
    plate.addColorStop(0, rgba(WHITE));
    plate.addColorStop(1, rgba(C.plate));
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.fillStyle = plate;
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelDark, 0.7);
    ctx.lineWidth = Math.max(1, 0.07 * rr);
    ctx.stroke();
    const tr = 0.68 * rr;
    ctx.lineCap = 'butt';
    ctx.lineWidth = 0.17 * rr;
    ctx.strokeStyle = rgba(mix(C.plate, steel, 0.22));
    ctx.beginPath();
    ctx.arc(x, y, tr, DIAL_FROM, DIAL_FROM + DIAL_SPAN);
    ctx.stroke();
    if (value > 0.003) {
      ctx.strokeStyle = rgba(steel);
      ctx.beginPath();
      ctx.arc(x, y, tr, DIAL_FROM, DIAL_FROM + DIAL_SPAN * value);
      ctx.stroke();
    }
    const a = DIAL_FROM + DIAL_SPAN * value;
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(ink, 0.9);
    ctx.lineWidth = Math.max(1, 0.075 * rr);
    line(
      x - Math.cos(a) * 0.14 * rr,
      y - Math.sin(a) * 0.14 * rr,
      x + Math.cos(a) * 0.84 * rr,
      y + Math.sin(a) * 0.84 * rr
    );
    ctx.beginPath();
    ctx.arc(x, y, 0.12 * rr, 0, Math.PI * 2);
    ctx.fillStyle = rgba(ink, 0.9);
    ctx.fill();
  }

  /** A wheel's front rim, over the rat's feet; ringed when the cursor is on it. */
  function drawWheelFront(i: 0 | 1) {
    const w = wheels[i];
    const r = rats[i];
    ctx.beginPath();
    ctx.arc(w.x, w.y, Rw, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(C.steelDark);
    ctx.lineWidth = 0.042 * Rw;
    ctx.stroke();
    ctx.strokeStyle = rgba(C.steelLight);
    ctx.lineWidth = 0.022 * Rw;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w.x, w.y, Rw, -2.7, -1.2);
    ctx.strokeStyle = rgba(C.steelHi, 0.95);
    ctx.lineWidth = 0.012 * Rw;
    ctx.stroke();
    if (r.lit > 0.01) {
      ctx.beginPath();
      ctx.arc(w.x + w.ox / 2, w.y + w.oy / 2, Rw * 1.1, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(steel, 0.85 * r.lit);
      ctx.lineWidth = Math.max(1.5, 0.026 * Rw);
      ctx.stroke();
    }
  }

  /** A rat in its wheel, drawn in its own units, facing the way it runs. */
  function drawRat(r: Rat, i: 0 | 1) {
    const w = wheels[i];
    const mx = w.x + w.ox / 2;
    const my = w.y + w.oy / 2;
    const rf = Rw * 0.985;
    const a = Math.PI / 2 - r.dir * r.climb;
    ctx.save();
    ctx.translate(mx + Math.cos(a) * rf, my + Math.sin(a) * rf);
    ctx.rotate(-r.dir * r.climb);
    ctx.scale(r.dir * u, u);
    const px = 1 / u;

    const run = r.run;
    // Running stretches it out, but only part of the way: it stays round.
    const stretch = 0.7 * run;
    const stride = r.phase;
    const breathe = 1 + 0.014 * Math.sin(time * 2.6 + i * 1.7);
    const bob = -0.016 * run * Math.abs(Math.sin(stride));
    const flex = 0.024 * run * Math.sin(stride);
    const sniffNod = r.sniff * (0.5 + 0.5 * Math.sin(time * 11));
    const pitch = -0.06 - 0.2 * r.perk - 0.07 * sniffNod - 0.18 * r.rear + 0.1 * run;
    const rearA = -REAR * r.rear;
    const cr = Math.cos(rearA);
    const sr = Math.sin(rearA);

    /** A point of the rat, posed: crouched or stretched, the head turned, the body bobbing and sitting up. */
    const tf = (x0: number, y0: number, x1: number, y1: number, head: number): P => {
      let x = x0 + (x1 - x0) * stretch;
      let y = (y0 + (y1 - y0) * stretch) * breathe;
      if (x < 0) x += flex * (-x / 0.42);
      if (head > 0) {
        const ha = pitch * head;
        const dx = x - NECK[0];
        const dy = y - NECK[1];
        x = NECK[0] + dx * Math.cos(ha) - dy * Math.sin(ha);
        y = NECK[1] + dx * Math.sin(ha) + dy * Math.cos(ha);
      }
      y += bob;
      if (r.rear > 0.001) {
        const dx = x - HAUNCH[0];
        const dy = y - HAUNCH[1];
        x = HAUNCH[0] + dx * cr - dy * sr;
        y = HAUNCH[1] + dx * sr + dy * cr;
      }
      return [x, y];
    };

    // Its shadow on the rungs.
    softEllipse(0, -0.005, 0.44, 0.06, C.shadow, 0.24);

    drawTail(r, i, tf);

    // Behind the body: the far legs and ear, a shade darker, and the near foreleg's top.
    drawLegs(r, tf, stride + 0.9, [0.04, -0.014], true, 'under');
    drawLegs(r, tf, stride, [0, 0], false, 'under');
    const ear = tf(0.19, -0.36, 0.24, -0.33, 1);
    const twitchAge = time - r.earAt;
    const twitch = twitchAge < 0.45 ? Math.sin(twitchAge * 38) * 0.22 * (1 - twitchAge / 0.45) : 0;
    const earTurn = -0.35 + twitch + 0.3 * r.perk - pitch * 0.5;
    drawEar(ear[0] + 0.055, ear[1] - 0.004, earTurn + 0.15, 1 + 0.08 * r.perk, true, px);

    // The body: one smooth outline, shaded like glazed porcelain.
    const pts = OUTLINE.map(([x0, y0, x1, y1, head]) => tf(x0, y0, x1, y1, head));
    const body = smoothClosed(pts);
    const top = Math.min(...pts.map((p) => p[1]));
    const fill = ctx.createLinearGradient(0, top, 0, 0);
    fill.addColorStop(0, rgba(C.hi));
    fill.addColorStop(0.45, rgba(C.hi));
    fill.addColorStop(0.8, rgba(C.mid));
    fill.addColorStop(1, rgba(C.sh));
    ctx.fillStyle = fill;
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    ctx.lineJoin = 'round';
    for (const [lw, al] of [
      [0.11, 0.14],
      [0.06, 0.18],
      [0.026, 0.24],
    ]) {
      ctx.strokeStyle = rgba(C.sh, al);
      ctx.lineWidth = lw;
      ctx.stroke(body);
    }
    // Glaze: a bright patch on the rump and one on the brow.
    const rump = tf(-0.22, -0.35, -0.24, -0.3, 0);
    const shine = ctx.createRadialGradient(rump[0], rump[1], 0, rump[0], rump[1], 0.14);
    shine.addColorStop(0, rgba(WHITE, 0.95));
    shine.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = shine;
    ctx.fillRect(rump[0] - 0.2, rump[1] - 0.2, 0.4, 0.4);
    const brow = tf(0.27, -0.31, 0.32, -0.285, 1);
    const shine2 = ctx.createRadialGradient(brow[0], brow[1], 0, brow[0], brow[1], 0.08);
    shine2.addColorStop(0, rgba(WHITE, 0.9));
    shine2.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = shine2;
    ctx.fillRect(brow[0] - 0.1, brow[1] - 0.1, 0.2, 0.2);
    // The haunch, drawn as a soft curve on the rump.
    const t0 = tf(-0.34, -0.25, -0.36, -0.22, 0);
    const t1 = tf(-0.2, -0.24, -0.22, -0.21, 0);
    const t2 = tf(-0.12, -0.07, -0.13, -0.08, 0);
    ctx.strokeStyle = rgba(C.sh, 0.45);
    ctx.lineWidth = 0.014;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t0[0], t0[1]);
    ctx.quadraticCurveTo(t1[0], t1[1], t2[0], t2[1]);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = rgba(C.line, 0.6);
    ctx.lineWidth = Math.max(px * 1.1, 0.011);
    ctx.lineJoin = 'round';
    ctx.stroke(body);

    // The near legs, the bandaged one at the back.
    drawLegs(r, tf, stride, [0, 0], false, 'over');

    // The near ear, the face.
    drawEar(ear[0], ear[1], earTurn, 1 + 0.12 * r.perk, false, px);
    const cheek = tf(0.335, -0.195, 0.385, -0.19, 1);
    const blush = ctx.createRadialGradient(cheek[0], cheek[1], 0, cheek[0], cheek[1], 0.055);
    blush.addColorStop(0, rgba(C.pink, 0.4));
    blush.addColorStop(1, rgba(C.pink, 0));
    ctx.fillStyle = blush;
    ctx.fillRect(cheek[0] - 0.06, cheek[1] - 0.06, 0.12, 0.12);
    const eye = tf(0.35, -0.268, 0.4, -0.25, 1);
    const blinkAge = time - r.blinkAt;
    const eyeR = 0.034 * (1 + 0.12 * r.perk);
    if (blinkAge < 0.13) {
      ctx.strokeStyle = rgba(C.eye, 0.85);
      ctx.lineWidth = Math.max(px * 1.2, 0.011);
      ctx.beginPath();
      ctx.arc(eye[0], eye[1] - 0.004, eyeR, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(eye[0], eye[1], eyeR, 0, Math.PI * 2);
      ctx.fillStyle = rgba(C.eye);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eye[0] + 0.009, eye[1] - 0.01, eyeR * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = rgba(WHITE, 0.95);
      ctx.fill();
    }
    // Whiskers, which twitch as it sniffs, and the nose.
    const snout = tf(0.43, -0.19, 0.48, -0.185, 1);
    const wig = r.sniff * Math.sin(time * 26) * 0.012;
    ctx.strokeStyle = rgba(C.line, 0.4);
    ctx.lineWidth = Math.max(px * 0.8, 0.006);
    ctx.beginPath();
    for (const k of [-1, 0, 1]) {
      ctx.moveTo(snout[0], snout[1] + 0.008);
      ctx.quadraticCurveTo(
        snout[0] + 0.08,
        snout[1] + 0.005 + k * 0.025 + wig,
        snout[0] + 0.15,
        snout[1] + 0.02 + k * 0.05 + wig
      );
    }
    ctx.stroke();
    const nose = pts[0];
    const noseWig = r.sniff * Math.sin(time * 26) * 0.006;
    ctx.beginPath();
    ctx.arc(nose[0] - 0.006, nose[1] + 0.004 + noseWig, 0.022, 0, Math.PI * 2);
    ctx.fillStyle = rgba(C.pink);
    ctx.fill();
    ctx.strokeStyle = rgba(mix(C.pink, ink, 0.35), 0.6);
    ctx.lineWidth = Math.max(px * 0.8, 0.006);
    ctx.stroke();
    ctx.restore();
  }

  function drawEar(x: number, y: number, turn: number, scale: number, far: boolean, px: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.ellipse(0, -0.045, 0.066, 0.075, 0, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(-0.02, -0.07, 0, 0, -0.045, 0.08);
    g.addColorStop(0, rgba(far ? C.mid : C.hi));
    g.addColorStop(1, rgba(far ? C.sh : C.mid));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = rgba(C.line, 0.6);
    ctx.lineWidth = Math.max(px * 1.1, 0.011);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0.012, -0.04, 0.038, 0.05, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(far ? mix(C.pink, C.sh, 0.4) : C.pinkIn, 0.9);
    ctx.fill();
    ctx.restore();
  }

  /**
   * A pair of legs on one side: a hind leg and foot (bandaged, on the near
   * side) and a foreleg and paw. The near side comes in two layers: `under`
   * the body (the foreleg, so only its lower part shows) and `over` it (the
   * hind leg with its bandage, and the paws when they are held up to the
   * chest). The far side is all `under`.
   */
  function drawLegs(
    r: Rat,
    tf: (x0: number, y0: number, x1: number, y1: number, head: number) => P,
    stride: number,
    off: P,
    far: boolean,
    layer: 'under' | 'over'
  ) {
    const run = r.run;
    const px = 1 / u;
    // The rungs curve up at either end: the floor's height under a point.
    const rho = (Rw * 0.985) / u;
    const floor = (x: number) => -(rho - Math.sqrt(Math.max(0, rho * rho - x * x)));
    const skin = far ? mix(C.mid, C.sh, 0.5) : C.mid;
    const foot = far ? mix(C.foot, C.sh, 0.45) : C.foot;
    const edge = rgba(C.line, far ? 0.45 : 0.6);
    const lw = Math.max(px * 1.1, 0.011);
    const limb = (a: P, b: P, thick: number, colour: RGB) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = edge;
      ctx.lineWidth = thick + lw * 2;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      ctx.strokeStyle = rgba(colour);
      ctx.lineWidth = thick;
      ctx.stroke();
    };

    // The foreleg: from under the chest down to a small paw, held up to the chest when it sits up.
    const fswing = Math.sin(stride + Math.PI) * run;
    const flift = Math.max(0, Math.cos(stride + Math.PI)) * run;
    const shoulder = tf(0.12, -0.15, 0.14, -0.14, 0);
    const pawX = 0.17 + 0.08 * fswing + off[0];
    let paw: P = [pawX, floor(pawX) - 0.018 - 0.05 * flift + off[1]];
    const tuck = tf(0.25, -0.15, 0.28, -0.14, 0.3);
    paw = lerp(paw, [tuck[0] + off[0], tuck[1] + off[1]], r.rear);
    const held = r.rear > 0.4;
    if (layer === 'under') limb(shoulder, [paw[0] - 0.008, paw[1] - 0.016], 0.046, skin);
    if ((layer === 'under') !== (held && !far)) {
      ctx.beginPath();
      ctx.ellipse(paw[0] + 0.008, paw[1] - 0.004, 0.03, 0.019, held ? -0.5 : 0, 0, Math.PI * 2);
      ctx.fillStyle = rgba(foot);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    if (layer === 'under' && !far) return;

    // The hind leg: the foot flat on the rungs (lifted and swung when running), the shin up to the knee.
    const swing = Math.sin(stride) * run;
    const lift = Math.max(0, Math.cos(stride)) * run;
    const hip = tf(-0.21, -0.18, -0.23, -0.16, 0);
    const toeX = -0.08 + 0.11 * swing + off[0];
    const toe: P = [toeX, floor(toeX) - 0.014 - 0.05 * lift + off[1]];
    const heel: P = [toe[0] - 0.15, floor(toe[0] - 0.15) - 0.022 - 0.045 * lift + off[1]];
    const knee: P = [(hip[0] + heel[0]) / 2 + 0.07 + off[0], (hip[1] + heel[1]) / 2 + 0.015];
    limb(heel, knee, 0.07, skin);
    limb(heel, toe, 0.036, foot);
    if (!far) {
      // The bandage, wound round the shin.
      const b = lerp(heel, knee, 0.5);
      const ang = Math.atan2(knee[1] - heel[1], knee[0] - heel[0]);
      ctx.save();
      ctx.translate(b[0], b[1]);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.roundRect(-0.045, -0.052, 0.09, 0.104, 0.018);
      ctx.fillStyle = rgba(WHITE);
      ctx.fill();
      ctx.strokeStyle = rgba(C.line, 0.7);
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.strokeStyle = rgba(C.steelLight, 0.9);
      ctx.lineWidth = Math.max(px * 0.9, 0.008);
      ctx.beginPath();
      for (const k of [-0.016, 0.016]) {
        ctx.moveTo(k - 0.012, -0.048);
        ctx.lineTo(k + 0.012, 0.048);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  /** The tail: from the rump, back along the wheel's curve, the tip lifting a little. */
  function drawTail(
    r: Rat,
    i: number,
    tf: (x0: number, y0: number, x1: number, y1: number, head: number) => P
  ) {
    const rho = (Rw * 0.985) / u;
    const base = tf(-0.37, -0.15, -0.39, -0.14, 0);
    const n = 16;
    const len = 0.62;
    const d0 = Math.asin(Math.min(0.95, 0.43 / rho));
    const sway = Math.sin(time * 1.3 + i * 2.1);
    const pts: P[] = [];
    for (let k = 0; k <= n; k += 1) {
      const s = k / n;
      const d = d0 + (len / rho) * s;
      const fx = -rho * Math.sin(d);
      const fy = -rho * (1 - Math.cos(d));
      // It lies along the rungs, then its last third curls up off them.
      const curl = Math.max(0, s - 0.6) / 0.4;
      const up = 0.015 + (0.03 + 0.03 * r.run) * s * s + (0.16 + 0.04 * sway) * curl * curl;
      const floor: P = [fx + Math.sin(d) * up, fy - Math.cos(d) * up];
      const e = Math.min(1, s / 0.22);
      pts.push(lerp(base, floor, e * e * (3 - 2 * e)));
    }
    const left: P[] = [];
    const right: P[] = [];
    for (let k = 0; k <= n; k += 1) {
      const a = pts[Math.max(0, k - 1)];
      const b = pts[Math.min(n, k + 1)];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const m = Math.hypot(dx, dy) || 1;
      const half = (0.042 * (1 - k / n) + 0.009) / 2;
      left.push([pts[k][0] - (dy / m) * half, pts[k][1] + (dx / m) * half]);
      right.push([pts[k][0] + (dy / m) * half, pts[k][1] - (dx / m) * half]);
    }
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (const p of left) ctx.lineTo(p[0], p[1]);
    for (let k = n; k >= 0; k -= 1) ctx.lineTo(right[k][0], right[k][1]);
    ctx.closePath();
    ctx.fillStyle = rgba(C.pink);
    ctx.fill();
    ctx.strokeStyle = rgba(C.line, 0.45);
    ctx.lineWidth = Math.max(1 / u, 0.009);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  /** The vial of BPC-157 at the foot of the dosed rat's wheel: glass, a crimped cap, the peptide glowing inside. */
  function drawVial() {
    const v = vialBox();
    const { x, w, h, bottom } = v;
    const mid = x + w / 2;
    const breath = 0.88 + 0.12 * Math.sin(time * 1.3);
    const power = breath + 0.45 * vialLit;

    softEllipse(
      mid,
      bottom - 0.4 * h,
      (0.26 + 0.07 * vialLit) * S,
      (0.24 + 0.05 * vialLit) * S,
      C.glow,
      0.2 * power
    );
    softEllipse(mid + 0.015 * S, bottom + 0.003 * S, 0.07 * S, 0.012 * S, C.shadow, 0.5);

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

    const level = bottom - h * 0.58;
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
      bottom - h * 0.32,
      w * 0.28,
      h * 0.1,
      mix(C.glow, WHITE, 0.6),
      0.35 + 0.35 * vialLit
    );
    ctx.restore();

    // Graduation marks on the glass.
    ctx.strokeStyle = rgba(C.glassEdge, 0.45);
    ctx.lineWidth = Math.max(0.75, 0.003 * S);
    ctx.beginPath();
    for (let k = 1; k <= 4; k += 1) {
      const gy = bottom - h * (0.1 + k * 0.11);
      ctx.moveTo(x + w * 0.14, gy);
      ctx.lineTo(x + w * (k % 2 ? 0.3 : 0.4), gy);
    }
    ctx.stroke();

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
  }

  return play(canvas, scene, options);
};
