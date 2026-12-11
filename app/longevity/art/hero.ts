import { clamp01, play, ramp, softwareRendered, type HeroStart, type Scene } from './scene';

/**
 * The hero's figure: more steps. A person climbs a stair of years: a flight
 * of pale slabs that rises across the space, one slab a year of life, each
 * with its age set beside it. The flight ends at a heavier slab with a post
 * beside it, marked 122: the longest life on record, where the stair used to
 * stop. Past it, new slabs arrive one after another in the page's
 * coral-gold (123, 124, ...), each settling into place just ahead of the
 * climber, who steps up onto them. The view starts close on the old stair
 * and eases back as each gold slab sets out, to take in the longer one; then
 * the scene dims and it begins again from two steps below the post.
 *
 * The pointer lays the steps: held over the stair ahead of the climber, the
 * next gold slab flies from the cursor to its place at once, and the climber
 * goes faster toward it.
 *
 * It is one fragment shader, run only over the patch of the canvas the
 * scene can reach; the rest is cleared to the page's ground. Work the shader
 * does more than once (the two legs, the two arms, the samples that give a
 * surface its slope, a pixel's second take) is written as loops, not as
 * copies: where the graphics are drawn by the processor the shader is built
 * before the first frame, and one several times the size takes over a
 * minute to build and holds the page up while it does. There the figure is
 * drawn once and not played (see `play` in scene.ts).
 *
 * The stair is a signed distance repeated along its run. The climber is a
 * signed distance posed each frame from here (hips, knees, ankles, feet,
 * elbows, wrists and hands are worked out for a calm climb and sent as
 * points): a figurine of a person, seen from behind and the side, in a pale
 * top, blue trousers and dark shoes, softly lit, whose shadow falls on the
 * slabs. In a wide, low space (a phone) the same slabs lie almost level, as
 * a path.
 *
 * The ages are not drawn in the shader: they are the page's own type, in
 * spans the scene places over the canvas each frame (`options.labels`), so
 * they stay sharp at every size and move with their slabs.
 */

type Vec3 = [number, number, number];

/** The slabs: half as wide as the stair, how thick, the gap between two. */
const HALF_W = 0.5;
const THICK = 0.085;
const THICK_TOP = 0.2;
const GAP = 0.016;
/** How many gold slabs arrive in a round, and the step the figure stops on. */
const GOLD = 4;
const LAST = GOLD - 1;
/** The step the figure starts on (its leading foot), below the post at 0. */
const FIRST = -2;
/** Seconds a step takes, the wait at the old top, and the hold at the end. */
const STEP_TIME = 1.05;
const TOP_WAIT = 0.9;
const HOLD = 1.7;
const FADE_OUT = 0.55;
const FADE_IN = 0.7;
/** How long a slab takes to settle, and where it comes from (from its place). */
const ARRIVE = 0.95;
const FROM: Vec3 = [0, 0.62, 0.3];

/** The figure, in its own units: the waist at the origin, +z the way it walks. */
const HIP_X = 0.136;
const HIP_Y = -0.48;
const THIGH = 0.551;
const SHIN = 0.53;
/** The ankle above the sole, the feet apart, and where a foot sits on its slab. */
const ANKLE = 0.1;
const FOOT_X = 0.105;
const FOOT_Z = -0.07;
/** The hips above the lower foot's slab when the leg under them is straight. */
const HIP_H = 1.128;
const CROWN = 1.22;
/** The age the old top stands for, the longest life on record; each step is a year. */
const RECORD = 122;
/** The lowest step that is ever drawn, for the ages' spans. */
const DEEPEST = -4;
/** Room left under a slab's near end for its age, in the scene's units. */
const AGE_ROOM = 0.2;
/**
 * How far about the gold slabs their glow can be seen, and about a slab on
 * its way, in the scene's units: past this it is under half a level of
 * colour, and is not worked out.
 */
const GLOW = 2.45;
const GLOW_NEW = 1.3;
/** The camera stands this far off. */
const DISTANCE = 15;
/** The most canvas pixels one of the scene's units may take. */
const MAX_SCALE = 250;

const VERTEX = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const f = (x: number) => x.toFixed(6);

