import { figureBox, type FigureBox } from './place';
import { clamp01, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * A candidate for the hero's figure: epothilone B docking on its protein.
 *
 * The drug is drawn as the molecule it is, a polished ball-and-stick model
 * in marigold (the second ink): its thirty-five heavy atoms, the big ring
 * with its epoxide and the thiazole side chain. Its target, tubulin, is one
 * smooth form of frosted glass with a single pocket, standing on the ground
 * with a light of its own moving slowly inside it.
 *
 * A round: the anesthetic (violet, the page's accent) drifts in as a haze,
 * three small isoflurane molecules settle on the glass, dusk spreads from
 * where each one rests and the light inside goes out. They lift away and
 * the light returns. Then the drug comes down into its pocket, a ring of
 * marigold light runs over the glass, and when the anesthetic settles again
 * the form keeps its light. The drug lets go and the round repeats. The
 * cursor carries the drug: brought near the pocket it settles in and binds.
 * It is a picture of the question the call asks, not of any measurement.
 *
 * Both molecules use real geometry: the computed 3D conformers in PubChem
 * (epothilone B, CID 448013; isoflurane, CID 3763), heavy atoms only, baked
 * in below. Nothing is fetched when the page runs.
 */

type Vec3 = [number, number, number];
/** A rotation, row by row. */
type Mat3 = [number, number, number, number, number, number, number, number, number];
type Quat = [number, number, number, number];

const DEG = Math.PI / 180;

const hex = (value: string, fallback: Vec3): Vec3 => {
  const m = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

const rotX = (a: number): Mat3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, c, -s, 0, s, c];
};
const rotY = (a: number): Mat3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};
const rotZ = (a: number): Mat3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
};
const mul = (a: Mat3, b: Mat3): Mat3 => {
  const out = [0, 0, 0, 0, 0, 0, 0, 0, 0] as Mat3;
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
    }
  }
  return out;
};
const apply = (m: Mat3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const transpose = (m: Mat3): Mat3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
/** The rotation whose columns are these three directions. */
const columns = (x: Vec3, y: Vec3, z: Vec3): Mat3 => [
  x[0],
  y[0],
  z[0],
  x[1],
  y[1],
  z[1],
  x[2],
  y[2],
  z[2],
];
/** As WebGL takes a matrix: column by column. */
const forGl = (m: Mat3) => new Float32Array(transpose(m));

const quat = (m: Mat3): Quat => {
  const trace = m[0] + m[4] + m[8];
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4];
  }
  if (m[0] > m[4] && m[0] > m[8]) {
    const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2;
    return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s];
  }
  if (m[4] > m[8]) {
    const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2;
    return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s];
  }
  const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
  return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
};
const slerp = (a: Quat, b: Quat, t: number): Quat => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = d < 0 ? -1 : 1;
  d *= sign;
  let ka = 1 - t;
  let kb = t;
  if (d < 0.9995) {
    const angle = Math.acos(d);
    const sin = Math.sin(angle);
    ka = Math.sin((1 - t) * angle) / sin;
    kb = Math.sin(t * angle) / sin;
  }
  const out: Quat = [
    a[0] * ka + b[0] * kb * sign,
    a[1] * ka + b[1] * kb * sign,
    a[2] * ka + b[2] * kb * sign,
    a[3] * ka + b[3] * kb * sign,
  ];
  const l = Math.hypot(out[0], out[1], out[2], out[3]) || 1;
  return [out[0] / l, out[1] / l, out[2] / l, out[3] / l];
};
const fromQuat = ([x, y, z, w]: Quat): Mat3 => [
  1 - 2 * (y * y + z * z),
  2 * (x * y - z * w),
  2 * (x * z + y * w),
  2 * (x * y + z * w),
  1 - 2 * (x * x + z * z),
  2 * (y * z - x * w),
  2 * (x * z - y * w),
  2 * (y * z + x * w),
  1 - 2 * (x * x + y * y),
];

/**
 * A molecule's heavy atoms as x, y, z (ångströms from its middle, turned so
 * its longest reach is x and its flattest is z) and element, four numbers
 * each; and its bonds as two atoms and the bond's order, three each.
 * Elements: 0 carbon, 1 oxygen, 2 nitrogen, 3 sulfur, 4 fluorine, 5 chlorine.
 */
interface Molecule {
  atoms: readonly number[];
  bonds: readonly number[];
}

/** Epothilone B, C27H41NO6S. The thiazole is at +x. */
const EPOTHILONE: Molecule = {
  atoms: [
    7.42, 0.73, -1.01, 3, 0.01, -4.87, -0.72, 1, 0.61, -0.92, 0.34, 1, -5.76, 0.3, -1.61, 1, -0.9,
    2.85, 2.23, 1, -3.64, 2.59, 1.24, 1, 1.24, 0.32, 2.19, 1, 5.26, 1.42, 0.23, 2, -0.88, -4.05,
    0.05, 0, 0.63, -3.96, 0.19, 0, -1.72, -3.13, -0.77, 0, 1.53, -2.97, -0.49, 0, -1.59, -4.88,
    1.07, 0, -2.72, -2.38, 0.12, 0, -3.52, -1.33, -0.67, 0, 1.8, -1.74, 0.38, 0, -4.39, -0.43, 0.24,
    0, -4.99, 0.79, -0.51, 0, -3.96, 1.84, -1.02, 0, -1.67, 2.9, -0.13, 0, 2.95, -0.96, -0.17, 0,
    -5.52, -1.24, 0.89, 0, -3.13, 2.43, 0.13, 0, -0.71, 2.26, 0.93, 0, -0.87, 0.75, 1.07, 0, -4.66,
    2.99, -1.74, 0, 0.45, 0.05, 1.29, 0, -1.66, 4.44, 0.02, 0, -1.13, 2.57, -1.53, 0, 2.76, -0.48,
    -1.58, 0, 4.09, -0.67, 0.5, 0, 5.23, 0.07, 0.02, 0, 6.29, -0.5, -0.62, 0, 6.38, 1.88, -0.28, 0,
    6.78, 3.31, -0.27, 0,
  ],
  bonds: [
    0, 32, 1, 0, 33, 1, 1, 8, 1, 1, 9, 1, 2, 15, 1, 2, 26, 1, 3, 17, 1, 4, 23, 1, 5, 22, 2, 6, 26,
    2, 7, 31, 1, 7, 33, 2, 8, 9, 1, 8, 10, 1, 8, 12, 1, 9, 11, 1, 10, 13, 1, 11, 15, 1, 13, 14, 1,
    14, 16, 1, 15, 20, 1, 16, 17, 1, 16, 21, 1, 17, 18, 1, 18, 22, 1, 18, 25, 1, 19, 22, 1, 19, 23,
    1, 19, 27, 1, 19, 28, 1, 20, 29, 1, 20, 30, 2, 23, 24, 1, 24, 26, 1, 30, 31, 1, 31, 32, 2, 33,
    34, 1,
  ],
};

