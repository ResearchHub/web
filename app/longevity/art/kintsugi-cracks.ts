/**
 * The kintsugi bowl's shape and its cracks (see `kintsugi.ts`).
 *
 * The bowl is a profile turned about its axis: a flat floor, a round corner
 * and a wall that leans out, drawn as one stroke with thickness. A point on
 * it is named by how far along that stroke it is from the middle of the
 * floor (`s`) and by its angle round the axis, and the bowl is laid flat as
 * a disc with `s` as the radius. The cracks are drawn on that disc, so a
 * crack shows on the outside and the inside of the wall alike, as a break
 * through the porcelain does.
 */

/** Half the floor's width, the corner's radius, how far the wall leans out, its length, half its thickness. */
export const FLOOR = 0.4;
export const CORNER = 0.58;
export const LEAN = (76 * Math.PI) / 180;
export const WALL = 0.42;
export const HALF = 0.028;
/** The foot ring: its radius, half its width and its height. The bowl stands on it at y = 0. */
export const FOOT = { r: 0.47, w: 0.04, h: 0.15 };
/** The height of the middle of the floor's thickness. */
export const LIFT = FOOT.h + HALF - 0.018;
/** Where the corner ends and the wall begins, and the wall's direction, in (radius, height). */
export const END = [FLOOR + CORNER * Math.sin(LEAN), CORNER - CORNER * Math.cos(LEAN)] as const;
export const ALONG = [Math.cos(LEAN), Math.sin(LEAN)] as const;
/** The stroke's length to the end of the corner, and to the rim. */
export const S_CORNER = FLOOR + CORNER * LEAN;
export const S_RIM = S_CORNER + WALL;
/** The disc is drawn on a square this far from its middle to each side. */
export const EXTENT = S_RIM + 0.06;
/** How far from a crack the map still knows its distance. */
export const BAND = 0.09;
/** The most cracks the map can tell apart. */
export const MAX_STRANDS = 16;

type Pt = [number, number];

/** One unbranched crack: a line on the disc, grown from its first point. */
export interface Strand {
  /** Which break it belongs to: a break's cracks spread and are mended together. */
  system: number;
  pts: Pt[];
  /** The length along the line to each point. */
  run: number[];
  len: number;
  /** The crack it forks from (-1 for a break's first), and how far along that one (0 to 1). */
  parent: number;
  at: number;
  /** How far the break has to spread before it reaches this crack's start. */
  offset: number;
}

/** A crack's course as waypoints: [share of the way to the rim, degrees round the bowl]. */
interface Course {
  way: [number, number][];
  /** Forks from waypoint `[1]` of the break's crack `[0]`. */
  from?: [number, number];
}

/**
 * Five breaks, each a few long seams. They start at the rim, where a bowl
 * is struck, keep clear of one another, and one runs across the floor to
 * the far wall. A waypoint past 1 runs off over the lip.
 */
const BREAKS: Course[][] = [
  [
    {
      way: [
        [1.035, 22],
        [0.72, 30],
        [0.36, 52],
        [0.13, 150],
        [0.37, 196],
        [0.66, 204],
        [0.87, 198],
      ],
    },
    {
      way: [
        [0.72, 30],
        [0.86, 46],
        [1.035, 57],
      ],
      from: [0, 1],
    },
    {
      way: [
        [0.37, 196],
        [0.5, 222],
        [0.63, 236],
      ],
      from: [0, 4],
    },
  ],
  [
    {
      way: [
        [1.035, 112],
        [0.8, 106],
        [0.6, 117],
        [0.46, 137],
      ],
    },
    {
      way: [
        [0.8, 106],
        [0.87, 92],
        [0.95, 84],
      ],
      from: [0, 1],
    },
  ],
  [
    {
      way: [
        [1.035, 160],
        [0.85, 166],
        [0.72, 159],
        [0.61, 164],
      ],
    },
    {
      way: [
        [0.85, 166],
        [0.92, 176],
        [1.035, 180],
      ],
      from: [0, 1],
    },
  ],
  [
    {
      way: [
        [1.035, 246],
        [0.88, 250],
        [0.74, 258],
        [0.57, 262],
        [0.45, 279],
      ],
    },
    {
      way: [
        [0.74, 258],
        [0.87, 268],
        [1.035, 272],
      ],
      from: [0, 2],
    },
  ],
  [
    {
      way: [
        [1.035, 318],
        [0.83, 312],
        [0.63, 322],
        [0.44, 339],
        [0.31, 364],
      ],
    },
    {
      way: [
        [0.63, 322],
        [0.71, 340],
        [0.83, 349],
      ],
      from: [0, 2],
    },
  ],
];