const FRAGMENT = `
precision highp float;

uniform vec2 uCenter;
uniform float uScale;
uniform float uDist;
uniform float uAA;
uniform vec3 uCam, uRight, uUp, uFwd, uLight;
uniform vec3 uGround, uInk, uGold, uSky;
// The stair: a step's rise and run, and how much of the whole scene shows.
uniform vec3 uStair;
// The lowest step that is drawn, and where along the stair the pale slabs
// begin to show.
uniform vec2 uLow;
// The gold slabs: how many have settled, whether one is arriving, its size,
// and the flash as one lands.
uniform vec4 uNew;
uniform vec3 uNewAt;
// The gold run, end to end, and how strongly it lights what is near.
uniform vec3 uRunA, uRunB;
uniform float uLit;
// The climber: their origin and three axes, and their joints in their own
// frame (knee, ankle, heel, toe for each leg; elbow, wrist, hand for each arm).
uniform vec3 uO, uBx, uBy, uBz;
uniform vec3 uJ[14];
// Gold light on the climber: how much, and the height it comes from.
uniform vec2 uWarm;

const float HALF_W = ${f(HALF_W)};
const float THICK = ${f(THICK)};
const float THICK_TOP = ${f(THICK_TOP)};
const float GAP = ${f(GAP)};
const float POST_X = ${f(HALF_W - 0.075)};
const float POST_H = 0.6;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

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

// A rounded solid as long as r each way.
float ellipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

float box(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

// ---- The climber, in their own frame -----------------------------------

const vec3 HEAD = vec3(0.0, 0.966, 0.014);
const vec3 HEAD_R = vec3(0.172, 0.205, 0.19);
// Where the top ends, and how far it stands off the body.
const float HEM = -0.31;
const float CLOTH = 0.016;

const vec3 NECK_A = vec3(0.0, 0.56, -0.006);
const vec3 NECK_B = vec3(0.0, 0.82, 0.004);

// The four corners of a tetrahedron: a surface's slope is found from its
// distance at these four places about a point.
vec3 corner(int i) {
  float k = float(i);
  return 2.0 * vec3(mod(floor(0.5 * k + 1.5), 2.0), mod(floor(0.5 * k), 2.0), mod(k, 2.0)) - 1.0;
}

// The body under the clothes: chest, waist and hips, and the shoulders.
float sdTorso(vec3 p) {
  float chest = ellipsoid(p - vec3(0.0, 0.37, 0.0), vec3(0.27, 0.245, 0.17));
  float belly = ellipsoid(p - vec3(0.0, 0.04, 0.005), vec3(0.236, 0.25, 0.156));
  float hips = ellipsoid(p - vec3(0.0, -0.36, 0.0), vec3(0.27, 0.2, 0.172));
  float yoke = ellipsoid(p - vec3(0.0, 0.515, 0.0), vec3(0.33, 0.105, 0.132));
  float d = smin(chest, belly, 0.12);
  d = smin(d, hips, 0.14);
  return smin(d, yoke, 0.08);
}

// The legs, one and then the other: (trousers, shoes).
vec2 sdLegs(vec3 p) {
  vec2 res = vec2(1e3);
  for (int s = 0; s < 2; s++) {
    vec3 hip = vec3(s == 0 ? ${f(HIP_X)} : ${f(-HIP_X)}, ${f(HIP_Y)}, 0.0);
    // A knee is a soft bend, not a crease.
    res.x = min(res.x, smin(
      limb(p, hip, uJ[4 * s], 0.138, 0.106),
      limb(p, uJ[4 * s], uJ[4 * s + 1], 0.106, 0.082), 0.03));
    res.y = min(res.y, limb(p, uJ[4 * s + 2], uJ[4 * s + 3], 0.062, 0.05));
  }
  return res;
}

// The arms: (sleeves, hands).
vec2 sdArms(vec3 p) {
  vec2 res = vec2(1e3);
  for (int s = 0; s < 2; s++) {
    vec3 shoulder = vec3(s == 0 ? 0.328 : -0.328, 0.5, 0.0);
    res.x = min(res.x, smin(
      limb(p, shoulder, uJ[3 * s + 8], 0.094, 0.074),
      limb(p, uJ[3 * s + 8], uJ[3 * s + 9], 0.074, 0.06), 0.03));
    res.y = min(res.y, limb(p, uJ[3 * s + 9], uJ[3 * s + 10], 0.05, 0.046));
  }
  return res;
}

// The climber: (how far off, which part is nearest). The parts: 0 skin,
// 1 hair, 2 the top, 3 trousers, 4 shoes. Looking for them along a ray, a
// part that is far off is not worked out: a lower bound stands in for it.
// With whole set every part is, so the distance is smooth.
vec2 sdFigure(vec3 p, bool whole) {
  float d;
  float best = 1e3;
  float part = 2.0;
  if (whole || p.y > -0.74) {
    float t = sdTorso(p);
    // The top stands a little off the body, down to its hem; under the hem
    // the body is in trousers.
    float top = max(t - CLOTH, HEM - p.y);
    d = min(t, top);
    best = d;
    part = top < t ? 2.0 : 3.0;
  } else {
    d = -0.56 - p.y;
  }
  if (whole || p.y > 0.38) {
    // The skin that shows about the head: the head with its jaw, and the
    // neck. There is no more of a face than ears and a nose, and far off
    // they are not worked out: they stand no further out than this.
    float face = smin(
      smin(ellipsoid(p - HEAD, HEAD_R),
        ellipsoid(p - vec3(0.0, 0.859, 0.056), vec3(0.118, 0.12, 0.126)), 0.07),
      limb(p, NECK_A, NECK_B, 0.068, 0.062), 0.045);
    if (face > 0.1) {
      face -= 0.05;
    } else {
      vec3 e = vec3(abs(p.x), p.y, p.z);
      face = smin(face, ellipsoid(e - vec3(0.169, 0.944, 0.004), vec3(0.021, 0.047, 0.032)), 0.014);
      face = smin(face, ellipsoid(p - vec3(0.0, 0.926, 0.198), vec3(0.023, 0.036, 0.031)), 0.032);
    }
    // Hair: a cap over the crown, the sides and the back of the head, proud
    // of the scalp, its edge high at the brow and low at the nape.
    vec3 q = p - HEAD;
    float hair = max(
      ellipsoid(q - vec3(0.0, 0.02, -0.022), HEAD_R * vec3(1.085, 1.08, 1.1)),
      0.75 * (0.022 + (q.z < 0.0 ? 0.92 : 0.5) * q.z - q.y));
    float head = min(face, hair);
    d = smin(d, head, 0.06);
    if (head < best) {
      best = head;
      part = hair < face ? 1.0 : 0.0;
    }
  } else {
    d = min(d, 0.49 - p.y);
  }
  if (whole || p.y < -0.18) {
    vec2 legs = sdLegs(p);
    d = smin(d, smin(legs.x, legs.y, 0.03), 0.07);
    if (legs.x < best) {
      best = legs.x;
      part = 3.0;
    }
    if (legs.y < best) {
      best = legs.y;
      part = 4.0;
    }
  } else {
    d = min(d, p.y + 0.35);
  }
  if (whole || (abs(p.x) > 0.17 && p.y < 0.66 && p.y > -0.76)) {
    vec2 arms = sdArms(p);
    // The arm runs into the shoulder, and swings clear of the hips.
    d = smin(d, min(arms.x, arms.y), 0.02 + 0.05 * smoothstep(0.24, 0.42, p.y));
    if (arms.x < best) {
      best = arms.x;
      part = 2.0;
    }
    if (arms.y < best) part = 0.0;
  } else {
    d = min(d, max(0.23 - abs(p.x), max(p.y - 0.6, -0.64 - p.y)));
  }
  return vec2(d, part);
}

// The climber plainly, for the shadow they cast: the head as one round, no
// ears, nose or hairline, which a soft shadow cannot show.
float sdCast(vec3 p) {
  float d = sdTorso(p) - CLOTH;
  d = smin(d, limb(p, NECK_A, NECK_B, 0.068, 0.062), 0.05);
  d = min(d, ellipsoid(p - HEAD - vec3(0.0, 0.012, -0.012), HEAD_R * 1.07));
  vec2 legs = sdLegs(p);
  vec2 arms = sdArms(p);
  d = smin(d, legs.x, 0.07);
  return min(d, min(legs.y, min(arms.x, arms.y)));
}

vec3 toFigure(vec3 v) {
  return vec3(dot(v, uBx), dot(v, uBy), dot(v, uBz));
}

// Where a ray in the climber's frame is inside the cylinder that holds them.
vec2 boundFigure(vec3 ro, vec3 rd) {
  float a = dot(rd.xz, rd.xz);
  float b = dot(ro.xz, rd.xz);
  float c = dot(ro.xz, ro.xz) - 0.74 * 0.74;
  float h = b * b - a * c;
  if (h < 0.0 || a < 1e-6) return vec2(1.0, -1.0);
  h = sqrt(h);
  float inv = 1.0 / (abs(rd.y) < 1e-5 ? 1e-5 : rd.y);
  float y0 = (-1.95 - ro.y) * inv;
  float y1 = (1.27 - ro.y) * inv;
  return vec2(max(max((-b - h) / a, min(y0, y1)), 0.0), min((-b + h) / a, max(y0, y1)));
}

// ---- The stair ------------------------------------------------------------

// Step k: its top is k rises up and its middle k runs along. Step 0 is the
// old top: heavier, a little longer and wider.
float sdStep(vec3 p, float k) {
  float top = k == 0.0 ? 1.0 : 0.0;
  float thick = mix(THICK, THICK_TOP, top);
  vec3 c = vec3(0.0, k * uStair.x - 0.5 * thick, k * uStair.y);
  vec3 b = vec3(HALF_W + 0.05 * top, 0.5 * thick, 0.5 * uStair.y - GAP + 0.012 * top);
  return box(p - c, b, 0.013);
}

// The post beside the old top, on the far side, with a ball on it.
float sdPost(vec3 p) {
  vec3 q = p - vec3(POST_X, 0.0, 0.0);
  float rod = max(length(q.xz) - 0.02, abs(q.y - 0.5 * POST_H) - 0.5 * POST_H);
  return min(rod, length(q - vec3(0.0, POST_H + 0.045, 0.0)) - 0.058);
}

// The stair, the post and the slab that is arriving: (distance, which).
// Which: the step's number; 50 the post; 100 the arriving slab.
vec2 sdScene(vec3 p) {
  float k0 = floor(p.z / uStair.y + 0.5);
  // A slab that is not one of the three nearest is at least this far off.
  vec2 res = vec2(0.4, -99.0);
  for (int i = -1; i <= 1; i++) {
    float k = k0 + float(i);
    if (k > uNew.x || k < uLow.x) continue;
    float d = sdStep(p, k);
    if (d < res.x) res = vec2(d, k);
  }
  float post = sdPost(p);
  if (post < res.x) res = vec2(post, 50.0);
  if (uNew.y > 0.5) {
    float d = box(p - uNewAt,
      vec3(HALF_W, 0.5 * THICK, 0.5 * uStair.y - GAP) * uNew.z, 0.013 * uNew.z);
    if (d < res.x) res = vec2(d, 100.0);
  }
  return res;
}

vec3 nScene(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 e = corner(i);
    n += e * sdScene(p + 0.0012 * e).x;
  }
  return normalize(n);
}

// Where o + d t lies between lo and hi.
vec2 slab(float o, float d, float lo, float hi) {
  float inv = 1.0 / (abs(d) < 1e-6 ? 1e-6 : d);
  float a = (lo - o) * inv;
  float b = (hi - o) * inv;
  return vec2(min(a, b), max(a, b));
}

vec2 ball(vec3 ro, vec3 rd, vec3 c, float r) {
  vec3 oc = ro - c;
  float b = dot(oc, rd);
  float h = b * b - dot(oc, oc) + r * r;
  if (h < 0.0) return vec2(1.0, -1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

// Where a ray may meet the stair: the slanted slab the flight fills, the
// post, and the arriving slab.
vec2 boundScene(vec3 ro, vec3 rd) {
  float slope = uStair.x / uStair.y;
  vec2 a = slab(ro.x, rd.x, -HALF_W - 0.08, HALF_W + 0.08);
  vec2 b = slab(ro.z, rd.z, (uLow.x - 0.5) * uStair.y, (uNew.x + 0.55) * uStair.y);
  vec2 c = slab(ro.y - slope * ro.z, rd.y - slope * rd.z,
    -0.5 * uStair.x - THICK_TOP - 0.03, 0.5 * uStair.x + 0.03);
  vec2 res = vec2(max(max(a.x, b.x), max(c.x, 0.0)), min(min(a.y, b.y), c.y));
  if (res.x > res.y) res = vec2(1e9, -1e9);
  vec2 p = ball(ro, rd, vec3(POST_X, 0.36, 0.0), 0.42);
  if (p.x < p.y) res = vec2(min(res.x, max(p.x, 0.0)), max(res.y, p.y));
  if (uNew.y > 0.5) {
    vec2 n = ball(ro, rd, uNewAt, 0.62);
    if (n.x < n.y) res = vec2(min(res.x, max(n.x, 0.0)), max(res.y, n.y));
  }
  return res;
}

// ---- Light ------------------------------------------------------------------

// A direction as the camera has it: right, up, toward the viewer.
vec3 toView(vec3 d) {
  return vec3(dot(d, uRight), dot(d, uUp), -dot(d, uFwd));
}

// What the slabs' glaze mirrors: a dim blue room, lighter overhead,
// with a tall soft window to the left and a thin strip of light to the right.
vec3 room(vec3 d) {
  vec3 col = uGround * mix(0.12, 0.6, smoothstep(-0.7, 0.9, d.y));
  vec3 w = normalize(vec3(-0.66, 0.34, 0.67));
  vec3 wx = normalize(cross(vec3(0.0, 1.0, 0.0), w));
  vec3 wy = cross(w, wx);
  float facing = dot(d, w);
  vec2 uv = vec2(dot(d, wx), dot(d, wy)) / max(facing, 0.001);
  float window = step(0.0, facing)
    * (1.0 - smoothstep(0.13, 0.2, abs(uv.x)))
    * (1.0 - smoothstep(0.5, 0.62, abs(uv.y)));
  col += mix(uSky, vec3(1.0), 0.85) * window * 15.0;
  vec3 s = normalize(vec3(0.78, 0.2, -0.3));
  vec3 sx = normalize(cross(vec3(0.0, 1.0, 0.0), s));
  vec3 sy = cross(s, sx);
  float sf = dot(d, s);
  vec2 sv = vec2(dot(d, sx), dot(d, sy)) / max(sf, 0.001);
  float strip = step(0.0, sf)
    * (1.0 - smoothstep(0.03, 0.07, abs(sv.x)))
    * (1.0 - smoothstep(0.6, 0.95, abs(sv.y)));
  col += mix(uSky, vec3(1.0), 0.6) * strip * 7.0;
  return col;
}

// How much of the light reaches a point of the stair past the other slabs.
float shadowScene(vec3 p) {
  float res = 1.0;
  float t = 0.03;
  for (int i = 0; i < 14; i++) {
    float d = sdScene(p + uLight * t).x;
    if (d < 0.001) return 0.0;
    res = min(res, 9.0 * d / t);
    t += clamp(d, 0.03, 0.22);
    if (t > 1.7) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

// And past the climber.
float shadowFigure(vec3 p) {
  vec3 o = toFigure(p - uO);
  vec3 l = toFigure(uLight);
  vec2 tb = boundFigure(o, l);
  if (tb.x > tb.y) return 1.0;
  float res = 1.0;
  float t = max(tb.x, 0.02);
  float before = 1e9;
  for (int i = 0; i < 30; i++) {
    float d = sdCast(o + l * t);
    if (d < 0.001) return 0.0;
    // Where the ray came closest between this step and the last, so the
    // shadow's edge has no rings in it.
    float y = d * d / (2.0 * before);
    float e = sqrt(max(d * d - y * y, 0.0));
    res = min(res, 7.0 * e / max(t - y, 0.001));
    before = d;
    t += clamp(d, 0.02, 0.3);
    if (res < 0.01 || t > tb.y) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

// How near a point is to the gold run.
float goldNear(vec3 p) {
  vec3 pa = p - uRunA;
  vec3 ba = uRunB - uRunA;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  vec3 d = pa - ba * h;
  return dot(d, d);
}

// The squared distance from a ray to a point.
float rayTo(vec3 ro, vec3 rd, vec3 c) {
  vec3 oc = c - ro;
  vec3 d = oc - rd * dot(oc, rd);
  return dot(d, d);
}

// How much of a pale slab shows, where it is along the stair: the flight
// comes up out of the page's blue.
float shown(vec3 p) {
  return smoothstep(uLow.y, uLow.y + 1.9 * uStair.y, p.z);
}

// The stair's colour where a ray meets it.
vec3 shadeScene(vec3 p, vec3 rd, float which) {
  vec3 n = nScene(p);
  float dif = max(dot(n, uLight), 0.0);
  float sky = 0.5 + 0.5 * n.y;
  float lit = dif > 0.0 ? shadowScene(p + n * 0.004) * shadowFigure(p + n * 0.004) : 0.0;
  float facing = max(dot(n, -rd), 0.0);
  vec3 mirror = min(room(toView(reflect(rd, n))) * (0.02 + 0.34 * pow(1.0 - facing, 5.0)), vec3(0.45));
  vec3 h = normalize(uLight - rd);
  float spec = pow(max(dot(n, h), 0.0), 60.0) * lit;
  float gold = uLit * exp(-goldNear(p) / 0.22);

  if (which > 0.5 && which != 50.0) {
    // A gold slab is lit from within: the light and the shadows on it are soft.
    float fresh = which > 99.0 ? 1.0 : uNew.w * step(uNew.x - 0.5, which);
    vec3 col = uGold * (0.7 + 0.18 * sky + 0.3 * dif * (0.45 + 0.55 * lit));
    col = mix(col, vec3(1.0, 0.95, 0.84), 0.16 * sky * sky + 0.5 * fresh);
    col = mix(col, col * mix(uGround, vec3(1.0), 0.55), 0.3 * (1.0 - sky));
    return col + mirror * 0.5 + 0.2 * spec;
  }

  // A pale slab, the old top and its post: glazed white stone.
  float top = which == 0.0 || which == 50.0 ? 1.0 : 0.0;
  vec3 base = mix(mix(uInk, uSky, 0.2), uInk, top);
  vec3 col = base * (0.3 + 0.27 * sky + (0.45 + 0.08 * top) * dif * lit);
  // The sides, the undersides and the shadows take the blue of the room.
  col = mix(col, uGround * 1.5, 0.42 * (1.0 - sky) + 0.16 * sky * (1.0 - lit));
  // Gold light from the new slabs falls on what is near them.
  col += uGold * gold * (0.2 + 0.25 * sky);
  col += mirror + 0.24 * spec;
  return mix(uGround, col, which == 50.0 ? 1.0 : shown(p));
}

// The colour a slab's outline takes where a ray only grazes it.
vec3 edgeColour(vec3 p, float which) {
  if (which > 0.5 && which != 50.0) return uGold * 0.95;
  vec3 col = mix(uInk, uSky, 0.2) * 0.72;
  return mix(uGround, col, which == 50.0 ? 1.0 : shown(p));
}

// The climber's colour at a point on them (in their own frame): a matte
// figurine under one soft light, with the room's blue in its shadows, a
// pale edge toward the light, and the gold's glow from below once they
// stand on it.
vec3 shadeFigure(vec3 q, float part, vec3 rd, float worldY) {
  // The slope of the surface, from four places about the point; and then a
  // fifth, a little way out along it, for how open the point is.
  vec3 nl = vec3(0.0);
  float open = 1.0;
  for (int i = 0; i < 5; i++) {
    vec3 e = corner(i);
    if (i < 4) {
      nl += e * sdFigure(q + 0.0015 * e, false).x;
    } else {
      nl = normalize(nl);
      open = clamp(sdFigure(q + nl * 0.08, true).x / 0.08, 0.0, 1.0);
    }
  }
  vec3 n = uBx * nl.x + uBy * nl.y + uBz * nl.z;
  vec3 base = vec3(0.86, 0.63, 0.49);
  if (part > 0.5) base = vec3(0.27, 0.17, 0.12);
  if (part > 1.5) base = vec3(0.9, 0.87, 0.81);
  if (part > 2.5) {
    // Trousers in the page's own blues, a little greyed.
    vec3 denim = mix(uSky, uGround, 0.5);
    base = mix(denim, vec3(dot(denim, vec3(0.3, 0.5, 0.2))), 0.18) * 0.9;
  }
  if (part > 3.5) base = vec3(0.1, 0.12, 0.2);

  float sky = 0.5 + 0.5 * n.y;
  float wrap = clamp(dot(n, uLight) * 0.58 + 0.42, 0.0, 1.0);
  // Folds and the places parts meet are a little darker.
  float ao = 0.55 + 0.45 * open;
  // The shadows take the room's blue; skin keeps more of its own warmth.
  vec3 ambient = mix(mix(uGround * 1.9, vec3(0.62), part < 0.5 ? 0.55 : 0.2),
    mix(uSky, vec3(1.0), 0.7), sky);
  vec3 col = base * (0.58 * ambient + vec3(1.0, 0.98, 0.94) * 0.72 * wrap * wrap) * ao;

  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  float rim = pow(1.0 - ndv, 3.0);
  col += mix(uSky, vec3(1.0), 0.55) * 0.16 * rim * (0.35 + 0.65 * sky) * ao;
  vec3 h = normalize(uLight - rd);
  col += (part > 3.5 ? 0.16 : 0.05) * pow(max(dot(n, h), 0.0), 26.0);

  float warm = uWarm.x * exp(-(worldY - uWarm.y) * (worldY - uWarm.y) / 0.8);
  col += mix(base, vec3(1.0), 0.3) * uGold * warm * (0.16 + 0.42 * (0.5 - 0.5 * n.y));
  return col;
}

vec3 render(vec2 frag) {
  vec2 s = (frag - uCenter) / uScale;
  vec3 rd = normalize(uFwd * uDist + uRight * s.x + uUp * s.y);
  vec3 ro = uCam;
  float pixel = 1.0 / (uScale * uDist);
  vec3 col = uGround;

  // The stair.
  float tStair = 1e9;
  vec2 tb = boundScene(ro, rd);
  if (tb.x < tb.y) {
    float t = tb.x;
    float hit = -99.0;
    // The nearest a ray has come to a slab it then passed: its outline is
    // laid over whatever the ray goes on to meet.
    float now = -99.0;
    float nowMiss = 1e3;
    float nowAt = t;
    float miss = 1e3;
    float missWhich = -99.0;
    float missAt = t;
    for (int i = 0; i < 80; i++) {
      vec2 d = sdScene(ro + rd * t);
      if (d.y != now) {
        if (nowMiss < miss) {
          miss = nowMiss;
          missWhich = now;
          missAt = nowAt;
        }
        now = d.y;
        nowMiss = 1e3;
      }
      float cover = d.x / (pixel * t);
      if (cover < nowMiss) {
        nowMiss = cover;
        nowAt = t;
      }
      if (d.x < 0.0006) {
        hit = d.y;
        break;
      }
      t += d.x;
      if (t > tb.y) break;
    }
    if (hit > -98.0) {
      tStair = t;
      col = shadeScene(ro + rd * t, rd, hit);
    } else if (nowMiss < miss) {
      miss = nowMiss;
      missWhich = now;
      missAt = nowAt;
    }
    if (miss < 1.0 && missWhich > -98.0) {
      col = mix(col, edgeColour(ro + rd * missAt, missWhich), 1.0 - miss);
    }
  }

  // The gold slabs glow in the air about them.
  if (uLit > 0.001) {
    float glow = min(min(rayTo(ro, rd, uRunA), rayTo(ro, rd, uRunB)),
      rayTo(ro, rd, 0.5 * (uRunA + uRunB)));
    col += uGold * uLit * (0.085 * exp(-glow / 0.5) + 0.05 * exp(-glow / 1.5));
  }
  if (uNew.y > 0.5) {
    col += uGold * 0.16 * exp(-rayTo(ro, rd, uNewAt) / (0.1 + 0.2 * uNew.z));
  }

  // The climber, in their own frame.
  vec3 o = toFigure(ro - uO);
  vec3 d = toFigure(rd);
  vec2 fb = boundFigure(o, d);
  if (fb.x < fb.y && fb.x < tStair) {
    float t = fb.x;
    float far = min(fb.y, tStair);
    // Where the ray meets them, or else where it came nearest: a near miss
    // softens the outline.
    float miss = 1e3;
    float at = t;
    float part = 0.0;
    for (int i = 0; i < 90; i++) {
      vec2 g = sdFigure(o + d * t, false);
      float cover = g.x / (pixel * t);
      if (cover < miss) {
        miss = cover;
        at = t;
        part = g.y;
      }
      if (g.x < 0.0007) {
        miss = 0.0;
        break;
      }
      t += max(g.x, 0.001);
      if (t > far) break;
    }
    if (miss < 1.0) {
      col = mix(col, shadeFigure(o + d * at, part, rd, ro.y + rd.y * at), 1.0 - miss);
    }
  }
  return mix(uGround, col, uStair.z);
}

void main() {
  // Where a pixel is a whole canvas pixel wide, it is taken twice.
  vec3 col = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    col += render(gl_FragCoord.xy + float(i) * vec2(0.5, 0.37));
    if (uAA < 1.5) {
      col *= 2.0;
      break;
    }
  }
  col *= 0.5;
  col += (hash(vec3(gl_FragCoord.xy, 7.0)) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** A CSS colour (`#rgb`, `#rrggbb` or `rgb(...)`) as three numbers from 0 to 1. */