/** Isoflurane, C3H2ClF5O. */
const ISOFLURANE: Molecule = {
  atoms: [
    0.61, 2.2, -0.23, 5, 2.55, -0.03, -0.74, 4, 1.26, -1.66, -0.1, 4, 1.83, -0.11, 1.32, 4, -3.0,
    -0.17, 0.81, 4, -2.15, -0.67, -1.13, 4, -0.8, 0.11, 0.51, 1, 0.27, 0.46, -0.37, 0, 1.49, -0.34,
    0.04, 0, -2.07, 0.21, -0.1, 0,
  ],
  bonds: [0, 7, 1, 1, 8, 1, 2, 8, 1, 3, 8, 1, 4, 9, 1, 5, 9, 1, 6, 7, 1, 6, 9, 1, 7, 8, 1],
};

const atomCount = (m: Molecule) => m.atoms.length / 4;
const bondCount = (m: Molecule) => m.bonds.length / 3;

/** The scene's unit is the radius of one lobe of the protein. */
const MOL = 0.105;
/** Ball-and-stick sizes in ångströms, by element, and the stick. */
const BALL = [0.44, 0.46, 0.46, 0.6, 0.4, 0.56];
const STICK = 0.15;

/** The protein, in its own frame: two lobes on the y axis. */
const LOBE_A: Vec3 = [0, -0.88, 0];
const LOBE_B: Vec3 = [0, 0.86, 0];
/** The pocket's half-lengths: along the drug's length, across it, and down. */
const POCKET: Vec3 = [0.93, 0.68, 0.62];
/** Where the three anesthetic molecules settle: which lobe, and which way from its middle. */
const SITES: { lobe: Vec3; out: Vec3 }[] = [
  { lobe: LOBE_A, out: norm([0.44, 0.22, 0.87]) },
  { lobe: LOBE_A, out: norm([-0.42, -0.4, 0.81]) },
  { lobe: LOBE_B, out: norm([0.56, -0.24, 0.79]) },
];

const LIGHT = norm([-0.5, 0.62, 0.6]);

/**
 * One round. The anesthetic comes and goes twice: once with the pocket
 * empty, once with the drug in it.
 */
const ROUND = 19.6;
const HAZES: [number, number, number, number][] = [
  [1.2, 2.8, 6.0, 7.6],
  [10.6, 12.2, 15.6, 17.2],
];
const DOCK: [number, number] = [7.8, 9.9];
const LEAVE: [number, number] = [17.5, 19.3];

const SCREEN_VERT = `#version 300 es
layout(location = 0) in vec2 aCorner;
out vec2 vAt;
uniform vec2 uView;
void main() {
  vAt = (aCorner * 0.5 + 0.5) * uView;
  vAt.y = uView.y - vAt.y;
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

// The protein: a smooth form found by marching a ray through its distance
// field, shaded as frosted glass. Everything here is in the form's own
// frame. It writes its depth, so the molecules drawn after it sink into the
// pocket properly.
const FORM_FRAG = `#version 300 es
precision highp float;
in vec2 vAt;
uniform vec2 uOrigin;
uniform float uScale;
uniform float uPx;
uniform mat3 uToForm;
uniform vec3 uDepthRow;
uniform vec4 uCapsule;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uPocketC;
uniform mat3 uPocketT;
uniform vec3 uPocketR;
uniform vec3 uSeat;
uniform vec3 uLight;
uniform vec4 uDrug;
uniform vec4 uIso[3];
uniform vec3 uIsoAmount;
uniform vec3 uPulse;
uniform float uBound;
uniform vec2 uRing;
uniform vec3 uPale;
uniform vec3 uTint;
uniform vec3 uShade;
uniform vec3 uViolet;
uniform vec3 uGround;
uniform vec3 uWarm;
uniform vec3 uAmber;
out vec4 frag;

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float ellipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = max(length(p / (r * r)), 0.0001);
  return k0 * (k0 - 1.0) / k1;
}
float form(vec3 p) {
  float a = ellipsoid(p - uA, vec3(1.0, 1.04, 0.95));
  float b = ellipsoid(p - uB, vec3(0.98, 1.0, 0.95));
  float d = smin(a, b, 0.62);
  float c = ellipsoid(uPocketT * (p - uPocketC), uPocketR);
  return -smin(-d, c, 0.13);
}

