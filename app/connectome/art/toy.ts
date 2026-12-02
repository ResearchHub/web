import type { V } from './brain';

/**
 * The shrew as a small soft figure, for the hero's "cute" views: a big
 * round head, big round ears pink inside, bead eyes with a light in them, a
 * pink nose on a short soft snout, small pink paws and a short curled tail.
 * Its body is matte and pale; its head is clear glass, like a snow globe,
 * with only the face painted on, so the wired brain inside it is seen whole.
 *
 * It is one shape described by distances (no mesh), drawn by walking a ray
 * from the eye through each pixel of the figure's own patch of the canvas.
 * What is solid writes how deep it is, so the brain's wires, drawn after
 * it, pass behind the painted face and in front of nothing else; the glass
 * writes nothing, so the wires show through it.
 *
 * The camera is the brain's own (`hero.ts`): it stands 7.5 units off and
 * turns about the brain's middle, which is why the head's turn is the
 * brain's turn. Space here is the figure's own: y up from the ground it
 * sits on, z the way its body faces. One unit is one unit of the brain.
 */

export type ToyId = 'sitting' | 'asleep' | 'peeking';

/**
 * The figure is made in units of its own, a little smaller than the
 * brain's, so that the brain fills its head: this many of the brain's units
 * to one of the figure's.
 */
const SIZE = 0.82;
/** Where the brain's middle lies in the head, from the head's middle. */
const BRAIN_IN_HEAD: V = [0, 0.5, -0.12];
/** How far off the camera stands, in the figure's units (7.5 of the brain's, as `hero.ts` has it). */
const CAMERA = 7.5 / SIZE;

type V4 = [number, number, number, number];

/** How the figure holds itself. Lengths are in the figure's own units. */
interface Pose {
  /** The haunch and the chest: middles and half-sizes. */
  b0c: V;
  b0r: V;
  b1c: V;
  b1r: V;
  /** The head's middle, and how it is turned at rest: about the upright, nose down, and rolled. */
  head: V;
  yaw: number;
  pitch: number;
  roll: number;
  /** An ear (the right one; the left mirrors it), in the head: its middle and which way it faces. */
  earC: V;
  earN: V;
  /** Paws, and the shoulders their arms come from. */
  pawL: V;
  pawR: V;
  armL: V;
  armR: V;
  /** A foot (mirrored), and its size. */
  foot: V4;
  /** The tail: the middle of the ring it lies on (x, z), the ring's size, and the arc of it that is tail. */
  tail: V;
  arc: [number, number];
  /** How softly the head joins the body. */
  neck: number;
}

/** Sitting up on its haunches, paws on its belly. */
const SITTING: Pose = {
  b0c: [0, 1.45, -0.35],
  b0r: [1.68, 1.5, 1.65],
  b1c: [0, 2.5, 0.15],
  b1r: [1.23, 1.25, 1.18],
  head: [0, 4.5, 0.62],
  yaw: -0.14,
  pitch: 0.04,
  roll: 0,
  earC: [1.42, 1.34, -0.3],
  earN: [0.42, 0.18, 0.89],
  pawL: [-0.34, 2.28, 1.42],
  pawR: [0.34, 2.28, 1.42],
  armL: [-1.16, 2.7, 0.42],
  armR: [1.16, 2.7, 0.42],
  foot: [0.92, 0.22, 0.72, 1],
  tail: [0, -0.25, 2.0],
  arc: [-1.9, 0.95],
  neck: 0.5,
};

/** Curled up asleep: a low round back, the head down between its paws, the tail drawn round. */
const ASLEEP: Pose = {
  b0c: [-2.3, 1.25, -1.3],
  b0r: [1.9, 1.35, 1.8],
  b1c: [-1.1, 1.0, -0.3],
  b1r: [1.5, 1.05, 1.35],
  head: [0.7, 1.42, 0.9],
  yaw: 0.1,
  pitch: 0.14,
  roll: 0.2,
  earC: [1.55, 1.0, -0.4],
  earN: [0.3, 0.62, 0.72],
  pawL: [-0.6, 0.2, 2.5],
  pawR: [1.9, 0.2, 2.35],
  armL: [-0.7, 0.5, 0.8],
  armR: [1.6, 0.5, 0.8],
  foot: [1.3, 0.3, -1.6, 0.6],
  tail: [-2.3, -1.3, 2.1],
  arc: [1.75, 2.85],
  neck: 0.6,
};

/** Behind a ledge: only its head and two paws show over it. */
const PEEKING: Pose = {
  b0c: [0, -3.2, -2.4],
  b0r: [1.6, 1.5, 1.6],
  b1c: [0, -2.2, -2.2],
  b1r: [1.2, 1.2, 1.15],
  head: [0, 1.22, -1.75],
  yaw: 0,
  pitch: 0.06,
  roll: 0,
  earC: [1.42, 1.34, -0.3],
  earN: [0.42, 0.18, 0.89],
  pawL: [-1.55, 0.2, -0.08],
  pawR: [1.55, 0.2, -0.08],
  armL: [-1.5, -0.45, -0.9],
  armR: [1.5, -0.45, -0.9],
  foot: [1, -3, -2, 0.5],
  tail: [0, -3, 1],
  arc: [0, 0.1],
  neck: 0.5,
};