export const BREAK_COUNT = BREAKS.length;

const onDisc = (share: number, degrees: number): Pt => {
  const a = (degrees * Math.PI) / 180;
  return [share * S_RIM * Math.cos(a), share * S_RIM * Math.sin(a)];
};

/**
 * The cracks, as lines on the disc. Each leg between waypoints is cut into
 * short pieces that wander a little, as a crack does: a slow meander and a
 * small kink at every piece. `random` is seeded, so the bowl breaks the same
 * way on every visit.
 */
export function makeStrands(random: () => number): Strand[] {
  const strands: Strand[] = [];
  BREAKS.forEach((courses, system) => {
    const first = strands.length;
    /** For each crack of this break, the index of the point each waypoint became. */
    const marks: number[][] = [];
    courses.forEach((course) => {
      const parent = course.from ? first + course.from[0] : -1;
      const start: Pt = course.from
        ? strands[parent].pts[marks[course.from[0]][course.from[1]]]
        : onDisc(...course.way[0]);
      const pts: Pt[] = [start];
      const mark = [0];
      const sway = random() * Math.PI * 2;
      const pace = 11 + random() * 6;
      let travelled = 0;
      for (let leg = 1; leg < course.way.length; leg += 1) {
        const from = pts[pts.length - 1];
        const to = onDisc(...course.way[leg]);
        const dx = to[0] - from[0];
        const dy = to[1] - from[1];
        const length = Math.hypot(dx, dy);
        const pieces = Math.max(2, Math.round(length / 0.075));
        for (let i = 1; i <= pieces; i += 1) {
          const u = i / pieces;
          travelled += length / pieces;
          // Each leg ends where its waypoint is, give or take a kink.
          const meander = 0.02 * Math.sin(travelled * pace + sway) * Math.sin(Math.PI * u);
          const kink = (random() - 0.5) * 0.011;
          const off = meander + kink;
          pts.push([
            from[0] + dx * u - (dy / length) * off,
            from[1] + dy * u + (dx / length) * off,
          ]);
        }
        mark.push(pts.length - 1);
      }
      marks.push(mark);
      const run = [0];
      for (let i = 1; i < pts.length; i += 1) {
        run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      }
      const len = run[run.length - 1];
      let at = 0;
      let offset = 0;
      if (course.from) {
        const p = strands[parent];
        const along = p.run[marks[course.from[0]][course.from[1]]];
        at = along / p.len;
        offset = p.offset + along;
      }
      strands.push({ system, pts, run, len, parent, at, offset });
    });
  });
  return strands;
}

/** How far a break spreads in all: to the end of its furthest crack. */
export function reach(strands: Strand[], system: number): number {
  return Math.max(...strands.filter((s) => s.system === system).map((s) => s.offset + s.len));
}

/**
 * The map the shader reads: a square picture of the disc, `size` across,
 * where every pixel near a crack holds its distance to it (16 bits: red is
 * the low byte, green the high) and which crack it is and how far along
 * (16 bits in blue and alpha: the crack's number plus its share, over
 * `MAX_STRANDS`). Both are linear in the bytes, so the graphics card's
 * smoothing between pixels gives true values.
 */
