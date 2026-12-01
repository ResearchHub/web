import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Hero option R, "Island observatory": a low-poly island floating in a dusky
 * night, drawn in true isometric projection with flat-shaded faces, like a
 * level of a small puzzle game. A grass top with two cone trees, a lamp and a
 * stone path up two steps to an observatory: a faceted drum and dome with a
 * shuttered slit. Below the island hang loose shards of rock over a soft
 * glow; far off float two smaller islands.
 *
 * The game: tap the dome. It turns on its drum until the slit faces the
 * field, the shutter slides open, a truss telescope tilts up out of the
 * slit, and in the circle of sky it looks at the nine points light one by
 * one; a row of nine slots under the circle counts them. Tap again and it
 * all runs back and plays once more. Left alone it plays itself, holds, and
 * plays again. Hovering the dome lights its rim and shows a "tap" marker.
 */

type RGB = [number, number, number];
type V3 = [number, number, number];
type P2 = { x: number; y: number };

function rgb(hex: string): RGB {
  const h = hex.trim().replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];

const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;

const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Toward the viewer, for this projection: what faces it is seen. */
const VIEW = norm([1, 1, 1]);
/** The moonlight, from up and to the left of the picture. */
const LIGHT = norm([-0.15, 0.8, 0.95]);

/** A polygon's outward normal (Newell), turned to face away from `inside`. */
function normalOf(points: V3[], inside: V3): V3 {
  let nx = 0;
  let ny = 0;
  let nz = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const n = norm([nx, ny, nz]);
  const c = centre(points);
  return dot(n, sub(c, inside)) < 0 ? [-n[0], -n[1], -n[2]] : n;
}

function centre(points: V3[]): V3 {
  const c: V3 = [0, 0, 0];
  for (const p of points) {
    c[0] += p[0];
    c[1] += p[1];
    c[2] += p[2];
  }
  return [c[0] / points.length, c[1] / points.length, c[2] / points.length];
}

/** How lit a face is, 0 to 1, by the moonlight. */
const lit = (n: V3) => clamp01(0.5 + 0.55 * dot(n, LIGHT));