/** One of the cute views: its pose, where it is seen from, and what it rests on. */
interface Kind {
  pose: Pose;
  /** The camera: how far round the figure it stands (0 in front), and how high above. */
  round: number;
  above: number;
  /** 0 a pool of light on the ground, 1 a ledge in front of it. */
  prop: number;
  /** How far the head may turn to the pointer: about the upright, and nose up or down. */
  turn: [number, number];
  asleep: boolean;
}

const KINDS: Record<ToyId, Kind> = {
  sitting: { pose: SITTING, round: -0.2, above: 0.36, prop: 0, turn: [0.5, 0.24], asleep: false },
  asleep: { pose: ASLEEP, round: 0.12, above: 0.36, prop: 0, turn: [0, 0], asleep: true },
  peeking: { pose: PEEKING, round: 0, above: 0.2, prop: 1, turn: [0.55, 0.22], asleep: false },
};

/** The ledge: half its width, its depth to either side of z = 0, and how far down it goes. Its top is the ground. */
const LEDGE: V = [3.1, 0.7, 0.42];

const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const v3 = (v: readonly number[]) => 'vec3(' + v.map(f).join(', ') + ')';

const VERT = `#version 300 es
layout(location=0) in vec2 aCorner;
void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uCentre;
uniform float uScale;
uniform vec2 uCanvas;
// The camera: its right, up and toward-the-eye as columns, and the point it turns about.
uniform mat3 uCam;
uniform vec3 uPivot;
uniform vec3 uLight;
uniform vec3 uGround;
uniform vec3 uCoat;
uniform vec3 uPink;
uniform vec3 uInk;
uniform vec3 uSky;
// The pose (see the poses in the script).
uniform vec3 uB0c;
uniform vec3 uB0r;
uniform vec3 uB1c;
uniform vec3 uB1r;
uniform vec3 uHeadC;
uniform mat3 uHeadR;
uniform vec3 uEarC;
uniform vec3 uEarN;
uniform vec3 uPawL;
uniform vec3 uPawR;
uniform vec3 uArmL;
uniform vec3 uArmR;
uniform vec4 uFoot;
uniform vec4 uTail;
uniform vec4 uTailArc;
uniform vec4 uTailEnds;
// How softly the head joins the body, whether the body shows (1) or is hidden
// behind the ledge (0), which prop it has, and how much the brain lights the glass.
uniform vec4 uFeat;
// How open each eye is: its left, its right.
uniform vec2 uEyes;
// A ball the whole figure keeps inside: its middle and its size.
uniform vec4 uBall;
out vec4 colour;

const float CAMERA = ${f(CAMERA)};
const vec3 HEAD = vec3(1.86, 1.68, 1.79);
const vec3 EYE = vec3(0.62, -0.02, 1.72);
const vec3 NOSE = vec3(0.0, -0.42, 2.36);
const float SIZE = ${f(SIZE)};
// The middle of the painted face, as a way out from the head's middle, and
// the cosines between which the paint gives way to glass.
const vec3 FACE = vec3(0.0, -0.41, 0.912);
const vec2 PAINT = vec2(0.6, 0.8);
const vec3 LEDGE = ${v3(LEDGE)};

float gMat;

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float sdArm(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - 0.2;
}

float sdEll(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}

float sdBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

// The figure. Sets gMat to what is nearest: 0 its coat (glass on the head
// away from the face), 1 the pink of nose, paws, feet and tail, 2 an eye,
// 3 an ear, 4 the ledge.
float map(vec3 p) {
  vec3 h = uHeadR * (p - uHeadC);
  float head = sdEll(h, HEAD);
  float body = uFeat.y > 0.5
    ? smin(sdEll(p - uB0c, uB0r), sdEll(p - uB1c, uB1r), 1.0)
    : 1e3;
  gMat = 0.0;
  float prop = 1e3;
  if (uFeat.z > 0.5) {
    prop = sdBox(p - vec3(0.0, -LEDGE.z, 0.0), vec3(LEDGE.x, LEDGE.z, LEDGE.y), 0.42);
  }
  // Far from it, the small parts cannot be nearer than this.
  float rough = min(min(body, head), prop);
  if (rough > 2.6) return rough - 1.9;
  // The snout: short and soft, running out to the nose.
  head = smin(head, length(h - vec3(0.0, -0.38, 1.22)) - 0.86, 0.62);
  head = smin(head, length(h - vec3(0.0, -0.45, 1.88)) - 0.48, 0.5);
  float d = smin(body, head, uFeat.x);
  d = smin(d, min(sdArm(p, uArmL, uPawL), sdArm(p, uArmR, uPawR)), 0.32);
  vec3 hs = vec3(abs(h.x), h.y, h.z);
  vec3 e = hs - uEarC;
  float ear = max(length(e) - 1.04, abs(dot(e, uEarN)) - 0.05) - 0.075;
  if (ear < d) gMat = 3.0;
  d = smin(d, ear, 0.24);
  float open = h.x < 0.0 ? uEyes.x : uEyes.y;
  if (open > 0.08) {
    float eye = length(hs - EYE) - 0.33 * open;
    if (eye < d) {
      d = eye;
      gMat = 2.0;
    }
  }
  float pink = length(h - NOSE) - 0.25;
  pink = min(pink, min(length(p - uPawL), length(p - uPawR)) - 0.3);
  if (uFeat.y > 0.5 && p.y < 1.2) {
    // Low down: its feet, and its tail, an arc of a ring that thins to the tip.
    vec3 ft = vec3(abs(p.x), p.y, p.z) - uFoot.xyz;
    pink = min(pink, sdEll(ft, vec3(0.4, 0.24, 0.62) * uFoot.w));
    vec2 q = p.xz - uTail.xy;
    vec2 dq = q / max(length(q), 1e-4);
    vec2 on = dot(dq, uTailArc.xy) >= uTailArc.z
      ? dq * uTail.z
      : (distance(q, uTailEnds.xy) < distance(q, uTailEnds.zw) ? uTailEnds.xy : uTailEnds.zw);
    float girth = mix(0.07, 0.15, smoothstep(0.0, 2.3, distance(on, uTailEnds.zw)));
    pink = min(pink, length(vec3(q.x - on.x, p.y - 0.2, q.y - on.y)) - girth);
  }
  if (pink < d) {
    d = pink;
    gMat = 1.0;
  }
  if (prop < d) {
    d = prop;
    gMat = 4.0;
  }
  return d;
}

vec3 normalAt(vec3 p) {
  const vec2 e = vec2(0.012, -0.012);
  return normalize(
    e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) +
    e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// The window the glass and the eyes mirror: tall, in two panes, up and to the left.
float window(vec3 r) {
  vec2 w = vec2(r.x + 0.5, r.y - 0.46);
  float pane = (1.0 - smoothstep(0.17, 0.22, abs(w.x))) * (1.0 - smoothstep(0.27, 0.33, abs(w.y)));
  pane *= smoothstep(0.012, 0.035, abs(w.x)) * smoothstep(0.0, 0.3, r.z);
  return pane;
}

void main() {
  vec2 q = vec2(gl_FragCoord.x - uCentre.x, gl_FragCoord.y - (uCanvas.y - uCentre.y)) / uScale;
  vec3 dv = normalize(vec3(q, -CAMERA));
  vec3 ro = uPivot + uCam * vec3(0.0, 0.0, CAMERA);
  vec3 rd = uCam * dv;
  float px = 1.0 / uScale;

  // The ground under it: a soft pool of light, darker where it sits.
  vec4 under = vec4(0.0);
  float tf = rd.y < -0.001 ? -ro.y / rd.y : -1.0;
  if (tf > 0.0 && uFeat.z < 0.5) {
    vec3 g = ro + rd * tf;
    vec2 c = g.xz - vec2(0.0, 0.2);
    float pool = exp(-dot(c, c) / 9.0);
    float sat = 0.0;
    sat = max(sat, 1.0 - smoothstep(0.5, 1.5, length((g.xz - uB0c.xz) / (uB0r.xz + 0.25))));
    sat = max(sat, 0.8 * (1.0 - smoothstep(0.5, 1.5, length((g.xz - uB1c.xz) / (uB1r.xz + 0.2)))));
    vec3 lit = uGround + uSky * 0.3 * pool;
    under = vec4(mix(lit, uGround * 0.55, 0.75 * sat), pool * 0.9 + 0.1 * sat);
  }

  // Only where the ray passes through the ball the figure keeps inside.
  vec3 oc = ro - uBall.xyz;
  float along = -dot(oc, rd);
  float reach = uBall.w * uBall.w - (dot(oc, oc) - along * along);
  float t = along - sqrt(max(reach, 0.0));
  float far = along + sqrt(max(reach, 0.0));
  float miss = 1e3;
  float mat = -1.0;
  if (reach > 0.0) {
    for (int i = 0; i < 56; i++) {
      vec3 p = ro + rd * t;
      float d = map(p);
      if (d < 0.0016 * t) {
        mat = gMat;
        break;
      }
      miss = min(miss, d / (px * t / CAMERA));
      t += d * 0.94;
      if (t > far) break;
    }
  }
  if (mat < 0.0) {
    // A near miss softens the outline.
    float edge = 1.0 - smoothstep(0.0, 1.5, miss);
    if (under.a + edge < 0.004) discard;
    colour = vec4(mix(under.rgb, uCoat * 0.5, edge * 0.5), max(under.a, edge * 0.6));
    gl_FragDepth = 1.0;
    return;
  }

  vec3 p = ro + rd * t;
  vec3 n = normalAt(p);
  vec3 l = uLight;
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  float sky = 0.5 + 0.5 * n.y;
  float ao = clamp(0.25 + 0.75 * map(p + n * 0.45) / 0.45, 0.0, 1.0);
  float sh = clamp(0.2 + 0.8 * map(p + l * 1.1) / (1.1 * max(dot(n, l), 0.25)), 0.0, 1.0);
  float key = smoothstep(-0.2, 0.9, dot(n, l)) * mix(0.35, 1.0, sh);
  vec3 half_ = normalize(l - rd);
  // What the surface mirrors, in the camera's own frame.
  vec3 rv = reflect(rd, n) * uCam;

  vec3 h = uHeadR * (p - uHeadC);
  vec3 hs = vec3(abs(h.x), h.y, h.z);
  vec3 alb = uCoat;
  // How much of the surface here is the head's glass: all of the head but
  // the painted face, fading out where the head joins the body.
  float glass = 0.0;
  if (mat < 0.5) {
    float onHead = 1.0 - smoothstep(0.0, 0.5, sdEll(h, HEAD));
    float joins = uFeat.y > 0.5
      ? smoothstep(0.1, 0.7, min(sdEll(p - uB0c, uB0r), sdEll(p - uB1c, uB1r)))
      : 1.0;
    glass = onHead * joins * (1.0 - smoothstep(PAINT.x, PAINT.y, dot(normalize(h), FACE)));
  } else if (mat < 1.5) {
    alb = uPink;
  } else if (mat > 2.5 && mat < 3.5) {
    // An ear: pink inside its front, the coat behind and round its rim.
    vec3 e = hs - uEarC;
    float front = dot(e, uEarN);
    float inner = smoothstep(-0.03, 0.06, front)
      * (1.0 - smoothstep(0.6, 0.84, length(e - uEarN * front)));
    alb = mix(uCoat, uPink, 0.9 * inner);
  } else if (mat > 3.5) {
    // The ledge: a pale soft bar, its top a shade lighter.
    alb = mix(uGround, uCoat, 0.36 + 0.3 * smoothstep(0.3, 0.95, n.y));
  }

  if (mat < 0.5) {
    // A little pink in its cheeks.
    vec3 ck = hs - vec3(0.98, -0.56, 1.3);
    alb = mix(alb, uPink, 0.42 * exp(-dot(ck, ck) / 0.11));
  }

  // Matte, lit from up and to the left, with the page's dark for shade and a cool light round its edge.
  vec3 light = uSky * (0.3 + 0.18 * sky) * mix(0.6, 1.0, ao) + vec3(1.0, 0.98, 0.95) * 0.72 * key;
  vec3 col = alb * light;
  // The brain's own light spills on what is near it: the ears, the top of the face.
  vec3 tb = uPivot - p;
  col += alb * mix(uSky, uPink, 0.4) * 0.5 * max(dot(n, normalize(tb)), 0.0) * exp(-dot(tb, tb) / 9.0);
  col += 0.1 * sh * pow(max(dot(n, half_), 0.0), 36.0);
  col += uSky * 0.2 * pow(1.0 - ndv, 3.0) * mix(0.4, 1.0, sky);

  if (mat > 1.5 && mat < 2.5) {
    // A bead of an eye, with the window in it.
    col = uInk * (0.5 + 0.5 * key);
    col += 1.2 * pow(max(dot(n, half_), 0.0), 60.0);
    col += 0.5 * window(rv);
    col += uSky * 0.25 * pow(1.0 - ndv, 3.0);
  } else if (mat < 0.5) {
    // A closed eye: a soft arc where the bead was.
    float open = h.x < 0.0 ? uEyes.x : uEyes.y;
    vec3 e0 = normalize(EYE);
    vec3 tu = normalize(cross(vec3(0.0, 1.0, 0.0), e0));
    vec3 tv = cross(e0, tu);
    vec3 dq = hs - EYE;
    float du = dot(dq, tu);
    float dw = dot(dq, tv);
    float w = 0.37;
    float curve = -0.17 * (1.0 - (du / w) * (du / w));
    float thick = max(0.06, 1.1 * px);
    float arc = (1.0 - smoothstep(thick * 0.6, thick * 1.5, abs(dw - curve)))
      * (1.0 - smoothstep(w - 0.05, w + 0.04, abs(du)))
      * (1.0 - smoothstep(0.35, 0.55, abs(dot(dq, e0))));
    col = mix(col, uInk, 0.85 * arc * (1.0 - smoothstep(0.0, 0.5, open)));
  }

  // The glass: a clear bubble softly lit from inside by the brain, palest
  // about the brain, with a bright thin line where it turns away at its
  // edge and one curved highlight up and to the left.
  if (glass > 0.0) {
    vec3 tint = mix(uSky, uPink, 0.32);
    vec3 toB = uPivot - ro;
    float off = length(toB - rd * dot(toB, rd));
    float halo = exp(-off * off / 2.8);
    vec3 clear = uGround + tint * (0.2 + 0.26 * halo + 0.1 * (1.0 - ndv));
    float rim = 0.16 * pow(1.0 - ndv, 2.2) + 1.2 * pow(1.0 - ndv, 8.0);
    vec3 nv = n * uCam;
    float streak = exp(-pow((length(nv.xy) - 0.66) / 0.045, 2.0))
      * smoothstep(0.72, 0.97, dot(normalize(nv.xy + 1e-4), vec2(-0.7, 0.714)));
    clear += uSky * rim + vec3(0.95 * streak + 0.35 * pow(max(dot(n, half_), 0.0), 160.0));
    col = mix(col, clear, glass);
  }

  // How deep it is, as the brain's wires count depth: the glass writes none.
  vec3 pv = (p - uPivot) * uCam;
  float depth = clamp(-pv.z * SIZE / 3.0, -1.0, 1.0) * 0.5 + 0.5;
  gl_FragDepth = glass > 0.5 ? 1.0 : depth;
  colour = vec4(col, 1.0);
}`;

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: V): V => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

