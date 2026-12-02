/**
 * The shape of the human hourglass (`human.ts`): a standing figure whose
 * torso is the vessel. Everything is in the figure's own units, with the
 * waist (the hourglass's throat) at the origin, +x across the shoulders and
 * +z toward the viewer.
 *
 * The part that holds the sand (the "vessel") is the torso: the shoulders
 * and chest above the waist, the hips below it. The chest and hips are a
 * surface of revolution made wider than it is deep, with the shoulders laid
 * across the top. The head, the neck, the arms and the legs are glass too,
 * but no sand reaches them.
 *
 * The same numbers are written out twice: as functions here, so the sand's
 * two levels can be found from how much each half holds, and as GLSL for the
 * shader that draws it (`SHAPE_GLSL`).
 */

type Vec3 = [number, number, number];

/** The thickness of the glass. */
export const WALL = 0.014;
/** How much wider the chest and hips are than they are deep. */
export const KX = 1.5;
/** The throat at the waist, and the cone that opens from it either way. */
const R1 = 0.052;
const CONE_B = -0.4;
const CONE_A = Math.sqrt(1 - CONE_B * CONE_B);
const UP_H = 0.28;
const UP_R2 = R1 - CONE_B * UP_H;
const LOW_H = 0.25;
const LOW_R2 = R1 - CONE_B * LOW_H;
/** The chest and the hips: a round each, in the outline that is turned. */
export const CHEST_Y = 0.41;
const CHEST_R = 0.182;
export const HIPS_Y = -0.355;
const HIPS_R = 0.192;
const BLEND = 0.14;
/** The shoulders, laid across the top of the chest. */
const YOKE: Vec3 = [0, 0.515, 0];
const YOKE_R: Vec3 = [0.325, 0.105, 0.125];
/** A leg, for one side; the other is its mirror. */
const HIP: Vec3 = [0.136, -0.48, 0];
const KNEE: Vec3 = [0.104, -1.03, 0.012];
const ANKLE: Vec3 = [0.088, -1.56, 0];
const HIP_R = 0.13;
const KNEE_R = 0.086;
const ANKLE_R = 0.054;
const FOOT: Vec3 = [0.096, -1.62, 0.082];
const FOOT_R: Vec3 = [0.058, 0.042, 0.14];
/** The neck and the head. */
const NECK_A: Vec3 = [0, 0.58, 0];
const NECK_B: Vec3 = [0, 0.8, 0.006];
const NECK_R = 0.066;
const HEAD: Vec3 = [0, 0.955, 0.012];
const HEAD_R: Vec3 = [0.148, 0.18, 0.166];
/** An arm, hanging a little clear of the body. */
const SHOULDER: Vec3 = [0.328, 0.5, 0];
const ELBOW: Vec3 = [0.4, 0.02, -0.02];
const WRIST: Vec3 = [0.384, -0.42, 0.04];
const HAND: Vec3 = [0.374, -0.572, 0.06];
const SHOULDER_R = 0.083;
const ELBOW_R = 0.058;
const WRIST_R = 0.045;
const HAND_R1 = 0.046;
const HAND_R2 = 0.036;

/** Where the figure stands: the top of its plinth, and the floor under that. */
export const STAND = FOOT[1] - FOOT_R[1] + 0.004;
export const FLOOR = STAND - 0.102;
/** The top of the head, and the ends of the hands. */
export const CROWN = HEAD[1] + HEAD_R[1];
export const HANDS = HAND[1] - HAND_R2;
/** The hollow of the torso runs between these heights. */
const INSIDE_LOW = HIPS_Y - HIPS_R + WALL;
const INSIDE_TOP = YOKE[1] + YOKE_R[1] - WALL;

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** A rounded solid as long as `r` each way: close to its distance near the surface. */
function ellipsoid(x: number, y: number, z: number, c: Vec3, r: Vec3): number {
  const px = x - c[0];
  const py = y - c[1];
  const pz = z - c[2];
  const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  const k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return (k0 * (k0 - 1)) / Math.max(k1, 1e-5);
}

/** The outline that is turned: `r` from the axis, `y` above the waist. */
function profile(r: number, y: number): number {
  const ym = Math.sqrt(y * y + 0.0009) - 0.03;
  const h = y > 0 ? UP_H : LOW_H;
  const r2 = y > 0 ? UP_R2 : LOW_R2;
  const k = -CONE_B * r + CONE_A * ym;
  let cone: number;
  if (k < 0) cone = Math.hypot(r, ym) - R1;
  else if (k > CONE_A * h) cone = Math.hypot(r, ym - h) - r2;
  else cone = CONE_A * r + CONE_B * ym - R1;
  const bulb = Math.min(Math.hypot(r, y - CHEST_Y) - CHEST_R, Math.hypot(r, y - HIPS_Y) - HIPS_R);
  return smin(bulb, cone, BLEND);
}

