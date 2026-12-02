import { growAnimal, HAIR_FLOATS, HEAD, SKIN_FLOATS, type Animal, type AnimalForm } from './animal';
import {
  growBrain,
  SEGMENT_FLOATS,
  SHELL_FLOATS,
  SOMA_FLOATS,
  unit,
  type Brain,
  type V,
} from './brain';
import { play, type HeroStart, type Scene } from './scene';
import { makeToy, toyWhiskers, type ToyId } from './toy';

/**
 * The hero's figure: a shrew's brain, in the shrew. The animal's head and
 * shoulders are drawn as glass, seen from above and a little from the
 * front: the long pointed snout and its whiskers, two small eyes, two round
 * ears, the neck. Inside the head lies the brain, as a connectome is shown
 * on a screen: two olfactory bulbs in front, two hemispheres parted by a
 * cleft, the folded cerebellum against their backs, the brainstem tapering
 * out behind.
 *
 * The brain's whole shape is there from the start as a faint shell, lit at
 * its rims, with every nerve cell inside it as a dim wire: not yet traced.
 * Tracing fills it cell by cell, all through the volume, each wire lighting
 * from its cell body outward: magenta while it is new, then settling to
 * that cell's own tracer hue. The animal rocks slowly either side of the
 * one view, never turning round. The pointer traces the cells it passes
 * over, and the animal turns its nose a little toward it.
 *
 * That is the page's own view (`above`). The same animal and brain are
 * also drawn from three other places, for choosing between (`VIEWS`): the
 * whole animal from in front and above, its head nearest and its body, feet
 * and tail behind, turning only its head to the pointer; its head in
 * profile, lifting or dropping its nose to the pointer; and its face,
 * looking at the pointer.
 *
 * Three more views are of a small soft figure of the animal with a glass
 * head (`toy.ts`), drawn in place of the glass animal, with the same brain
 * inside its head: sitting up, curled asleep, and peeking over a ledge.
 *
 * It is drawn with WebGL2: the animal's skin and the brain's shell as
 * meshes, the whiskers as soft lines, then one buffer of wire segments,
 * each a thin soft-edged quad, drawn once dim and glowing and once in
 * colour. If WebGL2 is missing the hero keeps its plain ground.
 */

/** Seconds for tracing to pass once through the whole brain. */
const CYCLE = 84;
/** The share of that a cell stays traced before it is dimmed again. */
const HOLD = 0.13;
/** How fast tracing runs along a wire, in units of the brain per second. */
const SPEED = 0.36;
/** How far into the cycle the play starts, in seconds. */
const LEAD = 33;
/** The brain's span in its own units, for sizing it on screen. */
const SPAN = 3.3;
/** Cells per row of the texture that holds when the pointer touched each cell. */
const TOUCH_ROW = 256;

const LINE_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec3 aA;
layout(location=2) in vec3 aB;
layout(location=3) in vec2 aFar;
layout(location=4) in vec4 aCell;
uniform mat3 uTurn;
uniform vec3 uPivot;
uniform vec2 uCentre;
uniform float uScale;
uniform vec2 uCanvas;
uniform float uRatio;
uniform float uThick;
uniform float uTime;
uniform float uPass;
uniform vec3 uHue[5];
uniform vec3 uNew;
uniform vec3 uDim;
uniform highp sampler2D uTouch;
uniform vec3 uTop;
uniform float uLow;
out float vSide;
out float vEdge;
out float vGlow;
out vec4 vColour;

const float CAMERA = 7.5;

vec2 onScreen(vec3 p) {
  return uCentre + vec2(p.x, -p.y) * uScale * (CAMERA / (CAMERA - p.z));
}