void main() {
  vec2 xy = vec2(vAt.x - uOrigin.x, uOrigin.y - vAt.y) / uScale;
  vec2 ab = uCapsule.zw - uCapsule.xy;
  float along = clamp(dot(xy - uCapsule.xy, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  if (length(xy - (uCapsule.xy + ab * along)) > 1.22) discard;

  vec3 ro = uToForm * vec3(xy, 1.5);
  vec3 rd = uToForm * vec3(0.0, 0.0, -1.0);
  float t = 0.0;
  float nearest = 1000.0;
  float tNearest = 0.0;
  bool hit = false;
  for (int i = 0; i < 60; i++) {
    float d = form(ro + rd * t);
    if (d < nearest) {
      nearest = d;
      tNearest = t;
    }
    if (d < 0.0012) {
      hit = true;
      break;
    }
    t += d * 0.92;
    if (t > 3.2) break;
  }
  float cover = hit ? 1.0 : 1.0 - smoothstep(0.0, uPx * 1.6, nearest);
  if (cover < 0.004) discard;
  vec3 p = ro + rd * (hit ? t : tNearest);

  vec2 e = vec2(0.004, -0.004);
  vec3 n = normalize(
    e.xyy * form(p + e.xyy) + e.yyx * form(p + e.yyx) + e.yxy * form(p + e.yxy) + e.xxx * form(p + e.xxx)
  );
  vec3 v = -rd;
  float wrap = clamp(dot(n, uLight) * 0.5 + 0.5, 0.0, 1.0);
  float diff = wrap * wrap * (3.0 - 2.0 * wrap);
  float facing = clamp(dot(n, v), 0.0, 1.0);
  float edge = pow(1.0 - facing, 2.6);
  float through = clamp(-form(p - v * 0.8) / 0.8, 0.0, 1.0);
  float open = clamp(form(p + n * 0.3) / 0.3, 0.0, 1.0);

  // Dusk spreads from where each anesthetic molecule rests.
  float keep = 1.0;
  for (int i = 0; i < 3; i++) {
    vec3 away = p - uIso[i].xyz;
    float reach = max(uIso[i].w, 0.02);
    keep *= 1.0 - uIsoAmount[i] * exp(-dot(away, away) / (reach * reach));
  }
  float dusk = 1.0 - keep;

  // Frosted glass: pale where the light falls, and on the far side a
  // deeper lilac that still glows, as light does through glass. Never grey.
  vec3 body = mix(mix(uTint, uViolet, 0.3), mix(uTint, uPale, 0.62), diff);
  body = mix(body, uTint, through * 0.16);
  vec3 duskTone = mix(mix(uViolet, uShade, 0.42), uGround, 0.3) * mix(0.74, 1.05, diff);
  vec3 col = mix(body, duskTone, dusk * 0.8);

  // The drug's shadow on the glass while it hovers over it.
  vec3 toDrug = uDrug.xyz - p;
  float up = dot(toDrug, uLight);
  float off = length(toDrug - uLight * up);
  float shadow = (1.0 - smoothstep(uDrug.w * 0.25, uDrug.w * 1.3, off))
    * smoothstep(0.05, 0.4, up) * exp(-up * 0.5);
  col *= 1.0 - shadow * 0.26;

  vec3 h = normalize(uLight + v);
  float sheen = pow(max(dot(n, h), 0.0), 24.0) * 0.24 + pow(max(dot(n, h), 0.0), 150.0) * 0.3;
  col += sheen * mix(1.0, 0.25, dusk);

  // The form's own light, inside the glass: the glass brightens all round
  // wherever the light is, so each lobe lights in turn as it passes through.
  // It goes out under the dusk.
  vec3 toPulse = uPulse - p;
  float inner = exp(-dot(toPulse, toPulse) / 1.15) * (0.45 + 0.55 * facing) * (1.0 - dusk);
  col = mix(col, mix(vec3(0.99, 0.98, 1.0), uWarm * 1.1, uBound * 0.5), inner * 0.62);

  // The bound drug lights the glass round its pocket, and a ring of that
  // light runs out over the form as it binds.
  vec3 fromSeat = p - uSeat;
  float reach = length(fromSeat);
  // Lit lilac glass goes white where the light reaches and gold near its
  // source: through white on the way, never through a flesh tone.
  float tone = dot(col, vec3(0.3333)) / 0.86;
  float lit = exp(-reach * reach / 1.5) * uBound * (1.0 - 0.35 * dusk);
  col = mix(col, vec3(1.0, 0.985, 0.965) * tone, lit * 0.8);
  float warm = exp(-reach * reach / 0.66) * uBound;
  col = mix(col, mix(uWarm, vec3(1.0), 0.3) * tone, warm * 0.9);
  // The pocket is a hollow: its walls sit in their own shade.
  col *= mix(0.72, 1.0, open);
  col = mix(col, uWarm * 1.1, exp(-reach * reach / 0.2) * uBound * 0.55);
  float ring = exp(-pow((reach - uRing.x) / 0.16, 2.0)) * uRing.y;
  col += uWarm * ring * 0.36;

  // The glass deepens toward its outline: violet, and amber where it is lit warm.
  col = mix(col, mix(mix(uViolet, uTint, 0.5), uAmber, lit * 0.85), edge * (0.44 + 0.3 * lit));

  gl_FragDepth = hit ? clamp(0.5 - dot(uDepthRow, p) * 0.125, 0.0, 1.0) : 1.0;
  frag = vec4(col * cover, cover);
}`;

// Soft shapes drawn over the whole canvas: a shadow on the ground (uMode 0),
// the haze of anesthetic (uMode 1), and a glow (uMode 2).
const SCREEN_FRAG = `#version 300 es
precision highp float;
in vec2 vAt;
uniform int uMode;
uniform vec2 uAt;
uniform vec2 uSize;
uniform vec4 uBox;
uniform float uFade;
uniform vec3 uColour;
uniform float uAmount;
uniform float uTime;
out vec4 frag;
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
void main() {
  vec2 p = (vAt - uAt) / uSize;
  float d = dot(p, p);
  float a = 0.0;
  float solid = 1.0;
  if (uMode == 0) {
    a = exp(-d * 1.6) * uAmount;
  } else if (uMode == 1) {
    float cloud = noise(p * 2.1 + vec2(uTime * 0.1, -uTime * 0.06)) * 0.6
      + noise(p * 4.4 - vec2(uTime * 0.08, uTime * 0.05)) * 0.4;
    a = exp(-d * 1.5) * uAmount * (0.55 + 0.6 * cloud);
    // It never drifts out of the figure's own space.
    a *= smoothstep(uBox.x, uBox.x + uFade, vAt.x) * (1.0 - smoothstep(uBox.z - uFade, uBox.z, vAt.x));
    a *= smoothstep(uBox.y, uBox.y + uFade, vAt.y) * (1.0 - smoothstep(uBox.w - uFade, uBox.w, vAt.y));
  } else {
    a = exp(-d * 2.4) * uAmount;
    solid = 0.5;
  }
  // A grain finer than one step of colour, so the soft falloff shows no bands.
  a = max(0.0, a + (hash(gl_FragCoord.xy) - 0.5) * 0.012 * step(0.004, a));
  frag = vec4(uColour * a, a * solid);
}`;

const PART_VERT = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 iEnds;
layout(location = 2) in vec4 iShape;
layout(location = 3) in vec4 iColour;
uniform vec2 uView;
out vec2 vLocal;
out vec2 vAxis;
out float vLength;
out vec4 vShape;
out vec4 vColour;
void main() {
  vec2 ab = iEnds.zw - iEnds.xy;
  float len = length(ab);
  vec2 axis = len > 0.001 ? ab / len : vec2(1.0, 0.0);
  vec2 side = vec2(-axis.y, axis.x);
  float r = iShape.z + 1.0;
  float along = mix(-r, len + r, aCorner.x * 0.5 + 0.5);
  float across = aCorner.y * r;
  vec2 p = iEnds.xy + axis * along + side * across;
  vLocal = vec2(along, across);
  vAxis = axis;
  vLength = len;
  vShape = iShape;
  vColour = iColour;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}`;

// One part of a molecule, drawn on a rectangle: a ball (both ends at one
// point) or a stick between two points, lit as polished metal. iShape is
// (depth of each end, radius in pixels, opacity). Each writes its own depth,
// so balls, sticks and the protein meet cleanly.
const PART_FRAG = `#version 300 es
precision highp float;
in vec2 vLocal;
in vec2 vAxis;
in float vLength;
in vec4 vShape;
in vec4 vColour;
uniform float uScale;
uniform vec3 uLight;
uniform vec3 uGleam;
out vec4 frag;
void main() {
  float r = vShape.z;
  float s = clamp(vLocal.x, 0.0, vLength);
  vec2 q = vec2(vLocal.x - s, vLocal.y);
  float d = length(q) / r;
  float soft = 1.1 / r;
  float cover = 1.0 - smoothstep(1.0 - soft, 1.0 + soft * 0.2, d);
  if (cover < 0.01) discard;
  float w = sqrt(max(0.0, 1.0 - d * d));
  vec2 side = vec2(-vAxis.y, vAxis.x);
  bool barrel = vLength > 0.001 && vLocal.x > 0.0 && vLocal.x < vLength;
  float rise = (vShape.y - vShape.x) * uScale;
  float span = sqrt(vLength * vLength + rise * rise);
  float flat_ = barrel ? vLength / span : 1.0;
  float tilt = barrel ? rise / span : 0.0;
  vec2 across = barrel
    ? side * (q.y / r) - vAxis * (tilt * w)
    : (vAxis * q.x + side * q.y) / r;
  vec3 n = normalize(vec3(across.x, -across.y, flat_ * w + 0.0001));
  float z = mix(vShape.x, vShape.y, vLength > 0.001 ? s / vLength : 0.0) + w * flat_ * r / uScale;

  vec3 base = vColour.rgb;
  float lit = smoothstep(-0.55, 0.95, dot(n, uLight));
  vec3 col = base * mix(0.5, 1.08, lit);
  col = mix(col, base * 0.3, pow(1.0 - n.z, 2.4) * 0.5);
  vec3 h = normalize(uLight + vec3(0.0, 0.0, 1.0));
  float gleam = pow(max(dot(n, h), 0.0), 46.0);
  col += uGleam * gleam * vColour.a;
  col += smoothstep(0.3, 0.95, n.y) * 0.07;

  float alpha = cover * vShape.w;
  gl_FragDepth = clamp(0.5 - z * 0.125, 0.0, 1.0);
  frag = vec4(col * alpha, alpha);
}`;

function program(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram {
  const build = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'The shader did not compile');
    }
    return shader;
  };
  const made = gl.createProgram();
  if (!made) throw new Error('No program');
  gl.attachShader(made, build(gl.VERTEX_SHADER, vert));
  gl.attachShader(made, build(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(made) ?? 'The program did not link');
  }
  return made;
}