/** Convex hull of screen points (monotone chain). */
function hull(points: P2[]): P2[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const crossZ = (o: P2, a: P2, b: P2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: P2[] = [];
  for (const q of p) {
    while (lower.length >= 2 && crossZ(lower[lower.length - 2], lower[lower.length - 1], q) <= 0)
      lower.pop();
    lower.push(q);
  }
  const upper: P2[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && crossZ(upper[upper.length - 2], upper[upper.length - 1], q) <= 0)
      upper.pop();
    upper.push(q);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

// The play, in seconds of its own sequence.
const TURN_END = 1.5;
const SHUTTER = [1.45, 2.45] as const;
const RAISE = [2.2, 3.4] as const;
const FIELD = [3.1, 3.8] as const;
const FIRST_POINT = 3.8;
const POINT_GAP = 0.3;
const POP = 0.4;
const SEQ_END = FIRST_POINT + 8 * POINT_GAP + POP;
/** How long the island waits, closed, before it plays (at first and between plays). */
const FIRST_WAIT = 0.5;
const REPLAY_WAIT = 1.6;
/** How long the nine stay lit before the island plays again by itself. */
const HOLD = 7;
/** Where the slit starts its turn: round the back of the dome. */
const AZ_FROM = -2.1;
/** Where it stops: turned partly toward the viewer, so the telescope shows in it. */
const AZ_TO = 0.42;

// The island's pieces, in world units (the island is about 1 across from its middle).
const OBS: V3 = [-0.22, -0.22, 0];
const PLINTH_R = 0.6;
const PLINTH_H = 0.12;
const DRUM_R = 0.42;
const DRUM_H = 0.44;
const DOME_R = 0.44;
const DOME_Z = PLINTH_H + DRUM_H;

interface Island {
  top: V3[];
  mid: V3[];
  low: V3[];
  tip: V3;
}

/** A jittered low-poly island of rock, its rings from the grass down to the tip. */
function makeIsland(seed: number, sides: number, depth: number): Island {
  const rand = mulberry(seed);
  const ring = (radius: number, z: number, turn: number, jitter: number): V3[] =>
    Array.from({ length: sides }, (_, i) => {
      const a = ((i + turn) / sides) * Math.PI * 2 + (rand() - 0.5) * 0.2;
      const r = radius * (1 - jitter / 2 + rand() * jitter);
      return [Math.cos(a) * r, Math.sin(a) * r, z + (rand() - 0.5) * 0.05];
    });
  return {
    top: ring(1, 0, 0, 0.12).map((p) => [p[0], p[1], 0] as V3),
    mid: ring(0.8, -0.42 * depth, 0.5, 0.2),
    low: ring(0.4, -1.08 * depth, 0, 0.3),
    tip: [(rand() - 0.5) * 0.15, (rand() - 0.5) * 0.15, -1.62 * depth],
  };
}

export const createDiorama: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const accent = rgb(options.accent);
  const ground = rgb(options.ground);

  // A dusky game palette: indigo sky, mauve rock, teal grass, pale stone.
  const skyTop = mix(rgb('#0f0d28'), ground, 0.25);
  const skyMid = rgb('#241c49');
  const skyLow = rgb('#4a3263');
  const haze = rgb('#c06a86');
  const rockLight = rgb('#a597cc');
  const rockDark = rgb('#2c2549');
  const grassLight = rgb('#79d6b4');
  const grassDark = rgb('#2b7c6f');
  const lipLight = rgb('#4fae95');
  const lipDark = rgb('#1f5a55');
  const stoneLight = rgb('#ece6f6');
  const stoneDark = rgb('#7d71a6');
  const domeLight = rgb('#fbf8ff');
  const domeDark = rgb('#8a80b6');
  const shutterLight = rgb('#d9d1ee');
  const shutterDark = rgb('#6f6599');
  const inside = rgb('#1a1434');
  const treeLight = rgb('#4fbf9f');
  const treeDark = rgb('#185a52');
  const trunk = rgb('#6c4a5e');
  const steelLight = rgb('#f1eef9');
  const steelDark = rgb('#5d5487');
  const warm = mix(accent, WHITE, 0.35);
  const glowTeal = rgb('#3fb3a5');

  const island = makeIsland(11, 9, 1);
  const far = [
    { isle: makeIsland(23, 7, 0.9), fx: 0.62, fy: 0.3, scale: 0.26, phase: 1.3 },
    { isle: makeIsland(37, 6, 0.8), fx: 0.985, fy: 0.74, scale: 0.34, phase: 2.6 },
  ];
  const shards: { at: V3; size: number; phase: number; turn: number }[] = [
    { at: [0.95, 0.35, -1.95], size: 0.16, phase: 0.4, turn: 0.3 },
    { at: [-0.75, 0.7, -2.15], size: 0.12, phase: 1.9, turn: 1.1 },
    { at: [0.25, -0.95, -2.5], size: 0.1, phase: 3.1, turn: 2.0 },
  ];

  // The sky's calm stars: few and large, a handful with four points.
  const starRand = mulberry(5);
  const stars = Array.from({ length: 34 }, () => ({
    x: 0.3 + starRand() * 0.7,
    y: starRand() * 0.78,
    size: 0.6 + starRand() * 1.3,
    phase: starRand() * Math.PI * 2,
    speed: 0.4 + starRand() * 0.8,
    spark: starRand() < 0.18,
  }));
  // The nine, across the field, and a few faint stars of the field itself.
  const nineRand = mulberry(9);
  const nine = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8 - 0.5;
    return { x: t * 1.42 + (nineRand() - 0.5) * 0.08, y: -t * 0.58 + (nineRand() - 0.5) * 0.14 };
  });
  const fieldStars = Array.from({ length: 16 }, () => {
    const a = nineRand() * Math.PI * 2;
    const r = Math.sqrt(nineRand()) * 0.88;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, size: 0.5 + nineRand() * 0.7 };
  });

  let width = 1;
  let height = 1;
  let dpr = 1;
  let phone = false;
  let time = 0;

  // The layout, set on resize: the island's origin and unit, the field.
  let ox = 0;
  let oy = 0;
  let unit = 1;
  let field = { x: 0, y: 0, r: 1 };
  let bob = 0;

  // The game.
  let seq = 0;
  let dir: -1 | 0 | 1 = 0;
  let wait = FIRST_WAIT;
  let waited = 0;
  let held = 0;
  let lastTap = -100;
  let hover = false;
  let glow = 0;
  let hint = 0;
  let hoverGlow = 0;
  let screenH = 1;

  let sky: HTMLCanvasElement | null = null;

  const project = (p: V3, o = { x: ox, y: oy + bob }, u = unit): P2 => ({
    x: o.x + (p[0] - p[1]) * 0.8660254 * u,
    y: o.y + ((p[0] + p[1]) * 0.5 - p[2]) * u,
  });

  const path = (points: P2[]) => {
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  };

  /** Fills a flat face, stroked in its own colour so neighbours meet without seams. */
  const face = (points: P2[], colour: string) => {
    path(points);
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    ctx.fill();
    ctx.stroke();
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      const s = Math.min(height, screenH);
      unit = Math.min(width * 0.16, s * 0.07);
      ox = width * 0.4;
      oy = Math.min(s * 0.255, s * 0.4 - 1.75 * unit);
      field = { x: width * 0.77, y: Math.max(118, s * 0.15), r: width * 0.12 };
    } else {
      unit = Math.min(width * 0.1, height * 0.165);
      ox = width * 0.745;
      oy = height * 0.56;
      field = { x: width * 0.872, y: height * 0.21, r: Math.min(width * 0.068, height * 0.12) };
    }
    drawSky();
  };

  /** The still sky: its gradient and a low haze, once per size. */
  const drawSky = () => {
    sky ??= document.createElement('canvas');
    sky.width = Math.round(width * dpr);
    sky.height = Math.round(height * dpr);
    const c = sky.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bottom = phone ? screenH * 0.45 : height;
    const g = c.createLinearGradient(0, 0, 0, bottom);
    g.addColorStop(0, css(skyTop));
    g.addColorStop(0.55, css(skyMid));
    g.addColorStop(1, css(skyLow));
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
    // A pink haze low behind the island, a teal one under it.
    const hx = ox;
    const hy = oy + unit * 0.9;
    const h1 = c.createRadialGradient(hx, hy, 0, hx, hy, unit * 3.4);
    h1.addColorStop(0, css(haze, 0.32));
    h1.addColorStop(1, css(haze, 0));
    c.fillStyle = h1;
    c.fillRect(0, 0, width, height);
  };

  // -- The island and its pieces ---------------------------------------

  /** The rock and grass of one island, with its origin and unit. */
  const drawIsland = (isle: Island, o: P2, u: number, fade: number) => {
    const P = (p: V3) => project(p, o, u);
    const tint = (c: RGB) => mix(c, skyMid, fade);
    const middle: V3 = [0, 0, -0.6];
    const faces: { pts: V3[]; kind: 'rock' | 'lip' }[] = [];
    const n = isle.top.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      // The grass lip: a thin band at the top of each upper face.
      const a = isle.top[i];
      const b = isle.top[j];
      const ma = isle.mid[i];
      const mb = isle.mid[j];
      const at = (p: V3, q: V3, t: number): V3 => [
        p[0] + (q[0] - p[0]) * t,
        p[1] + (q[1] - p[1]) * t,
        p[2] + (q[2] - p[2]) * t,
      ];
      const la = at(a, ma, 0.22);
      const lb = at(b, mb, 0.22);
      faces.push({ pts: [a, b, lb, la], kind: 'lip' });
      faces.push({ pts: [la, lb, mb, ma], kind: 'rock' });
      faces.push({ pts: [isle.mid[i], isle.mid[j], isle.low[i]], kind: 'rock' });
      faces.push({ pts: [isle.mid[j], isle.low[j], isle.low[i]], kind: 'rock' });
      faces.push({ pts: [isle.low[i], isle.low[j], isle.tip], kind: 'rock' });
    }
    const shown = faces
      .map((f) => ({ ...f, n: normalOf(f.pts, middle), depth: dot(centre(f.pts), VIEW) }))
      .filter((f) => dot(f.n, VIEW) > 0)
      .sort((p, q) => p.depth - q.depth);
    ctx.lineWidth = 0.7;
    ctx.lineJoin = 'round';
    for (const f of shown) {
      const k = lit(f.n);
      // Lower faces fall into shadow, as if lit from above.
      const low = clamp01(-centre(f.pts)[2] / 1.6);
      const colour =
        f.kind === 'lip'
          ? mix(lipDark, lipLight, k)
          : mix(rockDark, rockLight, k * (1 - low * 0.55));
      face(f.pts.map(P), css(tint(colour)));
    }
    // The grass top, with a lighter rim where it meets the lip.
    const top = isle.top.map(P);
    const g = ctx.createLinearGradient(top[0].x, top[0].y - u, top[0].x - u, top[0].y + u);
    g.addColorStop(0, css(tint(mix(grassDark, grassLight, 0.62))));
    g.addColorStop(1, css(tint(mix(grassDark, grassLight, 0.82))));
    path(top);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = css(tint(grassLight), 0.6);
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  /** A box from `p` (its lowest corner toward the back) by `size`, flat-shaded. */
  const drawBox = (p: V3, size: V3, light: RGB, dark: RGB) => {
    const [x, y, z] = p;
    const [dx, dy, dz] = size;
    const P = (q: V3) => project(q);
    const topC = mix(dark, light, lit([0, 0, 1]));
    const xC = mix(dark, light, lit([1, 0, 0]));
    const yC = mix(dark, light, lit([0, 1, 0]));
    face(
      [
        [x + dx, y, z],
        [x + dx, y + dy, z],
        [x + dx, y + dy, z + dz],
        [x + dx, y, z + dz],
      ].map((q) => P(q as V3)),
      css(xC)
    );
    face(
      [
        [x, y + dy, z],
        [x + dx, y + dy, z],
        [x + dx, y + dy, z + dz],
        [x, y + dy, z + dz],
      ].map((q) => P(q as V3)),
      css(yC)
    );
    face(
      [
        [x, y, z + dz],
        [x + dx, y, z + dz],
        [x + dx, y + dy, z + dz],
        [x, y + dy, z + dz],
      ].map((q) => P(q as V3)),
      css(topC)
    );
  };

  /** An upright prism of `sides` round `c`, its visible sides and its top. */
  const drawPrism = (
    c: V3,
    r: number,
    sides: number,
    z0: number,
    z1: number,
    light: RGB,
    dark: RGB,
    turn = 0,
    withTop = true
  ) => {
    const ring = (z: number): V3[] =>
      Array.from({ length: sides }, (_, i) => {
        const a = turn + (i / sides) * Math.PI * 2;
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z];
      });
    const lo = ring(z0);
    const hi = ring(z1);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const a = turn + ((i + 0.5) / sides) * Math.PI * 2;
      const n: V3 = [Math.cos(a), Math.sin(a), 0];
      if (dot(n, VIEW) <= 0) continue;
      face(
        [lo[i], lo[j], hi[j], hi[i]].map((p) => project(p)),
        css(mix(dark, light, lit(n)))
      );
    }
    if (withTop)
      face(
        hi.map((p) => project(p)),
        css(mix(dark, light, lit([0, 0, 1])))
      );
  };

  /** A low-poly cone tree: trunk, then two stacked cones. */
  const drawTree = (at: V3, s: number) => {
    drawPrism([at[0], at[1], 0], 0.035 * s, 5, 0, 0.14 * s, mix(trunk, WHITE, 0.2), trunk);
    const cone = (z0: number, r: number, h: number, turn: number) => {
      const sides = 7;
      const apex: V3 = [at[0], at[1], z0 + h];
      const ring: V3[] = Array.from({ length: sides }, (_, i) => {
        const a = turn + (i / sides) * Math.PI * 2;
        return [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, z0];
      });
      // The underside first, then the lit sides that face the view.
      face(
        ring.map((p) => project(p)),
        css(mix(treeDark, BLACK, 0.25))
      );
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const n = normalOf([ring[i], ring[j], apex], [at[0], at[1], z0 + h * 0.3]);
        if (dot(n, VIEW) <= 0) continue;
        face(
          [ring[i], ring[j], apex].map((p) => project(p)),
          css(mix(treeDark, treeLight, lit(n)))
        );
      }
    };
    cone(0.1 * s, 0.2 * s, 0.34 * s, 0.2);
    cone(0.3 * s, 0.14 * s, 0.3 * s, 0.6);
  };

  /** The lamp by the path: a post, a glowing lantern and its pool of light. */
  const drawLamp = (at: V3) => {
    const base = project([at[0], at[1], 0]);
    const top = project([at[0], at[1], 0.36]);
    const pool = ctx.createRadialGradient(base.x, base.y, 0, base.x, base.y, unit * 0.42);
    pool.addColorStop(0, css(accent, 0.38));
    pool.addColorStop(1, css(accent, 0));
    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.scale(1, 0.58);
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, unit * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = css(rgb('#3a3158'));
    ctx.lineWidth = Math.max(1.5, unit * 0.018);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    const halo = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, unit * 0.22);
    halo.addColorStop(0, css(warm, 0.75));
    halo.addColorStop(0.3, css(accent, 0.25));
    halo.addColorStop(1, css(accent, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(top.x - unit * 0.3, top.y - unit * 0.3, unit * 0.6, unit * 0.6);
    ctx.fillStyle = css(warm);
    const l = unit * 0.032;
    ctx.fillRect(top.x - l, top.y - l * 1.3, l * 2, l * 2.6);
    ctx.fillStyle = css(rgb('#3a3158'));
    ctx.fillRect(top.x - l * 1.5, top.y - l * 1.9, l * 3, l * 0.6);
  };

  /** The path's stone slabs, from the island's front edge to the steps. */
  const drawPath = () => {
    const from: V3 = [0.78, 0.5, 0];
    const to: V3 = [0.36, 0.22, 0];
    const slabs = 4;
    for (let i = 0; i < slabs; i++) {
      const t = i / (slabs - 1);
      const x = from[0] + (to[0] - from[0]) * t;
      const y = from[1] + (to[1] - from[1]) * t + Math.sin(t * 3) * 0.04;
      const s = 0.075;
      face(
        (
          [
            [x - s, y - s, 0.004],
            [x + s, y - s, 0.004],
            [x + s, y + s, 0.004],
            [x - s, y + s, 0.004],
          ] as V3[]
        ).map((p) => project(p)),
        css(mix(stoneDark, stoneLight, 0.72))
      );
    }
  };

  /** A shard of rock hanging below, turning slowly. */
  const drawShard = (s: (typeof shards)[number]) => {
    const lift = Math.sin(time * 0.8 + s.phase) * 0.06;
    const c: V3 = [s.at[0], s.at[1], s.at[2] + lift];
    const turn = s.turn + time * 0.15;
    const ring: V3[] = Array.from({ length: 5 }, (_, i) => {
      const a = turn + (i / 5) * Math.PI * 2;
      return [c[0] + Math.cos(a) * s.size, c[1] + Math.sin(a) * s.size, c[2]];
    });
    const up: V3 = [c[0], c[1], c[2] + s.size * 0.5];
    const down: V3 = [c[0], c[1], c[2] - s.size * 1.9];
    const faces: V3[][] = [];
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      faces.push([ring[i], ring[j], up]);
      faces.push([ring[j], ring[i], down]);
    }
    faces
      .map((f) => ({ f, n: normalOf(f, c), d: dot(centre(f), VIEW) }))
      .filter((x) => dot(x.n, VIEW) > 0)
      .sort((a, b) => a.d - b.d)
      .forEach((x) =>
        face(
          x.f.map((p) => project(p)),
          css(mix(rockDark, rockLight, lit(x.n) * 0.8))
        )
      );
  };

  // -- The observatory --------------------------------------------------

  const domeC = (): V3 => [OBS[0], OBS[1], DOME_Z];
  /** The telescope's pivot, on its pier above the dome's floor. */
  const PIVOT_H = 0.3 * DOME_R;
  const pivot = (): V3 => [OBS[0], OBS[1], DOME_Z + PIVOT_H];
  /** How far along the tube, from the pivot, it passes out through the dome. */
  const exitAt = (alt: number) => {
    const b = PIVOT_H * Math.sin(alt);
    return -b + Math.sqrt(b * b - PIVOT_H * PIVOT_H + DOME_R * DOME_R);
  };

  /** The slit's azimuth now: round the back, then turning to face the field. */
  const slitAz = () => AZ_FROM + (AZ_TO - AZ_FROM) * ramp(seq, 0, TURN_END);

  /** The telescope's altitude to look at the field from the dome's middle. */
  const aimAlt = () => {
    const p = project(pivot(), { x: ox, y: oy }, unit);
    const dx = field.x - p.x;
    const dy = field.y - p.y;
    // The tube's slope on screen, at the slit's final azimuth, for an altitude.
    const c = Math.cos(AZ_TO);
    const s = Math.sin(AZ_TO);
    if (dx <= 1) return 1.4;
    return Math.min(
      1.42,
      Math.max(0.5, Math.atan(0.5 * (c + s) - (0.8660254 * (c - s) * dy) / dx))
    );
  };

  /** How far the telescope has risen: it tilts up and runs out of the slit together. */
  const rise = () => ramp(seq, RAISE[0], RAISE[1]);
  const scopeAlt = () => aimAlt() - 0.4 * (1 - rise());
  /** The tube's reach from the pivot, short while parked inside the dome. */
  const reach = () => (0.78 + 0.84 * rise()) * DOME_R;

  const DOME_SIDES = 10;
  const DOME_BANDS = 4;

  /** One facet of the dome, by its longitude and latitude cells. */
  const domePoint = (az: number, lat: number): V3 => {
    const c = domeC();
    return [
      c[0] + Math.cos(lat) * Math.cos(az) * DOME_R,
      c[1] + Math.cos(lat) * Math.sin(az) * DOME_R,
      c[2] + Math.sin(lat) * DOME_R,
    ];
  };

  /** The telescope: fork, mirror box, open truss, top cage. Only parts beyond `from` along the tube. */
  const drawScope = (from: number) => {
    const c = pivot();
    const az = slitAz();
    const alt = scopeAlt();
    const D: V3 = [Math.cos(alt) * Math.cos(az), Math.cos(alt) * Math.sin(az), Math.sin(alt)];
    const E1: V3 = [-Math.sin(az), Math.cos(az), 0];
    const E2 = norm(cross(D, E1));
    const R = DOME_R;
    const at = (t: number, rad: number, a: number): V3 => [
      c[0] + D[0] * t + (E1[0] * Math.cos(a) + E2[0] * Math.sin(a)) * rad,
      c[1] + D[1] * t + (E1[1] * Math.cos(a) + E2[1] * Math.sin(a)) * rad,
      c[2] + D[2] * t + (E1[2] * Math.cos(a) + E2[2] * Math.sin(a)) * rad,
    ];
    const ring = (t: number, rad: number) =>
      Array.from({ length: 16 }, (_, i) => project(at(t, rad, (i / 16) * Math.PI * 2)));
    const rim = mix(steelLight, warm, 0.35 * glow);
    const px = (w: number) => Math.max(1, unit * w);

    const box0 = -0.36 * R;
    const box1 = 0.08 * R;
    const cage1 = reach();
    const cage0 = cage1 - 0.26 * R;
    const tubeR = 0.17 * R;

    if (from <= box0) {
      // The fork: two arms up from below to the tube's sides.
      ctx.strokeStyle = css(steelDark);
      ctx.lineWidth = px(0.028);
      ctx.lineCap = 'round';
      const foot = project([c[0], c[1], c[2] - PIVOT_H]);
      for (const side of [-1, 1]) {
        const arm = project([
          c[0] + E1[0] * tubeR * 1.35 * side,
          c[1] + E1[1] * tubeR * 1.35 * side,
          c[2],
        ]);
        ctx.beginPath();
        ctx.moveTo(foot.x, foot.y);
        ctx.lineTo(arm.x, arm.y);
        ctx.stroke();
      }
      // The mirror box.
      face(hull([...ring(box0, tubeR), ...ring(box1, tubeR)]), css(mix(steelDark, rim, 0.45)));
      path(ring(box1, tubeR));
      ctx.strokeStyle = css(rim, 0.8);
      ctx.lineWidth = px(0.006);
      ctx.stroke();
    }

    // The truss: four rods, crossed in two bays, and a ring between them.
    const t0 = Math.max(box1, from);
    if (t0 < cage0) {
      ctx.strokeStyle = css(rim);
      ctx.lineWidth = px(0.012);
      ctx.lineCap = 'round';
      const rods = [0.25, 0.75, 1.25, 1.75].map((k) => k * Math.PI);
      for (const a of rods) {
        const p = project(at(t0, tubeR * 0.86, a));
        const q = project(at(cage0, tubeR * 0.86, a));
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      }
      ctx.lineWidth = px(0.006);
      ctx.strokeStyle = css(rim, 0.7);
      const bays = [box1, (box1 + cage0) / 2, cage0];
      for (let b = 0; b < 2; b++) {
        if (bays[b + 1] < from) continue;
        for (let r = 0; r < 4; r++) {
          const a = rods[r];
          const bb = rods[(r + 1) % 4];
          const s = Math.max(bays[b], from);
          const p = project(at(s, tubeR * 0.86, a));
          const q = project(at(bays[b + 1], tubeR * 0.86, bb));
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
      if (bays[1] >= from) {
        path(ring(bays[1], tubeR * 0.9));
        ctx.lineWidth = px(0.008);
        ctx.strokeStyle = css(rim, 0.9);
        ctx.stroke();
      }
    }

    // The top cage, and its dark opening with the spider across it.
    face(hull([...ring(cage0, tubeR), ...ring(cage1, tubeR)]), css(rim));
    const mouth = ring(cage1, tubeR * 0.86);
    face(mouth, css(rgb('#141028')));
    ctx.strokeStyle = css(steelDark);
    ctx.lineWidth = px(0.004);
    ctx.beginPath();
    ctx.moveTo(mouth[0].x, mouth[0].y);
    ctx.lineTo(mouth[8].x, mouth[8].y);
    ctx.moveTo(mouth[4].x, mouth[4].y);
    ctx.lineTo(mouth[12].x, mouth[12].y);
    ctx.stroke();
    path(ring(cage1, tubeR));
    ctx.strokeStyle = css(mix(rim, WHITE, 0.4));
    ctx.lineWidth = px(0.007);
    ctx.stroke();
  };

  /** The telescope's open end on screen, for the beam. */
  const scopeMouth = () => {
    const c = pivot();
    const az = slitAz();
    const alt = scopeAlt();
    const t = reach();
    return project([
      c[0] + Math.cos(alt) * Math.cos(az) * t,
      c[1] + Math.cos(alt) * Math.sin(az) * t,
      c[2] + Math.sin(alt) * t,
    ]);
  };

  /** The dome: its inside through the slit, the telescope, the shell and the shutter. */
  const drawDome = () => {
    const az0 = slitAz();
    const step = (Math.PI * 2) / DOME_SIDES;
    const open = ramp(seq, SHUTTER[0], SHUTTER[1]);
    const c = domeC();
    type Facet = { pts: V3[]; n: V3; depth: number; slit: boolean };
    const facets: Facet[] = [];
    for (let k = 0; k < DOME_SIDES; k++) {
      const a0 = az0 + (k - 0.5) * step;
      const a1 = a0 + step;
      for (let b = 0; b < DOME_BANDS; b++) {
        const l0 = (b / DOME_BANDS) * (Math.PI / 2);
        const l1 = ((b + 1) / DOME_BANDS) * (Math.PI / 2);
        const pts =
          b === DOME_BANDS - 1
            ? [domePoint(a0, l0), domePoint(a1, l0), domePoint(0, Math.PI / 2)]
            : [domePoint(a0, l0), domePoint(a1, l0), domePoint(a1, l1), domePoint(a0, l1)];
        facets.push({ pts, n: normalOf(pts, c), depth: dot(centre(pts), VIEW), slit: k === 0 });
      }
    }
    // The inside, seen through the slit: dark, warmed by a lamp as it opens.
    const insideC = mix(inside, mix(accent, BLACK, 0.45), 0.55 * glow);
    face(
      Array.from({ length: DOME_SIDES }, (_, i) => {
        const a = (i / DOME_SIDES) * Math.PI * 2;
        const r = DOME_R * 0.94;
        return project([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]]);
      }),
      css(mix(insideC, BLACK, 0.35))
    );
    facets
      .filter((f) => dot(f.n, VIEW) < 0)
      .sort((p, q) => p.depth - q.depth)
      .forEach((f) => {
        const k = clamp01(0.5 - 0.5 * dot(f.n, LIGHT));
        face(
          f.pts.map((p) => project(p)),
          css(mix(insideC, mix(insideC, WHITE, 0.08), k))
        );
      });
    if (open > 0.02) drawScope(-Infinity);

    const front = facets.filter((f) => dot(f.n, VIEW) >= 0).sort((p, q) => p.depth - q.depth);
    for (const f of front) {
      if (f.slit) continue;
      const k = lit(f.n);
      // A rim of warm light along the slit's edges once it opens.
      face(
        f.pts.map((p) => project(p)),
        css(mix(domeDark, domeLight, k))
      );
    }
    // The slit's shutter, in thin bands from the base; the open part is gone.
    const openLat = Math.PI / 2 + 0.02 - (Math.PI / 2 - 0.2) * open;
    const a0 = az0 - step / 2;
    const a1 = az0 + step / 2;
    const slitN: V3 = norm([Math.cos(az0), Math.sin(az0), 0.6]);
    if (dot(slitN, VIEW) > -0.4) {
      const strips = 18;
      for (let s = 0; s < strips; s++) {
        const l0 = (s / strips) * (Math.PI / 2);
        const l1 = ((s + 1) / strips) * (Math.PI / 2);
        if (l1 > openLat) break;
        const pts = [domePoint(a0, l0), domePoint(a1, l0), domePoint(a1, l1), domePoint(a0, l1)];
        const n = normalOf(pts, c);
        if (dot(n, VIEW) < 0) continue;
        face(
          pts.map((p) => project(p)),
          css(mix(shutterDark, shutterLight, lit(n)))
        );
      }
      // Where the shutter has slid back, its edge catches the warm light.
      if (open > 0.02 && openLat < Math.PI / 2) {
        const e0 = project(domePoint(a0, openLat));
        const e1 = project(domePoint(a1, openLat));
        ctx.strokeStyle = css(warm, 0.8 * glow);
        ctx.lineWidth = Math.max(1, unit * 0.01);
        ctx.beginPath();
        ctx.moveTo(e0.x, e0.y);
        ctx.lineTo(e1.x, e1.y);
        ctx.stroke();
      }
      // The slit's two rails, up the dome.
      ctx.strokeStyle = css(shutterDark, 0.9);
      ctx.lineWidth = Math.max(1, unit * 0.008);
      // Only where the rail is on the near side of the dome.
      for (const a of [a0, a1]) {
        ctx.beginPath();
        let down = false;
        for (let s = 0; s <= 16; s++) {
          const l = (s / 16) * (Math.PI / 2);
          const seen = Math.cos(l) * (Math.cos(a) + Math.sin(a)) + Math.sin(l) > 0.02;
          const p = project(domePoint(a, l));
          if (seen && down) ctx.lineTo(p.x, p.y);
          else if (seen) ctx.moveTo(p.x, p.y);
          down = seen;
        }
        ctx.stroke();
      }
    }
    // The tube where it stands out of the dome, over the shell.
    if (open > 0.02) drawScope(exitAt(scopeAlt()) + 0.02);
  };

  /** The outline of the dome on screen: its upper circle and its front base. */
  const domeOutline = () => {
    const c = project(domeC());
    const r = DOME_R * 1.2247449 * unit;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, Math.PI, 0);
    ctx.ellipse(c.x, c.y, r, DOME_R * 0.7071 * unit, 0, 0, Math.PI);
    ctx.closePath();
    return { c, r };
  };

  const drawObservatory = () => {
    const [x, y] = OBS;
    // The plinth, two steps up to it, the drum with its door and windows.
    drawPrism([x, y, 0], PLINTH_R, 8, 0, PLINTH_H, stoneLight, stoneDark, Math.PI / 8);
    drawBox([0.2, 0.06, 0], [0.12, 0.24, PLINTH_H * 0.5], stoneLight, stoneDark);
    drawBox([0.32, 0.08, 0], [0.1, 0.2, PLINTH_H * 0.25], stoneLight, stoneDark);
    const sides = 12;
    drawPrism(
      [x, y, 0],
      DRUM_R,
      sides,
      PLINTH_H,
      DOME_Z,
      stoneLight,
      mix(stoneDark, BLACK, 0.1),
      0,
      false
    );
    // A band of trim at the top of the drum.
    drawPrism(
      [x, y, 0],
      DRUM_R * 1.04,
      sides,
      DOME_Z - 0.04,
      DOME_Z,
      domeLight,
      domeDark,
      0,
      false
    );
    // The door, facing the path, and two windows round the drum: lit from within.
    const onDrum = (az: number, w: number, z0: number, z1: number) => {
      const p = (a: number, z: number) =>
        project([x + Math.cos(a) * DRUM_R * 1.01, y + Math.sin(a) * DRUM_R * 1.01, z]);
      return [p(az - w, z0), p(az + w, z0), p(az + w, z1), p(az - w, z1)];
    };
    const door = onDrum(Math.PI / 4, 0.17, PLINTH_H, PLINTH_H + 0.27);
    face(door, css(mix(accent, BLACK, 0.2)));
    const inner = onDrum(Math.PI / 4, 0.12, PLINTH_H, PLINTH_H + 0.23);
    face(inner, css(warm));
    for (const az of [Math.PI / 4 + 1.05, Math.PI / 4 - 1.0]) {
      const win = onDrum(az, 0.08, PLINTH_H + 0.17, PLINTH_H + 0.3);
      const n: V3 = [Math.cos(az), Math.sin(az), 0];
      if (dot(n, VIEW) <= 0.1) continue;
      face(win, css(mix(accent, warm, 0.5)));
    }
    // Warm light spilling from the door down the steps.
    const d = project([
      x + Math.cos(Math.PI / 4) * DRUM_R,
      y + Math.sin(Math.PI / 4) * DRUM_R,
      PLINTH_H,
    ]);
    const spill = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, unit * 0.5);
    spill.addColorStop(0, css(accent, 0.3));
    spill.addColorStop(1, css(accent, 0));
    ctx.fillStyle = spill;
    ctx.fillRect(d.x - unit * 0.5, d.y - unit * 0.5, unit, unit);

    drawDome();

    // The rim light when the dome is under the pointer.
    if (hint > 0.01 || hover) {
      const k = clamp01(hover ? 1 : 0) * 0.9 + 0.1;
      ctx.save();
      domeOutline();
      ctx.strokeStyle = css(mix(warm, WHITE, 0.4), 0.85 * k * hoverGlow);
      ctx.lineWidth = Math.max(1.5, unit * 0.014);
      ctx.shadowColor = css(accent, 0.9);
      ctx.shadowBlur = unit * 0.12;
      ctx.stroke();
      ctx.restore();
    }
  };

  // -- The sky's field, the beam and the count ---------------------------

  const drawBeam = (show: number) => {
    if (show <= 0.01) return;
    const m = scopeMouth();
    const dx = field.x - m.x;
    const dy = field.y - m.y;
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const w0 = unit * 0.06;
    const g = ctx.createLinearGradient(m.x, m.y, field.x, field.y);
    g.addColorStop(0, css(warm, 0.0));
    g.addColorStop(0.25, css(warm, 0.14 * show));
    g.addColorStop(1, css(warm, 0.05 * show));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(m.x + nx * w0, m.y + ny * w0);
    ctx.lineTo(field.x + nx * field.r, field.y + ny * field.r);
    ctx.lineTo(field.x - nx * field.r, field.y - ny * field.r);
    ctx.lineTo(m.x - nx * w0, m.y - ny * w0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const lightOf = (i: number) =>
    ramp(seq, FIRST_POINT + i * POINT_GAP, FIRST_POINT + i * POINT_GAP + POP);

  const drawField = (show: number) => {
    if (show <= 0.01) return;
    const { x, y, r } = field;
    ctx.save();
    // The field's own sky, a touch brighter, and its faint stars.
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css(mix(skyMid, WHITE, 0.08), 0.75 * show));
    g.addColorStop(1, css(skyMid, 0.35 * show));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    for (const s of fieldStars) {
      ctx.fillStyle = css(WHITE, 0.6 * show);
      ctx.beginPath();
      ctx.arc(x + s.x * r, y + s.y * r, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // The reticle: a ring, ticks, and a dashed ring turning slowly outside it.
    ctx.strokeStyle = css(warm, 0.9 * show);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
      ctx.lineTo(x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08);
      ctx.stroke();
    }
    ctx.setLineDash([3, 7]);
    ctx.lineDashOffset = -time * 8;
    ctx.strokeStyle = css(warm, 0.45 * show);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // The nine, each popping in with a ring.
    nine.forEach((p, i) => {
      const k = lightOf(i);
      if (k <= 0) return;
      const px = x + p.x * r;
      const py = y + p.y * r;
      const size = Math.max(2, r * 0.03);
      const halo = ctx.createRadialGradient(px, py, 0, px, py, size * 3.6);
      halo.addColorStop(0, css(accent, 0.5 * k));
      halo.addColorStop(1, css(accent, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(px - size * 3.6, py - size * 3.6, size * 7.2, size * 7.2);
      ctx.fillStyle = css(mix(accent, WHITE, 0.55), k);
      ctx.beginPath();
      ctx.arc(px, py, size * (0.6 + 0.4 * k + 0.35 * Math.sin(k * Math.PI)), 0, Math.PI * 2);
      ctx.fill();
      // The pop: a ring that grows and fades as the point arrives.
      if (k < 1) {
        ctx.strokeStyle = css(warm, 1 - k);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, size * (1.5 + k * 4), 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    ctx.restore();
  };

  /** The count: nine slots under the field, filled as the points arrive. */
  const drawCount = (show: number) => {
    if (show <= 0.01) return;
    const gap = phone ? 10 : 13;
    const s = phone ? 3 : 3.6;
    const w = gap * 8 + 26;
    const h = phone ? 18 : 22;
    const cx = field.x;
    const cy = field.y + field.r * 1.16 + (phone ? 16 : 22);
    ctx.save();
    ctx.globalAlpha = show;
    ctx.fillStyle = css(rgb('#120e26'), 0.78);
    ctx.strokeStyle = css(warm, 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const k = lightOf(i);
      const x = cx - gap * 4 + i * gap;
      ctx.beginPath();
      ctx.moveTo(x, cy - s);
      ctx.lineTo(x + s, cy);
      ctx.lineTo(x, cy + s);
      ctx.lineTo(x - s, cy);
      ctx.closePath();
      if (k > 0) {
        ctx.fillStyle = css(mix(accent, WHITE, 0.25 * (1 - k)), 0.4 + 0.6 * k);
        ctx.fill();
      } else {
        ctx.strokeStyle = css(WHITE, 0.3);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  /** The "tap" marker over the dome: a pill and a chevron, bobbing. */
  const drawHint = () => {
    if (hint <= 0.01) return;
    const top = project([OBS[0], OBS[1], DOME_Z + DOME_R]);
    const lift = Math.sin(time * 3.2) * 4;
    const y = top.y - unit * 0.22 - 18 + lift;
    const w = phone ? 38 : 44;
    const h = phone ? 18 : 21;
    ctx.save();
    ctx.globalAlpha = hint;
    ctx.fillStyle = css(WHITE, 0.96);
    ctx.shadowColor = css(accent, 0.7);
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.roundRect(top.x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(top.x - 5, y + h / 2 - 0.5);
    ctx.lineTo(top.x + 5, y + h / 2 - 0.5);
    ctx.lineTo(top.x, y + h / 2 + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = css(rgb('#2a1f4d'));
    ctx.font = `700 ${phone ? 10 : 11}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAP', top.x, y + 0.5);
    ctx.restore();
  };

  const drawStars = () => {
    for (const s of stars) {
      const x = s.x * width;
      const y = s.y * (phone ? screenH * 0.42 : height);
      const tw = 0.65 + 0.35 * Math.sin(time * s.speed + s.phase);
      ctx.fillStyle = css(WHITE, 0.85 * tw);
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
      if (s.spark) {
        const l = s.size * 5 * tw;
        ctx.strokeStyle = css(WHITE, 0.5 * tw);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x - l, y);
        ctx.lineTo(x + l, y);
        ctx.moveTo(x, y - l);
        ctx.lineTo(x, y + l);
        ctx.stroke();
      }
    }
  };

  const overDome = (x: number, y: number) => {
    const c = project(domeC());
    const r = DOME_R * 1.2247449 * unit * 1.2;
    const bottom = project([OBS[0], OBS[1], 0]).y + unit * 0.2;
    return Math.abs(x - c.x) < r && y > c.y - r - unit * 0.1 && y < bottom;
  };

  const scene: Scene = {
    stillAt: FIRST_WAIT + SEQ_END + 0.3,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screenH = visible;
      layout();
    },
    step(dt) {
      time += dt;
      bob = Math.sin(time * 0.9) * unit * 0.035;
      if (dir > 0) {
        seq = Math.min(SEQ_END, seq + dt);
        if (seq >= SEQ_END) {
          dir = 0;
          held = 0;
        }
      } else if (dir < 0) {
        seq = Math.max(0, seq - dt * 2.6);
        if (seq <= 0) {
          dir = 0;
          waited = 0;
        }
      } else if (seq >= SEQ_END) {
        held += dt;
        if (held > HOLD && time - lastTap > 5) {
          dir = -1;
          wait = REPLAY_WAIT;
        }
      } else if (seq <= 0) {
        waited += dt;
        if (waited > wait) dir = 1;
      }
      // The lamp inside warms as the shutter opens.
      glow = ramp(seq, SHUTTER[0], SHUTTER[1] + 0.6);
      const wantHint = hover || (seq <= 0.01 && dir >= 0) ? 1 : 0;
      hint += (wantHint - hint) * Math.min(1, dt * 6);
      hoverGlow += ((hover ? 1 : 0) - hoverGlow) * Math.min(1, dt * 8);
    },
    pointer(x, y) {
      hover = overDome(x, y);
      canvas.style.cursor = hover ? 'pointer' : '';
    },
    pointerOut() {
      hover = false;
      canvas.style.cursor = '';
    },
    tap(x, y) {
      if (!overDome(x, y)) return;
      lastTap = time;
      if (dir < 0) return;
      if (seq <= 0 && dir === 0) {
        dir = 1;
      } else {
        dir = -1;
        wait = 0.35;
      }
    },
    dispose() {
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (sky) ctx.drawImage(sky, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStars();

      // The far islands, faded into the sky.
      for (const f of phone ? far.slice(1) : far) {
        const lift = Math.sin(time * 0.6 + f.phase) * unit * 0.05;
        const fy = phone ? f.fy * screenH * 0.42 : f.fy * height;
        drawIsland(f.isle, { x: f.fx * width, y: fy + lift }, unit * f.scale, 0.55);
      }

      const show = ramp(seq, FIELD[0], FIELD[1]);
      drawBeam(show);
      drawField(show);
      drawCount(show);

      // The glow under the island, and the shards hanging in it.
      const under = project([0, 0, -1.7]);
      const g = ctx.createRadialGradient(under.x, under.y, 0, under.x, under.y, unit * 1.3);
      g.addColorStop(0, css(glowTeal, 0.28));
      g.addColorStop(1, css(glowTeal, 0));
      ctx.fillStyle = g;
      ctx.fillRect(under.x - unit * 1.4, under.y - unit * 1.4, unit * 2.8, unit * 2.8);
      shards.forEach((s) => {
        if (phone && project(s.at).y > screenH * 0.37) return;
        drawShard(s);
      });

      drawIsland(island, { x: ox, y: oy + bob }, unit, 0);
      drawPath();
      // The pieces on top, back to front.
      drawObservatory();
      drawTree([0.52, -0.5, 0], 1.15);
      drawTree([-0.5, 0.52, 0], 1);
      drawLamp([0.66, 0.24, 0]);
      drawHint();
    },
  };

  return play(canvas, scene, options);
};
