import { figureBox } from './place';
import { clamp01, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The hero's figure: one microtubule, the hollow tube of protein that
 * epothilone B binds and stiffens, drawn large as a lit object turning
 * slowly on its axis.
 *
 * A soft light runs along it. The anesthetic (violet, the page's accent)
 * drifts down its length as a veil, and the stretch under it goes quiet:
 * dusky, with no light running. A band where epothilone B is bound
 * (marigold, the second ink) stays lit as the veil passes over it. Then the
 * veil clears, the tube recovers, and a new band binds elsewhere. Under the
 * pointer the visitor doses the tube themselves: the stretch near the
 * cursor turns marigold and holds, and the whole tube leans a little toward
 * the cursor. It is a picture of the question the call asks, not of any
 * measurement.
 *
 * It is one rigid thing: thirteen rows of beads in a three-start helix, as
 * a microtubule is built, with the real seam where the rows meet. Nothing
 * swims, crawls or scatters. From tablet up it lies along the diagonal of
 * the space right of the text, its open end toward the viewer; on a phone
 * it crosses the top of the first screen.
 */

type Vec3 = [number, number, number];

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
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** The tube, in units of its own radius: 13 rows of `RINGS` beads, three-start. */
const ROWS = 13;
const RINGS = 40;
const RISE = 0.44;
const BEAD = 0.243;
const LENGTH = RINGS * RISE;
const COUNT = ROWS * RINGS;
/** How far the camera stands off, how the tube leans toward it, and its lens. */
const DISTANCE = 27;
const LEAN = 54 * DEG;
const LENS = 2.4;
const SPIN = 0.085;
/** Where the light comes from, toward the viewer's upper left. */
const LIGHT = norm([-0.5, 0.62, 0.6]);

/**
 * One round: a band of epothilone B is bound; the veil travels the tube from
 * the far end to the near one; the band lets go and another binds.
 */
const ROUND = 17.5;
const VEIL_FROM = 1.2;
const VEIL_TO = 11.4;
const VEIL_HALF = 4.6;
const BAND_OFF: [number, number] = [12.4, 15];
const BAND_ON: [number, number] = [15.4, 17.5];
const BANDS = [25, 12, 30, 18];
const BAND_HALF = 4.4;

const QUAD_VERT = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 iPlace;
layout(location = 2) in vec4 iLight;
layout(location = 3) in vec2 iState;
uniform vec2 uView;
out vec2 vUv;
out vec4 vLight;
out vec2 vState;
out float vKind;
const float REACH = 2.1;
void main() {
  vUv = vec2(aCorner.x, -aCorner.y) * REACH;
  vLight = iLight;
  vState = iState;
  vKind = iPlace.w;
  vec2 p = iPlace.xy + aCorner * iPlace.z * REACH;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}`;

// A bead: a lit sphere drawn on a square, with a warm glow round it where
// epothilone B is bound. vLight = (how lit this side of the tube is, how far
// it is the tube's inside wall, how far it has gone into the distance, the
// light running along the tube); vState = (bound, quiet).
const QUAD_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vLight;
in vec2 vState;
in float vKind;
uniform vec3 uLight;
uniform vec3 uGround;
uniform vec3 uPale;
uniform vec3 uTint;
uniform vec3 uShade;
uniform vec3 uViolet;
uniform vec3 uGold;
uniform vec3 uGoldLight;
out vec4 frag;
void main() {
  float r = length(vUv);
  float bound = smoothstep(0.12, 0.62, vState.x);
  float quiet = vState.y;
  float far = vLight.z;
  float soft = fwidth(r) * 1.25 + far * 0.2;
  float inside = 1.0 - smoothstep(1.0 - soft, 1.0, r);
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 n = vec3(vUv, z);
  float lit = smoothstep(-0.6, 0.95, dot(n, uLight));

  vec3 base = mix(uPale, uTint, vKind);
  base = mix(base, mix(uGold, uGoldLight, 0.34 + 0.3 * (1.0 - vKind)), bound);
  vec3 dusk = mix(mix(uViolet, uShade, 0.38), uGround, 0.24);
  base = mix(base, mix(dusk, base, 0.12), quiet);

  vec3 col = base * mix(0.56, 1.02, lit);
  col = mix(col, mix(uShade, uGold * 0.8, bound * 0.85), (1.0 - lit) * 0.34);
  col *= mix(0.66, 1.0, vLight.x);
  col = mix(col, mix(uShade, uGold * 0.55, bound * 0.8), pow(1.0 - z, 2.6) * 0.3);
  // The inside wall, seen through the open end: one soft dark hollow, not
  // a cluster of dark beads.
  col = mix(col, mix(uShade, uTint, 0.22) * (0.74 + 0.12 * lit), vLight.y * 0.93);
  float awake = 1.0 - quiet;
  vec3 h = normalize(uLight + vec3(0.0, 0.0, 1.0));
  col += pow(max(0.0, dot(n, h)), 56.0) * 0.62 * mix(0.12, 1.0, awake) * (1.0 - vLight.y);
  col += vLight.w * awake * mix(vec3(0.16, 0.14, 0.22), uGoldLight * 0.3, bound);
  col = mix(col, uGround, far);

  float glow = bound * awake * exp(-pow(max(r - 0.7, 0.0) * 1.9, 2.0)) * 0.3 * (1.0 - far);
  float outer = glow * (1.0 - inside);
  frag = vec4(col * inside + uGoldLight * outer, inside + outer);
}`;

const SCREEN_VERT = `#version 300 es
layout(location = 0) in vec2 aCorner;
out vec2 vAt;
uniform vec2 uView;
void main() {
  vAt = (aCorner * 0.5 + 0.5) * uView;
  vAt.y = uView.y - vAt.y;
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

// Two soft shapes drawn over the whole canvas: the tube's shadow on the
// ground under it (uMode 0), and the veil of anesthetic (uMode 1).
const SCREEN_FRAG = `#version 300 es
precision highp float;
in vec2 vAt;
uniform int uMode;
uniform vec2 uA;
uniform vec2 uB;
uniform vec2 uWidth;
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
  float a = 0.0;
  if (uMode == 0) {
    vec2 ab = uB - uA;
    float t = clamp(dot(vAt - uA, ab) / dot(ab, ab), 0.0, 1.0);
    float w = mix(uWidth.x, uWidth.y, t);
    float d = length(vAt - (uA + ab * t)) / w;
    a = exp(-d * d * 1.5) * uAmount * mix(1.0, 0.25, t);
  } else {
    vec2 along = normalize(uB);
    vec2 across = vec2(-along.y, along.x);
    vec2 q = vAt - uA;
    vec2 p = vec2(dot(q, along) / uWidth.x, dot(q, across) / uWidth.y);
    float d = dot(p, p);
    float cloud = noise(p * 2.2 + vec2(uTime * 0.11, -uTime * 0.07)) * 0.6
      + noise(p * 4.6 - vec2(uTime * 0.09, uTime * 0.05)) * 0.4;
    a = exp(-d * 1.7) * uAmount * (0.62 + 0.55 * cloud);
  }
  frag = vec4(uColour * a, a);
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
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true });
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

  const beads = program(gl, QUAD_VERT, QUAD_FRAG);
  const screen = program(gl, SCREEN_VERT, SCREEN_FRAG);
  const uniform = (p: WebGLProgram, name: string) => gl.getUniformLocation(p, name);
  const B = {
    view: uniform(beads, 'uView'),
    light: uniform(beads, 'uLight'),
    ground: uniform(beads, 'uGround'),
    pale: uniform(beads, 'uPale'),
    tint: uniform(beads, 'uTint'),
    shade: uniform(beads, 'uShade'),
    violet: uniform(beads, 'uViolet'),
    gold: uniform(beads, 'uGold'),
    goldLight: uniform(beads, 'uGoldLight'),
  };
  const S = {
    view: uniform(screen, 'uView'),
    mode: uniform(screen, 'uMode'),
    a: uniform(screen, 'uA'),
    b: uniform(screen, 'uB'),
    width: uniform(screen, 'uWidth'),
    colour: uniform(screen, 'uColour'),
    amount: uniform(screen, 'uAmount'),
    time: uniform(screen, 'uTime'),
  };

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  // Ten numbers a bead: where it is on the canvas and how big, which of the
  // pair it is, how it is lit, and its state.
  const PER = 10;
  const data = new Float32Array(COUNT * PER);
  const sorted = new Float32Array(COUNT * PER);
  const instances = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);

  const beadArray = gl.createVertexArray();
  gl.bindVertexArray(beadArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  const stride = PER * 4;
  for (const [location, size, offset] of [
    [1, 4, 0],
    [2, 4, 16],
    [3, 2, 32],
  ] as const) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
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
  // The canvas's layout: the in-plane angle the tube lies at, and how its
  // own units map to the canvas.
  let roll = -58 * DEG;
  let scale = 1;
  let originX = 0;
  let originY = 0;

  let time = 0;
  /** Epothilone B the visitor has put on each ring, and how quiet each ring is. */
  const dosed = new Float32Array(RINGS);
  const quiet = new Float32Array(RINGS);
  const bound = new Float32Array(RINGS);
  let pointer: [number, number] | null = null;
  let leanX = 0;
  let leanY = 0;

  /** The axis on the canvas, ring by ring: x, y and the tube's radius there. */
  const axis = new Float32Array(RINGS * 3);
  const order = new Uint16Array(COUNT);
  const depth = new Float32Array(COUNT);
  for (let k = 0; k < COUNT; k += 1) order[k] = k;

  /** The tube's frame: its direction and two directions across it. */
  function frame(lean: number, turn: number): { d: Vec3; u: Vec3; v: Vec3 } {
    const d: Vec3 = [
      Math.cos(lean) * Math.cos(turn),
      Math.cos(lean) * Math.sin(turn),
      Math.sin(lean),
    ];
    const u = norm(cross(d, [0, 0, 1]));
    return { d, u, v: cross(d, u) };
  }

  /** Fits the tube, as it lies at rest, into the space the layout leaves it. */
  function layout(screenHeight: number) {
    const { left, right, top, bottom } = figureBox(width, height, screenHeight);
    const w = right - left;
    const h = bottom - top;
    roll = -Math.min(70, Math.max(18, (Math.atan2(h, w) / DEG) * 1.02)) * DEG;
    const { d, u, v } = frame(LEAN, roll);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const s of [-LENGTH / 2, LENGTH / 2]) {
      for (let a = 0; a < 16; a += 1) {
        const c = Math.cos((a / 16) * TAU);
        const sn = Math.sin((a / 16) * TAU);
        const z = -DISTANCE + d[2] * s + u[2] * c + v[2] * sn;
        const k = LENS / -z;
        const x = (d[0] * s + u[0] * c + v[0] * sn) * k;
        const y = (d[1] * s + u[1] * c + v[1] * sn) * k;
        const r = BEAD * k;
        minX = Math.min(minX, x - r);
        maxX = Math.max(maxX, x + r);
        minY = Math.min(minY, y - r);
        maxY = Math.max(maxY, y + r);
      }
    }
    scale = Math.min(w / (maxX - minX), h / (maxY - minY));
    originX = (left + right) / 2 - ((minX + maxX) / 2) * scale;
    originY = (top + bottom) / 2 + ((minY + maxY) / 2) * scale;
  }

  /** How strongly epothilone B is bound at ring `j` by the round's own bands. */
  function scripted(j: number): number {
    const round = Math.floor(time / ROUND);
    const t = time - round * ROUND;
    const bell = (centre: number) => Math.exp(-(((j - centre) / BAND_HALF) ** 2));
    const now = BANDS[((round % BANDS.length) + BANDS.length) % BANDS.length];
    const next = BANDS[(((round + 1) % BANDS.length) + BANDS.length) % BANDS.length];
    return Math.max(
      bell(now) * (1 - ramp(t, BAND_OFF[0], BAND_OFF[1])),
      bell(next) * ramp(t, BAND_ON[0], BAND_ON[1])
    );
  }

  /** Where the veil is along the tube (in tube units from its middle), and how thick. */
  function veil(): { at: number; amount: number } {
    const t = time - Math.floor(time / ROUND) * ROUND;
    const travel = clamp01((t - VEIL_FROM) / (VEIL_TO - VEIL_FROM));
    const reach = LENGTH / 2 + VEIL_HALF * 1.2;
    return {
      at: -reach + travel * 2 * reach,
      amount: ramp(t, VEIL_FROM, VEIL_FROM + 1.6) * (1 - ramp(t, VEIL_TO - 1.8, VEIL_TO)),
    };
  }

  const scene: Scene = {
    stillAt: 6.6,
    resize(w, h, _dpr, screenHeight) {
      width = w;
      height = h;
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
      // The tube leans a little toward the pointer.
      const wantX = pointer ? (pointer[0] / width - 0.5) * 2 : 0;
      const wantY = pointer ? (pointer[1] / height - 0.5) * 2 : 0;
      const ease = 1 - Math.exp(-dt * 2.2);
      leanX += (wantX - leanX) * ease;
      leanY += (wantY - leanY) * ease;

      // The pointer doses the rings nearest it.
      let near = -1;
      if (pointer) {
        let best = Infinity;
        for (let j = 0; j < RINGS; j += 1) {
          const dx = pointer[0] - axis[j * 3];
          const dy = pointer[1] - axis[j * 3 + 1];
          const dist = Math.hypot(dx, dy) / Math.max(1, axis[j * 3 + 2]);
          if (dist < best) {
            best = dist;
            near = j;
          }
        }
        if (best > 2.3) near = -1;
      }
      const cloud = veil();
      for (let j = 0; j < RINGS; j += 1) {
        if (near >= 0) {
          dosed[j] = Math.min(1, dosed[j] + dt * 3.4 * Math.exp(-(((j - near) / 3.1) ** 2)));
        }
        dosed[j] *= Math.exp(-dt / 6.5);
        bound[j] = Math.max(scripted(j), dosed[j]);
        const s = (j + 1.5) * RISE - LENGTH / 2;
        const under = Math.exp(-(((s - cloud.at) / VEIL_HALF) ** 2) * 1.15) * cloud.amount;
        const want = clamp01(under * 1.25) * (1 - 0.94 * bound[j]);
        // Going under is quick; coming round takes longer.
        const rate = want > quiet[j] ? 3.2 : 0.75;
        quiet[j] += (want - quiet[j]) * (1 - Math.exp(-dt * rate));
      }
    },
    draw() {
      const { d, u, v } = frame(LEAN + leanY * 0.05, roll + leanX * 0.045);
      const turn = time * SPIN;
      const nearZ = DISTANCE - Math.sin(LEAN) * (LENGTH / 2);
      const farZ = DISTANCE + Math.sin(LEAN) * (LENGTH / 2);

      for (let j = 0; j < RINGS; j += 1) {
        const s = (j + 1.5) * RISE - LENGTH / 2;
        const z = -DISTANCE + d[2] * s;
        const k = (LENS / -z) * scale;
        axis[j * 3] = originX + d[0] * s * k;
        axis[j * 3 + 1] = originY - d[1] * s * k;
        axis[j * 3 + 2] = k;
      }

      for (let i = 0; i < ROWS; i += 1) {
        const angle = (i / ROWS) * TAU + turn;
        const c = Math.cos(angle);
        const sn = Math.sin(angle);
        const nx = u[0] * c + v[0] * sn;
        const ny = u[1] * c + v[1] * sn;
        const nz = u[2] * c + v[2] * sn;
        const lit = clamp01((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * 0.5 + 0.5);
        for (let j = 0; j < RINGS; j += 1) {
          const index = i * RINGS + j;
          const s = (j + (3 * i) / ROWS) * RISE - LENGTH / 2;
          const z = -DISTANCE + d[2] * s + nz;
          const k = (LENS / -z) * scale;
          const at = index * PER;
          data[at] = originX + (d[0] * s + nx) * k;
          data[at + 1] = originY - (d[1] * s + ny) * k;
          data[at + 2] = s > LENGTH / 2 - RISE * 0.6 ? 0 : BEAD * k;
          data[at + 3] = j % 2;
          data[at + 4] = lit;
          // The far wall, seen from inside through the open end.
          data[at + 5] = clamp01((-nz - 0.05) / 0.5);
          data[at + 6] = Math.pow(clamp01((-z - nearZ) / (farZ - nearZ)), 1.25) * 0.52;
          // A soft light that runs along the tube toward the viewer.
          const wave = 0.5 + 0.5 * Math.sin(TAU * (s / 8.5 - time / 3.4));
          data[at + 7] = wave ** 5;
          data[at + 8] = bound[j];
          data[at + 9] = quiet[j];
          depth[index] = z;
        }
      }
      // Far beads first, so nearer ones lie over them.
      order.sort((a, b) => depth[a] - depth[b]);
      for (let k = 0; k < COUNT; k += 1) {
        sorted.set(data.subarray(order[k] * PER, order[k] * PER + PER), k * PER);
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const first = 0;
      const last = (RINGS - 1) * 3;
      const drop = axis[last + 2] * 1.5;
      gl.useProgram(screen);
      gl.bindVertexArray(screenArray);
      gl.uniform2f(S.view, width, height);
      gl.uniform1f(S.time, time);

      // The veil of anesthetic round the stretch it has reached: most of it
      // behind the tube, and a breath of it in front.
      const cloud = veil();
      const drawVeil = (share: number) => {
        if (cloud.amount <= 0.002) return;
        const z = -DISTANCE + d[2] * cloud.at;
        const k = (LENS / -z) * scale;
        const far = clamp01((-z - nearZ) / (farZ - nearZ));
        gl.useProgram(screen);
        gl.bindVertexArray(screenArray);
        gl.uniform1i(S.mode, 1);
        gl.uniform2f(S.a, originX + d[0] * cloud.at * k, originY - d[1] * cloud.at * k);
        gl.uniform2f(S.b, d[0], -d[1]);
        gl.uniform2f(S.width, VEIL_HALF * 1.5 * k, 4.4 * k);
        gl.uniform3f(S.colour, violet[0], violet[1], violet[2]);
        gl.uniform1f(S.amount, cloud.amount * (0.4 - 0.14 * far) * share);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };

      // The tube's shadow on the ground under it.
      gl.uniform1i(S.mode, 0);
      gl.uniform2f(S.a, axis[last] + drop * 0.5, axis[last + 1] + drop);
      gl.uniform2f(S.b, axis[first] + drop * 0.2, axis[first + 1] + drop * 0.45);
      gl.uniform2f(S.width, axis[last + 2] * 1.55, axis[first + 2] * 1.4);
      gl.uniform3f(S.colour, shade[0], shade[1], shade[2]);
      gl.uniform1f(S.amount, 0.2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      drawVeil(1);

      gl.useProgram(beads);
      gl.bindVertexArray(beadArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted);
      gl.uniform2f(B.view, width, height);
      gl.uniform3f(B.light, LIGHT[0], LIGHT[1], LIGHT[2]);
      gl.uniform3f(B.ground, ground[0], ground[1], ground[2]);
      gl.uniform3f(B.pale, pale[0], pale[1], pale[2]);
      gl.uniform3f(B.tint, tint[0], tint[1], tint[2]);
      gl.uniform3f(B.shade, shade[0], shade[1], shade[2]);
      gl.uniform3f(B.violet, violet[0], violet[1], violet[2]);
      gl.uniform3f(B.gold, gold[0], gold[1], gold[2]);
      gl.uniform3f(B.goldLight, goldLight[0], goldLight[1], goldLight[2]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT);

      drawVeil(0.22);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };

  return play(canvas, scene, options);
};
