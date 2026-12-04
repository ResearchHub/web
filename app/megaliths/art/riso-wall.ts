import { mulberry } from './scene';

export type Pt = [number, number];

interface Seed {
  /** Home position, as a fraction of the wall's width and height. */
  hx: number;
  hy: number;
  x: number;
  y: number;
}

/**
 * Seeds for a wall of fitted stones, laid in rough courses as the Inca
 * walls are: big stones low, smaller ones higher, each course a little off
 * the last. Positions are fractions of the wall.
 */
function wallSeeds(count: number, seed: number): Seed[] {
  const rand = mulberry(seed);
  const rows = Math.max(3, Math.round(Math.sqrt(count * 0.55)));
  const heights: number[] = [];
  for (let r = 0; r < rows; r++) heights.push(0.75 + (r / rows) * 0.6 + rand() * 0.25);
  const total = heights.reduce((a, b) => a + b, 0);
  const seeds: Seed[] = [];
  let y = 0;
  for (let r = 0; r < rows; r++) {
    const rh = heights[r] / total;
    const perRow = Math.max(2, Math.round((count / rows) * (1.25 - (r / rows) * 0.55)));
    const offset = rand() * 0.6;
    for (let i = 0; i < perRow; i++) {
      const hx = (i + offset + (rand() - 0.5) * 0.5) / perRow;
      seeds.push({ hx: ((hx % 1) + 1) % 1, hy: y + rh * (0.3 + rand() * 0.4), x: 0, y: 0 });
    }
    y += rh;
  }
  return seeds;
}

/** Keeps the side of `poly` where ax·x + ay·y ≤ c. */
function clip(poly: Pt[], ax: number, ay: number, c: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const dp = ax * p[0] + ay * p[1] - c;
    const dq = ax * q[0] + ay * q[1] - c;
    if (dp <= 0) out.push(p);
    if (dp <= 0 !== dq <= 0) {
      const s = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]);
    }
  }
  return out;
}

/**
 * A wall of `count` fitted stones filling a `w`×`h` box: the cells of
 * seeds laid in courses, which tile the box with no gap.
 */
export function wallStones(count: number, seed: number, w: number, h: number): Pt[][] {
  const seeds = wallSeeds(count, seed);
  for (const s of seeds) {
    s.x = s.hx * w;
    s.y = s.hy * h;
  }
  return seeds.map((p, i) => {
    let poly: Pt[] = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ];
    for (let j = 0; j < seeds.length && poly.length; j++) {
      if (j === i) continue;
      const q = seeds[j];
      poly = clip(
        poly,
        2 * (q.x - p.x),
        2 * (q.y - p.y),
        q.x * q.x + q.y * q.y - p.x * p.x - p.y * p.y
      );
    }
    return poly;
  });
}
