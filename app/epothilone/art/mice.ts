import { figureBox } from './place';
import { clamp01, play, type HeroStart, type Scene } from './scene';

/**
 * A candidate figure for the hero: the experiment itself. Two small glass
 * domes stand on a pale bench with a mouse in each. One mouse has had
 * epothilone B: it is lit marigold (the second ink), its dome's foot has a
 * marigold ring and its knob holds the drug. The other is plain.
 *
 * Violet vapor (the accent) comes up from a vent in a dome's foot. The plain
 * mouse tires at once: its eyes droop, it sways, curls up and is asleep in
 * about two seconds. The dosed mouse shrugs the vapor off (two blinks, a
 * shake of the head) and sits up for about three times as long before it
 * goes under too: delayed, not prevented. When the vapor drains, a mouse
 * wakes with a stretch. An arc on the bench in front of each dome fills for
 * as long as its mouse stays awake in the vapor, and both arcs carry a tick
 * where the plain mouse's stops, so "longer" can be read off.
 *
 * With no pointer an automatic round plays in both domes together: a drop
 * of the drug falls from the dosed mouse's knob, then the vapor comes on.
 * A pointer on a dome (or a tap) tests that dome alone: it lifts a hair and
 * lights up, the vapor pours in within half a second, its mouse sleeps,
 * stays asleep a beat and wakes, while the other dome stays clear and its
 * mouse watches. A test runs its course even if the pointer stops moving,
 * and hands over if the pointer moves to the other dome. Mice that are
 * awake look at the pointer. It is a picture of the reported finding, not of
 * any measurement.
 *
 * It is one fragment shader, run over the figure's own patch of the canvas
 * (the rest is cleared to the page's ground). The domes, their feet and
 * knobs are met exactly (a cylinder under a half sphere), so only the mice
 * are marched as signed distances: two soft bodies of a dozen parts each,
 * posed on the CPU between sitting up and curled asleep, each inside a box
 * the march never leaves. Glass is a thin wall: a soft dark line inside its
 * outline, a window mirrored in it, and whatever stands behind seen straight
 * through. Shadows are thrown shapes, not marched. The bench is the page's
 * own ground with the domes' shadows on it, so the figure has no edge.
 */

type Vec3 = [number, number, number];

/** A dome, in its own units: a cylinder `H` tall under a half sphere, both of radius `R`. */
const R = 0.82;
const H = 0.6;
/** Its foot: a low disc the dome stands on. Its top is y = 0; the bench is `BASE` below. */
const RB = 0.94;
const BASE = 0.085;
const KNOB = 0.085;
const KNOB_Y = H + R + 0.06;
/** The arc on the bench in front of a dome. */
const RA = RB + 0.17;
/** A mouse is modelled about 1.2 tall with its ears, and stands this much larger. */
const MS = 1.08;
const DISTANCE = 16;
/** The most canvas pixels one of the scene's units may take: a dome is then about 410 wide. */
const MAX_SCALE = 250;

/** The dosed jar's label sits this many CSS pixels below the front of its arc. */
const LABEL_GAP = 10;

/** Under the pointer a jar lifts this far off the bench. */
const LIFT = 0.045;
/** The vent in a jar's foot that the vapor comes from: a ring this far from its middle. */
const VENT = 0.735;

/** Vapor fills a jar in this many seconds, and drains from it in this many. */
const POUR = 0.55;
const DRAIN = 0.7;
/** Seconds in the vapor before a mouse starts to go under: without the drug, and with it. */
const HOLD_PLAIN = 0.7;
const HOLD_DRUG = 5;
/** Seconds to curl up asleep, and to come round. */
const CURL = 1.35;
const WAKE = 1.1;
/** How long the dosed mouse's shrug takes, and a waking mouse's stretch. */
const SHRUG = 0.85;
const STRETCH = 0.8;
/** A test leaves its mouse asleep this long before the vapor drains. */
const BEAT = 1.4;
/**
 * The automatic round, in seconds from its start: a drop of the drug falls
 * into the dosed mouse's jar, then the vapor comes on in both. It ends when
 * both mice have slept and woken, and starts again after `REST`.
 */
const DROP_AT = 0.45;
const DROP_FALL = 0.5;
const GAS_AT = 2;
const REST = 2.2;
/** With no pointer for this long after a test, the automatic round takes over again. */
const RESUME = 2.5;
/** An arc is full after this many seconds awake in the vapor. */
const ARC_FULL = 7.4;

/** The share of its arc a mouse fills before it is asleep, given how long it holds out. */
function arcStop(hold: number): number {
  const dt = 1 / 120;
  let vapor = 0;
  let exposure = 0;
  let under = 0;
  let awake = 0;
  for (let n = 0; n < 4000 && under < 0.9; n += 1) {
    vapor = Math.min(1, vapor + dt / POUR);
    if (vapor > 0.3) {
      exposure += dt * vapor;
      awake += dt;
    }
    if (exposure > hold) under += dt / CURL;
  }
  return awake / ARC_FULL;
}
/** Where the plain mouse's arc stops: marked on both arcs. */
const TICK = arcStop(HOLD_PLAIN);
/** The way from a dome's centre to the point a share along its arc: left of front round to right of front. */
const arcWay = (share: number): [number, number] => {
  const a = (0.86 - 0.72 * clamp01(share)) * Math.PI;
  return [Math.cos(a), Math.sin(a)];
};

const TAU = Math.PI * 2;

interface Pose {
  b0c: Vec3;
  b0r: Vec3;
  b1c: Vec3;
  b1r: Vec3;
  head: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
  earC: Vec3;
  earN: Vec3;
  pawL: Vec3;
  pawR: Vec3;
  /** Its shoulders: a forearm runs from each to its paw. */
  armL: Vec3;
  armR: Vec3;
  foot: [number, number, number, number];
  /** The tail's ring: its centre (x, z) and radius, and the arc of it the tail takes. */
  tail: Vec3;
  arc: [number, number];
  /** How softly the head joins the body. */
  neck: number;
}

/** Sitting up on its haunches, paws to its chest. */
const AWAKE: Pose = {
  b0c: [0, 0.29, -0.07],
  b0r: [0.335, 0.3, 0.33],
  b1c: [0, 0.5, 0.03],
  b1r: [0.245, 0.25, 0.235],
  head: [0, 0.8, 0.13],
  yaw: 0,
  pitch: -0.12,
  roll: 0,
  earC: [0.2, 0.195, -0.04],
  earN: [0.42, 0.18, 0.89],
  pawL: [-0.06, 0.452, 0.292],
  pawR: [0.06, 0.452, 0.292],
  armL: [-0.235, 0.535, 0.09],
  armR: [0.235, 0.535, 0.09],
  foot: [0.2, 0.045, 0.17, 1],
  tail: [0, -0.04, 0.4],
  arc: [-1.9, 1.0],
  neck: 0.07,
};

/** Curled up: a low round back, the head tucked down in front, the tail drawn round. */
const ASLEEP: Pose = {
  b0c: [0, 0.2, -0.18],
  b0r: [0.4, 0.215, 0.36],
  b1c: [0.03, 0.18, 0.04],
  b1r: [0.31, 0.19, 0.27],
  head: [0.07, 0.215, 0.26],
  yaw: -0.3,
  pitch: 0.3,
  roll: 0.12,
  earC: [0.2, 0.17, -0.07],
  earN: [0.38, 0.55, 0.74],
  pawL: [-0.15, 0.036, 0.47],
  pawR: [0.11, 0.036, 0.5],
  armL: [-0.22, 0.07, 0.2],
  armR: [0.21, 0.07, 0.2],
  foot: [0.15, 0.06, -0.1, 0.6],
  tail: [0, -0.08, 0.5],
  arc: [-1.5, 0.95],
  neck: 0.08,
};

/** The box each pose keeps inside, with room for the head to turn: its low and high corners. */
const BOX_AWAKE: [Vec3, Vec3] = [
  [-0.5, -0.01, -0.5],
  [0.53, 1.25, 0.6],
];
const BOX_ASLEEP: [Vec3, Vec3] = [
  [-0.5, -0.01, -0.68],
  [0.62, 0.62, 0.72],
];

const f = (x: number) => x.toFixed(6);

const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
/** Moves `value` toward `target`, most of the way in `seconds`. */
const ease = (value: number, target: number, seconds: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-dt / seconds));