function rgb(value: string, fallback: Vec3): Vec3 {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, (c) => c + c) : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Vec3;
  }
  const parts = /rgba?\(([^)]+)\)/.exec(value)?.[1].split(/[\s,/]+/);
  if (parts && parts.length >= 3) {
    return [Number(parts[0]) / 255, Number(parts[1]) / 255, Number(parts[2]) / 255];
  }
  return fallback;
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('No shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'The shader did not compile');
  }
  return shader;
}

/** Moves `value` toward `target`, most of the way in `seconds`. */
const ease = (value: number, target: number, seconds: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-dt / seconds));

/** The climber as they stand or stride: their frame, and their joints in that frame. */
interface Pose {
  o: Vec3;
  bx: Vec3;
  by: Vec3;
  bz: Vec3;
  joints: Float32Array;
}

/** A knee, given a hip and where the ankle should be; the ankle comes nearer if it is out of reach. */
function bend(hip: Vec3, ankle: Vec3): { knee: Vec3; ankle: Vec3 } {
  let to = sub(ankle, hip);
  let length = Math.hypot(to[0], to[1], to[2]);
  const reach = THIGH + SHIN - 0.006;
  let at = ankle;
  if (length > reach) {
    at = add(hip, mul(to, reach / length));
    to = sub(at, hip);
    length = reach;
  }
  const along = mul(to, 1 / length);
  const a = (THIGH * THIGH - SHIN * SHIN + length * length) / (2 * length);
  const h = Math.sqrt(Math.max(THIGH * THIGH - a * a, 0));
  // The knee bends the way the figure walks.
  const forward: Vec3 = [0, 0.1, 1];
  const out = norm(sub(forward, mul(along, dot(forward, along))));
  return { knee: add(add(hip, mul(along, a)), mul(out, h)), ankle: at };
}