export const createHero: HeroStart = (canvas, options) => {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    premultipliedAlpha: true,
    depth: true,
  });
  if (!gl) throw new Error('WebGL 2 is not available');

  const ground = hex(options.ground, [0.94, 0.93, 0.96]);
  const text = hex(options.text, [0.09, 0.07, 0.17]);
  const violet = hex(options.accent, [0.42, 0.25, 0.84]);
  const gold = hex(options.ink2, [0.87, 0.54, 0.08]);
  const white: Vec3 = [1, 1, 1];
  const pale = mix(hex(options.ground2, [0.97, 0.97, 0.99]), white, 0.55);
  const tint = mix(ground, violet, 0.3);
  const shade = mix(text, violet, 0.5);
  const goldLight = mix(gold, white, 0.42);
  /** The light the bound drug puts into the glass: a paler, yellower gold. */
  const warmLight = mix(gold, [1, 1, 0.68], 0.7);
  const amber = mix(gold, warmLight, 0.35);

  /** Each element's colour on the drug and on the anesthetic, and their sticks. */
  const drugTones: Vec3[] = [
    gold,
    mix(goldLight, white, 0.5),
    mix(gold, text, 0.42),
    mix(gold, [1, 0.86, 0.2], 0.55),
    gold,
    gold,
  ];
  const drugStick = mix(gold, text, 0.16);
  const hazeTones: Vec3[] = [
    violet,
    mix(violet, white, 0.3),
    violet,
    violet,
    mix(violet, white, 0.5),
    mix(violet, text, 0.35),
  ];
  const hazeStick = mix(violet, text, 0.2);

  const formProgram = program(gl, SCREEN_VERT, FORM_FRAG);
  const screenProgram = program(gl, SCREEN_VERT, SCREEN_FRAG);
  const partProgram = program(gl, PART_VERT, PART_FRAG);
  const uniforms = <T extends string>(p: WebGLProgram, names: readonly T[]) => {
    const out = {} as Record<T, WebGLUniformLocation | null>;
    for (const name of names) out[name] = gl.getUniformLocation(p, name);
    return out;
  };
  const F = uniforms(formProgram, [
    'uView',
    'uOrigin',
    'uScale',
    'uPx',
    'uToForm',
    'uDepthRow',
    'uCapsule',
    'uA',
    'uB',
    'uPocketC',
    'uPocketT',
    'uPocketR',
    'uSeat',
    'uLight',
    'uDrug',
    'uIso',
    'uIsoAmount',
    'uPulse',
    'uBound',
    'uRing',
    'uPale',
    'uTint',
    'uShade',
    'uViolet',
    'uGround',
    'uWarm',
    'uAmber',
  ] as const);
  const S = uniforms(screenProgram, [
    'uView',
    'uMode',
    'uAt',
    'uSize',
    'uBox',
    'uFade',
    'uColour',
    'uAmount',
    'uTime',
  ] as const);
  const P = uniforms(partProgram, ['uView', 'uScale', 'uLight', 'uGleam'] as const);

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  // Twelve numbers a part: its two ends on the canvas; the depth of each,
  // its radius and its opacity; its colour and how much it gleams.
  const PER = 12;
  const PARTS =
    atomCount(EPOTHILONE) +
    bondCount(EPOTHILONE) +
    SITES.length * (atomCount(ISOFLURANE) + bondCount(ISOFLURANE));
  const data = new Float32Array(PARTS * PER);
  const sorted = new Float32Array(PARTS * PER);
  const depth = new Float32Array(PARTS);
  const order = new Uint16Array(PARTS);
  const isoUniform = new Float32Array(SITES.length * 4);
  const isoAmount = new Float32Array(SITES.length);
  const instances = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);

  const partArray = gl.createVertexArray();
  gl.bindVertexArray(partArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  for (const [location, offset] of [
    [1, 0],
    [2, 16],
    [3, 32],
  ] as const) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, PER * 4, offset);
    gl.vertexAttribDivisor(location, 1);
  }
  const screenArray = gl.createVertexArray();
  gl.bindVertexArray(screenArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  let width = 1;
  let height = 1;
  let ratio = 1;
  let box: FigureBox = figureBox(1, 1, 1);
  // The layout: how the scene's units map to the canvas, how far the form's
  // long axis leans from upright, and where its pocket is.
  let scale = 1;
  let originX = 0;
  let originY = 0;
  let turn = 12 * DEG;
  let pocketC: Vec3 = [0, 0, 0];
  let pocketFrame: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  let pocketOut: Vec3 = [0, 0, 1];
  let seat: Vec3 = [0, 0, 0];
  let lamp: Vec3 = [0, 0, 0];
  let docked: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  let hover: Vec3 = [0, 0, 0];
  const rests: Vec3[] = SITES.map(() => [0, 0, 0]);
  const stains: Vec3[] = SITES.map(() => [0, 0, 0]);
  const settled: Mat3[] = SITES.map(() => [1, 0, 0, 0, 1, 0, 0, 0, 1]);

  let time = 0;
  let pulse = 0;
  let leanX = 0;
  let leanY = 0;
  /** How far the drug is bound, and how long ago it last bound. */
  let bound = 0;
  let wasBound = false;
  let rung = 100;
  /** How far each anesthetic molecule's dusk has spread over the glass. */
  const spread = new Float32Array(SITES.length);
  /** The pointer, and the drug while the pointer carries it. */
  let pointer: [number, number] | null = null;
  let carry = 0;
  let caught = false;
  let stay = 0;
  let hold = 0;
  let carried: Vec3 = [0, 0, 0];
  let driftX = 0;
  let driftY = 0;

  function layout(screenHeight: number) {
    box = figureBox(width, height, screenHeight);
    const w = box.right - box.left;
    const h = box.bottom - box.top;
    const aspect = w / h;
    // Upright in a tall space, lying down in a wide one.
    const wide = ramp(aspect, 0.85, 1.45);
    turn = (12 + 66 * wide) * DEG;
    const toForm = rotZ(-turn);
    const toView = rotZ(turn);

    pocketOut = apply(toForm, norm([-0.34, 0.3, 0.89]));
    const want = apply(toForm, norm([0.94, 0.34, 0]));
    const along = norm(sub(want, times(pocketOut, dot(want, pocketOut))));
    const across = cross(pocketOut, along);
    pocketFrame = columns(along, across, pocketOut);
    const rim = 1 + 0.3 * POCKET[2];
    pocketC = add(LOBE_B, add(times(pocketOut, rim), times(along, 0.1)));
    const floor = rim - POCKET[2];
    seat = add(LOBE_B, add(times(pocketOut, floor + 0.25), times(along, 0.25)));
    lamp = add(LOBE_B, times(pocketOut, floor - 0.12));
    // The drug lies along the pocket with its thiazole end a little raised.
    const tilt = 15 * DEG;
    const x = add(times(along, Math.cos(tilt)), times(pocketOut, Math.sin(tilt)));
    const z = sub(times(pocketOut, Math.cos(tilt)), times(along, Math.sin(tilt)));
    docked = columns(x, cross(z, x), z);

    SITES.forEach((site, i) => {
      const out = apply(toForm, site.out);
      const side = norm(cross(out, [0.3, 1, 0.2]));
      rests[i] = add(site.lobe, times(out, 1.1));
      stains[i] = add(site.lobe, times(out, 0.97));
      settled[i] = mul(columns(side, cross(out, side), out), rotZ(i * 2.1));
    });

    // Free, the drug waits up and to the left of its pocket, nearer the eye.
    const seatView = apply(toView, seat);
    const lift = (8 + 36 * ramp(aspect, 0.45, 0.8)) * DEG * (1 - wide) + 50 * DEG * wide;
    const far = 1.2;
    hover = [
      seatView[0] - Math.sin(lift) * far,
      seatView[1] + Math.cos(lift) * far,
      seatView[2] + 0.55,
    ];

    const a = apply(toView, LOBE_A);
    const b = apply(toView, LOBE_B);
    const minX = Math.min(a[0] - 1.07, b[0] - 1.07, hover[0] - 0.8);
    const maxX = Math.max(a[0] + 1.07, b[0] + 1.07, hover[0] + 0.8);
    const minY = Math.min(a[1], b[1]) - 1.32;
    const maxY = Math.max(a[1] + 1.09, b[1] + 1.09, hover[1] + 0.72);
    scale = Math.min(w / (maxX - minX), h / (maxY - minY), 250) * 0.97;
    originX = (box.left + box.right) / 2 - ((minX + maxX) / 2) * scale;
    originY = (box.top + box.bottom) / 2 + ((minY + maxY) / 2) * scale;
  }

  /** The form's slow sway, and its small turn toward the pointer. */
  function sway(): Mat3 {
    const yaw = 0.14 * Math.sin(time * 0.23) + leanX * 0.1;
    const pitch = 0.05 * Math.sin(time * 0.19 + 1.1) + leanY * 0.06;
    return mul(rotY(yaw), mul(rotX(pitch), rotZ(turn)));
  }

  const within = (t: number, [a, b, c, d]: [number, number, number, number]) =>
    ramp(t, a, b) * (1 - ramp(t, c, d));
  const roundTime = () => time - Math.floor(time / ROUND) * ROUND;

  /** How thick the haze of anesthetic is, and how far it has drifted in. */
  function haze(): { amount: number; arrived: number; leaving: number } {
    const t = roundTime();
    let amount = 0;
    let arrived = 0;
    let leaving = 0;
    for (const window of HAZES) {
      const here = within(t, window);
      if (here > amount) {
        amount = here;
        arrived = ramp(t, window[0], window[1] + 0.8);
        leaving = ramp(t, window[2], window[3]);
      }
    }
    return { amount, arrived, leaving };
  }

  /** How far anesthetic molecule `i` has come down onto the glass: 0 away, 1 at rest. */
  function landed(i: number): number {
    const t = roundTime();
    let most = 0;
    for (const window of HAZES) {
      const come = window[0] + 0.3 + i * 0.5;
      const go = window[2] - 0.2 + i * 0.35;
      most = Math.max(most, ramp(t, come, come + 1.6) * (1 - ramp(t, go, go + 1.5)));
    }
    return most;
  }

  /** How far the round itself has the drug down in its pocket. */
  function scripted(): number {
    const t = roundTime();
    return ramp(t, DOCK[0], DOCK[1]) * (1 - ramp(t, LEAVE[0], LEAVE[1]));
  }

  /** Where the drug is: on its way between its waiting place and the pocket, or with the pointer. */
  function drugAt(m: Mat3): { at: Vec3; seatView: Vec3 } {
    const seatView = apply(m, seat);
    const out = apply(m, pocketOut);
    const s = Math.max(scripted(), hold);
    const bob = (1 - s) * 0.045 * Math.sin(time * 0.9);
    const from: Vec3 = [hover[0], hover[1] + bob, hover[2]];
    const over = add(seatView, times(out, 0.85));
    const k = 1 - s;
    const path: Vec3 = [
      k * k * from[0] + 2 * k * s * over[0] + s * s * seatView[0],
      k * k * from[1] + 2 * k * s * over[1] + s * s * seatView[1],
      k * k * from[2] + 2 * k * s * over[2] + s * s * seatView[2],
    ];
    return { at: mix(path, carried, carry), seatView };
  }

  const scene: Scene = {
    stillAt: 14.2,
    resize(w, h, dpr, screenHeight) {
      width = w;
      height = h;
      ratio = dpr;
      layout(screenHeight);
    },
    pointer(x, y) {
      pointer = [x, y];
    },
    pointerOut() {
      pointer = null;
    },
    step(dt) {
      time += dt;
      const wantX = pointer ? (pointer[0] / width - 0.5) * 2 : 0;
      const wantY = pointer ? (pointer[1] / height - 0.5) * 2 : 0;
      const ease = 1 - Math.exp(-dt * 2.2);
      leanX += (wantX - leanX) * ease;
      leanY += (wantY - leanY) * ease;

      const m = sway();
      const before = drugAt(m);

      // The pointer carries the drug while it is over the figure; near the
      // pocket the drug settles in and stays.
      const over =
        pointer &&
        pointer[0] > box.left - 40 &&
        pointer[0] < box.right + 40 &&
        pointer[1] > box.top - 40 &&
        pointer[1] < box.bottom + 40;
      if (pointer && over) {
        const px = (pointer[0] - originX) / scale;
        const py = (originY - pointer[1]) / scale;
        const reach = Math.hypot(px - before.seatView[0], py - before.seatView[1]);
        caught = reach < (caught ? 0.95 : 0.62);
        if (carry < 0.02) carried = before.at;
        // Carried, the whole molecule stays inside the figure's own space.
        const inset = 0.66 * scale;
        const inside = (v: number, low: number, high: number) =>
          Math.min(Math.max(v, low + inset), Math.max(low + inset, high - inset));
        const want: Vec3 = caught
          ? before.seatView
          : [
              (inside(pointer[0], box.left, box.right) - originX) / scale,
              (originY - inside(pointer[1], box.top, box.bottom)) / scale,
              hover[2] + 0.1,
            ];
        const follow = 1 - Math.exp(-dt * (caught ? 6 : 9));
        const next = add(carried, times(sub(want, carried), follow));
        const settle = 1 - Math.exp(-dt * 6);
        driftX += ((next[0] - carried[0]) / Math.max(dt, 0.001) - driftX) * settle;
        driftY += ((next[1] - carried[1]) / Math.max(dt, 0.001) - driftY) * settle;
        carried = next;
        carry += (1 - carry) * (1 - Math.exp(-dt * 7));
        if (caught) {
          hold = 1;
          stay = 6;
        } else {
          stay = 0;
          hold *= Math.exp(-dt * 3);
        }
      } else {
        if (caught) carried = before.seatView;
        caught = false;
        carry *= Math.exp(-dt * 4);
        driftX *= Math.exp(-dt * 5);
        driftY *= Math.exp(-dt * 5);
        stay = Math.max(0, stay - dt);
        if (stay <= 0) hold *= Math.exp(-dt * 1.3);
      }

      const now = drugAt(m);
      const gap = Math.hypot(
        now.at[0] - now.seatView[0],
        now.at[1] - now.seatView[1],
        now.at[2] - now.seatView[2]
      );
      const isBound = gap < 0.07;
      if (isBound && !wasBound) rung = 0;
      wasBound = isBound;
      rung += dt;
      bound += ((isBound ? 1 : 0) - bound) * (1 - Math.exp(-dt * (isBound ? 6 : 3)));

      // Dusk spreads from each molecule at rest: across the whole form with
      // the pocket empty, hardly at all with the drug in it. It lifts as the
      // molecule does.
      let under = 0;
      for (let i = 0; i < SITES.length; i += 1) {
        const down = landed(i);
        if (down < 0.05) {
          spread[i] = 0;
        } else if (down > 0.97) {
          const want = 1.85 - 1.5 * bound;
          const rate = want > spread[i] ? 0.95 : 2.4;
          spread[i] += (want - spread[i]) * (1 - Math.exp(-dt * rate));
        }
        under += (clamp01(spread[i] / 1.3) * ramp(down, 0.55, 1)) / SITES.length;
      }
      // The form's own light slows to a stop as it goes under.
      pulse += dt * 0.8 * (1 - 0.92 * under);
    },
    draw() {
      const m = sway();
      const toForm = transpose(m);
      const { at: drug, seatView } = drugAt(m);
      const cloud = haze();
      const px = (v: Vec3): [number, number] => [originX + v[0] * scale, originY - v[1] * scale];

      // The drug turns freely while it waits and comes round to lie in its
      // pocket as it nears it; carried, it tips the way it is moved.
      const gap = Math.hypot(drug[0] - seatView[0], drug[1] - seatView[1], drug[2] - seatView[2]);
      const near = ramp(1 - gap / 1.25, 0, 1);
      const tipY = Math.max(-0.5, Math.min(0.5, driftX * 0.1)) * carry;
      const tipX = Math.max(-0.5, Math.min(0.5, driftY * 0.1)) * carry;
      const free = mul(
        mul(rotY(tipY), rotX(tipX)),
        mul(
          rotZ(0.5 + 0.22 * Math.sin(time * 0.23)),
          mul(rotY(0.5 * Math.sin(time * 0.41)), rotX(0.36 * Math.sin(time * 0.33 + 1)))
        )
      );
      const drugTurn = fromQuat(slerp(quat(free), quat(mul(m, docked)), near));

      let count = 0;
      const part = (
        ax: number,
        ay: number,
        bx: number,
        by: number,
        za: number,
        zb: number,
        radius: number,
        opacity: number,
        tone: Vec3,
        gleam: number,
        key: number
      ) => {
        const o = count * PER;
        data[o] = ax;
        data[o + 1] = ay;
        data[o + 2] = bx;
        data[o + 3] = by;
        data[o + 4] = za;
        data[o + 5] = zb;
        data[o + 6] = radius;
        data[o + 7] = opacity;
        data[o + 8] = tone[0];
        data[o + 9] = tone[1];
        data[o + 10] = tone[2];
        data[o + 11] = gleam;
        depth[count] = key;
        count += 1;
      };
      const place = (
        molecule: Molecule,
        centre: Vec3,
        turned: Mat3,
        opacity: number,
        tones: Vec3[],
        stick: Vec3,
        gleam: number,
        plump: number
      ) => {
        const first = count;
        const atoms = atomCount(molecule);
        for (let i = 0; i < atoms; i += 1) {
          const v = add(
            centre,
            apply(turned, [
              molecule.atoms[i * 4] * MOL,
              molecule.atoms[i * 4 + 1] * MOL,
              molecule.atoms[i * 4 + 2] * MOL,
            ])
          );
          const [x, y] = px(v);
          const element = molecule.atoms[i * 4 + 3];
          const radius = BALL[element] * plump * MOL * scale;
          part(x, y, x, y, v[2], v[2], radius, opacity, tones[element], gleam, v[2]);
        }
        for (let b = 0; b < bondCount(molecule); b += 1) {
          const i = (first + molecule.bonds[b * 3]) * PER;
          const j = (first + molecule.bonds[b * 3 + 1]) * PER;
          const thick = molecule.bonds[b * 3 + 2] === 2 ? 1.3 : 1;
          const radius = STICK * thick * (0.5 + 0.5 * plump) * MOL * scale;
          const za = data[i + 4];
          const zb = data[j + 4];
          // A stick goes down just before the balls it joins.
          const key = (za + zb) / 2 - 0.02;
          part(
            data[i],
            data[i + 1],
            data[j],
            data[j + 1],
            za,
            zb,
            radius,
            opacity,
            stick,
            gleam * 0.6,
            key
          );
        }
      };

      place(EPOTHILONE, drug, drugTurn, 1, drugTones, drugStick, 1, 1);
      SITES.forEach((_, i) => {
        const down = landed(i);
        const rest = apply(m, rests[i]);
        const away = 1 - down;
        const from: Vec3 = [
          rest[0] + (0.3 + 0.08 * i) * away,
          rest[1] + (0.58 - 0.06 * i) * away,
          rest[2] + 0.6 * away,
        ];
        const tumble = mul(mul(m, settled[i]), mul(rotX(away * (1.5 + 0.4 * i)), rotY(away * 1.1)));
        place(ISOFLURANE, from, tumble, ramp(down, 0, 0.5), hazeTones, hazeStick, 0.75, 1.4);
        isoUniform.set(stains[i], i * 4);
        isoUniform[i * 4 + 3] = spread[i];
        isoAmount[i] = clamp01(spread[i] / 0.3) * ramp(down, 0.55, 1) * (0.92 - 0.3 * bound);
      });

      for (let k = 0; k < count; k += 1) order[k] = k;
      const live = order.subarray(0, count);
      live.sort((a, b) => depth[a] - depth[b]);
      for (let k = 0; k < count; k += 1) {
        sorted.set(data.subarray(live[k] * PER, live[k] * PER + PER), k * PER);
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clearDepth(1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);
      // Each soft shape and the form are drawn only on the patch of canvas
      // they can reach, which is most of what keeps a large canvas quick.
      gl.enable(gl.SCISSOR_TEST);
      const clip = (left: number, top: number, right: number, bottom: number) => {
        const x0 = Math.max(0, Math.floor(left * ratio));
        const x1 = Math.min(canvas.width, Math.ceil(right * ratio));
        const y0 = Math.max(0, Math.floor((height - bottom) * ratio));
        const y1 = Math.min(canvas.height, Math.ceil((height - top) * ratio));
        gl.scissor(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
      };

      const a = apply(m, LOBE_A);
      const b = apply(m, LOBE_B);
      const soft = (
        mode: number,
        at: [number, number],
        size: [number, number],
        colour: Vec3,
        amount: number
      ) => {
        if (amount <= 0.002) return;
        const far = 1.9;
        clip(
          at[0] - size[0] * far,
          at[1] - size[1] * far,
          at[0] + size[0] * far,
          at[1] + size[1] * far
        );
        gl.uniform1i(S.uMode, mode);
        gl.uniform2f(S.uAt, at[0], at[1]);
        gl.uniform2f(S.uSize, size[0], size[1]);
        gl.uniform3f(S.uColour, colour[0], colour[1], colour[2]);
        gl.uniform1f(S.uAmount, amount);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      gl.useProgram(screenProgram);
      gl.bindVertexArray(screenArray);
      gl.uniform2f(S.uView, width, height);
      gl.uniform1f(S.uTime, time);
      // The haze thins out before it reaches the text: to the figure's left
      // from tablet up, under it on a phone. The canvas's own edges need no fade.
      const open = 100000;
      if (box.phone) {
        gl.uniform4f(S.uBox, -open, -open, open, box.bottom + 24);
        gl.uniform1f(S.uFade, 0.34 * (box.bottom - box.top));
      } else {
        gl.uniform4f(S.uBox, box.left, -open, open, open);
        gl.uniform1f(S.uFade, 0.36 * (box.right - box.left));
      }

      // The form's shadow on the ground: each lobe's, tighter and darker the
      // nearer it stands to the ground.
      const floorY = Math.min(a[1], b[1]) - 1.04;
      for (const lobe of [a, b]) {
        const above = lobe[1] - 1 - floorY;
        const reach = (0.82 + 0.5 * above) * scale;
        soft(
          0,
          px([lobe[0] + 0.14 + 0.22 * above, floorY - 0.03, 0]),
          [reach, reach * 0.2],
          shade,
          0.3 * Math.exp(-above * 1.2)
        );
        // Darkest where the glass meets the ground.
        soft(
          0,
          px([lobe[0] + 0.08, floorY - 0.01, 0]),
          [reach * 0.5, reach * 0.085],
          shade,
          0.22 * Math.exp(-above * 2.4)
        );
        // Light gathered by the glass falls in the middle of its shadow.
        soft(
          0,
          px([lobe[0] + 0.2 + 0.22 * above, floorY - 0.035, 0]),
          [reach * 0.4, reach * 0.07],
          white,
          0.34 * Math.exp(-above * 1.6)
        );
      }

      // The haze of anesthetic: most of it behind the form, a breath in front.
      const centre: Vec3 = [
        (a[0] + b[0]) / 2 + 1.0 * (1 - cloud.arrived) - 0.3 * cloud.leaving,
        (a[1] + b[1]) / 2 + 0.9 * (1 - cloud.arrived) - 0.2 * cloud.leaving,
        0,
      ];
      const hazeSize: [number, number] = [2.2 * scale, 2.0 * scale];
      soft(1, px(centre), hazeSize, violet, cloud.amount * 0.34);

      // The protein.
      gl.useProgram(formProgram);
      gl.uniform2f(F.uView, width, height);
      gl.uniform2f(F.uOrigin, originX, originY);
      gl.uniform1f(F.uScale, scale);
      gl.uniform1f(F.uPx, 1 / (scale * ratio));
      gl.uniformMatrix3fv(F.uToForm, false, forGl(toForm));
      gl.uniform3f(F.uDepthRow, m[6], m[7], m[8]);
      gl.uniform4f(F.uCapsule, a[0], a[1], b[0], b[1]);
      gl.uniform3f(F.uA, LOBE_A[0], LOBE_A[1], LOBE_A[2]);
      gl.uniform3f(F.uB, LOBE_B[0], LOBE_B[1], LOBE_B[2]);
      gl.uniform3f(F.uPocketC, pocketC[0], pocketC[1], pocketC[2]);
      gl.uniformMatrix3fv(F.uPocketT, false, forGl(transpose(pocketFrame)));
      gl.uniform3f(F.uPocketR, POCKET[0], POCKET[1], POCKET[2]);
      gl.uniform3f(F.uSeat, lamp[0], lamp[1], lamp[2]);
      const light = apply(toForm, LIGHT);
      gl.uniform3f(F.uLight, light[0], light[1], light[2]);
      const drugForm = apply(toForm, drug);
      gl.uniform4f(F.uDrug, drugForm[0], drugForm[1], drugForm[2], 0.5);
      gl.uniform4fv(F.uIso, isoUniform);
      gl.uniform3f(F.uIsoAmount, isoAmount[0], isoAmount[1], isoAmount[2]);
      const swing = 0.5 + 0.5 * Math.sin(pulse);
      gl.uniform3f(F.uPulse, 0.05, -0.95 + 1.9 * swing, 0.1);
      gl.uniform1f(F.uBound, bound);
      gl.uniform2f(F.uRing, rung * 1.9, rung < 2.6 ? Math.exp(-rung * 1.5) : 0);
      gl.uniform3f(F.uPale, pale[0], pale[1], pale[2]);
      gl.uniform3f(F.uTint, tint[0], tint[1], tint[2]);
      gl.uniform3f(F.uShade, shade[0], shade[1], shade[2]);
      gl.uniform3f(F.uViolet, violet[0], violet[1], violet[2]);
      gl.uniform3f(F.uGround, ground[0], ground[1], ground[2]);
      gl.uniform3f(F.uWarm, warmLight[0], warmLight[1], warmLight[2]);
      gl.uniform3f(F.uAmber, amber[0], amber[1], amber[2]);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.ALWAYS);
      clip(
        originX + (Math.min(a[0], b[0]) - 1.3) * scale,
        originY - (Math.max(a[1], b[1]) + 1.3) * scale,
        originX + (Math.max(a[0], b[0]) + 1.3) * scale,
        originY - (Math.min(a[1], b[1]) - 1.3) * scale
      );
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.DEPTH_TEST);

      // A warm glow round the bound drug, brightest as it binds.
      gl.useProgram(screenProgram);
      const flash = rung < 3 ? Math.exp(-rung * 2.6) : 0;
      soft(2, px(seatView), [1.05 * scale, 1.05 * scale], warmLight, bound * 0.13 + flash * 0.26);

      // The molecules, far parts first.
      gl.useProgram(partProgram);
      gl.bindVertexArray(partArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, count * PER);
      gl.uniform2f(P.uView, width, height);
      gl.uniform1f(P.uScale, scale);
      gl.uniform3f(P.uLight, LIGHT[0], LIGHT[1], LIGHT[2]);
      gl.uniform3f(P.uGleam, 1, 0.97, 0.9);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.SCISSOR_TEST);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.disable(gl.DEPTH_TEST);

      gl.enable(gl.SCISSOR_TEST);
      gl.useProgram(screenProgram);
      gl.bindVertexArray(screenArray);
      soft(1, px(centre), hazeSize, violet, cloud.amount * 0.1);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };

  return play(canvas, scene, options);
};