void main() {
  vec3 a = uTurn * (aA - uPivot);
  vec3 b = uTurn * (aB - uPivot);
  vec2 sa = onScreen(a);
  vec2 sb = onScreen(b);
  vec2 along = sb - sa;
  float l = length(along);
  along = l > 0.0001 ? along / l : vec2(1.0, 0.0);
  vec2 across = vec2(-along.y, along.x);
  float t = aCorner.x;
  float far = mix(aFar.x, aFar.y, t);
  float depth = smoothstep(-0.4, 0.5, mix(a.z, b.z, t));
  // How near the side of the brain the reader looks at (its top, seen from above): what lies deep is dim.
  float high = smoothstep(-0.32, 0.36, dot(mix(aA, aB, t), uTop)) * mix(0.82, 1.0, depth);
  // The stem lies low, but behind the cerebellum nothing covers it.
  high = max(high, 0.7 * (1.0 - smoothstep(-1.5, -1.2, mix(aA.z, aB.z, t))));

  // Traced in its turn: from the cell body outward, held, then dimmed again.
  float since = fract(uTime / ${CYCLE.toFixed(1)} - aCell.x) * ${CYCLE.toFixed(1)};
  float reach = since * ${SPEED.toFixed(2)};
  float turn = (1.0 - smoothstep(reach - 0.05, reach, far))
    * (1.0 - smoothstep(${(CYCLE * HOLD).toFixed(1)}, ${(CYCLE * HOLD + 6).toFixed(1)}, since));
  float age = max(0.0, since - far / ${SPEED.toFixed(2)});

  // Traced by the pointer: faster, and for a while.
  int cell = int(aCell.w + 0.5);
  float touched = uTime - texelFetch(uTouch, ivec2(cell % ${TOUCH_ROW}, cell / ${TOUCH_ROW}), 0).r;
  float reachT = touched * ${(SPEED * 2.6).toFixed(2)};
  float byHand = step(0.0, touched) * (1.0 - smoothstep(reachT - 0.05, reachT, far))
    * (1.0 - smoothstep(18.0, 24.0, touched));
  float ageT = max(0.0, touched - far / ${(SPEED * 2.6).toFixed(2)});

  float on = max(turn, byHand);
  bool hand = byHand > turn;
  float aged = hand ? ageT : age;
  float gap = (hand ? reachT : reach) - far;
  float fresh = 1.0 - smoothstep(1.0, 6.0, aged);
  float tip = (1.0 - smoothstep(0.0, 0.14, gap)) * on;

  float shade = aCell.y - floor(aCell.y);
  vec3 colour = uHue[int(aCell.y)] * (0.64 + 0.66 * shade);
  colour = mix(colour, uNew, fresh);
  colour = mix(colour, vec3(1.0), tip * 0.8);
  float axon = aCell.z;
  float fog = mix(0.16, 1.0, high);
  // The cord trails off.
  float trail = smoothstep(-2.0, -1.4, mix(aA.z, aB.z, t));

  float width;
  float alpha;
  vec3 rgb;
  float glow = 0.0;
  if (uPass < 0.5) {
    // Light that adds up: every untraced wire, dim, and the glow of the traced ones.
    width = mix(0.5 * mix(0.85, 1.2, depth), 3.0 + fresh * 1.2 + tip * 4.0, on) * uThick;
    alpha = mix(mix(0.07, 0.036, axon), 0.04 + fresh * 0.045 + tip * 0.2, on) * fog * trail;
    rgb = mix(uDim, colour, on);
    glow = on;
  } else {
    // The traced wire itself.
    width = (0.42 + fresh * 0.12 + tip * 0.7) * uThick * mix(0.8, 1.25, depth) * on;
    alpha = on * trail;
    // What lies deep is dim: nearly dark on the page's dark ground, only a
    // shade down inside the small figure's pale glass head, where a dark wire would show.
    rgb = colour * mix(uLow, 1.0, high);
  }
  float soft = 0.6 * uRatio * step(0.003, alpha);
  vec2 p = mix(sa, sb, t) + across * aCorner.y * (width + soft) + along * (t * 2.0 - 1.0) * width * 0.5;
  gl_Position = vec4(
    p.x / uCanvas.x * 2.0 - 1.0,
    1.0 - p.y / uCanvas.y * 2.0,
    -mix(a.z, b.z, t) / 3.0,
    1.0
  );
  vSide = aCorner.y;
  vGlow = glow;
  vEdge = width / (width + soft + 0.0001);
  vColour = vec4(rgb, alpha);
}`;

const LINE_FRAG = `#version 300 es
precision highp float;
in float vSide;
in float vEdge;
in float vGlow;
in vec4 vColour;
uniform float uPass;
out vec4 colour;
void main() {
  float s = abs(vSide);
  float a = mix(1.0 - smoothstep(vEdge, 1.0, s), exp(-s * s * 4.5), vGlow) * vColour.a;
  // The traced wire hides what is behind it; its soft edge does not.
  if (uPass > 0.5 && a < 0.5) discard;
  colour = vec4(vColour.rgb, a);
}`;

const SOMA_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec3 aAt;
layout(location=2) in vec4 aCell;
uniform mat3 uTurn;
uniform vec3 uPivot;
uniform vec2 uCentre;
uniform float uScale;
uniform vec2 uCanvas;
uniform float uRatio;
uniform float uThick;
uniform float uTime;
uniform vec3 uHue[5];
uniform vec3 uNew;
uniform vec3 uDim;
uniform highp sampler2D uTouch;
uniform vec3 uTop;
out vec2 vAt;
out float vCore;
out vec4 vColour;
out float vHalo;

const float CAMERA = 7.5;

void main() {
  vec3 p = uTurn * (aAt - uPivot);
  float near = CAMERA / (CAMERA - p.z);
  vec2 s = uCentre + vec2(p.x, -p.y) * uScale * near;
  float depth = smoothstep(-0.4, 0.5, p.z);
  float high = smoothstep(-0.32, 0.36, dot(aAt, uTop)) * mix(0.82, 1.0, depth);
  high = max(high, 0.7 * (1.0 - smoothstep(-1.5, -1.2, aAt.z)));

  float since = fract(uTime / ${CYCLE.toFixed(1)} - aCell.x) * ${CYCLE.toFixed(1)};
  float turn = 1.0 - smoothstep(${(CYCLE * HOLD).toFixed(1)}, ${(CYCLE * HOLD + 6).toFixed(1)}, since);
  int cell = int(aCell.z + 0.5);
  float touched = uTime - texelFetch(uTouch, ivec2(cell % ${TOUCH_ROW}, cell / ${TOUCH_ROW}), 0).r;
  float byHand = step(0.0, touched) * (1.0 - smoothstep(18.0, 24.0, touched));
  float on = max(turn, byHand);
  float aged = byHand > turn ? touched : since;
  float fresh = 1.0 - smoothstep(1.0, 6.0, aged);
  float pop = (1.0 - smoothstep(0.0, 1.4, aged)) * on;

  float shade = aCell.y - floor(aCell.y);
  vec3 colour = mix(uHue[int(aCell.y)] * (0.64 + 0.66 * shade), uNew, fresh);
  colour = mix(colour, vec3(1.0), 0.12 + pop * 0.6);
  float fog = mix(0.2, 1.0, high);
  float trail = smoothstep(-2.0, -1.4, aAt.z);
  float core = mix(0.8, 1.15 + pop * 1.5, on) * aCell.w * uThick * mix(0.8, 1.25, depth);
  float halo = core * mix(1.0, 3.4, on);
  float size = halo + uRatio;
  vec2 q = s + aCorner * size;
  gl_Position = vec4(q.x / uCanvas.x * 2.0 - 1.0, 1.0 - q.y / uCanvas.y * 2.0, -p.z / 3.0 - 0.01, 1.0);
  vAt = aCorner * size;
  vCore = core;
  vHalo = on * (0.1 + pop * 0.35);
  vColour = vec4(mix(uDim, colour, on), mix(0.3, 0.9, on) * fog * trail);
}`;

const SOMA_FRAG = `#version 300 es
precision highp float;
in vec2 vAt;
in float vCore;
in vec4 vColour;
in float vHalo;
out vec4 colour;
void main() {
  float d = length(vAt);
  float body = 1.0 - smoothstep(vCore - 0.6, vCore + 0.6, d);
  float halo = exp(-d * d / (vCore * vCore * 5.0)) * vHalo;
  colour = vec4(vColour.rgb, vColour.a * max(body, halo));
}`;

const SHELL_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aAt;
layout(location=1) in vec3 aFaces;
layout(location=2) in vec2 aLook;
uniform mat3 uTurn;
uniform vec3 uPivot;
uniform vec2 uCentre;
uniform float uScale;
uniform vec2 uCanvas;
uniform vec3 uTop;
out float vFacing;
out float vLight;
out float vLine;

const float CAMERA = 7.5;