/** Where the window is that the glass mirrors, and where the light comes from. */
const WINDOW = norm([-0.95, 0.3, -0.25]);
const WINDOW_X = norm(cross([0, 1, 0], WINDOW));
const WINDOW_Y = cross(WINDOW, WINDOW_X);
const LIGHT = norm([-0.42, 0.86, 0.3]);
const v3 = (v: Vec3) => `vec3(${f(v[0])}, ${f(v[1])}, ${f(v[2])})`;
const v2 = (v: [number, number]) => `vec2(${f(v[0])}, ${f(v[1])})`;
/** A point `h` above the bench throws its shadow this far from under itself. */
const thrown = (h: number): [number, number] => [
  (-LIGHT[0] / LIGHT[1]) * h,
  (-LIGHT[2] / LIGHT[1]) * h,
];
const SHADE_A = thrown(BASE);
const SHADE_B = thrown(BASE + H);

const VERTEX = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 frag;

uniform vec2 uCenter;
uniform float uScale;
uniform float uDist;
uniform float uAA;
uniform float uTime;
uniform vec3 uCam, uRight, uUp, uFwd;
uniform vec3 uGround, uGround2, uInk, uViolet, uGold;
// A dome: its centre on the bench (x, z), how much of the drug its mouse
// has, and how far the vapor has come.
uniform vec4 uDome[2];
// The share of its arc that is filled, how strongly the arc shows, and the
// turn of its mouse about the upright (cosine, sine).
uniform vec4 uMark[2];
// A jar's answer to the pointer (0 to 1), how its vent blows (1 pouring, a
// little while it holds, -1 draining), and how much of the drug is in its knob.
uniform vec4 uJar[2];
// The way from a dome's centre to where its arc is filled to.
uniform vec2 uArcEnd[2];
// A drop of the drug on its way into the dosed mouse's jar: where it is from
// the jar's centre and how big; and the flash as it lands.
uniform vec4 uDrop;
uniform float uFlash;
// A mouse's pose, in its own frame (see the poses in the script).
uniform vec3 uB0c[2];
uniform vec3 uB0r[2];
uniform vec3 uB1c[2];
uniform vec3 uB1r[2];
uniform vec3 uHeadC[2];
uniform mat3 uHeadR[2];
uniform vec3 uEarC[2];
uniform vec3 uEarN[2];
uniform vec3 uPawL[2];
uniform vec3 uPawR[2];
uniform vec3 uArmL[2];
uniform vec3 uArmR[2];
uniform vec4 uFoot[2];
uniform vec4 uTail[2];
uniform vec4 uTailArc[2];
uniform vec4 uTailEnds[2];
// How open its eyes are, how soundly it sleeps, and how softly the head
// joins the body.
uniform vec4 uFeat[2];
// The box a mouse keeps inside, in its own frame.
uniform vec3 uBoxLo[2];
uniform vec3 uBoxHi[2];

const float PI = 3.14159265;
const float R = ${f(R)};
const float H = ${f(H)};
const float RB = ${f(RB)};
const float BASE = ${f(BASE)};
const float KNOB = ${f(KNOB)};
const float KNOB_Y = ${f(KNOB_Y)};
const float RA = ${f(RA)};
const float MS = ${f(MS)};
const float LIFT = ${f(LIFT)};
const float VENT = ${f(VENT)};
const vec3 LIGHT = ${v3(LIGHT)};
const vec3 WINDOW = ${v3(WINDOW)};
const vec3 WINDOW_X = ${v3(WINDOW_X)};
const vec3 WINDOW_Y = ${v3(WINDOW_Y)};
const vec3 EYE = vec3(0.125, 0.035, 0.225);
// Where the foot's rim and the dome's crown throw their shadows on the bench.
const vec2 SHADE_A = ${v2(SHADE_A)};
const vec2 SHADE_B = ${v2(SHADE_B)};
// An arc's two ends, and the tick where the plain mouse's arc stops, as ways
// from the dome's centre.
const vec2 ARC_FROM = ${v2(arcWay(0))};
const vec2 ARC_TO = ${v2(arcWay(1))};
const vec2 TICK_WAY = ${v2(arcWay(TICK))};

vec3 B0c, B0r, B1c, B1r, HeadC, EarC, EarN, PawL, PawR, ArmL, ArmR;
mat3 HeadR;
vec4 Foot, Tail, TailArc, TailEnds, Feat;
float gMat;

void pose(int i) {
  B0c = uB0c[i];
  B0r = uB0r[i];
  B1c = uB1c[i];
  B1r = uB1r[i];
  HeadC = uHeadC[i];
  HeadR = uHeadR[i];
  EarC = uEarC[i];
  EarN = uEarN[i];
  PawL = uPawL[i];
  PawR = uPawR[i];
  ArmL = uArmL[i];
  ArmR = uArmR[i];
  Foot = uFoot[i];
  Tail = uTail[i];
  TailArc = uTailArc[i];
  TailEnds = uTailEnds[i];
  Feat = uFeat[i];
}

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 w = fract(x);
  w = w * w * (3.0 - 2.0 * w);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), w.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), w.x), w.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), w.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), w.x), w.y),
    w.z);
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float sdArm(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - 0.042;
}

float sdEll(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}

// A mouse, in its own frame: it faces +z and stands on y = 0. Sets gMat to
// what is nearest: 0 its coat, 1 the pink of nose, paws and tail, 2 an eye,
// 3 an ear.
float sdMouse(vec3 p) {
  float body = smin(sdEll(p - B0c, B0r), sdEll(p - B1c, B1r), 0.2);
  vec3 h = HeadR * (p - HeadC);
  float head = sdEll(h, vec3(0.265, 0.24, 0.255));
  gMat = 0.0;
  // Far from the body, the small parts cannot be nearer than this.
  float rough = min(body, head);
  if (rough > 0.4) return rough - 0.3;
  head = smin(head, length(h - vec3(0.0, -0.045, 0.19)) - 0.125, 0.09);
  head = smin(head, length(h - vec3(0.0, -0.058, 0.3)) - 0.064, 0.07);
  float d = smin(body, head, Feat.z);
  // A forearm from each shoulder to its paw.
  d = smin(d, min(sdArm(p, ArmL, PawL), sdArm(p, ArmR, PawR)), 0.05);
  vec3 hs = vec3(abs(h.x), h.y, h.z);
  vec3 e = hs - EarC;
  float ear = max(length(e) - 0.165, abs(dot(e, EarN)) - 0.02) - 0.014;
  if (ear < d) gMat = 3.0;
  d = smin(d, ear, 0.035);
  if (Feat.x > 0.08) {
    float eye = length(hs - EYE) - 0.043 * Feat.x;
    if (eye < d) {
      d = eye;
      gMat = 2.0;
    }
  }
  float pink = length(h - vec3(0.0, -0.05, 0.365)) - 0.04;
  pink = min(pink, min(length(p - PawL), length(p - PawR)) - Feat.w);
  if (p.y < 0.2) {
    // Low down: its feet, and its tail, an arc of a ring that thins to the tip.
    vec3 ft = vec3(abs(p.x), p.y, p.z) - Foot.xyz;
    pink = min(pink, sdEll(ft, vec3(0.075, 0.045, 0.12) * Foot.w));
    vec2 q = p.xz - Tail.xy;
    vec2 dq = q / max(length(q), 1e-4);
    vec2 on = dot(dq, TailArc.xy) >= TailArc.z
      ? dq * Tail.z
      : (distance(q, TailEnds.xy) < distance(q, TailEnds.zw) ? TailEnds.xy : TailEnds.zw);
    float girth = mix(0.016, 0.038, smoothstep(0.0, 0.45, distance(on, TailEnds.zw)));
    pink = min(pink, length(vec3(q.x - on.x, p.y - 0.038, q.y - on.y)) - girth);
  }
  if (pink < d) {
    d = pink;
    gMat = 1.0;
  }
  return d;
}

vec3 nMouse(vec3 p) {
  const vec2 e = vec2(0.0025, -0.0025);
  return normalize(
    e.xyy * sdMouse(p + e.xyy) + e.yyx * sdMouse(p + e.yyx) +
    e.yxy * sdMouse(p + e.yxy) + e.xxx * sdMouse(p + e.xxx));
}

