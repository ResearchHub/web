import type { V } from './brain';

/**
 * The shrew as a small soft figure, for the hero's `map` view: whole and
 * closed, pale and matte, with a big round head, big round ears pink
 * inside, two bead eyes with a light in them, a pink nose on a short soft
 * snout, pink cheeks and paws, and a short curled tail. It sits at the foot
 * of the figure's space and looks up at the map of its own brain, which
 * floats beside it as wires of light (drawn by `hero.ts`); a faint cone of
 * light runs from the top of its head to the map, and the map's glow falls
 * on it.
 *
 * It is one shape described by distances (no mesh), drawn by walking a ray
 * from the eye through each pixel of its own patch of the canvas.
 *
 * The camera is the brain's own (`hero.ts`): it stands 7.5 of the brain's
 * units off and turns about the map's middle. Space here is the figure's
 * own: y up from the ground it sits on, z the way its body faces, in units
 * of its own (`SIZE` of the brain's to one).
 */

/** How many of the brain's units make one of the figure's: the map is drawn far larger than life beside it. */
const SIZE = 0.3;
/** How far off the camera stands, in the figure's units. */
const CAMERA = 7.5 / SIZE;
/** The camera: how far round the figure it stands (0 in front), and how high above. */
const ROUND = 0.3;
const ABOVE = 0.3;
/** How far the map floats toward the reader from the figure's head, in the figure's units. */
const MAP_NEAR = 2;
/** How far the head may turn from the body: about the upright, and nose up or down. */
const TURN: [number, number] = [0.62, 0.5];
/**
 * Where the figure's head may sit from the map's middle, across and down
 * the screen, in the brain's units: beside the map on a wide space, below
 * and beside it on a tall one. The one that lets both be largest is taken.
 */
const SEATS: [number, number][] = [
  [2.9, 0.55],
  [2.6, 1.2],
  [2.2, 1.8],
  [1.9, 2.15],
];
/** The map's reach from its middle, in the brain's units: left, right, and up or down. */
const MAP_REACH = [1.7, 1.9, 1.25];

/** How the figure sits: up on its haunches, paws on its belly. Lengths are in its own units. */
const POSE = {
  /** The haunch and the chest: middles and half-sizes. */
  b0c: [0, 1.45, -0.35] as V,
  b0r: [1.68, 1.5, 1.65] as V,
  b1c: [0, 2.5, 0.15] as V,
  b1r: [1.23, 1.25, 1.18] as V,
  /** The head's middle. */
  head: [0, 4.5, 0.62] as V,
  /** An ear (the right one; the left mirrors it), in the head: its middle and which way it faces. */
  earC: [1.42, 1.34, -0.3] as V,
  earN: [0.42, 0.18, 0.89] as V,
  /** Paws, and the shoulders their arms come from. */
  pawL: [-0.34, 2.28, 1.42] as V,
  pawR: [0.34, 2.28, 1.42] as V,
  armL: [-1.16, 2.7, 0.42] as V,
  armR: [1.16, 2.7, 0.42] as V,
  /** A foot (mirrored), and its size. */
  foot: [0.92, 0.22, 0.72, 1],
  /** The tail: the middle of the ring it lies on (x, z), the ring's size, and the arc of it that is tail. */
  tail: [0, -0.25, 2.0] as V,
  arc: [-1.9, 0.95],
};

const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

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
// The camera: its right, up and toward-the-eye as columns, and the point it
// turns about, which is the map's middle.
uniform mat3 uCam;
uniform vec3 uPivot;
uniform vec3 uLight;
uniform vec3 uGround;
uniform vec3 uCoat;
uniform vec3 uPink;
uniform vec3 uInk;
uniform vec3 uSky;
// How brightly the map shines on it.
uniform float uGlow;
// The pose (see the script).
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
// How open its eyes are.
uniform float uEyes;
// A ball the whole figure keeps inside: its middle and its size.
uniform vec4 uBall;
out vec4 colour;

const float CAMERA = ${f(CAMERA)};
const vec3 HEAD = vec3(1.86, 1.68, 1.79);
const vec3 EYE = vec3(0.62, -0.02, 1.72);
const vec3 NOSE = vec3(0.0, -0.42, 2.36);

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