void main() {
  vec3 p = uTurn * (aAt - uPivot);
  vec3 n = uTurn * aFaces;
  vec2 s = uCentre + vec2(p.x, -p.y) * uScale * (CAMERA / (CAMERA - p.z));
  gl_Position = vec4(s.x / uCanvas.x * 2.0 - 1.0, 1.0 - s.y / uCanvas.y * 2.0, 0.0, 1.0);
  // How squarely the surface faces the reader: 1 head on, 0 at the rim, below 0 the far side.
  vFacing = n.z;
  vLight = aLook.x * mix(0.55, 1.0, smoothstep(-0.3, 0.3, dot(aAt, uTop)))
    * smoothstep(-2.0, -1.4, aAt.z);
  vLine = aLook.y;
}`;

const SHELL_FRAG = `#version 300 es
precision highp float;
in float vFacing;
in float vLight;
in float vLine;
uniform vec3 uShell;
uniform float uStrength;
out vec4 colour;
void main() {
  // A thin skin: almost clear where it faces the reader, bright where it turns away at the rim.
  float rim = pow(1.0 - min(1.0, abs(vFacing)), 2.6);
  float a = (0.016 + 0.6 * rim) * (vFacing > 0.0 ? 1.0 : 0.2) * vLight * uStrength
    + 0.34 * vLine * step(0.0, vFacing) * uStrength;
  colour = vec4(uShell, a);
}`;

const SKIN_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aAt;
layout(location=1) in vec3 aFaces;
layout(location=2) in vec3 aLook;
uniform mat3 uTurn;
uniform vec3 uPivot;
uniform vec2 uCentre;
uniform float uScale;
uniform vec2 uCanvas;
uniform mat3 uBody;
uniform float uNeck;
out float vFacing;
out vec3 vLook;

const float CAMERA = 7.5;

void main() {
  vec3 p = uTurn * (aAt - uPivot);
  vec3 n = uTurn * aFaces;
  if (uNeck > 0.5) {
    // Only the head turns to the pointer: behind the neck the body keeps its own turn.
    float head = smoothstep(-4.4, -1.5, aAt.z);
    p = mix(uBody * (aAt - uPivot), p, head);
    n = normalize(mix(uBody * aFaces, n, head));
  }
  vec2 s = uCentre + vec2(p.x, -p.y) * uScale * (CAMERA / (CAMERA - p.z));
  gl_Position = vec4(s.x / uCanvas.x * 2.0 - 1.0, 1.0 - s.y / uCanvas.y * 2.0, 0.0, 1.0);
  vFacing = n.z;
  vLook = aLook;
}`;

const SKIN_FRAG = `#version 300 es
precision highp float;
in float vFacing;
in vec3 vLook;
uniform vec3 uShell;
uniform vec3 uGlint;
uniform float uStrength;
out vec4 colour;
void main() {
  // Glass: clear where it faces the reader, a soft sheen toward its edge and a fine bright line at it.
  float turned = 1.0 - min(1.0, abs(vFacing));
  float rim = 0.3 * pow(turned, 2.2) + 0.5 * pow(turned, 7.0);
  float a = ((0.012 + rim) * (vFacing > 0.0 ? 1.0 : 0.45) + 0.5 * vLook.y + vLook.z) * vLook.x;
  // What is filled (an eye, the nose) catches the light: nearer white than the glass is.
  colour = vec4(mix(uShell, uGlint, min(1.0, vLook.z * 2.2)), a * uStrength);
}`;

const HAIR_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec3 aA;
layout(location=2) in vec3 aB;
layout(location=3) in vec2 aBright;
uniform mat3 uTurn;
uniform vec3 uPivot;
uniform vec2 uCentre;
uniform float uScale;
uniform vec2 uCanvas;
uniform float uThick;
uniform mat3 uBody;
uniform float uNeck;
out float vSide;
out float vBright;

const float CAMERA = 7.5;

vec2 onScreen(vec3 p) {
  return uCentre + vec2(p.x, -p.y) * uScale * (CAMERA / (CAMERA - p.z));
}

vec3 turned(vec3 at) {
  vec3 p = uTurn * (at - uPivot);
  // Only the head turns to the pointer: behind the neck the body keeps its own turn.
  if (uNeck > 0.5) p = mix(uBody * (at - uPivot), p, smoothstep(-4.4, -1.5, at.z));
  return p;
}

void main() {
  vec2 sa = onScreen(turned(aA));
  vec2 sb = onScreen(turned(aB));
  vec2 along = sb - sa;
  float l = length(along);
  along = l > 0.0001 ? along / l : vec2(1.0, 0.0);
  vec2 p = mix(sa, sb, aCorner.x) + vec2(-along.y, along.x) * aCorner.y * uThick;
  gl_Position = vec4(p.x / uCanvas.x * 2.0 - 1.0, 1.0 - p.y / uCanvas.y * 2.0, 0.0, 1.0);
  vSide = aCorner.y;
  vBright = mix(aBright.x, aBright.y, aCorner.x);
}`;

const HAIR_FRAG = `#version 300 es
precision highp float;
in float vSide;
in float vBright;
uniform vec3 uShell;
out vec4 colour;
void main() {
  colour = vec4(uShell, exp(-vSide * vSide * 5.0) * vBright);
}`;

const BACK_VERT = `#version 300 es
layout(location=0) in vec2 aCorner;
void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

const BACK_FRAG = `#version 300 es
precision highp float;
uniform vec2 uCentre;
uniform float uReach;
uniform vec3 uGround;
uniform vec3 uLift;
out vec4 colour;
void main() {
  vec2 p = (gl_FragCoord.xy - uCentre) / uReach;
  float g = exp(-dot(p, p) * 2.4);
  colour = vec4(uGround + uLift * g, 1.0);
}`;

/** "#rrggbb" as three numbers from 0 to 1. */
function rgb(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '');
  const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h;
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return [0.5, 0.5, 0.5];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function program(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram {
  const make = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed to compile');
    }
    return shader;
  };
  const p = gl.createProgram();
  if (!p) throw new Error('No program');
  gl.attachShader(p, make(gl.VERTEX_SHADER, vert));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) ?? 'Program failed to link');
  }
  return p;
}