// Where a ray is inside a dome, taken as a solid: (near, far); near > far
// if it misses. o is the ray's start from the dome's centre on its foot.
vec2 domeSpan(vec3 o, vec3 d) {
  vec2 res = vec2(1e9, -1e9);
  float a = dot(d.xz, d.xz);
  float b = dot(o.xz, d.xz);
  float c = dot(o.xz, o.xz) - R * R;
  float h = b * b - a * c;
  float dy = abs(d.y) < 1e-5 ? (d.y < 0.0 ? -1e-5 : 1e-5) : d.y;
  if (h > 0.0 && a > 1e-6) {
    h = sqrt(h);
    float ya = -o.y / dy;
    float yb = (H - o.y) / dy;
    float t0 = max((-b - h) / a, min(ya, yb));
    float t1 = min((-b + h) / a, max(ya, yb));
    if (t0 < t1) res = vec2(t0, t1);
  }
  vec3 oc = o - vec3(0.0, H, 0.0);
  float bs = dot(oc, d);
  float hs = bs * bs - dot(oc, oc) + R * R;
  if (hs > 0.0) {
    hs = sqrt(hs);
    float t0 = -bs - hs;
    float t1 = -bs + hs;
    float ty = (H - o.y) / dy;
    if (dy > 0.0) t0 = max(t0, ty);
    else t1 = min(t1, ty);
    if (t0 < t1) res = vec2(min(res.x, t0), max(res.y, t1));
  }
  return res;
}

// How deep a point of the floor is in the shadow of a round part at c, of
// half widths r, with the light's slope across the floor.
float thrown(vec2 p, vec3 c, vec2 r, vec2 slope) {
  return 1.0 - smoothstep(0.6, 1.15, length((p - c.xz + slope * c.y) / (r * 1.06)));
}

vec3 domeNormal(vec3 p) {
  return p.y > H ? normalize(p - vec3(0.0, H, 0.0)) : normalize(vec3(p.x, 0.0, p.z));
}

// The window the glass mirrors: tall, in two panes, up and to the left.
float window(vec3 d) {
  float facing = dot(d, WINDOW);
  vec2 uv = vec2(dot(d, WINDOW_X), dot(d, WINDOW_Y)) / max(facing, 0.001);
  float w = step(0.0, facing)
    * (1.0 - smoothstep(0.15, 0.24, abs(uv.x)))
    * (1.0 - smoothstep(0.34, 0.52, abs(uv.y)));
  return w * (0.5 + 0.5 * smoothstep(0.012, 0.04, abs(uv.x)));
}

// How near a point of the bench is to an arc's line, from the arc's left
// end round to the end that lies the way e points. q is from the dome's
// centre and r is its length. The arc lies in front of the dome, so where a
// point is along it can be read from its x alone: no angles needed.
float arcDist(vec2 q, float r, vec2 e) {
  float x = q.x / r;
  if (q.y > 0.0 && x >= ARC_FROM.x && x <= e.x) return abs(r - RA);
  return min(distance(q, RA * ARC_FROM), distance(q, RA * e));
}

// The bench: the page's own ground, a little lighter round the domes, with
// their shadows and the two arcs.
vec3 bench(vec3 ro, vec3 rd) {
  vec3 col = uGround;
  if (rd.y > -0.001) return col;
  float t = (-BASE - ro.y) / rd.y;
  vec3 p = ro + rd * t;
  float fp = t / (uScale * uDist) / sqrt(max(-rd.y, 0.08));
  float pool = 0.0;
  float dark = 0.0;
  float vio = 0.0;
  vec4 line = vec4(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 q = p.xz - uDome[i].xy;
    float r2 = dot(q, q);
    if (r2 > 2.2) continue;
    float r = sqrt(r2);
    pool = max(pool, 1.0 - smoothstep(RB * 0.7, RB + 0.5, r));
    // Where the foot meets the bench, and the foot's own shadow.
    float snug = clamp(1.0 - (r - RB) / 0.2, 0.0, 1.0);
    dark += 0.15 * snug * snug * snug;
    dark += 0.16 * (1.0 - smoothstep(RB - 0.04, RB + 0.07, length(q - SHADE_A)));
    // The glass's shadow, thrown from its wall and its crown: faint, with
    // the light it gathers in its middle.
    vec2 pa = q - SHADE_A;
    vec2 ba = SHADE_B - SHADE_A;
    float sd = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - R;
    float g = 1.0 - smoothstep(-0.2, 0.05, sd);
    float fade = 1.0 - smoothstep(1.0, 1.42, r);
    dark += (0.07 * g - 0.04 * smoothstep(0.3, 0.7, -sd)) * fade;
    vio += g * uDome[i].w * fade;
    // The arc in front of the dome: a faint track, filled from the left for
    // as long as the mouse stays awake in the vapor, with a tick where the
    // plain mouse's stops.
    if (r > RA - 0.1 && r < RA + 0.1) {
      float track = clamp(0.5 + (0.006 - arcDist(q, r, ARC_TO)) / fp, 0.0, 1.0);
      float fill = clamp(0.5 + (0.016 - arcDist(q, r, uArcEnd[i])) / fp, 0.0, 1.0);
      float across = dot(q, TICK_WAY) > 0.0 ? abs(q.x * TICK_WAY.y - q.y * TICK_WAY.x) : 1.0;
      float tick = clamp(0.5 + (0.011 - across) / fp, 0.0, 1.0)
        * clamp(0.5 + (0.052 - abs(r - RA)) / fp, 0.0, 1.0);
      vec3 ink = mix(uViolet, uGold, step(0.5, uDome[i].z));
      line = mix(line, vec4(mix(uGround, uInk, 0.42), 1.0), track * (0.5 + 0.3 * uJar[i].x));
      line = mix(line, vec4(ink, 1.0), fill * step(0.004, uMark[i].x));
      line = mix(line, vec4(mix(uGround, uInk, 0.7), 1.0), tick * 0.9);
    }
  }
  col = mix(col, uGround2, 0.6 * pool);
  col *= 1.0 - clamp(dark, -0.1, 0.6) * vec3(1.0, 1.03, 0.78);
  col = mix(col, uViolet, 0.045 * clamp(vio, 0.0, 1.0));
  col = mix(col, line.rgb, line.a);
  return min(col, vec3(1.0));
}

vec3 toMouse(vec3 v, vec2 cs) {
  return vec3(cs.x * v.x - cs.y * v.z, v.y, cs.y * v.x + cs.x * v.z);
}

// A mouse's surface at p (its own frame), seen along rd, lit from l. g is
// how much of the drug it has; px is a pixel's size there.
vec3 shadeMouse(vec3 p, vec3 rd, vec3 l, float g, float px, float mat) {
  vec3 n = nMouse(p);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  float sky = 0.5 + 0.5 * n.y;
  float ao = clamp(0.3 + 0.7 * sdMouse(p + n * 0.09) / 0.09, 0.0, 1.0);
  // Toward the light: is something of its own in the way?
  float sh = clamp(0.25 + 0.75 * sdMouse(p + l * 0.2) / (0.2 * max(dot(n, l), 0.25)), 0.0, 1.0);
  float key = smoothstep(-0.25, 0.9, dot(n, l)) * mix(0.5, 1.0, sh);

  vec3 white = mix(uGround2, vec3(1.0), 0.6);
  vec3 pink = mix(mix(uViolet, uGold, 0.62), vec3(1.0), 0.52);
  vec3 alb = white;
  vec3 h = HeadR * (p - HeadC);
  vec3 hs = vec3(abs(h.x), h.y, h.z);
  if (mat > 2.5) {
    // An ear: pink inside its front, the coat behind and round its rim.
    vec3 e = hs - EarC;
    float front = dot(e, EarN);
    float inner = smoothstep(-0.004, 0.008, front)
      * (1.0 - smoothstep(0.095, 0.13, length(e - EarN * front)));
    alb = mix(white, pink, 0.92 * inner);
  } else if (mat > 0.5 && mat < 1.5) {
    alb = pink;
  }
  alb = mix(alb, mix(mix(uGold, vec3(1.0), 0.32), alb, 0.2), 0.88 * clamp(g, 0.0, 1.0));

  vec3 light = vec3(0.93, 0.92, 1.0) * (0.6 + 0.15 * sky) * mix(0.72, 1.0, ao)
    + vec3(1.0, 0.99, 0.97) * 0.28 * key;
  vec3 col = alb * light;
  // A glaze: a soft shine, and the outline a shade deeper so it reads on a pale ground.
  col += 0.13 * sh * pow(max(dot(n, normalize(l - rd)), 0.0), 40.0);
  col *= 1.0 - 0.13 * pow(1.0 - ndv, 2.5);
  // The drug's marigold light, on it and from under it.
  col += uGold * clamp(g, 0.0, 1.4) * (0.3 * pow(1.0 - ndv, 2.0) + 0.14 * (1.0 - sky) + 0.05);

  if (mat > 1.5 && mat < 2.5) {
    // A bead of an eye, with the window in it.
    col = uInk * (0.55 + 0.35 * key);
    col += 1.3 * pow(max(dot(n, normalize(l - rd)), 0.0), 70.0);
    col += 0.2 * pow(1.0 - ndv, 3.0);
  } else if (mat < 0.5) {
    // A closed eye: a soft arc where the bead was.
    vec3 e0 = normalize(EYE);
    vec3 tu = normalize(cross(vec3(0.0, 1.0, 0.0), e0));
    vec3 tv = cross(e0, tu);
    vec3 dq = hs - EYE;
    float du = dot(dq, tu);
    float dv = dot(dq, tv);
    float w = 0.052;
    float curve = -0.024 * (1.0 - (du / w) * (du / w));
    float thick = max(0.0085, 1.1 * px);
    float arc = (1.0 - smoothstep(thick * 0.6, thick * 1.5, abs(dv - curve)))
      * (1.0 - smoothstep(w - 0.008, w + 0.006, abs(du)))
      * (1.0 - smoothstep(0.05, 0.08, abs(dot(dq, e0))));
    col = mix(col, uInk * 0.9, 0.78 * arc * (1.0 - smoothstep(0.0, 0.5, Feat.x)));
  }
  return col;
}