export function bakeMap(strands: Strand[], size: number): Uint8Array {
  const data = new Uint16Array(size * size * 2).fill(65535);
  const perUnit = size / (2 * EXTENT);
  const margin = Math.ceil(BAND * perUnit) + 1;
  strands.forEach((strand, id) => {
    for (let i = 1; i < strand.pts.length; i += 1) {
      const ax = (strand.pts[i - 1][0] + EXTENT) * perUnit;
      const ay = (strand.pts[i - 1][1] + EXTENT) * perUnit;
      const bx = (strand.pts[i][0] + EXTENT) * perUnit;
      const by = (strand.pts[i][1] + EXTENT) * perUnit;
      const ex = bx - ax;
      const ey = by - ay;
      const ee = ex * ex + ey * ey || 1;
      const a0 = strand.run[i - 1] / strand.len;
      const a1 = strand.run[i] / strand.len;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - margin));
      const x1 = Math.min(size - 1, Math.ceil(Math.max(ax, bx) + margin));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - margin));
      const y1 = Math.min(size - 1, Math.ceil(Math.max(ay, by) + margin));
      for (let y = y0; y <= y1; y += 1) {
        const py = y + 0.5 - ay;
        for (let x = x0; x <= x1; x += 1) {
          const px = x + 0.5 - ax;
          const h = Math.min(1, Math.max(0, (px * ex + py * ey) / ee));
          const qx = px - ex * h;
          const qy = py - ey * h;
          const d = Math.sqrt(qx * qx + qy * qy) / perUnit / BAND;
          if (d >= 1) continue;
          const q = Math.round(d * 65535);
          const at = (y * size + x) * 2;
          if (q < data[at]) {
            data[at] = q;
            const share = 0.002 + 0.996 * (a0 + (a1 - a0) * h);
            data[at + 1] = Math.round(((id + share) / MAX_STRANDS) * 65535);
          }
        }
      }
    }
  });
  return new Uint8Array(data.buffer);
}

/** The nearest point of a crack to a point on the disc: how far away, and how far along the crack (0 to 1). */
export function nearestOn(strand: Strand, x: number, y: number): { distance: number; at: number } {
  let best = Infinity;
  let at = 0;
  for (let i = 1; i < strand.pts.length; i += 1) {
    const [ax, ay] = strand.pts[i - 1];
    const ex = strand.pts[i][0] - ax;
    const ey = strand.pts[i][1] - ay;
    const h = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
    const d = Math.hypot(x - ax - ex * h, y - ay - ey * h);
    if (d < best) {
      best = d;
      at = (strand.run[i - 1] + (strand.run[i] - strand.run[i - 1]) * h) / strand.len;
    }
  }
  return { distance: best, at };
}

/** The bowl's stroke in (radius, height above the floor's middle): how far a point is from it. */
export function strokeDistance(r: number, y: number): number {
  let d = Math.hypot(Math.max(r - FLOOR, 0), y);
  const cx = r - FLOOR;
  const cy = y - CORNER;
  if (cx >= 0 && cx * ALONG[0] + cy * ALONG[1] <= 0) {
    d = Math.min(d, Math.abs(Math.hypot(cx, cy) - CORNER));
  }
  const wx = r - END[0];
  const wy = y - END[1];
  const h = Math.min(WALL, Math.max(0, wx * ALONG[0] + wy * ALONG[1]));
  return Math.min(d, Math.hypot(wx - ALONG[0] * h, wy - ALONG[1] * h));
}

/** How far along the stroke the nearest point to (radius, height above the floor's middle) is. */
export function strokeAt(r: number, y: number): number {
  const along = (r - END[0]) * ALONG[0] + (y - END[1]) * ALONG[1];
  if (along > 0) return S_CORNER + Math.min(along, WALL);
  const cx = r - FLOOR;
  if (cx > 0) {
    return FLOOR + CORNER * Math.min(LEAN, Math.max(0, Math.atan2(cx, CORNER - y)));
  }
  return Math.min(FLOOR, Math.max(0, r));
}