/** One place the animal is seen from, and how it moves there. */
interface View {
  /** Which animal: its head and shoulders or all of it, and how its ears and eyes are set. */
  form: AnimalForm;
  /** How it lies: rolled about its long axis to show one flank, and its nose leant toward the reader. */
  side: number;
  dip: number;
  /** What it does by itself: rocks about its long axis, and sways its nose from side to side. */
  rock: number;
  sway: number;
  /**
   * How far the pointer may move it: roll it (`lean`), swing its nose to
   * one side (`look`), tip its nose toward the reader (`nod`), and lift or
   * drop its nose on the screen (`aim`).
   */
  lean: number;
  look: number;
  nod: number;
  aim: number;
  /** Only its head turns to the pointer; its body stays where it lies. */
  neck: boolean;
  /** The slants of its long axis to try, below the level with the nose to the left: beside the text, and on a phone. */
  slants: [number[], number[]];
  /** Its nose may reach into the gap beside the box, which ends further left than the headline does. */
  gap: boolean;
  /** All of its outline must be in view, not only its nose and ears. */
  entire: boolean;
  /** Where it sits in the room it is given, across and down, as shares of what is spare: beside the text, and on a phone. */
  seat: [[number, number], [number, number]];
  /** How much of the brain's wiring is grown: beside the text, and on a phone. */
  cells: [number, number];
  /** Which way, in the brain's own space, faces the reader: what lies deep on that axis is dim. */
  top: V;
  stillAt: number;
  /** The small soft figure with a glass head (`toy.ts`), in place of the glass animal. */
  toy?: ToyId;
}

export type ViewId = 'above' | 'whole' | 'profile' | 'face' | ToyId;