// A dome with its foot, its knob, its mouse and its vapor, over what is
// behind it.
vec3 dome(int i, vec3 ro, vec3 rd, vec3 bg, float jitter) {
  float press = uJar[i].x;
  float vent = uJar[i].y;
  // Under the pointer the whole jar lifts a hair off the bench.
  vec3 o = ro - vec3(uDome[i].x, LIFT * press, uDome[i].y);
  vec3 oc = o - vec3(0.0, 0.66, 0.0);
  float bb = dot(oc, rd);
  if (bb * bb - dot(oc, oc) + 1.5 * 1.5 < 0.0) return bg;

  float dose = uDome[i].z;
  float vapor = uDome[i].w;
  float dosed = clamp(dose, 0.0, 1.0);
  // The jar's own colour: marigold with the drug, the vapor's violet without.
  vec3 own = mix(mix(uViolet, vec3(1.0), 0.22), mix(uGold, vec3(1.0), 0.16 + 0.2 * press), dosed);
  vec2 cs = uMark[i].zw;
  pose(i);
  float px = 1.0 / (uScale * uDist);
  vec3 lm = toMouse(LIGHT, cs);
  vec3 edge = mix(uGround, uInk, 0.42);
  vec3 wood = mix(uGround, uInk, 0.17);

  vec3 col = bg;
  float tOpaque = 1e9;

  // The foot's top.
  if (rd.y < -1e-4) {
    float t = -o.y / rd.y;
    vec3 p = o + rd * t;
    float r = length(p.xz);
    float cover = clamp(0.5 + (RB - r) / (t * px / max(-rd.y, 0.25)), 0.0, 1.0);
    if (cover > 0.0) {
      float toLight = dot(p.xz / max(r, 1e-4), normalize(LIGHT.xz));
      vec3 top = wood * 1.07;
      // Its rounded rim catches the light on the near side of the lamp.
      float bevel = smoothstep(RB - 0.04, RB, r);
      top *= 1.0 + bevel * (0.16 * toLight - 0.08);
      // The ring round the dome: marigold where the mouse has had the drug,
      // and lit in the jar's colour while the pointer is on it.
      float ring = smoothstep(R + 0.022, R + 0.04, r) * (1.0 - smoothstep(RB - 0.05, RB - 0.03, r));
      top = mix(top, own * (1.0 + 0.1 * toLight), 0.9 * ring * max(dosed, press));
      if (r < R) {
        vec3 pm = toMouse(p, cs) / MS;
        // The mouse's shadow: its haunch, chest and head thrown along the
        // light, and darker where it sits.
        vec2 slope = lm.xz / lm.y;
        float sh = max(
          max(thrown(pm.xz, B0c, B0r.xz, slope), thrown(pm.xz, B1c, B1r.xz, slope)),
          0.9 * thrown(pm.xz, HeadC, vec2(0.25), slope));
        float sits = 1.0 - smoothstep(0.55, 1.1, length((pm.xz - B0c.xz) / B0r.xz));
        top *= 1.0 - 0.27 * sh - 0.16 * sits;
        // The dosed mouse stands in a pool of its own light.
        top = mix(top, mix(uGold, vec3(1.0), 0.3), min(0.42 * dosed * (1.0 + uFlash) * exp(-r * r / 0.3), 0.8));
        // The vent the vapor comes from: a fine slot round the mouse, lit
        // violet while it blows.
        float slot = abs(r - VENT);
        float blow = clamp(abs(vent), 0.0, 1.0);
        top = mix(top, edge, 0.2 * (1.0 - smoothstep(0.007, 0.018, slot)));
        top = mix(top, mix(uViolet, vec3(1.0), 0.12), blow * (0.9 * (1.0 - smoothstep(0.008, 0.022, slot)) + 0.3 * exp(-slot * slot / 0.004)));
      }
      // Where the glass stands on the foot.
      top = mix(top, edge, 0.4 * (1.0 - smoothstep(0.006, 0.016, abs(r - R + 0.006))));
      top = mix(top, vec3(1.0), 0.32 * (0.5 + 0.5 * toLight)
        * (1.0 - smoothstep(0.004, 0.012, abs(r - R - 0.014))));
      col = mix(bg, top, cover);
      if (r < RB) tOpaque = t;
    }
  }
  // The foot's side.
  {
    float a = dot(rd.xz, rd.xz);
    float b = dot(o.xz, rd.xz);
    float h = b * b - a * (dot(o.xz, o.xz) - RB * RB);
    if (h > 0.0 && a > 1e-6) {
      float t = (-b - sqrt(h)) / a;
      float y = o.y + rd.y * t;
      if (t > 0.0 && y < 0.0 && y > -BASE) {
        vec3 p = o + rd * t;
        float lit = clamp(dot(vec3(p.x, 0.0, p.z) / RB, LIGHT) * 0.5 + 0.5, 0.0, 1.0);
        vec3 side = wood * (0.66 + 0.36 * lit) * (0.84 + 0.16 * smoothstep(-BASE, -0.3 * BASE, y));
        side = mix(side, own * (0.7 + 0.3 * lit), 0.5 * max(dosed, press) * smoothstep(-0.5 * BASE, 0.0, y));
        col = side;
        tOpaque = t;
      }
    }
  }

  // The glass and what is in it.
  vec2 span = domeSpan(o, rd);
  float t0 = max(span.x, 0.0);
  float tEnd = min(span.y, tOpaque);
  if (span.x < span.y && tEnd > t0) {
    // The far wall, where the ray leaves by it: the window again, fainter.
    if (tOpaque > span.y + 0.01) {
      vec3 pb = o + rd * span.y;
      vec3 nb = -domeNormal(pb);
      float nbv = clamp(dot(nb, -rd), 0.0, 1.0);
      float lineB = smoothstep(0.0, 0.16, nbv) * (1.0 - smoothstep(0.16, 0.5, nbv));
      col = mix(col, edge, 0.14 * lineB);
      col = mix(col, vec3(1.0), 0.3 * window(reflect(rd, nb)) * smoothstep(0.0, 0.12, nbv));
    }

    // The mouse.
    vec3 mo = toMouse(o, cs) / MS;
    vec3 md = toMouse(rd, cs);
    vec3 inv = 1.0 / md;
    vec3 ta = (uBoxLo[i] - mo) * inv;
    vec3 tb = (uBoxHi[i] - mo) * inv;
    vec3 tn = min(ta, tb);
    vec3 tf = max(ta, tb);
    bool hit = false;
    float tm = max(max(tn.x, max(tn.y, tn.z)), t0 / MS);
    float far = min(min(tf.x, min(tf.y, tf.z)), tEnd / MS);
    float miss = 1e3;
    float mat = 0.0;
    if (tm < far) {
      for (int k = 0; k < 40; k++) {
        if (tm > far) break;
        float d = sdMouse(mo + md * tm);
        miss = min(miss, d / (px * tm));
        if (d < 0.0009) {
          hit = true;
          mat = gMat;
          break;
        }
        tm += d * 0.92;
      }
    }
    // The drug's light in the air round the dosed mouse.
    vec3 gc = cross(vec3(0.0, 0.46, 0.0) - o, rd);
    float aura = dosed * (1.0 + 1.5 * uFlash) * exp(-dot(gc, gc) / 0.2);
    if (hit) {
      col = shadeMouse(mo + md * tm, md, lm, dose + 0.5 * dosed * uFlash, px * tm, mat);
      tEnd = tm * MS;
    } else {
      col = mix(col, mix(uGold, vec3(1.0), 0.35), 0.2 * aura);
      // A near miss softens the mouse's outline.
      col = mix(col, mix(uGround2, uGold, 0.35 * dosed) * 0.94, 0.55 * clamp(1.0 - miss, 0.0, 1.0));
    }

    // The vapor: it comes up from the vent in the foot and fills the jar.
    if (vapor > 0.003) {
      float level = mix(-0.3, 1.85, vapor);
      float seg = tEnd - t0;
      float tau = 0.0;
      float low = 0.0;
      for (int k = 0; k < 3; k++) {
        float y = o.y + rd.y * (t0 + seg * (float(k) + jitter) / 3.0);
        tau += smoothstep(level + 0.34, level - 0.3, y);
        low += smoothstep(0.5, 0.0, y);
      }
      vec3 pa = o + rd * (t0 + seg * 0.3);
      vec3 pb = o + rd * (t0 + seg * 0.75);
      float wisp = noise(vec3(pa.x * 1.7 + float(i) * 7.3, pa.y * 1.3 - uTime * 0.2, pa.z * 1.7 + uTime * 0.05))
        + noise(vec3(pb.x * 1.7 + float(i) * 7.3, pb.y * 1.3 - uTime * 0.2, pb.z * 1.7 + uTime * 0.05));
      tau *= (0.42 + 0.55 * wisp) * seg / 3.0 * 0.52 * min(1.0, vapor * 1.7) * (hit ? 1.0 - 0.4 * dosed : 1.0);
      // While the vent blows, the vapor lies thick over the foot it comes from.
      tau += max(vent, 0.0) * low * seg / 3.0 * 1.1;
      vec3 haze = mix(uViolet, vec3(1.0), 0.42);
      col = mix(col, haze, 1.0 - exp(-tau));
      if (!hit) col = mix(col, mix(uGold, vec3(1.0), 0.3), 0.14 * aura * vapor);
    }

    // The near wall: a soft dark line just inside the outline, the light it
    // gathers on the window's side, and the window itself.
    vec3 p0 = o + rd * t0;
    vec3 n0 = domeNormal(p0);
    float ndv = clamp(dot(n0, -rd), 0.0, 1.0);
    float lineF = smoothstep(0.0, 0.17, ndv) * (1.0 - smoothstep(0.17, 0.52, ndv));
    float side = 0.5 + 0.5 * dot(n0, WINDOW);
    col = mix(col, uGround2, 0.045 + 0.05 * press);
    col = mix(col, edge, 0.3 * lineF * (1.15 - 0.6 * side));
    // Under the pointer the glass brightens and its outline takes the jar's colour.
    col = mix(col, own, 0.5 * press * lineF);
    col = mix(col, vec3(1.0), (0.34 + 0.3 * press) * side * side * smoothstep(0.1, 0.28, ndv) * (1.0 - smoothstep(0.28, 0.62, ndv)));
    col = mix(col, vec3(1.0), min(0.86 + 0.14 * press, 1.0) * window(reflect(rd, n0)) * smoothstep(0.0, 0.14, ndv));
  }

  // The knob: a ball of glass.
  vec3 kc = o - vec3(0.0, KNOB_Y, 0.0);
  float kb = dot(kc, rd);
  float kh = kb * kb - dot(kc, kc) + KNOB * KNOB;
  if (kh > 0.0) {
    float t = -kb - sqrt(kh);
    vec3 n = normalize(kc + rd * t);
    float ndv = clamp(dot(n, -rd), 0.0, 1.0);
    vec3 ball = mix(col, uGround2, 0.4);
    ball = mix(ball, edge, 0.62 * pow(1.0 - ndv, 1.6));
    // The dosed mouse's knob holds the drug: marigold glass.
    ball = mix(ball, mix(uGold, vec3(1.0), 0.2) * (0.78 + 0.4 * ndv), 0.72 * uJar[i].z);
    ball = mix(ball, vec3(1.0), 0.4 * ndv * smoothstep(0.2, 0.9, dot(n, normalize(vec3(0.5, -0.45, 0.4)))));
    ball = mix(ball, vec3(1.0), 0.95 * window(reflect(rd, n)));
    col = mix(col, ball, clamp(sqrt(kh) / (px * t) * 0.9, 0.0, 1.0));
  }

  // A drop of the drug on its way from the knob to the mouse.
  if (i == 1 && uDrop.w > 0.0) {
    vec3 dc = o - uDrop.xyz;
    float db = dot(dc, rd);
    float d2 = dot(dc, dc) - db * db;
    float w2 = uDrop.w * uDrop.w;
    col = mix(col, mix(uGold, vec3(1.0), 0.35), 0.5 * exp(-d2 / (w2 * 6.0)));
    float cover = clamp((uDrop.w - sqrt(d2)) / (px * -db) + 0.5, 0.0, 1.0);
    if (cover > 0.0) {
      vec3 n = normalize(dc + rd * (-db - sqrt(max(w2 - d2, 0.0))));
      vec3 bead = mix(uGold, vec3(1.0), 0.2) * (0.8 + 0.3 * max(dot(n, LIGHT), 0.0))
        + 0.7 * pow(max(dot(n, normalize(LIGHT - rd)), 0.0), 30.0);
      col = mix(col, bead, cover);
    }
  }
  return col;
}