// The figure. Sets gMat to what is nearest: 0 its coat, 1 the pink of nose,
// paws, feet and tail, 2 an eye, 3 an ear.
float map(vec3 p) {
  vec3 h = uHeadR * (p - uHeadC);
  float head = sdEll(h, HEAD);
  float body = smin(sdEll(p - uB0c, uB0r), sdEll(p - uB1c, uB1r), 1.0);
  gMat = 0.0;
  // Far from it, the small parts cannot be nearer than this.
  float rough = min(body, head);
  if (rough > 2.6) return rough - 1.9;
  // The snout: short and soft, running out to the nose.
  head = smin(head, length(h - vec3(0.0, -0.38, 1.22)) - 0.86, 0.62);
  head = smin(head, length(h - vec3(0.0, -0.45, 1.88)) - 0.48, 0.5);
  float d = smin(body, head, 0.5);
  d = smin(d, min(sdArm(p, uArmL, uPawL), sdArm(p, uArmR, uPawR)), 0.32);
  vec3 hs = vec3(abs(h.x), h.y, h.z);
  vec3 e = hs - uEarC;
  float ear = max(length(e) - 1.04, abs(dot(e, uEarN)) - 0.05) - 0.075;
  if (ear < d) gMat = 3.0;
  d = smin(d, ear, 0.24);
  if (uEyes > 0.08) {
    float eye = length(hs - EYE) - 0.33 * uEyes;
    if (eye < d) {
      d = eye;
      gMat = 2.0;
    }
  }
  float pink = length(h - NOSE) - 0.25;
  pink = min(pink, min(length(p - uPawL), length(p - uPawR)) - 0.3);
  if (p.y < 1.2) {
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
  return d;
}

vec3 normalAt(vec3 p) {
  const vec2 e = vec2(0.012, -0.012);
  return normalize(
    e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) +
    e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// The window its eyes mirror: tall, in two panes, up and to the left.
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
  // The map's own colour of light.
  vec3 tint = mix(uSky, uPink, 0.28);

  // The ground under it: a soft pool of light, darker where it sits.
  vec4 under = vec4(0.0);
  float tf = rd.y < -0.001 ? -ro.y / rd.y : -1.0;
  if (tf > 0.0) {
    vec3 g = ro + rd * tf;
    vec2 c = g.xz - vec2(0.0, 0.2);
    float pool = exp(-dot(c, c) / 9.0);
    float sat = 1.0 - smoothstep(0.5, 1.5, length((g.xz - uB0c.xz) / (uB0r.xz + 0.25)));
    sat = max(sat, 0.8 * (1.0 - smoothstep(0.5, 1.5, length((g.xz - uB1c.xz) / (uB1r.xz + 0.2)))));
    vec3 lit = uGround + (uSky * 0.26 + tint * 0.1 * uGlow) * pool;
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
  if (mat < 0.5) {
    // A little pink in its cheeks.
    vec3 ck = hs - vec3(0.98, -0.56, 1.3);
    alb = mix(alb, uPink, 0.42 * exp(-dot(ck, ck) / 0.11));
  } else if (mat < 1.5) {
    alb = uPink;
  } else if (mat > 2.5) {
    // An ear: pink inside its front, the coat behind and round its rim.
    vec3 e = hs - uEarC;
    float front = dot(e, uEarN);
    float inner = smoothstep(-0.03, 0.06, front)
      * (1.0 - smoothstep(0.6, 0.84, length(e - uEarN * front)));
    alb = mix(uCoat, uPink, 0.9 * inner);
  }

  // Matte, lit from up and to the right, with a cool light round its edge,
  // and the map's glow on the side that faces the map.
  vec3 light = uSky * (0.3 + 0.18 * sky) * mix(0.6, 1.0, ao) + vec3(1.0, 0.98, 0.95) * 0.7 * key;
  vec3 col = alb * light;
  col += mix(alb, uCoat, 0.5) * tint * 0.3 * uGlow * smoothstep(-0.1, 0.9, dot(n, normalize(uPivot - p)));
  col += 0.1 * sh * pow(max(dot(n, half_), 0.0), 36.0);
  col += uSky * 0.2 * pow(1.0 - ndv, 3.0) * mix(0.4, 1.0, sky);

  if (mat > 1.5 && mat < 2.5) {
    // A bead of an eye, with the window in it and the map in it.
    col = uInk * (0.5 + 0.5 * key);
    col += 1.2 * pow(max(dot(n, half_), 0.0), 60.0);
    col += 0.5 * window(rv);
    col += tint * 0.5 * uGlow * pow(max(dot(n, normalize(normalize(uPivot - p) - rd)), 0.0), 26.0);
    col += uSky * 0.25 * pow(1.0 - ndv, 3.0);
  } else if (mat < 0.5) {
    // A closed eye, in a blink: a soft arc where the bead was.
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
    col = mix(col, uInk, 0.85 * arc * (1.0 - smoothstep(0.0, 0.5, uEyes)));
  }
  colour = vec4(col, 1.0);
}`;

/** The cone of light from the top of its head to the map: across it (-1 to 1) and along it (0 at the head). */
const BEAM_VERT = `#version 300 es
layout(location=0) in vec2 aAt;
layout(location=1) in vec2 aWhere;
uniform vec2 uCanvas;
out vec2 vWhere;
void main() {
  gl_Position = vec4(aAt.x / uCanvas.x * 2.0 - 1.0, 1.0 - aAt.y / uCanvas.y * 2.0, 0.0, 1.0);
  vWhere = aWhere;
}`;

const BEAM_FRAG = `#version 300 es
precision highp float;
in vec2 vWhere;
uniform vec3 uTint;
uniform float uStrength;
out vec4 colour;
void main() {
  // Soft at its sides, faint at the head and fainter still where it meets the map.
  float across = pow(max(0.0, 1.0 - vWhere.x * vWhere.x), 1.5);
  float along = smoothstep(0.0, 0.12, vWhere.y) * mix(1.0, 0.25, vWhere.y);
  colour = vec4(uTint, across * along * uStrength);
}`;

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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

/**
 * Its whiskers: a few fine hairs from each side of the snout, as segments
 * (both ends, and how bright each is) for the hero's soft lines. They are in
 * the head's own space, in the brain's units, so the hero can turn them
 * with the head (`whiskerTurn`, `whiskerPivot`).
 */
export function toyWhiskers(): number[] {
  const out: number[] = [];
  const scaled = (p: V): V => [p[0] * SIZE, p[1] * SIZE, p[2] * SIZE];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const from: V = [side * 0.46, -0.5 + 0.07 * k, 1.95 - 0.1 * k];
      const way = norm([side * 1, -0.22 + 0.24 * k, 0.12 - 0.2 * k]);
      const long = 1.5 - 0.16 * Math.abs(k - 1);
      const steps = 10;
      let last = scaled(from);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        // Out, drooping a little toward its tip.
        const at = scaled([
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

/** Where the map's middle sits on the canvas, and how many pixels one of the brain's units is there. */
export interface Seat {
  x: number;
  y: number;
  scale: number;
}

/** The room the figure and the map may take, in CSS pixels of the canvas. */
export interface Room {
  l: number;
  r: number;
  t: number;
  b: number;
}

export interface Toy {
  /** Seats the map and the figure, both as large as the room allows. */
  place(room: Room): Seat;
  /**
   * Moves it on. `pointer` is where the pointer is from the map's middle,
   * in the brain's units, or null; `lit` says a cell has just lit under it.
   */
  step(dt: number, pointer: { x: number; y: number } | null, lit: boolean): void;
  /** Draws the cone of light and the figure. `seat` is in the canvas's own pixels. */
  draw(seat: Seat, width: number, height: number): void;
  /** The head's turn, row by row (across the screen, up it, toward the reader), and the map's middle in the head's space: for its whiskers. */
  whiskerTurn(): number[];
  whiskerPivot(): V;
  dispose(): void;
}

export function makeToy(
  gl: WebGL2RenderingContext,
  colours: { ground: string; text: string; accent: string }
): Toy {
  const prog = program(gl, VERT, FRAG);
  const beam = program(gl, BEAM_VERT, BEAM_FRAG);
  const found = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  const uniform = (p: WebGLProgram, name: string) => {
    let names = found.get(p);
    if (!names) found.set(p, (names = new Map()));
    if (!names.has(name)) names.set(name, gl.getUniformLocation(p, name));
    return names.get(name) ?? null;
  };
  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // The cone: four corners, each where it is and where that is in the cone.
  const cone = gl.createBuffer();
  const coneArray = gl.createVertexArray();
  gl.bindVertexArray(coneArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, cone);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(16), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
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
  // page's dark for the eyes, and a cool light for the sky.
  const coat = mix(text, [0.8, 0.82, 1], 0.3);
  const pink = mix(accent, [1, 0.86, 0.9], 0.74);
  const ink = mix(ground, [0, 0, 0], 0.2);
  const sky: V = [0.62, 0.74, 1];
  const tint = mix(sky, pink, 0.28);

  // The camera: across, up and toward the reader, in the figure's space.
  const near: V = [
    Math.sin(ROUND) * Math.cos(ABOVE),
    Math.sin(ABOVE),
    Math.cos(ROUND) * Math.cos(ABOVE),
  ];
  const across: V = [Math.cos(ROUND), 0, -Math.sin(ROUND)];
  const up: V = [
    near[1] * across[2] - near[2] * across[1],
    near[2] * across[0] - near[0] * across[2],
    near[0] * across[1] - near[1] * across[0],
  ];
  // The light: up and to the reader's right, a little toward them (the map lights its other side).
  const light = norm([
    0.5 * across[0] + 0.72 * up[0] + 0.5 * near[0],
    0.5 * across[1] + 0.72 * up[1] + 0.5 * near[1],
    0.5 * across[2] + 0.72 * up[2] + 0.5 * near[2],
  ]);

  let time = 0;
  /** Where the map's middle is, in the figure's space. */
  let pivot: V = [-6, 8, 2];
  /** The head's turn from the body, eased, and where it is going. */
  let yaw = 0;
  let pitch = 0;
  let yawTo = 0;
  let pitchTo = 0;
  /** An ear's flick, dying away, and how long since the last. */
  let flick = 0;
  let sinceFlick = 10;
  /** The map's glow on it: a little brighter for a moment when a cell lights. */
  let glow = 1;
  /** The head's axes in the figure's space: its right, its up and its nose. */
  let head: [V, V, V] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  let breath = 0;
  let earTurn = 0;
  /** The ball the figure keeps inside, and the patch of the canvas it is drawn in (left, right, top, bottom, in the figure's units from the map's middle). */
  let ballAt = [0, 3.4, 0.2, 6];
  let patch = [-20, 20, -20, 20];

  /** The head's axes when it is turned by `y` about the upright, `p` nose down, and rolled by `r`. */
  const axes = (y: number, p: number, r: number): [V, V, V] => {
    const [cr, sr] = [Math.cos(r), Math.sin(r)];
    const [cp, sp] = [Math.cos(p), Math.sin(p)];
    const [cy, sy] = [Math.cos(y), Math.sin(y)];
    const turn = (v: V): V => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
    return [turn([cr, sr, 0]), turn([-sr * cp, cr * cp, sp]), turn([sr * sp, -cr * sp, cp])];
  };

  /** The turn of the head that looks toward a point of the figure's space, as far as its neck allows. */
  const toward = (p: V): [number, number] => {
    const d = sub(p, POSE.head);
    return [
      clamp(Math.atan2(d[0], d[2]), -TURN[0], TURN[0]),
      clamp(-Math.atan2(d[1], Math.hypot(d[0], d[2])), -TURN[1], 0.3),
    ];
  };

  const settle = () => {
    // Now and then it sniffs: its nose bobs.
    const sniffing = smooth((Math.sin(time * 0.9 + 1) - 0.45) / 0.4);
    const sniff = 0.035 * Math.sin(time * 15) * sniffing;
    const tilt = 0.12 * Math.sin(yaw * 1.3) + 0.03 * Math.sin(time * 0.5);
    head = axes(yaw, pitch + sniff, tilt);
    // It breathes, quick and slight.
    breath = 0.012 * Math.sin(time * 7.2);
    // Its ears turn idly, and one flick when a cell of the map lights.
    earTurn = 0.12 * Math.sin(time * 1.3 + 2) + 0.55 * flick * Math.sin(time * 26);
  };

  /** Where a point of the figure's space falls from the map's middle, in the figure's units at the map's depth. */
  const cast = (p: V): [number, number] => {
    const d = sub(p, pivot);
    const k = CAMERA / (CAMERA - dot(near, d));
    return [dot(across, d) * k, -dot(up, d) * k];
  };

  /** A point of the head, in the figure's space. */
  const fromHead = (p: V): V => [
    POSE.head[0] + head[0][0] * p[0] + head[1][0] * p[1] + head[2][0] * p[2],
    POSE.head[1] + head[0][1] * p[0] + head[1][1] * p[1] + head[2][1] * p[2],
    POSE.head[2] + head[0][2] * p[0] + head[1][2] * p[1] + head[2][2] * p[2],
  ];

  /** Everything of the figure that must be in view, as points of its own space. */
  const outline = (): V[] => {
    const points: V[] = [];
    const ball = (c: V, r: V) => {
      for (const s of [-1, 1]) {
        points.push([c[0] + s * r[0], c[1], c[2]], [c[0], c[1] + s * r[1], c[2]]);
        points.push([c[0], c[1], c[2] + s * r[2]]);
      }
    };
    ball(POSE.b0c, POSE.b0r);
    ball(POSE.b1c, POSE.b1r);
    // The head, its ears and its nose, however it turns: a ball about its middle.
    ball(POSE.head, [2.8, 2.8, 2.8]);
    for (const k of [-1, 1]) {
      points.push(
        [POSE.head[0] + 2.1 * k, POSE.head[1] + 2.1, POSE.head[2]],
        [POSE.head[0] + 2.1 * k, POSE.head[1] - 2.1, POSE.head[2]]
      );
      points.push([k * (POSE.foot[0] + 0.4), 0, POSE.foot[2] + 0.62]);
    }
    for (let at = POSE.arc[0]; at <= POSE.arc[1]; at += 0.3) {
      points.push([
        POSE.tail[0] + POSE.tail[2] * Math.cos(at),
        0,
        POSE.tail[1] + POSE.tail[2] * Math.sin(at),
      ]);
    }
    return points;
  };

  settle();

  return {
    place(room) {
      const points = outline();
      let best = { scale: 0, x: 0, y: 0, pivot };
      for (const [right, down] of SEATS) {
        // The map's middle, from the figure's head: across, up, and a little toward the reader.
        pivot = [0, 1, 2].map(
          (k) =>
            POSE.head[k] - (across[k] * right) / SIZE + (up[k] * down) / SIZE + near[k] * MAP_NEAR
        ) as V;
        let [x0, x1, y0, y1] = [
          -MAP_REACH[0] / SIZE,
          MAP_REACH[1] / SIZE,
          -MAP_REACH[2] / SIZE,
          MAP_REACH[2] / SIZE,
        ];
        for (const p of points) {
          const [x, y] = cast(p);
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
        const scale = Math.min((room.r - room.l) / (x1 - x0), (room.b - room.t) / (y1 - y0));
        if (scale <= best.scale * 1.02) continue;
        best = {
          scale,
          x: (room.l + room.r) / 2 - ((x0 + x1) / 2) * scale,
          y: (room.t + room.b) / 2 - ((y0 + y1) / 2) * scale,
          pivot,
        };
      }
      pivot = best.pivot;
      // The ball it keeps inside, and the patch of the canvas that is drawn:
      // the figure and its pool of light.
      const low: V = [Infinity, Infinity, Infinity];
      const high: V = [-Infinity, -Infinity, -Infinity];
      patch = [Infinity, -Infinity, Infinity, -Infinity];
      const take = (p: V) => {
        const [x, y] = cast(p);
        patch = [
          Math.min(patch[0], x - 0.4),
          Math.max(patch[1], x + 0.4),
          Math.min(patch[2], y - 0.4),
          Math.max(patch[3], y + 0.4),
        ];
      };
      for (const p of points) {
        take(p);
        for (let k = 0; k < 3; k++) {
          low[k] = Math.min(low[k], p[k]);
          high[k] = Math.max(high[k], p[k]);
        }
      }
      for (let at = 0; at < 6.3; at += 0.4) take([6 * Math.cos(at), 0, 0.2 + 6 * Math.sin(at)]);
      const mid: V = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2];
      ballAt = [...mid, Math.hypot(high[0] - mid[0], high[1] - mid[1], high[2] - mid[2]) + 0.3];
      // At rest it looks up at the map.
      [yawTo, pitchTo] = toward(pivot);
      if (time === 0) [yaw, pitch] = [yawTo, pitchTo];
      settle();
      // The seat is counted in the brain's units.
      return { x: best.x, y: best.y, scale: best.scale / SIZE };
    },
    step(dt, pointer, lit) {
      time += dt;
      sinceFlick += dt;
      if (pointer) {
        // It looks at the pointer: a point of the screen, out toward the reader.
        const at = [0, 1, 2].map(
          (k) =>
            pivot[k] + (across[k] * pointer.x) / SIZE - (up[k] * pointer.y) / SIZE + near[k] * 5
        ) as V;
        [yawTo, pitchTo] = toward(at);
      } else {
        // Left alone it looks up at the map, its gaze wandering over it.
        const [y, p] = toward(pivot);
        yawTo = y + 0.12 * Math.sin(time * 0.37);
        pitchTo = p + 0.07 * Math.sin(time * 0.29 + 1);
      }
      if (lit && sinceFlick > 0.9) {
        flick = 1;
        sinceFlick = 0;
      }
      flick *= Math.exp(-dt * 4.5);
      glow += ((lit ? 1.5 : 1) - glow) * Math.min(1, dt * (lit ? 8 : 2));
      yaw += (yawTo - yaw) * Math.min(1, dt * 3);
      pitch += (pitchTo - pitch) * Math.min(1, dt * 3);
      settle();
    },
    whiskerTurn() {
      // The camera's rows, each taken through the head's axes.
      const row = (c: V) => [dot(c, head[0]), dot(c, head[1]), dot(c, head[2])];
      return [...row(across), ...row(up), ...row(near)];
    },
    whiskerPivot() {
      const d = sub(pivot, POSE.head);
      return [dot(d, head[0]) * SIZE, dot(d, head[1]) * SIZE, dot(d, head[2]) * SIZE];
    },
    draw(seat, width, height) {
      const unit = seat.scale * SIZE;

      // The cone of light, from the top of its head out to the map's two sides.
      const [hx, hy] = cast(fromHead([0, 1.9, -0.1]));
      const reach = Math.hypot(hx, hy) || 1;
      const side = (MAP_REACH[2] * 0.95) / SIZE;
      const [px, py] = [(-hy / reach) * side, (hx / reach) * side];
      const [bx, by] = [seat.x + hx * unit, seat.y + hy * unit];
      gl.useProgram(beam);
      gl.bindVertexArray(coneArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, cone);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        new Float32Array([
          bx - (px * unit) / 14,
          by - (py * unit) / 14,
          -1,
          0,
          bx + (px * unit) / 14,
          by + (py * unit) / 14,
          1,
          0,
          seat.x - px * unit,
          seat.y - py * unit,
          -1,
          1,
          seat.x + px * unit,
          seat.y + py * unit,
          1,
          1,
        ])
      );
      gl.uniform2f(uniform(beam, 'uCanvas'), width, height);
      gl.uniform3fv(uniform(beam, 'uTint'), tint);
      gl.uniform1f(uniform(beam, 'uStrength'), 0.13 * glow);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // The figure, over it.
      gl.useProgram(prog);
      gl.bindVertexArray(array);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(uniform(prog, 'uCentre'), seat.x, seat.y);
      gl.uniform1f(uniform(prog, 'uScale'), unit);
      gl.uniform2f(uniform(prog, 'uCanvas'), width, height);
      gl.uniform4fv(uniform(prog, 'uBall'), ballAt);
      gl.uniformMatrix3fv(uniform(prog, 'uCam'), false, [...across, ...up, ...near]);
      gl.uniform3fv(uniform(prog, 'uPivot'), pivot);
      gl.uniform3fv(uniform(prog, 'uLight'), light);
      gl.uniform3fv(uniform(prog, 'uGround'), ground);
      gl.uniform3fv(uniform(prog, 'uCoat'), coat);
      gl.uniform3fv(uniform(prog, 'uPink'), pink);
      gl.uniform3fv(uniform(prog, 'uInk'), ink);
      gl.uniform3fv(uniform(prog, 'uSky'), sky);
      gl.uniform1f(uniform(prog, 'uGlow'), glow);

      const grow = (r: V, k: number): V => [
        r[0] * (1 + 0.6 * k),
        r[1] * (1 + k),
        r[2] * (1 + 0.8 * k),
      ];
      gl.uniform3fv(uniform(prog, 'uB0c'), POSE.b0c);
      gl.uniform3fv(uniform(prog, 'uB0r'), grow(POSE.b0r, breath));
      gl.uniform3fv(uniform(prog, 'uB1c'), POSE.b1c);
      gl.uniform3fv(uniform(prog, 'uB1r'), grow(POSE.b1r, breath * 0.8));
      gl.uniform3fv(uniform(prog, 'uHeadC'), POSE.head);
      // From the figure's space to the head's: the head's axes as rows.
      gl.uniformMatrix3fv(uniform(prog, 'uHeadR'), false, [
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
      gl.uniform3fv(uniform(prog, 'uEarC'), POSE.earC);
      gl.uniform3fv(
        uniform(prog, 'uEarN'),
        norm([POSE.earN[0] + earTurn, POSE.earN[1], POSE.earN[2]])
      );
      const lift = breath * 2;
      gl.uniform3fv(uniform(prog, 'uPawL'), [POSE.pawL[0], POSE.pawL[1] + lift, POSE.pawL[2]]);
      gl.uniform3fv(uniform(prog, 'uPawR'), [POSE.pawR[0], POSE.pawR[1] + lift, POSE.pawR[2]]);
      gl.uniform3fv(uniform(prog, 'uArmL'), POSE.armL);
      gl.uniform3fv(uniform(prog, 'uArmR'), POSE.armR);
      gl.uniform4fv(uniform(prog, 'uFoot'), POSE.foot);
      const [from, to] = [POSE.arc[0], POSE.arc[1] + 0.08 * Math.sin(time * 0.8)];
      const mid = (from + to) / 2;
      gl.uniform4f(uniform(prog, 'uTail'), POSE.tail[0], POSE.tail[1], POSE.tail[2], 0);
      gl.uniform4f(
        uniform(prog, 'uTailArc'),
        Math.cos(mid),
        Math.sin(mid),
        Math.cos((to - from) / 2),
        0
      );
      gl.uniform4f(
        uniform(prog, 'uTailEnds'),
        POSE.tail[2] * Math.cos(from),
        POSE.tail[2] * Math.sin(from),
        POSE.tail[2] * Math.cos(to),
        POSE.tail[2] * Math.sin(to)
      );
      // Its eyes: open, with a blink now and then.
      gl.uniform1f(uniform(prog, 'uEyes'), (time + 1.7) % 4.3 < 0.13 ? 0 : 1);
      // Only its own patch of the canvas is worked out.
      const left = Math.max(0, Math.floor(seat.x + patch[0] * unit));
      const right = Math.min(width, Math.ceil(seat.x + patch[1] * unit));
      const top = Math.max(0, Math.floor(seat.y + patch[2] * unit));
      const bottom = Math.min(height, Math.ceil(seat.y + patch[3] * unit));
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(left, height - bottom, Math.max(0, right - left), Math.max(0, bottom - top));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.deleteBuffer(square);
      gl.deleteBuffer(cone);
      gl.deleteVertexArray(array);
      gl.deleteVertexArray(coneArray);
      gl.deleteProgram(prog);
      gl.deleteProgram(beam);
    },
  };
}
