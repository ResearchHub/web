/**
 * The shape of the human sundial's figure (`sundial.ts`): a standing figure
 * in glass, as GLSL for the shader that draws it. Everything is in the
 * figure's own units, with the waist at the origin, +x across the shoulders
 * and +z toward the viewer.
 *
 * It is the human hourglass's figure with a body's own waist in place of an
 * hourglass's throat: the chest and hips are a surface of revolution made
 * wider than it is deep, with the shoulders laid across the top; the head,
 * the neck, the arms and the legs are joined on.
 */

type Vec3 = [number, number, number];

/** The thickness of the glass. */
export const WALL = 0.014;
/** How much wider the chest and hips are than they are deep. */
const KX = 1.5;
/** The chest, the hips and the waist between them, in the outline that is turned. */
const CHEST_Y = 0.41;
const CHEST_R = 0.182;
const HIPS_Y = -0.355;
const HIPS_R = 0.192;
const WAIST_LOW = -0.3;
const WAIST_HIGH = 0.36;
const WAIST_R = 0.112;
const BLEND = 0.16;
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
/** The top of the head. */
export const CROWN = HEAD[1] + HEAD_R[1];

const f = (x: number) => x.toFixed(6);
const v3 = (v: Vec3) => `vec3(${v.map(f).join(', ')})`;
const sq = (v: Vec3): Vec3 => [v[0] * v[0], v[1] * v[1], v[2] * v[2]];

/** `sdGlass` is the figure for drawing; `sdWhole` is the same, smooth, for its shadow. */
export const SHAPE_GLSL = `
const float WALL = ${f(WALL)};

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

// The torso's outline, which is turned: q is (distance from the axis, height
// above the waist). A round for the chest, a round for the hips, and the
// waist between them.
float profile(vec2 q) {
  float bulb = min(
    length(q - vec2(0.0, ${f(CHEST_Y)})) - ${f(CHEST_R)},
    length(q - vec2(0.0, ${f(HIPS_Y)})) - ${f(HIPS_R)});
  float waist = length(vec2(q.x, q.y - clamp(q.y, ${f(WAIST_LOW)}, ${f(WAIST_HIGH)}))) - ${f(WAIST_R)};
  return smin(bulb, waist, ${f(BLEND)});
}

float sdTorso(vec3 p) {
  return profile(vec2(length(vec2(p.x / ${f(KX)}, p.z)), p.y));
}

float sdYoke(vec3 p) {
  return ellipsoid(p - ${v3(YOKE)}, ${v3(YOKE_R)}, ${v3(sq(YOKE_R))});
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

// The whole figure in glass. A part that is far off is not worked out: a
// lower bound stands in for it.
float sdGlass(vec3 p) {
  float d = sdTorso(p);
  vec3 a = vec3(abs(p.x), p.y, p.z);
  if (p.y > 0.3) {
    d = smin(d, sdYoke(p), 0.08);
  } else {
    d = min(d, ${f(YOKE[1] - YOKE_R[1])} - p.y);
  }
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
  return d;
}

// The same figure with every part worked out, so the distance is smooth:
// for its shadow, where a lower bound would show as a shadow of its own.
float sdWhole(vec3 p) {
  vec3 a = vec3(abs(p.x), p.y, p.z);
  float d = smin(sdTorso(p), sdYoke(p), 0.08);
  d = smin(d, sdHead(p), 0.07);
  d = smin(d, sdLeg(a), 0.07);
  return smin(d, sdArm(a), armBlend(p.y));
}
`;