/**
 * The climber `s` steps up the stair: at a whole number their feet are on
 * steps `s - 1` and `s`; between, the lower foot swings two steps up past the
 * other. `stride` is how fully the arms swing (0 standing, 1 walking).
 */
function pose(s: number, rise: number, run: number, stride: number, out: Pose): Pose {
  const m = Math.floor(s + 1e-6);
  const t = clamp01(s - m);
  // The foot on the +x side swings on even steps.
  const swing = ((m % 2) + 2) % 2 === 0 ? 1 : -1;

  // The hips: carried forward evenly, lifted as the upper leg straightens.
  const lean = 0.035 + 0.27 * rise;
  const roll = -swing * 0.03 * Math.sin(Math.PI * t) * stride;
  const hipY = rise * (m - 1 + ramp(t, 0.1, 0.92)) + HIP_H - 0.014 * Math.sin(Math.PI * t) * stride;
  const hipZ = (m - 0.5 + t) * run + FOOT_Z + 0.03;
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const bx: Vec3 = [cr, sr * cl, sr * sl];
  const by: Vec3 = [-sr, cr * cl, cr * sl];
  const bz: Vec3 = [0, -sl, cl];
  const o: Vec3 = sub([0, hipY, hipZ], mul(by, HIP_Y));

  // The feet: one stays on step m, the other swings from m - 1 to m + 1,
  // rising before it travels so it clears each slab's edge.
  const planted: Vec3 = [-swing * FOOT_X, m * rise + ANKLE, m * run + FOOT_Z];
  const lift = (0.07 + 0.12 * rise) * Math.sin(Math.PI * Math.min(1, t / 0.94));
  const moving: Vec3 = [
    swing * FOOT_X,
    (m - 1 + 2 * ramp(t, 0.04, 0.62)) * rise + ANKLE + lift,
    (m - 1 + 2 * ramp(t, 0.16, 0.9)) * run + FOOT_Z,
  ];
  const pitch = 0.6 * Math.sin(Math.PI * Math.min(1, t / 0.8)) * (1 - t);

  const local = (p: Vec3): Vec3 => {
    const v = sub(p, o);
    return [dot(v, bx), dot(v, by), dot(v, bz)];
  };
  const put = (index: number, p: Vec3) => out.joints.set(p, index * 3);
  const leg = (side: number, ankle: Vec3, tip: number, index: number) => {
    const hip = add(o, add(mul(bx, side * HIP_X), mul(by, HIP_Y)));
    const reached = bend(hip, ankle);
    const c = Math.cos(tip);
    const sn = Math.sin(tip);
    // The foot turns about the ankle: toe down as it leaves the slab.
    const turn = (y: number, z: number): Vec3 => [
      reached.ankle[0],
      reached.ankle[1] + y * c - z * sn,
      reached.ankle[2] + y * sn + z * c,
    ];
    put(index, local(reached.knee));
    put(index + 1, local(reached.ankle));
    put(index + 2, local(turn(-0.038, -0.045)));
    put(index + 3, local(turn(-0.05, 0.215)));
  };
  leg(1, swing > 0 ? moving : planted, swing > 0 ? pitch : 0, 0);
  leg(-1, swing > 0 ? planted : moving, swing > 0 ? 0 : pitch, 4);

  // The arms swing against the legs, the elbow bending as an arm comes forward.
  const arm = (side: number, index: number) => {
    const a = 0.03 + side * swing * 0.36 * stride * Math.cos(Math.PI * t);
    const b = a + 0.16 + 0.55 * Math.max(0, a);
    const elbow: Vec3 = [side * 0.4, 0.5 - 0.485 * Math.cos(a), 0.485 * Math.sin(a)];
    const wrist: Vec3 = [
      side * 0.386,
      elbow[1] - 0.444 * Math.cos(b),
      elbow[2] + 0.444 * Math.sin(b),
    ];
    const hand: Vec3 = [
      side * 0.378,
      wrist[1] - 0.155 * Math.cos(b + 0.12),
      wrist[2] + 0.155 * Math.sin(b + 0.12),
    ];
    put(index, elbow);
    put(index + 1, wrist);
    put(index + 2, hand);
  };
  arm(1, 8);
  arm(-1, 11);

  out.o = o;
  out.bx = bx;
  out.by = by;
  out.bz = bz;
  return out;
}