/** The torso that holds the sand, as a distance: negative inside. */
function vessel(x: number, y: number, z: number): number {
  let d = profile(Math.hypot(x / KX, z), y);
  if (y > 0.3) d = smin(d, ellipsoid(x, y, z, YOKE, YOKE_R), 0.08);
  return d;
}

/**
 * How much the torso holds below each height in each half, and how wide it
 * is there, so the sand's two levels can be found from the share in each.
 * Measured once, the first time a figure starts.
 */
interface Measure {
  /** The area of the hollow at each height. */
  area: Float32Array;
  /** What the hips hold below each height, from their floor up. */
  below: Float32Array;
  /** What the chest holds below each height, from the waist up. */
  above: Float32Array;
  waist: number;
}

const LEVELS = 240;
const heightAt = (i: number) => INSIDE_LOW + (i / LEVELS) * (INSIDE_TOP - INSIDE_LOW);

let measured: Measure | null = null;

function measure(): Measure {
  if (measured) return measured;
  const area = new Float32Array(LEVELS + 1);
  const below = new Float32Array(LEVELS + 1);
  const above = new Float32Array(LEVELS + 1);
  const cell = 0.011;
  for (let i = 0; i <= LEVELS; i += 1) {
    const y = heightAt(i);
    if (y <= 0.3) {
      // Under the shoulders it is the turned outline alone: find how wide.
      let lo = 0;
      let hi = 0.3;
      if (profile(0, y) + WALL >= 0) hi = 0;
      for (let n = 0; n < 22 && hi > 0; n += 1) {
        const mid = (lo + hi) / 2;
        if (profile(mid, y) + WALL < 0) lo = mid;
        else hi = mid;
      }
      area[i] = Math.PI * KX * hi * hi;
      continue;
    }
    // At the shoulders, count: a quarter of it, by symmetry; a cell on the
    // wall counts for the part of it inside.
    let sum = 0;
    for (let x = cell / 2; x < 0.34; x += cell) {
      for (let z = cell / 2; z < 0.2; z += cell) {
        const d = vessel(x, y, z) + WALL;
        if (d < cell) sum += Math.min(1, Math.max(0, 0.5 - d / cell));
      }
    }
    area[i] = 4 * sum * cell * cell;
  }
  const dy = (INSIDE_TOP - INSIDE_LOW) / LEVELS;
  const waist = Math.round((0 - INSIDE_LOW) / dy);
  for (let i = 1; i <= waist; i += 1) below[i] = below[i - 1] + ((area[i] + area[i - 1]) / 2) * dy;
  for (let i = waist + 1; i <= LEVELS; i += 1) {
    below[i] = below[waist];
    above[i] = above[i - 1] + ((area[i] + area[i - 1]) / 2) * dy;
  }
  measured = { area, below, above, waist };
  return measured;
}

function find(held: Float32Array, lo: number, hi: number, volume: number, area: Float32Array) {
  let a = lo;
  let b = hi;
  while (b - a > 1) {
    const mid = (a + b) >> 1;
    if (held[mid] < volume) a = mid;
    else b = mid;
  }
  const span = held[b] - held[a];
  const f = span > 0 ? Math.min(1, Math.max(0, (volume - held[a]) / span)) : 0;
  const at = area[a] + (area[b] - area[a]) * f;
  // As wide as a round of that area would be, front to back.
  return { y: heightAt(a + f), r: Math.sqrt(Math.max(at, 0) / (Math.PI * KX)) };
}

/** What the chest holds, in all. */
export function chestHolds(): number {
  return measure().above[LEVELS];
}

/** The height in the chest below which it holds `volume`, and its width there. */
export function chestLevel(volume: number): { y: number; r: number } {
  const m = measure();
  return find(m.above, m.waist, LEVELS, volume, m.area);
}

/** The height in the hips below which they hold `volume`, and their width there. */
export function hipsLevel(volume: number): { y: number; r: number } {
  const m = measure();
  return find(m.below, 0, m.waist, volume, m.area);
}

const f = (x: number) => x.toFixed(6);
const v3 = (v: Vec3) => `vec3(${v.map(f).join(', ')})`;
const sq = (v: Vec3): Vec3 => [v[0] * v[0], v[1] * v[1], v[2] * v[2]];