function rgb(hex: string): V {
  const h = hex.trim().replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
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

/** Where the brain's middle sits on the canvas, and how many pixels a unit is there. */
export interface Seat {
  x: number;
  y: number;
  scale: number;
}

/** The room the figure may take, in CSS pixels of the canvas. */
export interface Room {
  l: number;
  r: number;
  t: number;
  b: number;
}

/**
 * Its whiskers: a few fine hairs from each side of the snout, as segments in
 * the brain's own space (both ends, and how bright each is), for the hero's
 * soft lines. `pivot` is the brain's middle in that space.
 */
export function toyWhiskers(pivot: V): number[] {
  const out: number[] = [];
  const toBrain = (p: V): V => [
    (p[0] - BRAIN_IN_HEAD[0]) * SIZE + pivot[0],
    (p[1] - BRAIN_IN_HEAD[1]) * SIZE + pivot[1],
    (p[2] - BRAIN_IN_HEAD[2]) * SIZE + pivot[2],
  ];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const from: V = [side * 0.46, -0.5 + 0.07 * k, 1.95 - 0.1 * k];
      const lift = -0.22 + 0.24 * k;
      const way = norm([side * 1, lift, 0.12 - 0.2 * k]);
      const long = 1.5 - 0.16 * Math.abs(k - 1);
      const steps = 10;
      let last = toBrain(from);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        // Out, drooping a little toward its tip.
        const at = toBrain([
          from[0] + way[0] * long * t,
          from[1] + way[1] * long * t - 0.16 * long * t * t,
          from[2] + way[2] * long * t - 0.1 * long * t * t,
        ]);
        const fade = (s: number) => 0.75 * Math.pow(1 - s, 0.7);
        out.push(...last, ...at, fade((i - 1) / steps), fade(t));
        last = at;
      }
    }
  }
  return out;
}

