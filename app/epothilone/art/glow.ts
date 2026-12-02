import { figureBox } from './place';
import { clamp01, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * A candidate figure for the hero: binding, and what it changes, told with
 * three kinds of simple thing.
 *
 * A frosted-glass form stands on the page's ground like a small sculpture:
 * two rounded lobes joined at a neck (the two halves of tubulin, though it
 * only has to read as "the thing they bind to"). A warm white light breathes
 * inside it: it is awake. Violet glass beads (the anesthetic, the page's
 * accent), two of them, wait beside it; one at a time each settles into a shallow seat on
 * the glass, and with each the light dims, until the form is dark and still:
 * under. The beads lift away and the light comes back. Then a gold piece
 * (epothilone B, the second ink) comes down into the notch at the neck, with
 * a small flash, and the light turns warm. The beads settle again, and this
 * time the light holds. The pointer carries the gold piece: it follows the
 * cursor, drops into the notch when brought near, and the light holds for as
 * long as it is seated. It is a picture of the question the call asks, not
 * of any measurement.
 *
 * It is one fragment shader over the whole canvas. The form, the beads and
 * the piece are marched as signed distances; the light inside is not marched
 * but taken from how near each ray passes the form's core. The floor is the
 * page's own ground, a touch deeper around the form so the light has
 * something to fall on, and fades into the page well inside the space the
 * layout leaves the figure.
 */

type Vec3 = [number, number, number];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const norm = (v: Vec3): Vec3 => mul(v, 1 / (length(v) || 1));
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => add(a, mul(sub(b, a), t));

const DEG = Math.PI / 180;

/**
 * The form, in its own units (the large lobe is 1.4 across): a large lobe
 * and a smaller one to its right, both resting on the floor, joined at a
 * neck.
 */
const RA = 0.7;
const RB = 0.52;
const APART = 1.08;
const BLEND = 0.34;
const FOOT = 0.035;
const LOBE_A: Vec3 = [-0.45, RA - 0.012, 0];
const LOBE_B: Vec3 = [LOBE_A[0] + Math.sqrt(APART * APART - (RA - RB) ** 2), RB - 0.012, 0];
const AXIS = norm(sub(LOBE_B, LOBE_A));
/** The way the notch opens: up from the neck, and a little toward the viewer. */
const OPENS = 30 * DEG;
const OUT = norm([-AXIS[1] * Math.cos(OPENS), AXIS[0] * Math.cos(OPENS), Math.sin(OPENS)]);
const SIDE = cross(AXIS, OUT);

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** The form before its seats and notch are cut (the shader's `sdBody`). */
function body(p: Vec3): number {
  const a = length(sub(p, LOBE_A)) - RA;
  const b = length(sub(p, LOBE_B)) - RB;
  return smax(smin(a, b, BLEND), FOOT - p[1], 0.07);
}

/** How far from `from`, going `along`, the form's surface is. */
function surface(from: Vec3, along: Vec3): number {
  let lo = 0;
  let hi = 2;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (body(add(from, mul(along, mid))) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The gold piece: an octahedron, its corners `NOTCH_S` from its middle. */
const NOTCH_S = 0.35;
const PIECE_ROUND = 0.03;
const PIECE_S = NOTCH_S - PIECE_ROUND * Math.sqrt(3) - 0.008;

/** The notch: where the neck is narrowest, cut to the gold piece's shape. */
const NOTCH: Vec3 = (() => {
  let best = 0;
  let depth = Infinity;
  for (let s = 0.3; s < 0.95; s += 0.005) {
    const r = surface(add(LOBE_A, mul(AXIS, s)), OUT);
    if (r < depth) {
      depth = r;
      best = s;
    }
  }
  return add(add(LOBE_A, mul(AXIS, best)), mul(OUT, depth + 0.035));
})();

/** The beads, and the seats they settle into. */
const BEAD_R = 0.18;
const SEAT_R = BEAD_R + 0.012;
/** A seat on `lobe`, facing `toward`; its bead waits off in the direction `from`. */
const seatOn = (lobe: Vec3, toward: Vec3, from: Vec3): { at: Vec3; out: Vec3 } => {
  const facing = norm(toward);
  return {
    at: add(lobe, mul(facing, surface(lobe, facing) + BEAD_R * 0.7)),
    out: norm(from),
  };
};
// One high on the large lobe and one low on the small one's end, so the two
// beads and the piece between them never sit like a face.
const SEATS = [
  seatOn(LOBE_A, [-0.5, 0.82, 0.28], [-0.5, 0.82, 0.28]),
  seatOn(LOBE_B, [0.86, 0.1, 0.5], [0.36, 0.92, 0.12]),
];

/** The light inside: a short core through the neck. */
const CORE_A: Vec3 = add(LOBE_A, mul(AXIS, 0.28));
const CORE_B: Vec3 = add(LOBE_A, mul(AXIS, 0.84));
const CORE: Vec3 = lerp(CORE_A, CORE_B, 0.5);

const LIGHT = norm([-0.52, 0.78, 0.5]);
const TARGET: Vec3 = [0, 1.1, 0];
const DISTANCE = 10;
const AZIMUTH = 0.08;
const ELEVATION = 0.3;
/** A sphere that holds the form, so most rays can be told to miss it at once. */
const FORM_C: Vec3 = [(LOBE_A[0] - RA + LOBE_B[0] + RB) / 2, 0.64, 0];
const FORM_R = (LOBE_B[0] + RB - LOBE_A[0] + RA) / 2 + 0.05;

/**
 * One round. The beads settle one by one and the light goes out; they lift
 * away; the gold piece seats; the beads settle again and the light holds;
 * everything lets go.
 */
const ROUND = 21;
const BEAD_TIME = 1.4;
const FIRST = [1.8, 3.6];
const FIRST_OFF = [7.4, 7.7];
const SECOND = [12.5, 14.2];
const SECOND_OFF = [18.3, 18.6];
const PIECE_ON: [number, number] = [9.8, 11.3];
const PIECE_OFF: [number, number] = [18.8, 20.3];

const VERTEX = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const f = (x: number) => x.toFixed(6);
const v3 = (v: Vec3) => `vec3(${f(v[0])}, ${f(v[1])}, ${f(v[2])})`;

const FRAGMENT = `
precision highp float;

uniform vec2 uCenter;
uniform float uScale;
uniform float uDist;
uniform float uAA;
uniform vec3 uCam, uRight, uUp, uFwd;
uniform vec3 uGround, uInk, uViolet, uGold;
uniform vec3 uBead0, uBead1;
// How settled each bead is, 0 away to 1 seated.
uniform vec2 uSeated;
uniform vec3 uPiece;
uniform mat3 uPieceRot;
// The light inside: its level, how gold it is, the flash as the piece
// seats, and its breath.
uniform vec4 uLamp;
// How far out on the floor the form's surroundings reach.
uniform float uPatch;

const vec3 LIGHT = ${v3(LIGHT)};
const vec3 LOBE_A = ${v3(LOBE_A)};
const vec3 LOBE_B = ${v3(LOBE_B)};
const vec3 AXIS = ${v3(AXIS)};
const vec3 OUT = ${v3(OUT)};
const vec3 SIDE = ${v3(SIDE)};
const vec3 NOTCH = ${v3(NOTCH)};
const vec3 SEAT0 = ${v3(SEATS[0].at)};
const vec3 SEAT1 = ${v3(SEATS[1].at)};
const vec3 CORE_A = ${v3(CORE_A)};
const vec3 CORE_B = ${v3(CORE_B)};
const vec3 CORE = ${v3(CORE)};
const vec3 FORM_C = ${v3(FORM_C)};
const float FORM_R = ${f(FORM_R)};
const float PIECE_R = ${f(NOTCH_S + 0.06)};
const float RA = ${f(RA)};
const float RB = ${f(RB)};
const float BEAD_R = ${f(BEAD_R)};

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}

float sdOct(vec3 q, float s) {
  q = abs(q);
  return (q.x + q.y + q.z - s) * 0.57735027;
}

// The notch, as the solid that is cut away: the gold piece's own shape.
float sdNotch(vec3 p) {
  vec3 v = p - NOTCH;
  return sdOct(vec3(dot(v, AXIS), dot(v, OUT), dot(v, SIDE)), ${f(NOTCH_S)});
}

// The two lobes, joined, with a flat foot to stand on.
float sdBody(vec3 p) {
  float a = length(p - LOBE_A) - RA;
  float b = length(p - LOBE_B) - RB;
  return smax(smin(a, b, ${f(BLEND)}), ${f(FOOT)} - p.y, 0.07);
}

// The form: the body with a shallow seat for each bead and the notch cut
// to the gold piece's shape.
float sdForm(vec3 p) {
  float d = sdBody(p);
  if (d > 0.3) return d;
  float seats = min(length(p - SEAT0), length(p - SEAT1)) - ${f(SEAT_R)};
  d = smax(d, -seats, 0.05);
  return smax(d, -sdNotch(p), 0.014);
}

float sdPiece(vec3 p) {
  return sdOct(uPieceRot * (p - uPiece), ${f(PIECE_S)}) - ${f(PIECE_ROUND)};
}

// The nearest thing: x its distance, y which (0 the form, 1 and 2 the beads, 4 the piece).
vec2 map(vec3 p) {
  vec2 res = vec2(sdForm(p), 0.0);
  float b = length(p - uBead0) - BEAD_R;
  if (b < res.x) res = vec2(b, 1.0);
  b = length(p - uBead1) - BEAD_R;
  if (b < res.x) res = vec2(b, 2.0);
  b = length(p - uPiece) - PIECE_R;
  if (b < res.x) {
    if (b < 0.1) b = sdPiece(p);
    if (b < res.x) res = vec2(b, 4.0);
  }
  return res;
}

vec3 nForm(vec3 p) {
  const vec2 e = vec2(0.0018, -0.0018);
  return normalize(
    e.xyy * sdForm(p + e.xyy) + e.yyx * sdForm(p + e.yyx) +
    e.yxy * sdForm(p + e.yxy) + e.xxx * sdForm(p + e.xxx));
}

vec3 nPiece(vec3 p) {
  const vec2 e = vec2(0.0012, -0.0012);
  return normalize(
    e.xyy * sdPiece(p + e.xyy) + e.yyx * sdPiece(p + e.yyx) +
    e.yxy * sdPiece(p + e.yxy) + e.xxx * sdPiece(p + e.xxx));
}

// Where a ray is inside a sphere: (near, far), or near past far if it misses.
vec2 sphere(vec3 ro, vec3 rd, vec3 c, float r) {
  vec3 oc = ro - c;
  float b = dot(oc, rd);
  float h = b * b - dot(oc, oc) + r * r;
  if (h < 0.0) return vec2(1.0, -1.0);
  h = sqrt(h);
  return vec2(max(-b - h, 0.0), -b + h);
}

// The stretch of a ray that covers both of two stretches.
vec2 span(vec2 a, vec2 b) {
  if (a.x > a.y) return b;
  if (b.x > b.y) return a;
  return vec2(min(a.x, b.x), max(a.y, b.y));
}

// Where a ray is near anything at all: the form, the piece or a bead.
vec2 bound(vec3 ro, vec3 rd) {
  return span(
    span(sphere(ro, rd, FORM_C, FORM_R), sphere(ro, rd, uPiece, PIECE_R)),
    span(sphere(ro, rd, uBead0, BEAD_R + 0.02), sphere(ro, rd, uBead1, BEAD_R + 0.02)));
}

// The squared distance from a ray to the light's core.
float toCore(vec3 ro, vec3 rd) {
  vec3 u = CORE_B - CORE_A;
  vec3 w = ro - CORE_A;
  float b = dot(rd, u);
  float c = dot(u, u);
  float s = clamp((dot(u, w) - b * dot(rd, w)) / max(c - b * b, 1e-5), 0.0, 1.0);
  vec3 x = cross(CORE_A + u * s - ro, rd);
  return dot(x, x);
}

vec3 lampBody() {
  return mix(vec3(1.0, 0.972, 0.915), mix(uGold, vec3(1.0, 0.9, 0.62), 0.6), uLamp.y);
}

vec3 lampCore() {
  return mix(vec3(1.0, 0.995, 0.955), vec3(1.0, 0.965, 0.8), uLamp.y);
}

vec3 lampFloor() {
  return mix(vec3(1.0, 0.987, 0.945), mix(uGold, vec3(1.0, 0.94, 0.76), 0.74), uLamp.y);
}

// What glossy things mirror: a pale studio, brighter overhead, with a soft
// box of light to the upper left and a dark card to the right. Frosted
// glass mirrors it blurred.
vec3 room(vec3 d, float blur) {
  vec3 col = mix(uGround * 0.6, vec3(1.02, 1.01, 1.05), smoothstep(-0.35, 0.75, d.y));
  vec3 w = normalize(vec3(-0.6, 0.55, 0.58));
  vec3 wx = normalize(cross(vec3(0.0, 1.0, 0.0), w));
  vec3 wy = cross(w, wx);
  float facing = dot(d, w);
  vec2 uv = vec2(dot(d, wx), dot(d, wy)) / max(facing, 0.001);
  float box = step(0.0, facing)
    * (1.0 - smoothstep(0.22 - 0.2 * blur, 0.36 + 0.5 * blur, abs(uv.x)))
    * (1.0 - smoothstep(0.34 - 0.3 * blur, 0.5 + 0.5 * blur, abs(uv.y)));
  col += vec3(1.0, 0.99, 0.97) * box * mix(1.5, 0.5, blur);
  col *= 1.0 - 0.44 * smoothstep(0.3, 0.95, dot(d, normalize(vec3(0.88, -0.1, -0.35))));
  return col;
}

// How much light reaches p past the form and the piece: 1 lit, 0 in shadow.
float shadow(vec3 p) {
  vec2 tb = span(sphere(p, LIGHT, FORM_C, FORM_R), sphere(p, LIGHT, uPiece, PIECE_R));
  if (tb.x > tb.y) return 1.0;
  float res = 1.0;
  float t = max(tb.x, 0.03);
  for (int i = 0; i < 22; i++) {
    vec3 q = p + LIGHT * t;
    float d = min(sdBody(q), sdPiece(q));
    res = min(res, 5.5 * d / t);
    t += clamp(d, 0.03, 0.3);
    if (res < 0.01 || t > tb.y) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

// The piece's shadow alone, on the form.
float pieceShadow(vec3 p) {
  vec2 tb = sphere(p, LIGHT, uPiece, PIECE_R);
  if (tb.x > tb.y) return 1.0;
  float res = 1.0;
  float t = max(tb.x, 0.02);
  for (int i = 0; i < 12; i++) {
    float d = sdPiece(p + LIGHT * t);
    res = min(res, 7.0 * d / t);
    t += clamp(d, 0.02, 0.3);
    if (res < 0.01 || t > tb.y) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

// The light that reaches p past one glass bead: dimmed and violet in its
// shadow, with the bright spot the bead gathers at the middle.
vec3 pastBead(vec3 p, vec3 c) {
  vec3 v = c - p;
  float along = dot(v, LIGHT);
  if (along < 0.0) return vec3(1.0);
  vec3 x = cross(v, LIGHT);
  float d = length(x);
  float soft = 0.025 + 0.11 * along;
  float inside = 1.0 - smoothstep(BEAD_R - soft, BEAD_R + soft, d);
  inside *= 1.0 - smoothstep(1.2, 3.2, along);
  vec3 tint = mix(uViolet, vec3(1.0), 0.42);
  vec3 res = mix(vec3(1.0), tint * 0.86, inside);
  res += mix(uViolet, vec3(1.0), 0.6) * 0.3 * inside * exp(-d * d / (0.06 * BEAD_R * BEAD_R + 0.012 * along));
  return res;
}

vec3 pastBeads(vec3 p) {
  return pastBead(p, uBead0) * pastBead(p, uBead1);
}

// The floor and the air: the page's ground, a touch deeper around the form,
// with the shadows on it and the light the form throws.
vec3 backdrop(vec3 ro, vec3 rd) {
  vec3 col = uGround;
  float glow = toCore(ro, rd);
  if (rd.y < -0.001) {
    float t = -ro.y / rd.y;
    vec3 p = ro + rd * t;
    float r = length((p.xz - vec2(0.0, 0.1)) * vec2(1.0, 0.72));
    float fade = 1.0 - smoothstep(0.4 * uPatch, uPatch, r);
    if (fade > 0.0) {
      float lit = shadow(p + vec3(0.0, 0.002, 0.0));
      float near = max(sdBody(p), 0.0);
      float contact = exp(-near * 3.4);
      // Glass lets some light through: its shadow is lighter down the
      // middle of each lobe.
      vec3 ca = cross(LOBE_A - p, LIGHT);
      vec3 cb = cross(LOBE_B - p, LIGHT);
      float gathered = exp(-dot(ca, ca) / (0.3 * RA * RA)) + exp(-dot(cb, cb) / (0.3 * RB * RB));
      vec3 shade = mix(uGround, mix(uViolet, uInk, 0.5), 0.6);
      float dark = 0.4 * (1.0 - lit) * (1.0 - 0.5 * uLamp.x) * (1.0 - 0.4 * min(gathered, 1.0))
        + 0.26 * contact * contact;
      vec3 ground = uGround * (1.0 - 0.07 * fade);
      ground = mix(ground, shade, dark * fade);
      ground *= mix(vec3(1.0), pastBeads(p), fade * (0.35 + 0.65 * lit));
      // The pool of light around its foot.
      float pool = uLamp.x * fade * (0.8 * exp(-near * 1.4) + 0.2 * exp(-near * 5.0));
      ground = mix(ground, lampFloor(), clamp(pool, 0.0, 1.0) * 0.9);
      // A ring runs out over the floor as the piece seats.
      float ring = 0.3 + (1.0 - uLamp.z) * 1.6;
      float at = length((p.xz - NOTCH.xz) * vec2(1.0, 0.8)) - ring;
      ground = mix(ground, lampFloor(), uLamp.z * fade * 0.7 * exp(-at * at / 0.012));
      col = ground;
    }
  }
  // The air around the light.
  col = mix(col, lampFloor(), uLamp.x * 0.34 * exp(-glow / 0.6));
  return col;
}

vec3 shadeForm(vec3 p, vec3 ro, vec3 rd) {
  vec3 n = nForm(p);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  float wrap = clamp(dot(n, LIGHT) * 0.56 + 0.44, 0.0, 1.0);
  float sh = pieceShadow(p + n * 0.02);
  vec3 past = mix(vec3(1.0), pastBeads(p + n * 0.01), 0.7);
  float level = uLamp.x;

  // Frosted glass by the room's light alone: a pale grey-lilac where the
  // light falls, dusky where it does not, darker toward its foot. Some of
  // the light goes through and comes out on the far side.
  vec3 milk = mix(uGround, vec3(1.0), 0.3) * 0.95;
  vec3 dusk = mix(uGround, mix(uViolet, uInk, 0.42), 0.52);
  vec3 col = mix(dusk, milk * past, wrap * (0.4 + 0.6 * sh));
  float through = clamp(dot(n, -LIGHT) * 0.5 + 0.5, 0.0, 1.0);
  col += mix(uGround, vec3(1.0), 0.5) * 0.2 * through * through * ndv;
  col *= 0.8 + 0.2 * smoothstep(0.0, 0.6, p.y);
  // Unlit, it is duskier all over.
  col *= mix(vec3(0.76, 0.74, 0.86), vec3(1.0), 0.15 + 0.85 * level);

  // The light inside, seen through the frost: brightest where the ray
  // passes its core, and the glass round it carries it outward, less and
  // less toward the ends and the outline.
  float d2 = toCore(ro, rd);
  float core = exp(-d2 / (0.045 + 0.014 * uLamp.w));
  float carried = exp(-d2 / 0.5);
  float amount = level * (0.16 + 0.84 * carried) * (0.42 + 0.58 * ndv);
  // The notch is cut toward the core, so its walls are the brightest glass.
  float pocket = 1.0 - smoothstep(0.0, 0.05, sdNotch(p));
  amount = mix(amount, level * 0.96, pocket);
  core = max(core, 0.75 * pocket);
  vec3 lit = mix(lampBody(), lampCore(), clamp(core * 1.2, 0.0, 1.0) * (0.3 + 0.7 * ndv));
  col = mix(col, lit, clamp(amount, 0.0, 1.0));
  col += lampCore() * (0.16 * level * core * ndv + 0.16 * uLamp.z * carried);

  // Its surface: a broad soft highlight and the room, blurred, at its outline.
  vec3 h = normalize(LIGHT - rd);
  col += 0.16 * pow(max(dot(n, h), 0.0), 14.0) * sh;
  float fres = pow(1.0 - ndv, 3.0);
  col = mix(col, room(reflect(rd, n), 1.0), 0.05 + 0.3 * fres);
  return col;
}

vec3 shadeBead(vec3 p, vec3 c, vec3 rd, float seated) {
  vec3 n = normalize(p - c);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  // Glass: the light it gathers comes out on the side away from the lamp.
  float away = clamp(dot(n, -LIGHT) * 0.5 + 0.5, 0.0, 1.0);
  vec3 deep = mix(uViolet, uInk, 0.5);
  vec3 bright = mix(uViolet, vec3(1.0, 0.93, 1.0), 0.6);
  vec3 col = mix(deep, uViolet, smoothstep(0.05, 0.6, away));
  col = mix(col, bright, pow(away, 3.2) * 0.95);
  col *= 0.7 + 0.3 * ndv;
  // Seated on lit glass, it is lit from behind.
  float behind = clamp(dot(n, normalize(CORE - c)) * 0.6 + 0.4, 0.0, 1.0);
  col += lampBody() * mix(uViolet, vec3(1.0), 0.45) * uLamp.x * seated * 0.5 * behind;
  float fres = 0.05 + 0.95 * pow(1.0 - ndv, 5.0);
  vec3 mirrored = room(reflect(rd, n), 0.0);
  col += mirrored * fres * 0.7 + max(mirrored - 1.2, 0.0) * 0.5;
  vec3 h = normalize(LIGHT - rd);
  col += pow(max(dot(n, h), 0.0), 260.0) * 0.9;
  return col;
}

vec3 shadePiece(vec3 p, vec3 rd) {
  vec3 n = nPiece(p);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  float wrap = clamp(dot(n, LIGHT) * 0.5 + 0.5, 0.0, 1.0);
  // Polished gold: each face mirrors one part of the room, and is a little
  // brighter toward the light, as a face under a soft box is.
  vec3 metal = mix(uGold, vec3(1.0, 0.8, 0.38), 0.42);
  vec3 col = metal * (0.2 + 0.86 * room(reflect(rd, n), 0.25));
  col = mix(col, metal * (0.3 + 1.0 * wrap), 0.34);
  col *= 1.0 + 0.2 * dot(p - uPiece, LIGHT) / ${f(NOTCH_S)};
  col *= pastBeads(p + n * 0.01);
  // The lamp lights it from below when it is near.
  vec3 toLamp = CORE - p;
  float near = exp(-dot(toLamp, toLamp) / 0.9);
  col += lampBody() * metal * uLamp.x * near * 0.6 * clamp(dot(n, normalize(toLamp)) * 0.6 + 0.4, 0.0, 1.0);
  vec3 h = normalize(LIGHT - rd);
  col += vec3(1.0, 0.95, 0.8) * pow(max(dot(n, h), 0.0), 60.0) * 0.7;
  col = mix(col, vec3(1.0, 0.97, 0.9), 0.45 * pow(1.0 - ndv, 5.0));
  return col;
}

vec3 shade(vec3 p, float what, vec3 ro, vec3 rd) {
  if (what < 0.5) return shadeForm(p, ro, rd);
  if (what < 1.5) return shadeBead(p, uBead0, rd, uSeated.x);
  if (what < 2.5) return shadeBead(p, uBead1, rd, uSeated.y);
  return shadePiece(p, rd);
}

vec3 render(vec2 frag) {
  vec2 s = (frag - uCenter) / uScale;
  vec3 rd = normalize(uFwd * uDist + uRight * s.x + uUp * s.y);
  vec3 ro = uCam;
  vec2 tb = bound(ro, rd);
  if (tb.x > tb.y) return backdrop(ro, rd);
  float far = tb.y;
  if (rd.y < -0.001) far = min(far, -ro.y / rd.y);

  float pixel = 1.0 / (uScale * uDist);
  float t = tb.x;
  float what = -1.0;
  float miss = 1e3;
  float missAt = t;
  float missWhat = 0.0;
  for (int i = 0; i < 72; i++) {
    vec2 m = map(ro + rd * t);
    float cover = m.x / (pixel * t);
    if (cover < miss) {
      miss = cover;
      missAt = t;
      missWhat = m.y;
    }
    if (m.x < 0.0008) {
      what = m.y;
      break;
    }
    t += m.x;
    if (t > far) break;
  }
  if (what < -0.5) {
    vec3 col = backdrop(ro, rd);
    // A near miss softens the outline.
    float edge = clamp(1.0 - miss, 0.0, 1.0);
    if (edge > 0.0) col = mix(col, shade(ro + rd * missAt, missWhat, ro, rd), edge);
    return col;
  }
  return shade(ro + rd * t, what, ro, rd);
}

void main() {
  vec3 col = render(gl_FragCoord.xy);
  if (uAA > 1.5) {
    col = 0.5 * (col + render(gl_FragCoord.xy + vec2(0.5, 0.37)));
  }
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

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

interface Camera {
  at: Vec3;
  fwd: Vec3;
  right: Vec3;
  up: Vec3;
}

function camera(azimuth: number, elevation: number): Camera {
  const ce = Math.cos(elevation);
  const away: Vec3 = [Math.sin(azimuth) * ce, Math.sin(elevation), Math.cos(azimuth) * ce];
  const fwd = mul(away, -1);
  const right = norm(cross(fwd, [0, 1, 0]));
  return { at: add(TARGET, mul(away, DISTANCE)), fwd, right, up: cross(right, fwd) };
}

/** Where `p` falls on the picture plane, in the form's units from the centre. */
function project(p: Vec3, cam: Camera): [number, number] {
  const v = sub(p, cam.at);
  const k = DISTANCE / dot(v, cam.fwd);
  return [dot(v, cam.right) * k, dot(v, cam.up) * k];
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
    beads: [at('uBead0'), at('uBead1')],
    seated: at('uSeated'),
    piece: at('uPiece'),
    pieceRot: at('uPieceRot'),
    lamp: at('uLamp'),
    patch: at('uPatch'),
  };

  // The page's colours: its ground, its text, violet for the anesthetic and
  // marigold for epothilone B.
  gl.uniform3fv(at('uGround'), rgb(options.ground, [0.937, 0.929, 0.965]));
  gl.uniform3fv(at('uInk'), rgb(options.text, [0.09, 0.075, 0.173]));
  gl.uniform3fv(at('uViolet'), rgb(options.accent, [0.416, 0.247, 0.839]));
  gl.uniform3fv(at('uGold'), rgb(options.ink2, [0.867, 0.541, 0.078]));

  let width = 1;
  let height = 1;
  let dpr = 1;
  let centre = { x: 0, y: 0 };
  let scale = 100;
  let patch = 2;
  /** The space the figure may use, a little grown: where the pointer carries the piece. */
  let reachBox = { left: 0, right: 1, top: 0, bottom: 1 };
  /** How far from the glass the beads and the piece wait. */
  let hover = 0.8;
  let pieceHover = 1.05;

  let time = 0;
  let cam = camera(AZIMUTH, ELEVATION);
  let pointer: { x: number; y: number } | null = null;
  let leanX = 0;
  let leanY = 0;

  const beads: Vec3[] = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  const seated = [0, 0];
  let piece: Vec3 = add(NOTCH, mul(OUT, pieceHover));
  let placed = false;
  /** How firmly the piece is in the notch, 0 to 1. */
  let bound = 0;
  /** The pointer has the piece. */
  let carrying = false;
  /** The visitor left the piece seated: it stays until the round lets go. */
  let kept = false;
  let spin = 0.6;
  let level = 1;
  let warm = 0;
  let flash = 0;
  let breath = 0;

  /** How settled bead `i` is by the round's own telling, 0 away to 1 seated. */
  function settling(i: number, t: number): number {
    return Math.max(
      ramp(t, FIRST[i], FIRST[i] + BEAD_TIME) * (1 - ramp(t, FIRST_OFF[i], FIRST_OFF[i] + 1.2)),
      ramp(t, SECOND[i], SECOND[i] + BEAD_TIME) * (1 - ramp(t, SECOND_OFF[i], SECOND_OFF[i] + 1.2))
    );
  }

  /** Fits the form, with everything waiting round it, into the space the layout leaves. */
  function fit(screen: number) {
    const box = figureBox(width, height, screen);
    hover = box.phone ? 0.5 : 0.8;
    pieceHover = box.phone ? 0.78 : 1.08;
    const rest = camera(AZIMUTH, ELEVATION);
    const things: [Vec3, number][] = [
      [LOBE_A, RA],
      [LOBE_B, RB],
      [[LOBE_A[0], 0, 0.3], RA * 0.8],
      [add(NOTCH, mul(OUT, pieceHover)), NOTCH_S + 0.06],
      ...SEATS.map((seat): [Vec3, number] => [add(seat.at, mul(seat.out, hover)), BEAD_R + 0.06]),
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [p, r] of things) {
      const [x, y] = project(p, rest);
      minX = Math.min(minX, x - r);
      maxX = Math.max(maxX, x + r);
      minY = Math.min(minY, y - r);
      maxY = Math.max(maxY, y + r);
    }
    const w = box.right - box.left;
    const h = box.bottom - box.top;
    scale = 0.96 * Math.min(w / (maxX - minX), h / (maxY - minY));
    centre = {
      x: (box.left + box.right) / 2 - ((minX + maxX) / 2) * scale,
      y: (box.top + box.bottom) / 2 + ((minY + maxY) / 2) * scale,
    };
    // The floor's tone stays inside the box, clear of the text.
    const room = Math.min(centre.x - box.left, box.right - centre.x) / scale;
    patch = Math.max(1.2, Math.min(2.7, room + 0.1));
    reachBox = {
      left: box.left - 0.04 * w,
      right: box.right + 0.04 * w,
      top: box.top - 0.06 * h,
      bottom: box.bottom + 0.06 * h,
    };
  }

  const scene: Scene = {
    // The gold piece seated, the beads settled, the light still on.
    stillAt: 16.9,
    resize(w, h, ratio, screen) {
      width = w;
      height = h;
      dpr = ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      fit(screen);
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    step(dt) {
      time += dt;
      const t = time - Math.floor(time / ROUND) * ROUND;

      // The view turns slowly from side to side, so the light slides on the
      // glass, and leans a little toward the pointer.
      const wantX = pointer ? clamp01(pointer.x / width) * 2 - 1 : 0;
      const wantY = pointer ? clamp01(pointer.y / height) * 2 - 1 : 0;
      leanX = ease(leanX, wantX, 0.7, dt);
      leanY = ease(leanY, wantY, 0.7, dt);
      cam = camera(
        AZIMUTH + 0.06 * Math.sin((time * Math.PI * 2) / 24 + 0.4) + 0.07 * leanX,
        ELEVATION - 0.03 * leanY
      );

      // The beads: each waits a little way off its seat, drifting, and settles on cue.
      let taken = 0;
      for (let i = 0; i < 2; i += 1) {
        const s = settling(i, t);
        const seat = SEATS[i];
        const drift = 1 - s;
        const away = add(seat.at, mul(seat.out, hover));
        beads[i] = add(lerp(away, seat.at, s), [
          0.03 * drift * Math.sin(time * 0.8 + i * 2.1),
          0.045 * drift * Math.sin(time * 0.62 + i * 1.3),
          0,
        ]);
        seated[i] = ramp(s, 0.8, 1);
        taken += seated[i] / 2;
      }

      // The gold piece: on its own it comes down into the notch on cue; under
      // the pointer it follows the cursor, a little in front of the glass, and
      // drops into the notch when brought near.
      const told = ramp(t, PIECE_ON[0], PIECE_ON[1]) * (1 - ramp(t, PIECE_OFF[0], PIECE_OFF[1]));
      if (kept && t >= PIECE_OFF[0] && t < PIECE_OFF[0] + 0.5) kept = false;
      const carried =
        pointer &&
        pointer.x > reachBox.left &&
        pointer.x < reachBox.right &&
        pointer.y > reachBox.top &&
        pointer.y < reachBox.bottom
          ? pointer
          : null;
      // Left in the notch, it stays there until the round lets go.
      if (carrying && !carried && bound > 0.5) kept = true;
      carrying = carried != null;
      let target: Vec3;
      let lag = 0.3;
      if (carried) {
        const sx = (carried.x - centre.x) / scale;
        const sy = (centre.y - carried.y) / scale;
        const [nx, ny] = project(NOTCH, cam);
        if (Math.hypot(sx - nx, sy - ny) < 0.4) {
          target = NOTCH;
          lag = 0.16;
        } else {
          const rd = norm(add(mul(cam.fwd, DISTANCE), add(mul(cam.right, sx), mul(cam.up, sy))));
          const depth = dot(sub(NOTCH, cam.at), cam.fwd) / dot(rd, cam.fwd);
          const flat = add(cam.at, mul(rd, depth));
          // Away from the notch it rides in front of the glass.
          const lift = 1.25 * ramp(length(sub(flat, NOTCH)), 0.25, 0.95);
          target = add(cam.at, mul(rd, depth - lift));
          target[1] = Math.max(target[1], NOTCH_S + 0.06);
          lag = 0.11;
        }
        kept = false;
      } else if (kept) {
        target = NOTCH;
      } else {
        target = lerp(add(NOTCH, mul(OUT, pieceHover)), NOTCH, told);
        if (told < 1) target[1] += 0.04 * (1 - told) * Math.sin(time * 0.7 + 0.9);
      }
      if (!placed) {
        piece = target;
        placed = true;
      }
      const k = 1 - Math.exp(-dt / lag);
      piece = lerp(piece, target, k);
      const was = bound;
      const off = length(sub(piece, NOTCH));
      bound = 1 - ramp(off, 0.03, 0.24);
      if (was < 0.7 && bound >= 0.7) flash = 1;
      flash = ease(flash, 0, 0.42, dt);
      // It turns slowly while it waits, and squares up to the notch on its
      // way in, so its corners clear the glass.
      const lining = 1 - ramp(off, 0.12, 0.8);
      spin += dt * 0.5 * (1 - lining);
      const square = Math.round(spin / (Math.PI / 2)) * (Math.PI / 2);
      spin = ease(spin, square, 0.22, dt * lining);

      // The light: each settled bead takes half of it, unless the piece
      // is in the notch, and then it barely dims. It breathes while it is on.
      const wantLevel = 1 - taken * (0.97 - 0.85 * bound);
      level = ease(level, wantLevel, 0.4, dt);
      warm = ease(warm, bound, 0.35, dt);
      breath += dt * ((Math.PI * 2) / 5.2) * ramp(level, 0.08, 0.5);
    },
    draw() {
      gl.uniform3fv(U.cam, cam.at);
      gl.uniform3fv(U.right, cam.right);
      gl.uniform3fv(U.up, cam.up);
      gl.uniform3fv(U.fwd, cam.fwd);
      gl.uniform1f(U.dist, DISTANCE);
      gl.uniform2f(U.center, centre.x * dpr, (height - centre.y) * dpr);
      gl.uniform1f(U.scale, scale * dpr);
      gl.uniform1f(U.aa, dpr < 1.5 ? 2 : 1);
      gl.uniform1f(U.patch, patch);
      for (let i = 0; i < 2; i += 1) gl.uniform3fv(U.beads[i], beads[i]);
      gl.uniform2f(U.seated, seated[0], seated[1]);
      gl.uniform3fv(U.piece, piece);
      // The piece's own axes: across the notch, out of it, and toward the viewer.
      const c = Math.cos(spin);
      const s = Math.sin(spin);
      const x = add(mul(AXIS, c), mul(SIDE, s));
      const z = add(mul(AXIS, -s), mul(SIDE, c));
      gl.uniformMatrix3fv(U.pieceRot, false, [
        x[0],
        OUT[0],
        z[0],
        x[1],
        OUT[1],
        z[1],
        x[2],
        OUT[2],
        z[2],
      ]);
      const swell = 0.5 + 0.5 * Math.sin(breath);
      gl.uniform4f(U.lamp, level * (0.9 + 0.1 * swell), warm, flash, swell);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };

  return play(canvas, scene, options);
};