/** The same shape for the shader: `sdBody` gives (the glass, the vessel). */
export const SHAPE_GLSL = `
const float WALL = ${f(WALL)};
const float KX = ${f(KX)};

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

// A limb: a rod between two points, as thick as ra at one and rb at the other.
float limb(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

// A rounded solid as long as r each way (rr is r squared).
float ellipsoid(vec3 p, vec3 r, vec3 rr) {
  float k0 = length(p / r);
  float k1 = length(p / rr);
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

// The outline that is turned: q is (distance from the axis, height above the
// waist). A round for the chest, a round for the hips, and between them a
// cone opening each way from the throat, which is flat across the waist so
// it is a smooth neck and not a crease.
float profile(vec2 q) {
  vec2 m = vec2(q.x, sqrt(q.y * q.y + 0.0009) - 0.03);
  float h = q.y > 0.0 ? ${f(UP_H)} : ${f(LOW_H)};
  float r2 = q.y > 0.0 ? ${f(UP_R2)} : ${f(LOW_R2)};
  float k = dot(m, vec2(${f(-CONE_B)}, ${f(CONE_A)}));
  float cone = k < 0.0
    ? length(m) - ${f(R1)}
    : (k > ${f(CONE_A)} * h
      ? length(m - vec2(0.0, h)) - r2
      : dot(m, vec2(${f(CONE_A)}, ${f(CONE_B)})) - ${f(R1)});
  float bulb = min(
    length(q - vec2(0.0, ${f(CHEST_Y)})) - ${f(CHEST_R)},
    length(q - vec2(0.0, ${f(HIPS_Y)})) - ${f(HIPS_R)});
  return smin(bulb, cone, ${f(BLEND)});
}

// The torso that holds the sand: shoulders and chest, the waist, the hips.
float sdVessel(vec3 p) {
  float d = profile(vec2(length(vec2(p.x / KX, p.z)), p.y));
  if (p.y > 0.3) {
    d = smin(d, ellipsoid(p - ${v3(YOKE)}, ${v3(YOKE_R)}, ${v3(sq(YOKE_R))}), 0.08);
  } else {
    // Under the shoulders: they are at least this far above.
    d = min(d, ${f(YOKE[1] - YOKE_R[1])} - p.y);
  }
  return d;
}

float sdHead(vec3 p) {
  float neck = limb(p, ${v3(NECK_A)}, ${v3(NECK_B)}, ${f(NECK_R)}, ${f(NECK_R)});
  float head = ellipsoid(p - ${v3(HEAD)}, ${v3(HEAD_R)}, ${v3(sq(HEAD_R))});
  return smin(neck, head, 0.05);
}

// A leg and an arm, for one side: a is the point with its x made positive,
// so the other side is the mirror.
float sdLeg(vec3 a) {
  float leg = min(
    limb(a, ${v3(HIP)}, ${v3(KNEE)}, ${f(HIP_R)}, ${f(KNEE_R)}),
    limb(a, ${v3(KNEE)}, ${v3(ANKLE)}, ${f(KNEE_R)}, ${f(ANKLE_R)}));
  float foot = ellipsoid(a - ${v3(FOOT)}, ${v3(FOOT_R)}, ${v3(sq(FOOT_R))});
  return smin(leg, foot, 0.04);
}

float sdArm(vec3 a) {
  return min(
    min(limb(a, ${v3(SHOULDER)}, ${v3(ELBOW)}, ${f(SHOULDER_R)}, ${f(ELBOW_R)}),
        limb(a, ${v3(ELBOW)}, ${v3(WRIST)}, ${f(ELBOW_R)}, ${f(WRIST_R)})),
    limb(a, ${v3(WRIST)}, ${v3(HAND)}, ${f(HAND_R1)}, ${f(HAND_R2)}));
}

// The arm runs into the shoulder, and hangs clear of the hips.
float armBlend(float y) {
  return 0.02 + 0.05 * smoothstep(0.24, 0.42, y);
}

// The whole figure in glass and, with it, the vessel alone: (glass, vessel).
// A part that is far off is not worked out: a lower bound stands in for it.
vec2 sdBody(vec3 p) {
  float vessel = sdVessel(p);
  float d = vessel;
  vec3 a = vec3(abs(p.x), p.y, p.z);
  if (p.y > 0.4) {
    d = smin(d, sdHead(p), 0.07);
  } else {
    d = min(d, ${f(NECK_A[1] - NECK_R)} - p.y);
  }
  if (p.y < -0.24) {
    d = smin(d, sdLeg(a), 0.07);
  } else {
    d = min(d, p.y + ${f(-(HIP[1] + HIP_R))});
  }
  if (a.x > 0.17 && p.y < 0.66 && p.y > -0.68) {
    d = smin(d, sdArm(a), armBlend(p.y));
  } else {
    d = min(d, max(${f(SHOULDER[0] - SHOULDER_R)} - a.x,
      max(p.y - ${f(SHOULDER[1] + SHOULDER_R)}, ${f(HAND[1] - HAND_R2)} - p.y)));
  }
  return vec2(d, vessel);
}

// The same figure with every part worked out, so the distance is smooth:
// for its shadow, where a lower bound would show as a shadow of its own.
float sdWhole(vec3 p) {
  vec3 a = vec3(abs(p.x), p.y, p.z);
  float d = profile(vec2(length(vec2(p.x / KX, p.z)), p.y));
  d = smin(d, ellipsoid(p - ${v3(YOKE)}, ${v3(YOKE_R)}, ${v3(sq(YOKE_R))}), 0.08);
  d = smin(d, sdHead(p), 0.07);
  d = smin(d, sdLeg(a), 0.07);
  return smin(d, sdArm(a), armBlend(p.y));
}

float sdGlass(vec3 p) {
  return sdBody(p).x;
}
`;