vec3 render(vec2 fragCoord) {
  vec2 s = (fragCoord - uCenter) / uScale;
  vec3 rd = normalize(uFwd * uDist + uRight * s.x + uUp * s.y);
  float jitter = hash(vec3(fragCoord, 3.0));
  // Where a foot's top hides the bench, the bench need not be worked out.
  bool hidden = false;
  if (rd.y < -1e-4) {
    vec3 p = uCam - rd * (uCam.y / rd.y);
    vec2 a = p.xz - uDome[0].xy;
    vec2 b = p.xz - uDome[1].xy;
    float inside = (RB - 0.03) * (RB - 0.03);
    hidden = dot(a, a) < inside || dot(b, b) < inside;
  }
  vec3 col = hidden ? uGround : bench(uCam, rd);
  // The dosed mouse's dome stands behind or level, so it is drawn first.
  for (int i = 1; i >= 0; i--) col = dome(i, uCam, rd, col, jitter);
  return col;
}

void main() {
  // Where a pixel is a whole canvas pixel wide, it is taken twice.
  vec3 col = vec3(0.0);
  int takes = uAA > 1.5 ? 2 : 1;
  for (int k = 0; k < takes; k++) col += render(gl_FragCoord.xy + float(k) * vec2(0.5, 0.37));
  col /= float(takes);
  col += (hash(vec3(gl_FragCoord.xy, 7.0)) - 0.5) / 255.0;
  frag = vec4(clamp(col, 0.0, 1.0), 1.0);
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

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('No shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'The shader did not compile');
  }
  return shader;
}

interface Mouse {
  /** Whether it has had the drug. */
  given: boolean;
  /** Whether its jar's vent is on, and how full of vapor the jar is (0 to 1). */
  gas: boolean;
  vapor: number;
  /** How the vent blows, eased: 1 pouring, a little while it holds, -1 draining. */
  vent: number;
  /** Seconds it has been in the vapor. */
  exposure: number;
  /** 0 awake, 1 curled asleep. */
  under: number;
  /** How heavy its head is as it tires. */
  nod: number;
  /** Seconds it has stayed awake in the vapor, for its arc. */
  awake: number;
  /** Seconds since it shrugged the vapor off, and since it began to stretch awake. */
  shrug: number;
  stretch: number;
  /** How far its jar has answered the pointer (0 to 1). */
  press: number;
  /** Its head's turn and tilt, from how its body faces. */
  yaw: number;
  pitch: number;
  /** How its body faces, about the upright. */
  face: number;
  /** It wakes once the vapor has thinned to this. */
  wakeBelow: number;
  phase: number;
}