const GLASS: Record<Exclude<ViewId, ToyId>, View> = {
  // The head and shoulders from above and a little from the front. The page's own.
  above: {
    form: HEAD,
    side: 0.17,
    dip: 0.4,
    rock: 0.27,
    sway: 0,
    lean: 0.06,
    look: 0.13,
    nod: 0,
    aim: 0,
    neck: false,
    slants: [
      [0.5, 0.62, 0.74, 0.86, 0.98, 1.1, 1.22],
      [0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
    ],
    gap: true,
    entire: false,
    seat: [
      [0.6, 0.45],
      [0.5, 0.3],
    ],
    cells: [1, 0.6],
    top: [0, 1, 0],
    stillAt: 6,
  },
  // The whole animal from in front and above: its head nearest, its body, feet and tail behind.
  whole: {
    form: {
      ...HEAD,
      whole: true,
      ear: { around: 0.85, out: [0.72, 0.62, -0.3], faces: [0.3, 0.6, 0.74], size: 1.15 },
      eyeSize: 0.05,
    },
    side: 0.06,
    dip: 0.8,
    rock: 0.05,
    sway: 0.05,
    lean: 0,
    look: 0.2,
    nod: 0,
    aim: 0,
    neck: true,
    slants: [
      [0.45, 0.6, 0.75, 0.9, 1.05],
      [-0.1, 0.05, 0.2, 0.35],
    ],
    gap: true,
    entire: true,
    seat: [
      [0.55, 0.5],
      [0.5, 0.4],
    ],
    cells: [0.8, 0.5],
    top: [0, 1, 0],
    stillAt: 6,
  },
  // The head from its right side and a little from above, its ears standing.
  profile: {
    form: {
      whole: false,
      ear: { around: 0.6, out: [0.3, 0.9, -0.32], faces: [0.85, 0.2, 0.45], size: 1.2 },
      eyeAround: 1.02,
      eyeSize: 0.052,
      nose: true,
      profile: true,
    },
    side: 1.42,
    dip: 0.08,
    rock: 0.07,
    sway: 0.12,
    lean: 0,
    look: 0,
    nod: 0,
    aim: 0.14,
    neck: false,
    slants: [
      [0.2, 0.32, 0.44, 0.56, 0.68],
      [0.02, 0.1, 0.18, 0.26],
    ],
    gap: true,
    entire: true,
    seat: [
      [0.6, 0.45],
      [0.5, 0.35],
    ],
    cells: [1, 0.6],
    top: unit([0.9, 0.4, 0]),
    stillAt: 6,
  },
  // The face, from the front and above, upright on the screen, its ears standing.
  face: {
    form: {
      whole: false,
      ear: { around: 0.8, out: [0.62, 0.74, -0.25], faces: [0.35, 0.45, 0.82], size: 1.3 },
      eyeAround: 0.86,
      eyeSize: 0.056,
      nose: true,
      profile: false,
    },
    side: 0,
    dip: 1.14,
    rock: 0.05,
    sway: 0.09,
    lean: 0,
    look: 0.3,
    nod: 0.13,
    aim: 0,
    neck: false,
    slants: [
      [1.34, 1.46, 1.57],
      [1.46, 1.57],
    ],
    gap: false,
    entire: true,
    seat: [
      [0.5, 0.4],
      [0.5, 0.4],
    ],
    cells: [1, 0.6],
    top: unit([0, 0.86, 0.5]),
    stillAt: 6,
  },
};

/** A view of the small soft figure: it places and turns itself, so only the brain's own settings count. */
const soft = (toy: ToyId, stillAt: number): View => ({
  ...GLASS.above,
  lean: 0,
  cells: [0.8, 0.5],
  stillAt,
  toy,
});

const VIEWS: Record<ViewId, View> = {
  ...GLASS,
  sitting: soft('sitting', 6),
  asleep: soft('asleep', 6),
  peeking: soft('peeking', 6),
};

/** The hero's figure, seen from `id`. */
export function heroFrom(id: ViewId): HeroStart {
  return (canvas, options) => start(canvas, options, VIEWS[id]);
}

/** The page's own figure. */
export const createHero: HeroStart = heroFrom('above');

function start(
  canvas: HTMLCanvasElement,
  options: Parameters<HeroStart>[1],
  view: View
): ReturnType<HeroStart> {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    // On a screen of one pixel per point the shell's rim would be jagged; finer screens need no help.
    antialias: (window.devicePixelRatio || 1) < 1.5,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('No WebGL2');

  const lines = program(gl, LINE_VERT, LINE_FRAG);
  const bodies = program(gl, SOMA_VERT, SOMA_FRAG);
  const back = program(gl, BACK_VERT, BACK_FRAG);
  const skin = program(gl, SHELL_VERT, SHELL_FRAG);
  const hide = program(gl, SKIN_VERT, SKIN_FRAG);
  const hair = program(gl, HAIR_VERT, HAIR_FRAG);
  const found = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  const uniform = (p: WebGLProgram, name: string) => {
    let names = found.get(p);
    if (!names) found.set(p, (names = new Map()));
    if (!names.has(name)) names.set(name, gl.getUniformLocation(p, name));
    return names.get(name) ?? null;
  };

  const ground = rgb(options.ground);
  const raised = rgb(options.ground2);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const hues = options.tracers.flatMap((c) => rgb(c));
  // Untraced wire: the text colour, taken most of the way down to the ground, on the blue side.
  const dim = [0, 1, 2].map((i) => ground[i] + (text[i] - ground[i]) * [0.4, 0.5, 0.68][i]);
  const lift = [0, 1, 2].map((i) => (raised[i] - ground[i]) * 0.9);
  // The shell: the same, a little lighter.
  const shellColour = [0, 1, 2].map((i) => ground[i] + (text[i] - ground[i]) * [0.5, 0.64, 0.9][i]);

  // One quad, as a strip, for a segment (x: which end, y: which side) and for a cell body.
  const strip = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, strip);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const toy = view.toy
    ? makeToy(gl, view.toy, { ground: options.ground, text: options.text, accent: options.accent })
    : null;

  let brain: Brain | null = null;
  let animal: Animal | null = null;
  let hideArray: WebGLVertexArrayObject | null = null;
  let hideBuffer: WebGLBuffer | null = null;
  let hairArray: WebGLVertexArrayObject | null = null;
  let hairBuffer: WebGLBuffer | null = null;
  let toyHairs = 0;
  let lineArray: WebGLVertexArrayObject | null = null;
  let somaArray: WebGLVertexArrayObject | null = null;
  let backArray: WebGLVertexArrayObject | null = null;
  let segmentBuffer: WebGLBuffer | null = null;
  let somaBuffer: WebGLBuffer | null = null;
  let shellArray: WebGLVertexArrayObject | null = null;
  let shellBuffer: WebGLBuffer | null = null;
  let touchTexture: WebGLTexture | null = null;
  let touch = new Float32Array(0);
  let touchRows = 1;
  let touchDirty = false;

  /** Grows the brain and hands it to the GPU. Done once, when the size is first known. */
  const build = (density: number) => {
    brain = growBrain(20261130, density);

    segmentBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, segmentBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, brain.segments, gl.STATIC_DRAW);
    lineArray = gl.createVertexArray();
    gl.bindVertexArray(lineArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, strip);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, segmentBuffer);
    const stride = SEGMENT_FLOATS * 4;
    [
      [1, 3, 0],
      [2, 3, 12],
      [3, 2, 24],
      [4, 4, 32],
    ].forEach(([at, size, offset]) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(at, 1);
    });

    somaBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, somaBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, brain.somas, gl.STATIC_DRAW);
    somaArray = gl.createVertexArray();
    gl.bindVertexArray(somaArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, somaBuffer);
    const somaStride = SOMA_FLOATS * 4;
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, somaStride, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, somaStride, 12);
    gl.vertexAttribDivisor(2, 1);

    shellBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, shellBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, brain.shell, gl.STATIC_DRAW);
    shellArray = gl.createVertexArray();
    gl.bindVertexArray(shellArray);
    const shellStride = SHELL_FLOATS * 4;
    [
      [0, 3, 0],
      [1, 3, 12],
      [2, 2, 24],
    ].forEach(([at, size, offset]) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, shellStride, offset);
    });

    // The small soft figure draws itself; only its whiskers are the hero's soft lines.
    if (toy) {
      const whiskers = new Float32Array(toyWhiskers(brain.pivot));
      toyHairs = whiskers.length / HAIR_FLOATS;
      hairBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, hairBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, whiskers, gl.STATIC_DRAW);
      hairArray = gl.createVertexArray();
      gl.bindVertexArray(hairArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, strip);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, hairBuffer);
      [
        [1, 3, 0],
        [2, 3, 12],
        [3, 2, 24],
      ].forEach(([at, size, offset]) => {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, HAIR_FLOATS * 4, offset);
        gl.vertexAttribDivisor(at, 1);
      });
    }
    // The animal around it: its skin as a mesh, its whiskers as segments.
    if (!toy) {
      animal = growAnimal(20261201, view.form);
      hideBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, hideBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, animal.skin, gl.STATIC_DRAW);
      hideArray = gl.createVertexArray();
      gl.bindVertexArray(hideArray);
      [
        [0, 3, 0],
        [1, 3, 12],
        [2, 3, 24],
      ].forEach(([at, size, offset]) => {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, SKIN_FLOATS * 4, offset);
      });
      hairBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, hairBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, animal.hairs, gl.STATIC_DRAW);
      hairArray = gl.createVertexArray();
      gl.bindVertexArray(hairArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, strip);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, hairBuffer);
      [
        [1, 3, 0],
        [2, 3, 12],
        [3, 2, 24],
      ].forEach(([at, size, offset]) => {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, HAIR_FLOATS * 4, offset);
        gl.vertexAttribDivisor(at, 1);
      });
    }

    backArray = gl.createVertexArray();
    gl.bindVertexArray(backArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // When the pointer last traced each cell: long ago, to begin with.
    touchRows = Math.ceil(brain.cellCount / TOUCH_ROW);
    touch = new Float32Array(TOUCH_ROW * touchRows).fill(-1000);
    touchTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, touchTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, TOUCH_ROW, touchRows, 0, gl.RED, gl.FLOAT, touch);
  };

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  // Part-way into its play, so tracing is already under way when it is first seen.
  let time = 0;
  let pointer: { x: number; y: number } | null = null;
  /** The share of the cells drawn: all, unless frames come too slowly. */
  let share = 1;
  let lastDraw = 0;
  let slow = 0;
  let quick = 0;
  let held = false;
  /** The pointer's pull on the roll, on which way the nose points, on its tip toward the reader and on its slant, eased. */
  let lean = 0;
  let leanTo = 0;
  let look = 0;
  let lookTo = 0;
  let nod = 0;
  let nodTo = 0;
  let aim = 0;
  let aimTo = 0;

  /** How the animal lies, how far it rocks either side of that, and how far the pointer may roll and turn it. */
  const SIDE = view.side;
  const DIP = view.dip;
  const ROCK = view.rock;
  const LEAN = view.lean;
  const LOOK = view.look;

  /**
   * The animal's turn, as nine numbers, row by row: across the screen, up
   * it, and toward the reader. It is seen from above with its long axis
   * `nose` below the level, pointing left; `roll` turns it about that axis,
   * `dip` leans its nose toward the reader, and `look` swings its nose to
   * one side.
   */
  const lie = (nose: number, roll: number, dip: number, look: number) => {
    const spin = Math.PI / 2 + nose;
    const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
    const [cd, sd] = [Math.cos(-dip), Math.sin(-dip)];
    const [cs, ss] = [Math.cos(spin), Math.sin(spin)];
    const [cl, sl] = [Math.cos(look), Math.sin(look)];
    // Seen from above with the nose up the screen: across, up, toward the reader.
    const across = [-cr, sr, 0];
    const up = [sr * sd, cr * sd, cd];
    const near = [sr * cd, cr * cd, -sd];
    // Then spun in the plane of the screen until the nose points down and to the left.
    const m = [
      cs * across[0] - ss * up[0],
      cs * across[1] - ss * up[1],
      cs * across[2] - ss * up[2],
      ss * across[0] + cs * up[0],
      ss * across[1] + cs * up[1],
      ss * across[2] + cs * up[2],
      near[0],
      near[1],
      near[2],
    ];
    // The look is a turn about the animal's own upright, before all of that.
    for (let r = 0; r < 9; r += 3) {
      const [x, z] = [m[r], m[r + 2]];
      m[r] = x * cl - z * sl;
      m[r + 2] = x * sl + z * cl;
    }
    return m;
  };

  /** Where a point of the animal falls on the screen, from its middle, at one pixel to the unit. */
  const cast = (m: number[], p: readonly number[], pivot: readonly number[]) => {
    const [x, y, z] = [p[0] - pivot[0], p[1] - pivot[1], p[2] - pivot[2]];
    const near = 7.5 / (7.5 - (m[6] * x + m[7] * y + m[8] * z));
    return [(m[0] * x + m[1] * y + m[2] * z) * near, -(m[3] * x + m[4] * y + m[5] * z) * near];
  };

  let placed = { x: 0, y: 0, size: 1, nose: 0.8 };

  /**
   * Where the animal sits and how large: as large as the room beside the
   * text allows (on a phone, the top of the first screen) with the tip of
   * its nose and both ears in view however it rocks, at whichever slant of
   * its long axis makes it largest. Its shoulders run off the edge.
   *
   * Beside the text, the nose points into the gap to the right of the box,
   * which ends further left than the headline does; the ears and the rest
   * keep clear of the headline.
   */
  const fit = () => {
    if (!brain) return;
    const phone = width < 768;
    const tall = phone ? screen : height;
    const room = phone
      ? { nose: 12, l: 12, r: width - 10, t: 60, b: tall * 0.35 }
      : {
          nose: Math.min(584, width * 0.545) + Math.max(44, width * 0.04),
          l: Math.min(700, width * 0.545) + width * 0.03,
          r: width - 20,
          t: 70,
          b: tall * 0.79,
        };
    if (toy) {
      const seat = toy.place(room);
      placed = { x: seat.x, y: seat.y, size: seat.scale * SPAN, nose: 0 };
      return;
    }
    if (!animal) return;
    // A figure that is all in view keeps wholly clear of the headline.
    if (!view.gap) room.nose = room.l;
    const [tip, ...rest] = animal.reach;
    if (view.entire) rest.push(...animal.outline);
    else if (phone) rest.push(animal.nape);
    const slants = view.slants[phone ? 1 : 0];
    // Every way it may be turned: by its own motion and by the pointer.
    const swing = LOOK + view.sway;
    const dips = view.nod > 0 ? [DIP - view.nod, DIP + view.nod] : [DIP];
    const aims = view.aim > 0 ? [-view.aim, view.aim] : [0];
    const [seatX, seatY] = view.seat[phone ? 1 : 0];
    // Never so large that the brain's wires turn to rope.
    const most =
      (phone ? Math.min(width * 0.96, tall * 0.44) : Math.min(width * 0.53, tall * 0.88)) / SPAN;
    let best = { scale: 0, nose: slants[0], x: 0, y: 0 };
    for (const nose of slants) {
      // The furthest left the tip and the rest reach, and the furthest right, up and down anything does.
      let [tipX, restX, x1, y0, y1] = [Infinity, Infinity, -Infinity, Infinity, -Infinity];
      for (const roll of [SIDE - ROCK - LEAN, SIDE, SIDE + ROCK + LEAN]) {
        for (const look of [-swing, 0, swing]) {
          for (const dip of dips) {
            for (const slant of aims) {
              const m = lie(nose + slant, roll, dip, look);
              // Behind the neck, a body that does not turn with the head.
              const still = view.neck
                ? lie(nose + slant, roll, dip, Math.sign(look) * view.sway)
                : m;
              const [tx, ty] = cast(m, tip, brain.pivot);
              tipX = Math.min(tipX, tx);
              x1 = Math.max(x1, tx);
              y0 = Math.min(y0, ty);
              y1 = Math.max(y1, ty);
              for (const p of rest) {
                const [x, y] = cast(p[2] < -3 ? still : m, p, brain.pivot);
                restX = Math.min(restX, x);
                x1 = Math.max(x1, x);
                y0 = Math.min(y0, y);
                y1 = Math.max(y1, y);
              }
            }
          }
        }
      }
      const scale = Math.min(
        (room.r - room.nose) / (x1 - tipX),
        (room.r - room.l) / (x1 - restX),
        (room.b - room.t) / (y1 - y0),
        most
      );
      if (scale <= best.scale * 1.015) continue;
      const left = Math.max(room.nose - tipX * scale, room.l - restX * scale);
      const right = room.r - x1 * scale;
      const spare = room.b - room.t - (y1 - y0) * scale;
      best = {
        scale,
        nose,
        x: left + (right - left) * seatX,
        y: room.t - y0 * scale + spare * seatY,
      };
    }
    placed = { x: best.x, y: best.y, size: best.scale * SPAN, nose: best.nose };
  };

  /**
   * The animal's turn at this moment: it rocks about its own long axis, sways
   * its nose a little, and looks toward the pointer. `still` leaves the
   * pointer's swing of the nose out: the turn of a body whose head alone
   * follows the pointer.
   */
  const turn = (still = false) =>
    toy
      ? toy.turn()
      : lie(
          placed.nose + aim,
          SIDE + ROCK * Math.sin(time * 0.1 + 0.4) + lean,
          DIP + 0.05 * Math.sin(time * 0.077 + 1.2) + nod,
          (still ? 0 : look) + view.sway * Math.sin(time * 0.13 + 2.1)
        );

  /** Traces the cells whose bodies lie near the pointer, the nearest first. */
  const traceNear = (x: number, y: number) => {
    if (!brain) return;
    const at = placed;
    const m = turn();
    const scale = at.size / SPAN;
    const reach = Math.max(46, at.size * 0.11);
    const { somas, pivot } = brain;
    for (let i = 0; i < brain.cellCount; i++) {
      const o = i * SOMA_FLOATS;
      const px = somas[o] - pivot[0];
      const py = somas[o + 1] - pivot[1];
      const pz = somas[o + 2] - pivot[2];
      const vz = m[6] * px + m[7] * py + m[8] * pz;
      const near = 7.5 / (7.5 - vz);
      const sx = at.x + (m[0] * px + m[1] * py + m[2] * pz) * scale * near;
      const sy = at.y - (m[3] * px + m[4] * py + m[5] * pz) * scale * near;
      const d = Math.hypot(sx - x, sy - y);
      if (d > reach || time - touch[i] < 14) continue;
      touch[i] = time + (d / reach) * 0.5;
      touchDirty = true;
    }
  };

  const scene: Scene = {
    stillAt: view.stillAt,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      if (!brain) build(view.cells[w < 768 ? 1 : 0]);
      fit();
      if (options.touch && !pointer) scene.pointer?.(options.touch.x * w, options.touch.y * h);
    },
    step(dt) {
      time += dt;
      lean += (leanTo - lean) * Math.min(1, dt * 1.6);
      look += (lookTo - look) * Math.min(1, dt * 1.4);
      nod += (nodTo - nod) * Math.min(1, dt * 1.4);
      aim += (aimTo - aim) * Math.min(1, dt * 1.4);
      if (toy) {
        // The figure answers the pointer itself: where it is from the brain's middle, in units.
        const unit = placed.size / SPAN;
        toy.step(
          dt,
          pointer ? { x: (pointer.x - placed.x) / unit, y: (pointer.y - placed.y) / unit } : null
        );
      }
      if (pointer) traceNear(pointer.x, pointer.y);
    },
    pointer(x, y) {
      pointer = { x, y };
      const at = placed;
      leanTo = Math.max(-1, Math.min(1, (x - at.x) / (at.size * 0.6))) * LEAN;
      // The nose goes toward the pointer: by how far the pointer is along the
      // line the nose moves on, for each way the animal may turn it.
      if (brain && animal) {
        const pull = (ends: (way: number) => number[]) => {
          const [ax, ay] = cast(ends(-1), animal!.nose, brain!.pivot);
          const [bx, by] = cast(ends(1), animal!.nose, brain!.pivot);
          const span = Math.hypot(bx - ax, by - ay) || 1;
          const scale = at.size / SPAN;
          const across = ((x - at.x) * (bx - ax) + (y - at.y) * (by - ay)) / span / scale;
          return Math.max(-1, Math.min(1, across / 1.6));
        };
        lookTo = pull((way) => lie(at.nose, SIDE, DIP, way * LOOK)) * LOOK;
        if (view.nod > 0) {
          nodTo = pull((way) => lie(at.nose, SIDE, DIP + way * view.nod, 0)) * view.nod;
        }
        if (view.aim > 0) {
          aimTo = pull((way) => lie(at.nose + way * view.aim, SIDE, DIP, 0)) * view.aim;
        }
      }
    },
    pointerOut() {
      pointer = null;
      leanTo = 0;
      lookTo = 0;
      nodTo = 0;
      aimTo = 0;
    },
    draw() {
      if (!brain || held) return;
      // Several slow frames in a row: draw a thinner brain from here on.
      const clock = performance.now();
      if (!options.still && options.at == null && lastDraw > 0) {
        const took = clock - lastDraw;
        slow = took > 40 ? slow + 1 : Math.max(0, slow - 1);
        quick = took < 20 ? quick + 1 : 0;
        if (slow > 12 && share > 0.3) {
          share = Math.max(0.3, share * 0.7);
          slow = 0;
        } else if (slow > 24) {
          // Even the thinnest brain is too much for this machine: leave the last frame standing.
          held = true;
        } else if (quick > 240 && share < 1) {
          // And a fuller one again once it has kept up for a while.
          share = Math.min(1, share * 1.15);
          quick = 0;
        }
      }
      lastDraw = clock;
      const at = placed;
      const m = turn();
      // The play starts part-way in, with a good share of the cells already traced.
      const now = time + LEAD;
      const w = canvas.width;
      const h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);

      gl.useProgram(back);
      gl.bindVertexArray(backArray);
      gl.uniform2f(uniform(back, 'uCentre'), at.x * dpr, h - at.y * dpr);
      gl.uniform1f(uniform(back, 'uReach'), at.size * dpr * 0.9);
      gl.uniform3fv(uniform(back, 'uGround'), ground);
      gl.uniform3fv(uniform(back, 'uLift'), lift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, touchTexture);
      if (touchDirty) {
        // The texture holds times on the drawing clock, which runs ahead by the lead.
        const shifted = touch.map((t) => (t < -500 ? t : t + LEAD));
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TOUCH_ROW, touchRows, gl.RED, gl.FLOAT, shifted);
        touchDirty = false;
      }

      if (toy) {
        // The figure, over the ground: what is solid writes how deep it is,
        // so the brain behind its painted face is hidden by it.
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.ALWAYS);
        gl.depthMask(true);
        gl.clearDepth(1);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        toy.draw({ x: at.x * dpr, y: at.y * dpr, scale: (at.size / SPAN) * dpr }, w, h);
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(false);
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      const turnGl = [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
      const b = view.neck ? turn(true) : m;
      const bodyGl = [b[0], b[3], b[6], b[1], b[4], b[7], b[2], b[5], b[8]];
      const top = view.top;

      // The animal: its skin and whiskers, around and behind the brain.
      if (animal) {
        const seat = (p: WebGLProgram) => {
          gl.uniformMatrix3fv(uniform(p, 'uTurn'), false, turnGl);
          gl.uniform3fv(uniform(p, 'uPivot'), brain!.pivot);
          gl.uniform2f(uniform(p, 'uCentre'), at.x * dpr, at.y * dpr);
          gl.uniform1f(uniform(p, 'uScale'), (at.size / SPAN) * dpr);
          gl.uniform2f(uniform(p, 'uCanvas'), w, h);
          gl.uniform3fv(uniform(p, 'uShell'), shellColour);
          gl.uniformMatrix3fv(uniform(p, 'uBody'), false, bodyGl);
          gl.uniform1f(uniform(p, 'uNeck'), view.neck ? 1 : 0);
        };
        gl.useProgram(hide);
        seat(hide);
        gl.uniform1f(uniform(hide, 'uStrength'), 1);
        gl.uniform3fv(uniform(hide, 'uGlint'), text);
        gl.bindVertexArray(hideArray);
        gl.drawArrays(gl.TRIANGLES, 0, animal.skinCorners);
        gl.useProgram(hair);
        seat(hair);
        gl.uniform1f(uniform(hair, 'uThick'), dpr * 1.9);
        gl.bindVertexArray(hairArray);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, animal.hairCount);
      }

      if (toy && toyHairs > 0) {
        // The figure's whiskers: behind its snout, in front of the page.
        gl.useProgram(hair);
        gl.uniformMatrix3fv(uniform(hair, 'uTurn'), false, turnGl);
        gl.uniformMatrix3fv(uniform(hair, 'uBody'), false, turnGl);
        gl.uniform1f(uniform(hair, 'uNeck'), 0);
        gl.uniform3fv(uniform(hair, 'uPivot'), brain.pivot);
        gl.uniform2f(uniform(hair, 'uCentre'), at.x * dpr, at.y * dpr);
        gl.uniform1f(uniform(hair, 'uScale'), (at.size / SPAN) * dpr);
        gl.uniform2f(uniform(hair, 'uCanvas'), w, h);
        gl.uniform3fv(uniform(hair, 'uShell'), shellColour);
        gl.uniform1f(uniform(hair, 'uThick'), dpr * 1.5);
        gl.bindVertexArray(hairArray);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, toyHairs);
      }

      // The shell: the whole outline, before and behind everything traced.
      gl.useProgram(skin);
      gl.uniformMatrix3fv(uniform(skin, 'uTurn'), false, turnGl);
      gl.uniform3fv(uniform(skin, 'uPivot'), brain.pivot);
      gl.uniform2f(uniform(skin, 'uCentre'), at.x * dpr, at.y * dpr);
      gl.uniform1f(uniform(skin, 'uScale'), (at.size / SPAN) * dpr);
      gl.uniform2f(uniform(skin, 'uCanvas'), w, h);
      gl.uniform3fv(uniform(skin, 'uShell'), shellColour);
      gl.uniform3fv(uniform(skin, 'uTop'), top);
      gl.uniform1f(uniform(skin, 'uStrength'), 1);
      gl.bindVertexArray(shellArray);
      gl.drawArrays(gl.TRIANGLES, 0, brain.shellCorners);

      const shared = (p: WebGLProgram) => {
        gl.uniformMatrix3fv(uniform(p, 'uTurn'), false, turnGl);
        gl.uniform3fv(uniform(p, 'uPivot'), brain!.pivot);
        gl.uniform2f(uniform(p, 'uCentre'), at.x * dpr, at.y * dpr);
        gl.uniform1f(uniform(p, 'uScale'), (at.size / SPAN) * dpr);
        gl.uniform2f(uniform(p, 'uCanvas'), w, h);
        gl.uniform1f(uniform(p, 'uRatio'), dpr);
        // Wires thin with the brain, so a small one on a phone is not a tangle of rope.
        gl.uniform1f(
          uniform(p, 'uThick'),
          dpr * Math.min(1.15, Math.max(0.5, at.size / SPAN / 215))
        );
        gl.uniform1f(uniform(p, 'uTime'), now);
        gl.uniform3fv(uniform(p, 'uHue'), hues);
        gl.uniform3fv(uniform(p, 'uNew'), accent);
        gl.uniform3fv(uniform(p, 'uDim'), dim);
        gl.uniform1i(uniform(p, 'uTouch'), 0);
        gl.uniform1f(uniform(p, 'uLow'), toy ? 0.8 : 0.14);
        gl.uniform3fv(uniform(p, 'uTop'), top);
      };

      gl.useProgram(lines);
      shared(lines);
      gl.bindVertexArray(lineArray);
      // Fewer cells on a machine that cannot keep up; all of them otherwise.
      const cells = Math.max(1, Math.round(brain.cellCount * share));
      const wires = brain.segmentsThrough[cells - 1];
      // The untraced brain and the glow of the traced wires add up as light does.
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(uniform(lines, 'uPass'), 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, wires);
      // The traced wires keep their own colour, the nearer in front.
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      if (toy) {
        // The figure's own depths stay: its face still hides what is behind it.
        gl.depthMask(true);
      } else {
        gl.clearDepth(1);
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      gl.uniform1f(uniform(lines, 'uPass'), 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, wires);
      if (toy) gl.depthMask(false);
      else gl.disable(gl.DEPTH_TEST);

      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(bodies);
      shared(bodies);
      gl.bindVertexArray(somaArray);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cells);

      // The shell once more, fainter, over the traced wires: its rim is never buried.
      gl.useProgram(skin);
      gl.uniform1f(uniform(skin, 'uStrength'), 0.5);
      gl.bindVertexArray(shellArray);
      gl.drawArrays(gl.TRIANGLES, 0, brain.shellCorners);
      gl.bindVertexArray(null);
      if (toy) {
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(true);
      }
    },
    dispose() {
      toy?.dispose();
      gl.deleteBuffer(strip);
      gl.deleteBuffer(square);
      gl.deleteBuffer(segmentBuffer);
      gl.deleteBuffer(somaBuffer);
      gl.deleteBuffer(shellBuffer);
      gl.deleteBuffer(hideBuffer);
      gl.deleteBuffer(hairBuffer);
      gl.deleteVertexArray(hideArray);
      gl.deleteVertexArray(hairArray);
      gl.deleteProgram(hide);
      gl.deleteProgram(hair);
      gl.deleteTexture(touchTexture);
      gl.deleteVertexArray(lineArray);
      gl.deleteVertexArray(somaArray);
      gl.deleteVertexArray(shellArray);
      gl.deleteVertexArray(backArray);
      gl.deleteProgram(lines);
      gl.deleteProgram(bodies);
      gl.deleteProgram(back);
      gl.deleteProgram(skin);
    },
  };

  // Without a graphics card every frame is drawn by the processor, far too
  // slowly to animate: show the one telling frame instead.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  return play(canvas, scene, software ? { ...options, still: true } : options);
}