export const createHero: HeroStart = (canvas, options) => {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('No WebGL');

  const program = gl.createProgram();
  if (!program) throw new Error('No program');
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'The program did not link');
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const U = {
    center: at('uCenter'),
    scale: at('uScale'),
    dist: at('uDist'),
    aa: at('uAA'),
    cam: at('uCam'),
    right: at('uRight'),
    up: at('uUp'),
    fwd: at('uFwd'),
    light: at('uLight'),
    stair: at('uStair'),
    low: at('uLow'),
    fresh: at('uNew'),
    freshAt: at('uNewAt'),
    runA: at('uRunA'),
    runB: at('uRunB'),
    lit: at('uLit'),
    o: at('uO'),
    bx: at('uBx'),
    by: at('uBy'),
    bz: at('uBz'),
    joints: at('uJ'),
    warm: at('uWarm'),
  };

  // The page's colours: the cyanotype ground, the white line, the lighter
  // blue line, and the coral-gold that means renewed.
  const ground = rgb(options.ground, [0.075, 0.243, 0.557]);
  gl.uniform3fv(at('uGround'), ground);
  // All of the canvas the figure cannot reach is only cleared to the ground.
  gl.clearColor(ground[0], ground[1], ground[2], 1);
  gl.uniform3fv(at('uInk'), rgb(options.text, [0.953, 0.969, 1]));
  gl.uniform3fv(at('uGold'), rgb(options.accent, [1, 0.678, 0.4]));
  gl.uniform3fv(at('uSky'), rgb(options.ink2, [0.486, 0.737, 0.969]));

  let width = 1;
  let height = 1;
  let dpr = 1;
  /** The view now: canvas pixels to one of the scene's units, and where the view's middle falls. */
  let scale = 100;
  let centre = { x: 0, y: 0 };
  /**
   * The views the play moves through: `views[g]` takes in the stair as far
   * as gold slab `g` and the climber on their way to it. The first is close
   * on the old stair; the last is the widest, of the stair as it ends.
   */
  let views = [{ scale: 100, x: 0, y: 0 }];
  /** The stair: a step's rise and run, and the lowest pale step that is drawn. */
  let rise = 0.27;
  let run = 0.42;
  let lowest = -3;
  let pointer: { x: number; y: number } | null = null;

  // The view: from the stair's near side, a little above and a little behind.
  let cam: Vec3 = [-DISTANCE, 0, 0];
  let fwd: Vec3 = [1, 0, 0];
  let right: Vec3 = [0, 0, 1];
  let up: Vec3 = [0, 1, 0];
  let light: Vec3 = [0, 1, 0];

  // The play.
  /** How far up the figure is, and the same eased, for drawing. */
  let s = FIRST;
  let drawn = FIRST;
  let stride = 1;
  /** Gold slabs in place, and the one on its way. */
  let settled = 0;
  let arriving: { k: number; u: number; from: Vec3; seconds: number } | null = null;
  let flash = 0;
  let lit = 0;
  let warm = 0;
  let waited = 0;
  let held = 0;
  let fade = 1;
  let fading: 'out' | 'in' | null = null;
  /** The view the play is easing back to: the gold slab it reaches as far as. */
  let reach = 1;

  // The ages beside the steps: one span a step, in the page's label face,
  // placed over the canvas each frame. Pale for the years lived, the page's
  // text colour for the record, the accent for the years past it.
  const layer = options.labels ?? null;
  const tags: { k: number; el: HTMLSpanElement; at: string; shows: string }[] = [];
  if (layer) {
    for (let k = DEEPEST; k <= GOLD; k += 1) {
      const el = document.createElement('span');
      el.textContent = String(RECORD + k);
      Object.assign(el.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        fontFamily: 'var(--lv-label)',
        fontVariantNumeric: 'tabular-nums',
        fontWeight: k >= 0 ? '700' : '400',
        lineHeight: '1',
        whiteSpace: 'nowrap',
        color: k > 0 ? 'var(--lv-accent)' : k === 0 ? 'var(--lv-text)' : 'var(--lv-soft)',
        opacity: '0',
        willChange: 'transform, opacity',
      });
      layer.appendChild(el);
      tags.push({ k, el, at: '', shows: '0' });
    }
  }

  const figure: Pose = {
    o: [0, 0, 0],
    bx: [1, 0, 0],
    by: [0, 1, 0],
    bz: [0, 0, 1],
    joints: new Float32Array(14 * 3),
  };

  /** A point of the scene on the canvas, with the view's scale 1 and its centre at 0. */
  function project(p: Vec3): [number, number] {
    const v = sub(p, cam);
    const z = dot(v, fwd);
    return [(dot(v, right) * DISTANCE) / z, (dot(v, up) * DISTANCE) / z];
  }

  /** The same in CSS pixels of the canvas. */
  function onCanvas(p: Vec3): { x: number; y: number } {
    const [x, y] = project(p);
    return { x: centre.x + x * scale, y: centre.y - y * scale };
  }

  /** The middle of step k's top. */
  const slot = (k: number): Vec3 => [0, k * rise, k * run];

  /** Sets the stair and the view so the whole play fits the space the layout leaves it. */
  function layout(visible: number) {
    let left: number;
    let rightEdge: number;
    let top: number;
    let bottom: number;
    if (width < 768) {
      // A phone: whole, in the top of the first screen, above the text.
      top = Math.max(64, 0.078 * visible);
      bottom = 0.335 * visible;
      left = 0.03 * width;
      rightEdge = 0.97 * width;
    } else {
      // Right of the text column and clear of the right edge. A narrow
      // screen's text column comes further across.
      const wide = clamp01((width - 1024) / 416);
      left = width * (0.62 - 0.06 * wide);
      rightEdge = width * 0.985;
      top = 0.08 * visible;
      bottom = 0.955 * visible;
    }
    const w = rightEdge - left;
    const h = bottom - top;
    // A wide, low space takes the slabs almost level, as a path; a tall one
    // takes a stair, steeper the narrower it is.
    const aspect = w / h;
    let azimuth: number;
    let elevation: number;
    if (aspect > 1.15) {
      rise = 0.05;
      run = 0.5;
      lowest = -4;
      azimuth = -0.3;
      elevation = 0.2;
    } else {
      // A narrow space takes a steeper stair, seen more from behind.
      const narrow = clamp01((0.62 - aspect) / 0.3);
      rise = 0.27 + 0.03 * narrow;
      run = 0.42 - 0.09 * narrow;
      lowest = -3;
      azimuth = -0.32 - 0.2 * narrow;
      elevation = 0.3;
    }
    const ce = Math.cos(elevation);
    const away: Vec3 = [-Math.cos(azimuth) * ce, Math.sin(elevation), Math.sin(azimuth) * ce];
    const target: Vec3 = [0, rise + 1.1, run];
    cam = add(target, mul(away, DISTANCE));
    fwd = mul(away, -1);
    right = norm(cross(fwd, [0, 1, 0]));
    up = cross(right, fwd);
    // The light: from above, the viewer's left, and a little toward the viewer.
    light = norm(add(add(mul(right, -0.3), [0, 0.93, 0]), mul([away[0], 0, away[2]], 0.32)));

    // Fits the slabs up to gold slab `last` and the figure from step `from`
    // to step `to` into the space.
    const fit = (last: number, from: number, to: number) => {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const take = (p: Vec3) => {
        const [x, y] = project(p);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      };
      // The slabs that show; the lowest comes up out of the blue.
      for (const k of [lowest + 0.15, last]) {
        for (const x of [-HALF_W, HALF_W]) {
          for (const z of [-0.5, 0.5]) {
            take([x, k * rise, (k + z) * run]);
            take([x, k * rise - THICK, (k + z) * run]);
          }
        }
      }
      // The ages, under the near end of the lowest slab and of the old top.
      for (const [k, thick] of [
        [lowest, THICK],
        [0, THICK_TOP],
      ]) {
        take([-HALF_W - 0.05, k * rise - thick - AGE_ROOM, (k - 0.2) * run]);
        take([-HALF_W - 0.05, k * rise - thick - AGE_ROOM, (k + 0.2) * run]);
      }
      // The figure at each end: its crown and its sides.
      for (const at of [from, to]) {
        const hipY = at * rise + HIP_H;
        const z = (at - 0.5) * run;
        for (const x of [-0.46, 0.46]) {
          take([x, hipY - HIP_Y + CROWN + 0.03, z + 0.2]);
          take([x, hipY, z - 0.3]);
          take([x, hipY, z + 0.45]);
        }
      }
      const k = Math.min(w / (maxX - minX), h / (maxY - minY), MAX_SCALE);
      return {
        scale: k,
        x: (left + rightEdge) / 2 - ((minX + maxX) / 2) * k,
        y: (top + bottom) / 2 + ((minY + maxY) / 2) * k,
      };
    };
    // One view for each gold slab: wide enough for the slab while it is
    // still on its way, and for the climber as far as they can then go.
    views = [];
    for (let g = 1; g <= GOLD; g += 1) {
      views[g] = fit(g < GOLD ? g + 0.3 : g, FIRST, Math.min(g - 0.4, LAST));
    }
    views[0] = views[1];
    const now = views[reach];
    scale = now.scale;
    centre = { x: now.x, y: now.y };
    // The ages keep one size through the play, set by the widest view.
    if (layer) {
      layer.style.fontSize = `${Math.min(15, Math.max(11, 0.088 * views[GOLD].scale)).toFixed(1)}px`;
    }
  }

  /** The gold step the pointer is on or nearest, if it is near one that is yet to come or just laid. */
  function pointed(): number {
    if (!pointer) return 0;
    let best = 0;
    let bestD = (1.15 * run * scale) ** 2;
    for (let k = 1; k <= GOLD; k += 1) {
      const p = onCanvas(slot(k));
      const d = (p.x - pointer.x) ** 2 + (p.y - pointer.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    return best;
  }

  /** Where the pointer is in the stair's middle plane, from step k's place: a slab flies in from there. */
  function fromPointer(k: number): Vec3 {
    if (!pointer) return FROM;
    const sx = (pointer.x - centre.x) / scale;
    const sy = (centre.y - pointer.y) / scale;
    const rd = norm(add(add(mul(fwd, DISTANCE), mul(right, sx)), mul(up, sy)));
    if (Math.abs(rd[0]) < 1e-4) return FROM;
    const t = -cam[0] / rd[0];
    const at = add(cam, mul(rd, t));
    const off = sub(at, slot(k));
    off[1] += 0.25;
    const far = Math.hypot(off[0], off[1], off[2]);
    return far > 1.5 ? mul(off, 1.5 / far) : off;
  }

  /** Back to the foot of the stair, for another round. */
  function restart() {
    s = FIRST;
    drawn = FIRST;
    settled = 0;
    arriving = null;
    waited = 0;
    held = 0;
    flash = 0;
    reach = 1;
    const view = views[1] ?? views[0];
    scale = view.scale;
    centre = { x: view.x, y: view.y };
  }

  const scene: Scene = {
    // On the first gold slabs, mid-stride, with the third on its way.
    stillAt: 5.7,
    software: softwareRendered(gl),
    reset() {
      restart();
      stride = 1;
      lit = 0;
      warm = 0;
      fade = 1;
      fading = null;
      pointer = null;
    },
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      layout(visible);
    },
    step(dt) {
      const ahead = fading === 'out' ? 0 : pointed();
      const before = s;

      if (fading !== 'out') {
        // The next gold slab: the first after a wait at the old top, the
        // rest each as the figure takes the one before; at once where the
        // pointer asks for it.
        if (!arriving && settled < GOLD) {
          const k = settled + 1;
          let start: boolean;
          if (k === 1) {
            if (s >= -0.001) waited += dt;
            start = waited > TOP_WAIT || (ahead >= 1 && s > -1.2);
          } else {
            start = s >= k - 1.9 || (ahead >= k && s >= k - 2.9);
          }
          if (start) {
            arriving = {
              k,
              u: 0,
              from: ahead >= k ? fromPointer(k) : FROM,
              seconds: ahead >= k ? 0.6 : ARRIVE,
            };
          }
        }
        if (arriving) {
          arriving.u += dt / arriving.seconds;
          if (arriving.u >= 1) {
            settled = arriving.k;
            arriving = null;
            flash = 1;
          }
        }

        // The figure climbs as far as there are slabs to stand on, faster
        // toward the pointer.
        const limit = Math.min(settled, LAST);
        if (s < limit) s = Math.min(limit, s + ((ahead > 0 ? 1.45 : 1) * dt) / STEP_TIME);

        // At the top of what a round lays, it stands a while; then the
        // scene dims and it begins again.
        if (s >= LAST - 1e-4 && settled >= GOLD) {
          held += dt;
          if (held > HOLD && fading === null) fading = 'out';
        }
      }
      if (fading === 'out') {
        fade -= dt / FADE_OUT;
        if (fade <= 0) {
          fade = 0;
          restart();
          fading = 'in';
        }
      } else if (fading === 'in') {
        fade += dt / FADE_IN;
        if (fade >= 1) {
          fade = 1;
          fading = null;
        }
      }

      drawn = ease(drawn, s, 0.085, dt);
      stride = ease(stride, s > before || s < limitOf() ? 1 : 0.25, 0.3, dt);
      flash = Math.max(0, flash - dt / 0.7);
      lit = ease(lit, settled > 0 || arriving ? 1 : 0, 0.5, dt);
      warm = ease(warm, clamp01(drawn), 0.4, dt);
      // The view eases back as each gold slab sets out, to take in the
      // longer stair before the slab lands.
      reach = Math.max(1, arriving ? arriving.k : settled);
      const aim = views[reach];
      scale = ease(scale, aim.scale, 0.75, dt);
      centre = { x: ease(centre.x, aim.x, 0.75, dt), y: ease(centre.y, aim.y, 0.75, dt) };
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      gl.uniform3fv(U.cam, cam);
      gl.uniform3fv(U.right, right);
      gl.uniform3fv(U.up, up);
      gl.uniform3fv(U.fwd, fwd);
      gl.uniform3fv(U.light, light);
      gl.uniform1f(U.dist, DISTANCE);
      gl.uniform2f(U.center, centre.x * dpr, (height - centre.y) * dpr);
      gl.uniform1f(U.scale, scale * dpr);
      gl.uniform1f(U.aa, dpr < 1.5 ? 2 : 1);

      gl.uniform3f(U.stair, rise, run, fade);
      gl.uniform2f(U.low, lowest, (lowest - 0.9) * run);

      // The arriving slab comes down and in from where it started, growing
      // as it comes, and settles with a small give.
      let size = 0;
      let place: Vec3 = [0, 0, 0];
      if (arriving) {
        const u = clamp01(arriving.u);
        const e = 1 - (1 - u) ** 3;
        const give = 0.03 * Math.sin(Math.PI * clamp01((u - 0.82) / 0.18));
        size = 0.3 + 0.7 * ramp(u, 0, 0.7);
        const k = arriving.k;
        place = add([0, k * rise - THICK / 2 - give, k * run], mul(arriving.from, 1 - e));
      }
      gl.uniform4f(U.fresh, settled, arriving ? 1 : 0, size, flash);
      gl.uniform3fv(U.freshAt, place);

      // The gold run: from the first gold slab to the last in place, or to
      // the one arriving.
      const from: Vec3 = [0, rise - 0.04, run];
      const to: Vec3 = arriving
        ? place
        : [0, Math.max(settled, 1) * rise - 0.04, Math.max(settled, 1) * run];
      gl.uniform3fv(U.runA, from);
      gl.uniform3fv(U.runB, to);
      gl.uniform1f(U.lit, lit * (1 + 0.35 * flash));

      pose(drawn, rise, run, stride, figure);
      gl.uniform3fv(U.o, figure.o);
      gl.uniform3fv(U.bx, figure.bx);
      gl.uniform3fv(U.by, figure.by);
      gl.uniform3fv(U.bz, figure.bz);
      gl.uniform3fv(U.joints, figure.joints);
      gl.uniform2f(U.warm, warm, figure.o[1] + HIP_Y - HIP_H);

      // Only the patch of the canvas the scene can reach is worked out; the
      // rest is the page's ground, and is only cleared. The patch holds the
      // stair, the climber and the slab on its way, and as far about the
      // gold slabs as their glow reaches.
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const take = (p: Vec3, about = 0) => {
        const q = onCanvas(p);
        const r = about * scale;
        minX = Math.min(minX, q.x - r);
        maxX = Math.max(maxX, q.x + r);
        minY = Math.min(minY, q.y - r);
        maxY = Math.max(maxY, q.y + r);
      };
      for (const x of [-HALF_W - 0.1, HALF_W + 0.1]) {
        take([x, (lowest - 0.5) * rise - THICK_TOP, (lowest - 0.5) * run]);
        take([x, (GOLD + 0.5) * rise + 0.75, (GOLD + 0.5) * run]);
        take([x, 0.75, 0]);
        for (const z of [-0.75, 0.75]) {
          take([x * 1.3, figure.o[1] - 1.95, figure.o[2] + z]);
          take([x * 1.3, figure.o[1] + 1.2, figure.o[2] + z]);
        }
        if (arriving) {
          for (const y of [-0.65, 0.65]) take([x, place[1] + y, place[2] + y]);
        }
      }
      if (lit > 0.004) {
        take(from, GLOW);
        take(to, GLOW);
      }
      if (arriving) take(place, GLOW_NEW);
      const edge = 0.05 * scale;
      const x0 = Math.max(0, Math.floor((minX - edge) * dpr));
      const y0 = Math.max(0, Math.floor((height - maxY - edge) * dpr));
      const x1 = Math.min(canvas.width, Math.ceil((maxX + edge) * dpr));
      const y1 = Math.min(canvas.height, Math.ceil((height - minY + edge) * dpr));
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (x1 > x0 && y1 > y0) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x0, y0, x1 - x0, y1 - y0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // Each age sits just under the near end of its slab, and goes where
      // the slab goes: up out of the blue with the pale ones, in from the
      // cursor with a gold one.
      for (const tag of tags) {
        const k = tag.k;
        let shows = 0;
        let under: Vec3 = [0, 0, 0];
        if (k <= 0) {
          if (k >= lowest) {
            const z = clamp01((k * run - (lowest - 0.9) * run) / (1.9 * run));
            shows = z * z * (3 - 2 * z);
          }
          under = [
            -HALF_W - (k === 0 ? 0.05 : 0),
            k * rise - (k === 0 ? THICK_TOP : THICK),
            k * run,
          ];
        } else if (k <= settled) {
          shows = 1;
          under = [-HALF_W, k * rise - THICK, k * run];
        } else if (arriving && arriving.k === k) {
          shows = ramp(arriving.u, 0.4, 0.9);
          under = [place[0] - HALF_W * size, place[1] - (THICK / 2) * size, place[2]];
        }
        shows *= fade;
        const next = shows.toFixed(2);
        if (next !== tag.shows) {
          tag.shows = next;
          tag.el.style.opacity = next;
        }
        if (shows > 0) {
          const q = onCanvas(under);
          const at = `translate3d(${q.x.toFixed(1)}px, ${(q.y + 5).toFixed(1)}px, 0) translateX(-50%)`;
          if (at !== tag.at) {
            tag.at = at;
            tag.el.style.transform = at;
          }
        }
      }
    },
    dispose() {
      for (const tag of tags) tag.el.remove();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };

  /** The highest step the figure may take now. */
  function limitOf(): number {
    return Math.min(settled, LAST);
  }

  return play(canvas, scene, options);
};