export const createHero: HeroStart = (canvas, options) => {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('WebGL 2 is not available');

  const program = gl.createProgram();
  if (!program) throw new Error('No program');
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'The program did not link');
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const U = {
    center: at('uCenter'),
    scale: at('uScale'),
    dist: at('uDist'),
    aa: at('uAA'),
    time: at('uTime'),
    cam: at('uCam'),
    right: at('uRight'),
    up: at('uUp'),
    fwd: at('uFwd'),
    dome: at('uDome'),
    mark: at('uMark'),
    jar: at('uJar'),
    arcEnd: at('uArcEnd'),
    drop: at('uDrop'),
    flash: at('uFlash'),
    b0c: at('uB0c'),
    b0r: at('uB0r'),
    b1c: at('uB1c'),
    b1r: at('uB1r'),
    headC: at('uHeadC'),
    headR: at('uHeadR'),
    earC: at('uEarC'),
    earN: at('uEarN'),
    pawL: at('uPawL'),
    pawR: at('uPawR'),
    armL: at('uArmL'),
    armR: at('uArmR'),
    foot: at('uFoot'),
    tail: at('uTail'),
    tailArc: at('uTailArc'),
    tailEnds: at('uTailEnds'),
    feat: at('uFeat'),
    boxLo: at('uBoxLo'),
    boxHi: at('uBoxHi'),
  };

  // The page's colours: its ground and raised surface, its text, the violet
  // that means the anesthetic and the marigold that means epothilone B.
  const ground = rgb(options.ground, [0.937, 0.929, 0.965]);
  gl.uniform3fv(at('uGround'), ground);
  gl.uniform3fv(at('uGround2'), rgb(options.ground2, [0.973, 0.969, 0.988]));
  gl.uniform3fv(at('uInk'), rgb(options.text, [0.09, 0.075, 0.173]));
  gl.uniform3fv(at('uViolet'), rgb(options.accent, [0.416, 0.247, 0.839]));
  gl.uniform3fv(at('uGold'), rgb(options.ink2, [0.867, 0.541, 0.078]));

  let width = 1;
  let height = 1;
  let dpr = 1;
  let scale = 100;
  let centre = { x: 0, y: 0 };
  let pointer: { x: number; y: number } | null = null;
  /** The figure's reach about the view's centre, in the scene's units, with a margin. */
  let span = { minX: -1, maxX: 1, minY: -1, maxY: 1 };

  // The view: from in front and above, looking down at the bench.
  let cam: Vec3 = [0, 0, DISTANCE];
  let fwd: Vec3 = [0, 0, -1];
  let right: Vec3 = [1, 0, 0];
  let up: Vec3 = [0, 1, 0];
  /** Each dome's centre on the bench (x, z): the plain mouse's, then the dosed one's. */
  const domes: [number, number][] = [
    [-1, 0],
    [1, 0],
  ];
  /** Where each dome and each mouse's head are on the canvas, in CSS pixels. */
  const spot = [
    { x: 0, y: 0, headX: 0, headY: 0 },
    { x: 0, y: 0, headX: 0, headY: 0 },
  ];

  /** Where the dosed jar's label was last put. */
  let labelled = { x: NaN, y: NaN };

  let time = 0;
  const mouse = (given: boolean, face: number, phase: number): Mouse => ({
    given,
    gas: false,
    vapor: 0,
    vent: 0,
    exposure: 0,
    under: 0,
    nod: 0,
    awake: 0,
    shrug: 9,
    stretch: 9,
    press: 0,
    yaw: 0,
    pitch: -0.12,
    face,
    wakeBelow: given ? 0.25 : 0.3,
    phase,
  });
  /** The plain mouse, then the one that has had the drug. */
  const mice: Mouse[] = [mouse(false, 0.28, 0.4), mouse(true, -0.28, 2.3)];

  // Who runs the vapor. With no pointer the automatic round plays in both
  // jars; a pointer on a jar tests that jar alone, to sleep and back.
  let auto = true;
  /** Seconds into the automatic round; whether its vapor has been shut off; how long both have slept, and been clear. */
  let round = 0;
  let spent = false;
  let both = 0;
  let clear = 0;
  /** The jar under test (-1 for none), and the jar the pointer is on. */
  let testing = -1;
  let hot = -1;
  /** In a test: how long its mouse has slept, and how long it has been awake again. With none: how long the pointer has been gone. */
  let slept = 0;
  let rest = 0;
  let quiet = 0;
  /** Seconds since the drop left the knob (-1 when there is none), and whether this round has had its drop. */
  let dropT = -1;
  let dropped = false;

  /** A point of the scene on the canvas, with the view's scale 1 and its centre at 0. */
  function project(p: Vec3): [number, number] {
    const v: Vec3 = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]];
    const z = dot(v, fwd);
    return [(dot(v, right) * DISTANCE) / z, (dot(v, up) * DISTANCE) / z];
  }

  /** Places the domes and the view so the whole figure fills the space the layout leaves it. */
  function layout(screen: number) {
    const box = figureBox(width, height, screen);
    const w = box.right - box.left;
    const h = box.bottom - box.top;
    const aspect = w / h;
    // A wide space takes the domes side by side; a tall one takes one behind
    // the other, seen from higher so the far one clears the near one's knob.
    let across: number;
    let deep: number;
    let elevation: number;
    if (aspect >= 1.05) {
      across = RB + 0.08;
      deep = 0.1;
      elevation = 0.44;
    } else {
      across = clamp(0.15 + (aspect - 0.5) * 1.15, 0.12, 0.6);
      deep = 1.62;
      elevation = 0.7;
    }
    domes[0] = [-across, deep];
    domes[1] = [across, -deep];
    const away: Vec3 = [0, Math.sin(elevation), Math.cos(elevation)];
    const target: Vec3 = [0, 0.5, 0];
    cam = [
      target[0] + away[0] * DISTANCE,
      target[1] + away[1] * DISTANCE,
      target[2] + away[2] * DISTANCE,
    ];
    fwd = [-away[0], -away[1], -away[2]];
    right = norm(cross(fwd, [0, 1, 0]));
    up = cross(right, fwd);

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
    for (const [cx, cz] of domes) {
      for (let k = 0; k < 24; k += 1) {
        const c = Math.cos((k / 24) * TAU);
        const s = Math.sin((k / 24) * TAU);
        // The bench out to the arc and the shadow's edge, the dome's wall, its crown.
        take([cx + (RB + 0.3) * c, -BASE, cz + (RB + 0.3) * s]);
        take([cx + R * c, H, cz + R * s]);
        take([cx + R * 0.7 * c, H + R * 0.714, cz + R * 0.7 * s]);
      }
      take([cx, KNOB_Y + KNOB, cz]);
    }
    scale = Math.min(w / (maxX - minX), h / (maxY - minY), MAX_SCALE);
    span = { minX: minX - 0.16, maxX: maxX + 0.16, minY: minY - 0.16, maxY: maxY + 0.16 };
    centre = {
      x: (box.left + box.right) / 2 - ((minX + maxX) / 2) * scale,
      y: (box.top + box.bottom) / 2 + ((minY + maxY) / 2) * scale,
    };
    domes.forEach(([cx, cz], i) => {
      const [x, y] = project([cx, 0.55, cz]);
      const [hx, hy] = project([cx, 0.86 * MS, cz]);
      spot[i] = {
        x: centre.x + x * scale,
        y: centre.y - y * scale,
        headX: centre.x + hx * scale,
        headY: centre.y - hy * scale,
      };
    });
    // The page labels the jar that has had the drug, just under the front
    // of its arc.
    const [gx, gz] = domes[1];
    const [lx, ly] = project([gx, -BASE, gz + RA]);
    const label = {
      x: Math.round(centre.x + lx * scale),
      y: Math.round(centre.y - ly * scale + LABEL_GAP),
    };
    if (label.x !== labelled.x || label.y !== labelled.y) {
      labelled = label;
      options.onLabels?.([{ id: 'given', ...label }]);
    }
  }

  const B0c = new Float32Array(6);
  const B0r = new Float32Array(6);
  const B1c = new Float32Array(6);
  const B1r = new Float32Array(6);
  const HeadC = new Float32Array(6);
  const HeadR = new Float32Array(18);
  const EarC = new Float32Array(6);
  const EarN = new Float32Array(6);
  const PawL = new Float32Array(6);
  const PawR = new Float32Array(6);
  const ArmL = new Float32Array(6);
  const ArmR = new Float32Array(6);
  const Foot = new Float32Array(8);
  const Tail = new Float32Array(8);
  const TailArc = new Float32Array(8);
  const TailEnds = new Float32Array(8);
  const Feat = new Float32Array(8);
  const BoxLo = new Float32Array(6);
  const BoxHi = new Float32Array(6);
  const Dome = new Float32Array(8);
  const Mark = new Float32Array(8);
  const Jar = new Float32Array(8);
  const ArcEnd = new Float32Array(4);

  /** Works out mouse `i`'s pose for this moment and writes it where the shader reads it. */
  function pose(i: number, m: Mouse) {
    const s = smooth(m.under);
    const up1 = 1 - s;
    // It breathes: quick and slight awake, slow and deep asleep.
    const breath = lerp(0.011, 0.034, s) * Math.sin(time * TAU * lerp(1.15, 0.32, s) + m.phase * 3);
    // Now and then it sniffs.
    const sniffing = smooth((Math.sin(time * 0.9 + m.phase * 3) - 0.5) / 0.4) * up1;
    const sniff = 0.028 * Math.sin(time * 16) * sniffing;
    // Tiring, it sways before it goes down.
    const sway = m.nod * up1 * Math.sin(time * 7.6 + m.phase);
    // The dosed mouse shrugs the vapor off: two blinks, a shake of the head,
    // its ears flicked.
    const shrugging = m.shrug < SHRUG ? Math.sin((Math.PI * m.shrug) / SHRUG) : 0;
    const shake = 0.46 * shrugging * Math.sin(m.shrug * TAU * 3.3);
    // Coming round, it stretches: up on its haunches, nose up, paws out.
    const stretch =
      (m.stretch < STRETCH ? Math.sin((Math.PI * m.stretch) / STRETCH) ** 2 : 0) * up1;
    const earTurn = (0.14 * Math.sin(time * 1.3 + m.phase * 5) + 0.32 * shrugging) * up1;

    const grow = (r: Vec3, k: number, tall: number): Vec3 => [
      r[0] * (1 + 0.6 * k - 0.3 * tall),
      r[1] * (1 + k + tall),
      r[2] * (1 + 0.8 * k - 0.3 * tall),
    ];
    const b0c = lerp3(AWAKE.b0c, ASLEEP.b0c, s);
    const b1c = lerp3(AWAKE.b1c, ASLEEP.b1c, s);
    b1c[0] += 0.04 * sway;
    b1c[1] += (0.06 * stretch - 0.035 * m.nod) * up1;
    b1c[2] += 0.02 * m.nod * up1;
    B0c.set(b0c, i * 3);
    B0r.set(grow(lerp3(AWAKE.b0r, ASLEEP.b0r, s), breath, 0.04 * stretch), i * 3);
    B1c.set(b1c, i * 3);
    B1r.set(grow(lerp3(AWAKE.b1r, ASLEEP.b1r, s), breath * 0.8, 0.12 * stretch), i * 3);

    const head = lerp3(AWAKE.head, ASLEEP.head, s);
    head[0] += 0.07 * sway;
    head[1] += breath * 0.5 + (0.1 * stretch - 0.06 * m.nod) * up1;
    head[2] += 0.05 * m.nod * up1;
    HeadC.set(head, i * 3);
    const yaw = lerp(m.yaw + shake + 0.1 * sway, ASLEEP.yaw, s);
    const pitch = lerp(m.pitch + sniff + 0.42 * m.nod - 0.36 * stretch, ASLEEP.pitch, s);
    const roll = lerp(0.1 * Math.sin(m.yaw * 1.2) + 0.06 * m.nod + 0.22 * sway, ASLEEP.roll, s);
    // The head's own axes: rolled about its nose, tipped about its ears,
    // then turned about the upright.
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const turn = (v: Vec3): Vec3 => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
    const rightAxis: Vec3 = [cr, sr, 0];
    const upRolled: Vec3 = [-sr, cr, 0];
    const fwdAxis: Vec3 = [-upRolled[0] * sp, -upRolled[1] * sp, cp];
    const upAxis: Vec3 = [upRolled[0] * cp, upRolled[1] * cp, sp];
    const hr = turn(rightAxis);
    const hu = turn(upAxis);
    const hf = turn(fwdAxis);
    HeadR.set([hr[0], hu[0], hf[0], hr[1], hu[1], hf[1], hr[2], hu[2], hf[2]], i * 9);

    EarC.set(lerp3(AWAKE.earC, ASLEEP.earC, s), i * 3);
    const earN = lerp3(AWAKE.earN, ASLEEP.earN, s);
    earN[0] += earTurn;
    earN[1] += 0.25 * m.nod * up1;
    EarN.set(norm(earN), i * 3);

    const pawL = lerp3(AWAKE.pawL, ASLEEP.pawL, s);
    const pawR = lerp3(AWAKE.pawR, ASLEEP.pawR, s);
    const lift = (breath * 0.4 - 0.03 * m.nod) * up1 + 0.13 * stretch;
    pawL[0] -= 0.11 * stretch;
    pawR[0] += 0.11 * stretch;
    pawL[1] += lift;
    pawR[1] += lift;
    PawL.set(pawL, i * 3);
    PawR.set(pawR, i * 3);
    ArmL.set(lerp3(AWAKE.armL, ASLEEP.armL, s), i * 3);
    ArmR.set(lerp3(AWAKE.armR, ASLEEP.armR, s), i * 3);
    Foot.set(
      [
        lerp(AWAKE.foot[0], ASLEEP.foot[0], s),
        lerp(AWAKE.foot[1], ASLEEP.foot[1], s),
        lerp(AWAKE.foot[2], ASLEEP.foot[2], s),
        lerp(AWAKE.foot[3], ASLEEP.foot[3], s),
      ],
      i * 4
    );
    const tail = lerp3(AWAKE.tail, ASLEEP.tail, s);
    const from = lerp(AWAKE.arc[0], ASLEEP.arc[0], s);
    const to = lerp(AWAKE.arc[1], ASLEEP.arc[1], s) + 0.08 * Math.sin(time * 0.8 + m.phase) * up1;
    Tail.set([tail[0], tail[1], tail[2], 0], i * 4);
    // The arc as the shader wants it: the way to its middle, the cosine of
    // half its sweep, and its two ends from the ring's centre (root, tip).
    const mid = (from + to) / 2;
    TailArc.set([Math.cos(mid), Math.sin(mid), Math.cos((to - from) / 2), 0], i * 4);
    TailEnds.set(
      [
        tail[2] * Math.cos(from),
        tail[2] * Math.sin(from),
        tail[2] * Math.cos(to),
        tail[2] * Math.sin(to),
      ],
      i * 4
    );

    // Its eyes: open, a blink now and then (two as it shrugs), heavy as it
    // tires, shut asleep.
    const blinking =
      (time + m.phase * 5) % 4.3 < 0.13 ||
      (m.shrug > 0.02 && m.shrug < 0.15) ||
      (m.shrug > 0.3 && m.shrug < 0.43);
    const open = (blinking ? 0 : 1) * (1 - 0.45 * m.nod) * (1 - smooth((m.under - 0.05) / 0.35));
    Feat.set([open, s, lerp(AWAKE.neck, ASLEEP.neck, s), lerp(0.052, 0.045, s)], i * 4);

    BoxLo.set(lerp3(BOX_AWAKE[0], BOX_ASLEEP[0], s), i * 3);
    BoxHi.set(lerp3(BOX_AWAKE[1], BOX_ASLEEP[1], s), i * 3);

    Dome.set([domes[i][0], domes[i][1], m.given ? 1 : 0, smooth(m.vapor)], i * 4);
    Mark.set([clamp01(m.awake / ARC_FULL), 1, Math.cos(m.face), Math.sin(m.face)], i * 4);
    ArcEnd.set(arcWay(m.awake / ARC_FULL), i * 2);
    // Its knob holds the drug, and swells with it before the drop falls.
    const swell =
      auto && !dropped ? smooth(round / DROP_AT) : dropT >= 0 ? 1 - smooth(dropT / 0.25) : 0;
    Jar.set([m.press, m.vent, m.given ? 0.6 + 0.4 * swell : 0, 0], i * 4);
  }

  /** The jar a point of the canvas is on, or -1. */
  function jarAt(x: number, y: number): number {
    return spot.findIndex(
      (at) => ((x - at.x) / (RB * 1.06 * scale)) ** 2 + ((y - at.y) / (1.12 * scale)) ** 2 < 1
    );
  }

  /** Starts the automatic round from its beginning. */
  function startRound() {
    auto = true;
    round = 0;
    spent = false;
    both = 0;
    clear = 0;
    dropped = false;
    testing = -1;
  }

  /** Runs the anesthetic in jar `j` alone: its mouse sleeps, stays asleep a beat, and wakes. */
  function test(j: number) {
    // Already on this jar: let the test run its course, and its mouse wake.
    if (!auto && testing === j) return;
    auto = false;
    mice.forEach((m, i) => {
      if (i !== j) m.gas = false;
    });
    const m = mice[j];
    if (m.vapor < 0.05) m.awake = 0;
    m.gas = true;
    testing = j;
    slept = 0;
    rest = 0;
    quiet = 0;
  }

  const scene: Scene = {
    // The automatic round: vapor in both jars, the plain mouse asleep, the
    // dosed one still up.
    stillAt: 6,
    resize(w, h, ratio, screen) {
      width = w;
      height = h;
      dpr = ratio;
      layout(screen);
    },
    pointer(x, y) {
      pointer = { x, y };
      hot = jarAt(x, y);
      canvas.style.cursor = hot >= 0 ? 'pointer' : '';
      if (hot >= 0) test(hot);
    },
    pointerOut() {
      // The pointer has left, or only stopped moving: a test under way runs on.
      pointer = null;
      hot = -1;
      canvas.style.cursor = '';
    },
    step(dt) {
      time += dt;

      if (auto) {
        round += dt;
        if (round >= DROP_AT && !dropped) {
          dropped = true;
          dropT = 0;
        }
        if (round >= GAS_AT && !spent) {
          for (const m of mice) {
            if (!m.gas && m.vapor < 0.05) m.awake = 0;
            m.gas = true;
          }
        }
        // Both asleep for a beat: the vapor is shut off, and once both are
        // up in clear air the round rests and starts again.
        both = mice.every((m) => m.under >= 1) ? both + dt : 0;
        if (both > BEAT && !spent) {
          spent = true;
          for (const m of mice) m.gas = false;
        }
        clear = spent && mice.every((m) => m.vapor <= 0 && m.under <= 0) ? clear + dt : 0;
        if (clear > REST) startRound();
      } else if (testing >= 0) {
        const m = mice[testing];
        if (m.gas) {
          if (m.under >= 1) slept += dt;
          if (slept > BEAT) m.gas = false;
        } else if (m.vapor <= 0 && m.under <= 0) {
          rest += dt;
          if (rest > 0.35) testing = -1;
        }
      } else {
        quiet = pointer ? 0 : quiet + dt;
        if (quiet > RESUME) startRound();
      }
      if (dropT >= 0) {
        dropT += dt;
        if (dropT > DROP_FALL + 1.6) dropT = -1;
      }

      mice.forEach((m, i) => {
        // The vent fills the jar or lets it drain.
        const was = m.vapor;
        m.vapor = clamp01(m.vapor + (m.gas ? dt / POUR : -dt / DRAIN));
        m.vent = ease(m.vent, m.gas ? (m.vapor < 1 ? 1 : 0.3) : m.vapor > 0 ? -1 : 0, 0.1, dt);

        // It tires with its time in the vapor; the drug buys it more time.
        if (m.vapor > 0.3) m.exposure += dt * m.vapor;
        else m.exposure = Math.max(0, m.exposure - 6 * dt);
        const hold = m.given ? HOLD_DRUG : HOLD_PLAIN;
        const asleep = m.vapor > m.wakeBelow && m.exposure > hold;
        const before = m.under;
        m.under = clamp01(m.under + (asleep ? dt / CURL : -dt / WAKE));
        if (!asleep && before >= 0.4 && m.under < 0.4) m.stretch = 0;
        m.stretch += dt;
        // As the vapor reaches the dosed mouse, it shrugs it off.
        if (m.given && m.gas && was < 0.5 && m.vapor >= 0.5 && m.under < 0.3) m.shrug = 0;
        m.shrug += dt;
        // Its arc fills while it is awake in the vapor, and empties once
        // it is up again in clear air.
        if (m.vapor > 0.3 && m.under < 0.9) m.awake += dt;
        else if (m.vapor <= 0 && m.under <= 0)
          m.awake = Math.max(0, m.awake - (dt * ARC_FULL) / 0.45);
        const lead = Math.min(hold, 1);
        const tiring = m.vapor > 0.3 && !asleep ? smooth((m.exposure - (hold - lead)) / lead) : 0;
        m.nod = ease(m.nod, tiring, 0.22, dt);

        // Its jar answers the pointer, and stays lit while its test runs.
        const lit = hot === i || (!auto && testing === i && m.gas);
        m.press = ease(m.press, lit ? 1 : 0, lit ? 0.08 : 0.3, dt);

        // Awake, it looks toward the pointer; with the pointer gone, toward
        // the jar under test, or about itself.
        const at = spot[i];
        const look = pointer ?? (!auto && testing >= 0 && testing !== i ? spot[testing] : null);
        let yaw: number;
        let pitch: number;
        if (look) {
          const dx = (look.x - at.headX) / scale;
          const dy = (look.y - at.headY) / scale;
          yaw = clamp(dx * 0.5, -0.85, 0.85) - m.face;
          pitch = clamp(-0.12 + dy * 0.26, -0.42, 0.26);
        } else {
          yaw = 0.2 * Math.sin(time * 0.41 + m.phase) + 0.09 * Math.sin(time * 0.93 + 2 * m.phase);
          pitch = -0.12 + 0.05 * Math.sin(time * 0.57 + m.phase);
        }
        m.yaw = ease(m.yaw, clamp(yaw, -0.95, 0.95), 0.24, dt);
        m.pitch = ease(m.pitch, pitch, 0.24, dt);
      });
    },
    draw() {
      mice.forEach((m, i) => pose(i, m));
      // The drop: from the dosed jar's knob down onto its mouse's head, and
      // the flash as it lands.
      const fall = clamp01(dropT / DROP_FALL);
      const flash = dropT >= DROP_FALL ? Math.exp(-(dropT - DROP_FALL) / 0.45) : 0;
      // Only the figure's own patch of the canvas is shaded; the rest is the
      // page's ground, as the bench is where it has faded out.
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(ground[0], ground[1], ground[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const x0 = Math.max(0, Math.floor((centre.x + span.minX * scale) * dpr));
      const x1 = Math.min(canvas.width, Math.ceil((centre.x + span.maxX * scale) * dpr));
      const y0 = Math.max(0, Math.floor((height - centre.y + span.minY * scale) * dpr));
      const y1 = Math.min(canvas.height, Math.ceil((height - centre.y + span.maxY * scale) * dpr));
      if (x1 <= x0 || y1 <= y0) return;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
      gl.uniform3fv(U.cam, cam);
      gl.uniform3fv(U.right, right);
      gl.uniform3fv(U.up, up);
      gl.uniform3fv(U.fwd, fwd);
      gl.uniform1f(U.dist, DISTANCE);
      gl.uniform2f(U.center, centre.x * dpr, (height - centre.y) * dpr);
      gl.uniform1f(U.scale, scale * dpr);
      gl.uniform1f(U.aa, dpr < 1.5 ? 2 : 1);
      gl.uniform1f(U.time, time);
      gl.uniform4fv(U.dome, Dome);
      gl.uniform4fv(U.mark, Mark);
      gl.uniform4fv(U.jar, Jar);
      gl.uniform2fv(U.arcEnd, ArcEnd);
      gl.uniform4f(
        U.drop,
        -0.03 * fall,
        lerp(KNOB_Y, 1.12, fall * fall),
        0.12 * fall,
        dropT >= 0 && dropT < DROP_FALL ? 0.05 : 0
      );
      gl.uniform1f(U.flash, flash);
      gl.uniform3fv(U.b0c, B0c);
      gl.uniform3fv(U.b0r, B0r);
      gl.uniform3fv(U.b1c, B1c);
      gl.uniform3fv(U.b1r, B1r);
      gl.uniform3fv(U.headC, HeadC);
      gl.uniformMatrix3fv(U.headR, false, HeadR);
      gl.uniform3fv(U.earC, EarC);
      gl.uniform3fv(U.earN, EarN);
      gl.uniform3fv(U.pawL, PawL);
      gl.uniform3fv(U.pawR, PawR);
      gl.uniform3fv(U.armL, ArmL);
      gl.uniform3fv(U.armR, ArmR);
      gl.uniform4fv(U.foot, Foot);
      gl.uniform4fv(U.tail, Tail);
      gl.uniform4fv(U.tailArc, TailArc);
      gl.uniform4fv(U.tailEnds, TailEnds);
      gl.uniform4fv(U.feat, Feat);
      gl.uniform3fv(U.boxLo, BoxLo);
      gl.uniform3fv(U.boxHi, BoxHi);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      canvas.style.cursor = '';
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };

  return play(canvas, scene, options);
};