export interface Toy {
  /** As large as fits the room, however it turns its head. */
  place(room: Room): Seat;
  /** Moves it on: `pointer` is where the pointer is from the brain's middle, in units, or null. */
  step(dt: number, pointer: { x: number; y: number } | null): void;
  /** The brain's turn, row by row: across the screen, up it, and toward the reader. */
  turn(): number[];
  /** Draws it. `seat` is in the canvas's own pixels. */
  draw(seat: Seat, width: number, height: number): void;
  dispose(): void;
}

export function makeToy(
  gl: WebGL2RenderingContext,
  id: ToyId,
  colours: { ground: string; text: string; accent: string }
): Toy {
  const kind = KINDS[id];
  const pose = kind.pose;
  const prog = program(gl, VERT, FRAG);
  const found = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (!found.has(name)) found.set(name, gl.getUniformLocation(prog, name));
    return found.get(name) ?? null;
  };
  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const ground = rgb(colours.ground);
  const text = rgb(colours.text);
  const accent = rgb(colours.accent);
  const mix = (a: V, b: V, t: number): V => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  // A pale periwinkle coat, the page's accent let down to a soft pink, the
  // page's dark for the eyes, and a cool light for the sky and the glass.
  const coat = mix(text, [0.8, 0.82, 1], 0.3);
  const pink = mix(accent, [1, 0.86, 0.9], 0.66);
  const ink = mix(ground, [0, 0, 0], 0.2);
  const sky: V = [0.62, 0.74, 1];

  // The camera: across, up and toward the reader, in the figure's space.
  const near: V = [
    Math.sin(kind.round) * Math.cos(kind.above),
    Math.sin(kind.above),
    Math.cos(kind.round) * Math.cos(kind.above),
  ];
  const across: V = [Math.cos(kind.round), 0, -Math.sin(kind.round)];
  const up: V = [
    near[1] * across[2] - near[2] * across[1],
    near[2] * across[0] - near[0] * across[2],
    near[0] * across[1] - near[1] * across[0],
  ];
  // The light: up and to the reader's left, a little toward them.
  const light = norm([
    -0.55 * across[0] + 0.7 * up[0] + 0.5 * near[0],
    -0.55 * across[1] + 0.7 * up[1] + 0.5 * near[1],
    -0.55 * across[2] + 0.7 * up[2] + 0.5 * near[2],
  ]);

  let time = 0;
  /** The head's turn to the pointer, eased, and how awake the pointer has made it. */
  let yaw = 0;
  let pitch = 0;
  let yawTo = 0;
  let pitchTo = 0;
  let stir = 0;
  let stirTo = 0;
  /** The head's axes in the figure's space: its right, its up and its nose. */
  let head: [V, V, V] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  let breath = 0;
  let earTurn = 0;
  /** The ball the figure keeps inside, and the patch of the canvas it is drawn in (left, right, top, bottom, in units from the brain's middle). */
  let ballAt: V4 = [0, 0, 0, 20];
  let patch: V4 = [-20, 20, -20, 20];

  /** The head's axes when it is turned by `y` about the upright, `p` nose down, and rolled by `r`. */
  const axes = (y: number, p: number, r: number): [V, V, V] => {
    const [cr, sr] = [Math.cos(r), Math.sin(r)];
    const [cp, sp] = [Math.cos(p), Math.sin(p)];
    const [cy, sy] = [Math.cos(y), Math.sin(y)];
    const turn = (v: V): V => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
    return [turn([cr, sr, 0]), turn([-sr * cp, cr * cp, sp]), turn([sr * sp, -cr * sp, cp])];
  };

  /** A point of the head, in the figure's space. */
  const fromHead = (a: [V, V, V], p: V): V => [
    pose.head[0] + a[0][0] * p[0] + a[1][0] * p[1] + a[2][0] * p[2],
    pose.head[1] + a[0][1] * p[0] + a[1][1] * p[1] + a[2][1] * p[2],
    pose.head[2] + a[0][2] * p[0] + a[1][2] * p[1] + a[2][2] * p[2],
  ];

  const settle = () => {
    // Now and then it sniffs: its nose bobs.
    const sniffing = kind.asleep ? 0 : smooth((Math.sin(time * 0.9 + 1) - 0.45) / 0.4);
    const sniff = 0.035 * Math.sin(time * 15) * sniffing;
    const tilt = kind.asleep ? 0 : 0.1 * Math.sin(yaw * 1.3) + 0.03 * Math.sin(time * 0.5);
    head = axes(pose.yaw + yaw, pose.pitch + pitch + sniff - 0.05 * stir, pose.roll + tilt);
    // It breathes: quick and slight awake, slow and deep asleep.
    breath = kind.asleep ? 0.05 * Math.sin(time * 1.6) : 0.012 * Math.sin(time * 7.2);
    // Its ears turn idly; asleep, one flick as the pointer comes near.
    earTurn = kind.asleep
      ? 0.7 * Math.max(0, stirTo - stir) * Math.sin(time * 16)
      : 0.12 * Math.sin(time * 1.3 + 2);
  };
  settle();

  /** Where a point of the figure falls from the brain's middle, in units at the pivot's depth. */
  const pivotOf = (a: [V, V, V]) => fromHead(a, BRAIN_IN_HEAD);
  const cast = (p: V, pivot: V): [number, number] => {
    const d = sub(p, pivot);
    const z = near[0] * d[0] + near[1] * d[1] + near[2] * d[2];
    const k = CAMERA / (CAMERA - z);
    return [
      (across[0] * d[0] + across[1] * d[1] + across[2] * d[2]) * k,
      -(up[0] * d[0] + up[1] * d[1] + up[2] * d[2]) * k,
    ];
  };

  return {
    place(room) {
      // Everything that must be in view: the body's and the head's extremes,
      // the ears, the nose, the paws, and the ledge's ends, for each way the head may turn.
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      const low: V = [Infinity, Infinity, Infinity];
      const high: V = [-Infinity, -Infinity, -Infinity];
      const take = (p: V, pivot: V) => {
        const [x, y] = cast(p, pivot);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        for (let k = 0; k < 3; k++) {
          low[k] = Math.min(low[k], p[k]);
          high[k] = Math.max(high[k], p[k]);
        }
      };
      const ball = (c: V, r: V, pivot: V) => {
        for (const s of [-1, 1]) {
          take([c[0] + s * r[0], c[1], c[2]], pivot);
          take([c[0], c[1] + s * r[1], c[2]], pivot);
          take([c[0], c[1], c[2] + s * r[2]], pivot);
        }
      };
      const turns: [number, number][] =
        kind.turn[0] > 0
          ? [
              [0, 0],
              [-kind.turn[0], 0],
              [kind.turn[0], 0],
              [0, -kind.turn[1]],
              [0, kind.turn[1]],
            ]
          : [[0, 0]];
      for (const [y, p] of turns) {
        const a = axes(pose.yaw + y, pose.pitch + p, pose.roll);
        const pivot = pivotOf(a);
        for (const side of [-1, 1]) {
          // The ear's rim: a ring about its middle, across the way it faces.
          const n = norm(pose.earN);
          const u = norm([n[2], 0, -n[0]]);
          const w: V = [
            n[1] * u[2] - n[2] * u[1],
            n[2] * u[0] - n[0] * u[2],
            n[0] * u[1] - n[1] * u[0],
          ];
          for (let k = 0; k < 10; k++) {
            const at = (k / 10) * Math.PI * 2;
            const [c, s] = [1.2 * Math.cos(at), 1.2 * Math.sin(at)];
            take(
              fromHead(a, [
                side * (pose.earC[0] + c * u[0] + s * w[0]),
                pose.earC[1] + c * u[1] + s * w[1],
                pose.earC[2] + c * u[2] + s * w[2],
              ]),
              pivot
            );
          }
          take(fromHead(a, [side * 1.9, 0, 0]), pivot);
        }
        take(fromHead(a, [0, 1.72, 0]), pivot);
        take(fromHead(a, [0, -1.72, 0]), pivot);
        take(fromHead(a, [0, -0.4, 3.02]), pivot);
        if (kind.prop === 0) {
          ball(pose.b0c, pose.b0r, pivot);
          ball(pose.b1c, pose.b1r, pivot);
          for (const side of [-1, 1]) {
            take([side * (pose.foot[0] + 0.4), 0, pose.foot[2] + 0.62 * pose.foot[3]], pivot);
          }
          for (let at = pose.arc[0]; at <= pose.arc[1]; at += 0.3) {
            take(
              [
                pose.tail[0] + pose.tail[2] * Math.cos(at),
                0,
                pose.tail[1] + pose.tail[2] * Math.sin(at),
              ],
              pivot
            );
          }
          take([pose.pawL[0] - 0.3, 0, pose.pawL[2] + 0.3], pivot);
          take([pose.pawR[0] + 0.3, 0, pose.pawR[2] + 0.3], pivot);
        } else {
          for (const side of [-1, 1]) {
            take([side * LEDGE[0], 0, LEDGE[1]], pivot);
            take([side * LEDGE[0], -2 * LEDGE[2], LEDGE[1]], pivot);
            take([side * LEDGE[0], 0, -LEDGE[1]], pivot);
          }
        }
      }
      // The ball it keeps inside, and the patch of the canvas that is drawn:
      // the figure and, where it has one, its pool of light.
      const mid: V = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2];
      ballAt = [...mid, Math.hypot(high[0] - mid[0], high[1] - mid[1], high[2] - mid[2]) + 0.3];
      patch = [x0 - 0.4, x1 + 0.4, y0 - 0.4, y1 + 0.4];
      if (kind.prop === 0) {
        const pivot = pivotOf(axes(pose.yaw, pose.pitch, pose.roll));
        for (let at = 0; at < 6.3; at += 0.4) {
          const [x, y] = cast([6 * Math.cos(at), 0, 0.2 + 6 * Math.sin(at)], pivot);
          patch = [
            Math.min(patch[0], x),
            Math.max(patch[1], x),
            Math.min(patch[2], y),
            Math.max(patch[3], y),
          ];
        }
      }
      // Pixels to one of the figure's units; the seat is counted in the brain's.
      const scale = Math.min((room.r - room.l) / (x1 - x0), (room.b - room.t) / (y1 - y0));
      return {
        x: (room.l + room.r) / 2 - ((x0 + x1) / 2) * scale,
        y: (room.t + room.b) / 2 - ((y0 + y1) / 2) * scale,
        scale: scale / SIZE,
      };
    },
    step(dt, pointer) {
      time += dt;
      if (pointer) {
        yawTo = clamp(pointer.x / 5, -1, 1) * kind.turn[0];
        pitchTo = clamp(pointer.y / 5, -1, 1) * kind.turn[1];
        // Asleep, a pointer close by half wakes it.
        stirTo = kind.asleep && Math.hypot(pointer.x, pointer.y) < 4.5 ? 1 : 0;
      } else {
        // Left alone it looks about itself, slowly.
        yawTo = kind.turn[0] * 0.35 * Math.sin(time * 0.31);
        pitchTo = kind.turn[1] * 0.3 * Math.sin(time * 0.23 + 1);
        stirTo = 0;
      }
      yaw += (yawTo - yaw) * Math.min(1, dt * 3);
      pitch += (pitchTo - pitch) * Math.min(1, dt * 3);
      stir += (stirTo - stir) * Math.min(1, dt * (stirTo > stir ? 5 : 1.2));
      settle();
    },
    turn() {
      // The camera's rows, each taken through the head's axes.
      const row = (c: V) =>
        [0, 1, 2].map((k) => c[0] * head[k][0] + c[1] * head[k][1] + c[2] * head[k][2]);
      return [...row(across), ...row(up), ...row(near)];
    },
    draw(seat, width, height) {
      gl.useProgram(prog);
      gl.bindVertexArray(array);
      gl.uniform2f(uniform('uCentre'), seat.x, seat.y);
      gl.uniform1f(uniform('uScale'), seat.scale * SIZE);
      gl.uniform4fv(uniform('uBall'), ballAt);
      // Only its own patch of the canvas is worked out.
      const unit = seat.scale * SIZE;
      const left = Math.max(0, Math.floor(seat.x + patch[0] * unit));
      const right = Math.min(width, Math.ceil(seat.x + patch[1] * unit));
      const top = Math.max(0, Math.floor(seat.y + patch[2] * unit));
      const bottom = Math.min(height, Math.ceil(seat.y + patch[3] * unit));
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(left, height - bottom, Math.max(0, right - left), Math.max(0, bottom - top));
      gl.uniform2f(uniform('uCanvas'), width, height);
      gl.uniformMatrix3fv(uniform('uCam'), false, [...across, ...up, ...near]);
      gl.uniform3fv(uniform('uPivot'), pivotOf(head));
      gl.uniform3fv(uniform('uLight'), light);
      gl.uniform3fv(uniform('uGround'), ground);
      gl.uniform3fv(uniform('uCoat'), coat);
      gl.uniform3fv(uniform('uPink'), pink);
      gl.uniform3fv(uniform('uInk'), ink);
      gl.uniform3fv(uniform('uSky'), sky);

      const grow = (r: V, k: number): V => [
        r[0] * (1 + 0.6 * k),
        r[1] * (1 + k),
        r[2] * (1 + 0.8 * k),
      ];
      gl.uniform3fv(uniform('uB0c'), pose.b0c);
      gl.uniform3fv(uniform('uB0r'), grow(pose.b0r, breath));
      gl.uniform3fv(uniform('uB1c'), pose.b1c);
      gl.uniform3fv(uniform('uB1r'), grow(pose.b1r, breath * 0.8));
      gl.uniform3fv(uniform('uHeadC'), pose.head);
      // From the figure's space to the head's: the head's axes as rows.
      gl.uniformMatrix3fv(uniform('uHeadR'), false, [
        head[0][0],
        head[1][0],
        head[2][0],
        head[0][1],
        head[1][1],
        head[2][1],
        head[0][2],
        head[1][2],
        head[2][2],
      ]);
      gl.uniform3fv(uniform('uEarC'), pose.earC);
      gl.uniform3fv(uniform('uEarN'), norm([pose.earN[0] + earTurn, pose.earN[1], pose.earN[2]]));
      const lift = kind.asleep ? 0 : breath * 2;
      gl.uniform3fv(uniform('uPawL'), [pose.pawL[0], pose.pawL[1] + lift, pose.pawL[2]]);
      gl.uniform3fv(uniform('uPawR'), [pose.pawR[0], pose.pawR[1] + lift, pose.pawR[2]]);
      gl.uniform3fv(uniform('uArmL'), pose.armL);
      gl.uniform3fv(uniform('uArmR'), pose.armR);
      gl.uniform4fv(uniform('uFoot'), pose.foot);
      const [from, to] = [
        pose.arc[0],
        pose.arc[1] + (kind.asleep ? 0 : 0.08 * Math.sin(time * 0.8)),
      ];
      const mid = (from + to) / 2;
      gl.uniform4f(uniform('uTail'), pose.tail[0], pose.tail[1], pose.tail[2], 0);
      gl.uniform4f(uniform('uTailArc'), Math.cos(mid), Math.sin(mid), Math.cos((to - from) / 2), 0);
      gl.uniform4f(
        uniform('uTailEnds'),
        pose.tail[2] * Math.cos(from),
        pose.tail[2] * Math.sin(from),
        pose.tail[2] * Math.cos(to),
        pose.tail[2] * Math.sin(to)
      );
      gl.uniform4f(uniform('uFeat'), pose.neck, kind.prop === 1 ? 0 : 1, kind.prop, 1);
      // Its eyes: open, with a blink now and then; asleep, shut, one half
      // opening when the pointer comes near.
      const blink = (time + 1.7) % 4.3 < 0.13 ? 0 : 1;
      if (kind.asleep) gl.uniform2f(uniform('uEyes'), 0.86 * smooth((stir - 0.25) / 0.6), 0);
      else gl.uniform2f(uniform('uEyes'), blink, blink);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.deleteBuffer(square);
      gl.deleteVertexArray(array);
      gl.deleteProgram(prog);
    },
  };
}
