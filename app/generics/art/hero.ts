import { paintBench, type Plate } from './bench';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The hero's figure: eleven plain pills on a lab bench, one for each drug in
 * the list, seen close and lit low from behind. One at a time a pill lifts
 * off the bench, turns to face the reader and goes emerald: it has been
 * picked for a trial. It settles back and stays emerald while the next one
 * rises, until all eleven have had their turn, and then the bench clears.
 * The pointer picks the pill under it, and the view leans toward the
 * pointer, so the glass behind the pills slides against the wall behind it.
 *
 * Behind the pills, out of focus, is the rest of the bench: a beaker, a
 * conical flask, an amber reagent bottle and a rack of test tubes, and the
 * tiled wall the bench runs back to (`bench.ts` paints them). The pills are
 * the only sharp thing in the frame, and the only emerald.
 *
 * It is one fragment shader over the whole canvas: each pill is a small
 * signed-distance shape (a scored tablet, a caplet, a two-piece capsule, a
 * softgel) marched only inside its own bounding sphere, and the shadows on
 * the bench are worked out directly, not marched. The two pictures of the
 * bench are textures laid behind, each standing at its own depth in the
 * scene. Where the pills lie the bench top is the page's own ground, so the
 * figure fades into the page with no edge.
 */

const N = 11;

/** What kind of pill: a round scored tablet, a caplet, a capsule, a softgel. */
const TABLET = 0;
const CAPLET = 1;
const CAPSULE = 2;
const SOFTGEL = 3;

type Vec3 = [number, number, number];
type Quat = [number, number, number, number];

interface Pill {
  kind: number;
  /** Where it lies in the scatter, -1 to 1 each way. */
  u: number;
  v: number;
  /** Its shape's three measures (see `sdPill` in the shader). */
  dims: Vec3;
  /** The height of its centre when it lies on the bench, and its reach. */
  rest: number;
  bound: number;
  /** Its colour, and a capsule's second colour. */
  tone: Vec3;
  aux: Vec3;
  /** Its turn in the sequence. */
  order: number;
  /** How it lies, and how far it has turned since. */
  yaw: number;
  spin: number;
  /** 0 to 1: under the pointer; and whether the pointer has picked it this round. */
  hover: number;
  touched: number;
}

/** Seconds between two pills' turns, and how long one turn lasts. */
const STEP = 2.9;
const TURN = 3.7;
const RISE = 1.05;
const FALL = 1.15;
/** After the last pill: all emerald for a moment, then the bench clears. */
const HOLD = 2.4;
const CLEAR = 2.2;
const CYCLE = N * STEP + (TURN - STEP) + HOLD + CLEAR;
/** The play starts here: two pills already picked, the third in the air. */
const START = 2 * STEP + 1.3;

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
#define N ${N}
uniform vec2 uCenter;
uniform float uScale;
uniform float uAA;
uniform vec3 uCam, uRight, uUp, uFwd, uLight;
uniform vec3 uGround, uInk, uAccent, uAmber;
uniform vec2 uExt;
uniform vec4 uPos[N];
uniform vec4 uRot[N];
uniform vec4 uDim[N];
uniform vec4 uTone[N];
uniform vec4 uAux[N];
uniform sampler2D uWall, uGlass;
uniform vec4 uWallAt, uGlassAt;
uniform vec2 uWallPx, uGlassPx;
uniform vec2 uFloor;
uniform vec2 uFade;

vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 qinv(vec4 q, vec3 v) { return v - 2.0 * cross(q.xyz, cross(-q.xyz, v) + q.w * v); }

/* A pill in its own frame: x along it, y through it, z across it. */
float sdPill(vec3 p, vec4 dm) {
  if (dm.w < 0.5) {
    // A round tablet: a wall of radius x, domed faces of radius z, half as thick as y.
    float r = 0.034;
    float a = length(p.xz) - dm.x;
    float dome = length(vec3(p.x, abs(p.y) - dm.y + dm.z, p.z)) - dm.z;
    vec2 w = vec2(a, dome) + r;
    float d = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r;
    // The score line pressed across its top face.
    d += step(0.45, dm.x) * 0.022 * exp(-p.z * p.z / 0.0011) * smoothstep(0.0, 0.05, p.y);
    return d;
  }
  if (dm.w < 1.5) {
    // A caplet: the same, drawn out along x by a spine of half-length x, radius z.
    float r = 0.04;
    float rho = length(vec2(max(abs(p.x) - dm.x, 0.0), p.z));
    float a = rho - dm.z;
    float rs = dm.z * 3.0;
    float dome = length(vec2(rho, abs(p.y) - dm.y + rs)) - rs;
    vec2 w = vec2(a, dome) + r;
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r;
  }
  if (dm.w < 2.5) {
    // A two-piece capsule: the cap a little wider than the body, meeting at z.
    float lx = max(abs(p.x) - dm.x, 0.0);
    float rad = dm.y + 0.013 * smoothstep(-0.012, 0.012, p.x - dm.z);
    return length(vec3(lx, p.y, p.z)) - rad;
  }
  // A softgel: an ellipsoid.
  float k0 = length(p / dm.xyz);
  float k1 = length(p / (dm.xyz * dm.xyz));
  return k0 * (k0 - 1.0) / k1;
}

/* The ellipsoid that stands in for a pill when it casts a shadow. */
vec3 radOf(vec4 dm) {
  if (dm.w < 0.5) return vec3(dm.x, dm.y, dm.x);
  if (dm.w < 1.5) return vec3(dm.x + dm.z, dm.y, dm.z);
  if (dm.w < 2.5) return vec3(dm.x + dm.y, dm.y, dm.y);
  return dm.xyz;
}

/* How much of the light reaches p past a pill: 1 lit, 0 in its shadow. A
   pill that has left the bench (lift, 0 to 1) is lit from nearly
   overhead, so its shadow stays under it and does not slide away across the
   bench; the shadow also softens and fades as the pill rises. */
float lit(vec3 p, vec4 pos, vec4 rot, vec4 dm, float lift) {
  vec3 rad = radOf(dm);
  vec3 from = normalize(mix(uLight, vec3(0.0, 1.0, 0.0), 0.86 * lift));
  vec3 o = qinv(rot, p - pos.xyz) / rad;
  vec3 d = qinv(rot, from) / rad;
  d /= length(d);
  float b = dot(o, d);
  if (b > 0.0) return 1.0;
  float h = b * b - dot(o, o) + 1.0;
  float t = -b - sqrt(max(h, 0.0));
  if (t < 0.0) return 1.0;
  float miss = sqrt(max(0.0, 1.0 - h)) - 1.0;
  float shade = smoothstep(-0.4, 1.0, mix(4.0, 2.6, lift) * miss / t);
  return mix(shade, 1.0, 0.4 * lift);
}

/* A small picture read smoothly: a cubic B-spline through its texels, in
   four taps. The pictures are a few texels to the scene's unit, so this and
   the stretch to the screen are what put them out of focus. The size is
   the picture's, in texels. */
vec4 soft(sampler2D tex, vec2 uv, vec2 size) {
  vec2 st = uv * size - 0.5;
  vec2 i = floor(st);
  vec2 f = st - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = 1.0 - g0;
  vec2 p0 = (i + w1 / g0 - 0.5) / size;
  vec2 p1 = (i + w3 / g1 + 1.5) / size;
  return g0.y * (g0.x * texture2D(tex, p0) + g1.x * texture2D(tex, vec2(p1.x, p0.y))) +
         g1.y * (g0.x * texture2D(tex, vec2(p0.x, p1.y)) + g1.x * texture2D(tex, p1));
}

/* What is behind the pills at this pixel: the wall and the far bench, and
   the glass standing in front of them. Each picture hangs from a point of
   the scene (uWallAt, uGlassAt: where that point is on the canvas, and one
   over the picture's size there). Most of the canvas is plain page, left of
   the bench and toward the reader, and reads no picture at all. */
vec3 bench(vec2 frag) {
  // Beside a text column the bench comes in out of the page, left to right.
  float there = smoothstep(uFade.x, uFade.y, frag.x);
  if (there <= 0.0) return uGround;
  vec3 col = uGround;
  vec2 uw = vec2(0.5, uFloor.x) + (frag - uWallAt.xy) * uWallAt.zw;
  if (uw.y > 0.12 * uFloor.x) col = soft(uWall, uw, uWallPx).rgb;
  vec2 ug = vec2(0.5, uFloor.y) + (frag - uGlassAt.xy) * uGlassAt.zw;
  if (ug.x > 0.0 && ug.x < 1.0 && ug.y > 0.0 && ug.y < 1.0) {
    vec4 glass = soft(uGlass, ug, uGlassPx);
    col = glass.rgb + col * (1.0 - glass.a);
  }
  return mix(uGround, col, there);
}

vec3 shade(vec2 frag, vec3 bg) {
  vec2 sp = (frag - uCenter) / uScale;
  vec3 rd = normalize(uFwd + sp.x * uRight + sp.y * uUp);
  vec3 ro = uCam;

  // Nothing happens outside the scatter: there the bench is as painted.
  vec3 er = vec3(uExt.x + 2.6, 2.6, uExt.y + 2.6);
  vec3 eo = (ro - vec3(0.0, 0.5, 0.0)) / er;
  vec3 ed = rd / er;
  float ea = dot(ed, ed);
  float eb = dot(eo, ed);
  float ec = dot(eo, eo) - 1.0;
  if (eb * eb - ea * ec < 0.0) return bg;

  vec3 emerald = uAccent * 1.5 + vec3(0.03, 0.1, 0.06);

  // The nearest pill along this ray, if any.
  float best = 1e9;
  vec3 hp = vec3(0.0);
  vec4 hPos = vec4(0.0);
  vec4 hRot = vec4(0.0, 0.0, 0.0, 1.0);
  vec4 hDim = vec4(0.0);
  vec4 hTone = vec4(0.0);
  vec4 hAux = vec4(0.0);
  float hIndex = -1.0;
  float pix = 1.0 / uScale;
  for (int i = 0; i < N; i++) {
    vec3 oc = ro - uPos[i].xyz;
    float b = dot(oc, rd);
    float c = dot(oc, oc) - uPos[i].w * uPos[i].w;
    float h = b * b - c;
    if (h <= 0.0) continue;
    h = sqrt(h);
    float t0 = max(-b - h, 0.0);
    float t1 = -b + h;
    if (t0 > best) continue;
    vec3 lo = qinv(uRot[i], oc);
    vec3 ld = qinv(uRot[i], rd);
    float t = t0;
    for (int s = 0; s < 34; s++) {
      float d = sdPill(lo + ld * t, uDim[i]);
      if (d < 0.0012 + 0.35 * pix * t) {
        if (t < best) {
          best = t;
          hp = lo + ld * t;
          hPos = uPos[i];
          hRot = uRot[i];
          hDim = uDim[i];
          hTone = uTone[i];
          hAux = uAux[i];
          hIndex = float(i);
        }
        break;
      }
      t += d * 0.92;
      if (t > t1) break;
    }
  }

  if (hIndex >= 0.0) {
    // On a pill.
    vec2 e = vec2(1.0, -1.0) * 0.0018;
    vec3 nl = normalize(
      e.xyy * sdPill(hp + e.xyy, hDim) +
      e.yyx * sdPill(hp + e.yyx, hDim) +
      e.yxy * sdPill(hp + e.yxy, hDim) +
      e.xxx * sdPill(hp + e.xxx, hDim));
    vec3 n = qrot(hRot, nl);
    vec3 p = ro + rd * best;
    vec3 v = -rd;

    float picked = hTone.w;
    float kind = hDim.w;
    vec3 base = hTone.rgb;
    if (kind > 1.5 && kind < 2.5) base = mix(hTone.rgb, hAux.rgb, smoothstep(-0.012, 0.012, hp.x - hDim.z));
    vec3 green = emerald;
    if (kind > 1.5 && kind < 2.5) green = mix(emerald * 1.12 + 0.05, emerald * 0.62, smoothstep(-0.012, 0.012, hp.x - hDim.z));
    vec3 albedo = mix(base, green, picked);

    float shadow = 1.0;
    for (int j = 0; j < N; j++) {
      if (float(j) == hIndex) continue;
      shadow *= lit(p + n * 0.01, uPos[j], uRot[j], uDim[j], uAux[j].w);
    }

    float gloss = kind < 1.5 ? 0.0 : 1.0;
    gloss = mix(gloss, 1.0, picked * 0.7);
    float ndl = dot(n, uLight);
    float wrap = clamp(ndl * 0.55 + 0.45, 0.0, 1.0);
    float key = wrap * wrap * mix(0.35, 1.0, shadow);
    float sky = 0.5 + 0.5 * n.y;
    float under = clamp(-n.y, 0.0, 1.0) * clamp(1.0 - p.y * 0.9, 0.0, 1.0);
    float contact = clamp(0.62 + p.y * 1.4, 0.0, 1.0);
    // A second, softer light from the front and the right fills the near side.
    float fill = clamp(dot(n, normalize(vec3(0.55, 0.35, 0.76))) * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = albedo * (0.62 * mix(0.8, 1.0, sky) + 0.5 * key + 0.09 * fill * fill);
    col *= mix(contact, 1.0, 0.4);
    col += albedo * uGround * under * 0.22;
    // The cool of the bench in the shaded side, so white pills are not grey.
    col = mix(col, col * mix(vec3(1.0), uGround * uGround, 0.9), 1.0 - key);

    vec3 hv = normalize(uLight + v);
    float spec = pow(max(dot(n, hv), 0.0), mix(18.0, 90.0, gloss)) * mix(0.1, 0.85, gloss) * shadow;
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    col += spec;
    // A glossy pill catches light at its edge; a chalky one turns away into
    // shade there, which keeps a white tablet's outline against the bench.
    col += rim * 0.2 * gloss * mix(vec3(1.0), albedo + 0.25, 0.5);
    col *= 1.0 - (1.0 - gloss) * 0.26 * pow(1.0 - max(dot(n, v), 0.0), 1.8);

    if (kind > 2.5) {
      // A softgel lets the light through.
      float thru = pow(clamp(dot(rd, uLight) * 0.5 + 0.5, 0.0, 1.0), 2.0);
      col += albedo * (0.3 + 0.5 * thru) * (1.0 - rim) * 0.5;
    }
    // A picked pill glows a little from within.
    col += emerald * picked * hAux.w * (0.1 + 0.22 * rim);
    return clamp(col, 0.0, 1.0);
  }

  // On the bench.
  if (rd.y >= -0.001) return bg;
  float tg = -ro.y / rd.y;
  vec3 p = ro + rd * tg;
  float shadow = 1.0;
  float amber = 0.0;
  float glow = 0.0;
  float tested = 0.0;
  for (int j = 0; j < N; j++) {
    float l = lit(p + vec3(0.0, 0.004, 0.0), uPos[j], uRot[j], uDim[j], uAux[j].w);
    // A softgel's shadow is half light.
    if (uDim[j].w > 2.5) {
      amber += (1.0 - l) * (1.0 - uTone[j].w);
      l = mix(l, 1.0, 0.45);
    }
    tested += (1.0 - l) * uTone[j].w;
    shadow *= l;
    vec2 dxz = p.xz - uPos[j].xz;
    glow += uAux[j].w * exp(-dot(dxz, dxz) / 1.3);
  }
  float dark = 1.0 - shadow;
  // The bench is a shade deeper where the pills lie, so the white ones
  // stand off it, and is as painted beyond.
  vec2 q = p.xz / (uExt + 2.2);
  vec3 col = mix(bg, bg * vec3(0.9, 0.955, 0.925), 0.9 * exp(-dot(q, q) * 2.2));
  col = mix(col, mix(uInk, uAccent, 0.4), dark * 0.36);
  col = mix(col, mix(uGround, uAmber, 0.62), clamp(amber, 0.0, 1.0) * 0.4);
  col = mix(col, mix(uGround, emerald, 0.55), clamp(tested, 0.0, 1.0) * 0.3);
  col = mix(col, mix(uGround, emerald, 0.5), clamp(glow, 0.0, 1.0) * 0.34);
  // Out to the painted bench before the scatter ends.
  return mix(col, bg, smoothstep(0.62, 1.0, length(q)));
}

void main() {
  // The bench is soft already: one reading of it serves all four samples.
  vec3 bg = bench(gl_FragCoord.xy);
  vec3 col = vec3(0.0);
  if (uAA > 1.5) {
    col += shade(gl_FragCoord.xy + vec2(-0.25, -0.125), bg);
    col += shade(gl_FragCoord.xy + vec2(0.125, -0.25), bg);
    col += shade(gl_FragCoord.xy + vec2(0.25, 0.125), bg);
    col += shade(gl_FragCoord.xy + vec2(-0.125, 0.25), bg);
    col *= 0.25;
  } else {
    col = shade(gl_FragCoord.xy, bg);
  }
  // A grain finer than one step of colour, so the long fades do not band.
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(col + (grain - 0.5) / 255.0, 1.0);
}
`;

/** "#eef5f0" as three numbers from 0 to 1. */
function rgb(hex: string, fallback: Vec3): Vec3 {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A turn of `angle` about `axis` (a unit vector). */
function turn(axis: Vec3, angle: number): Quat {
  const s = Math.sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
}
/** `a` after `b`: b is applied first. */
function after(a: Quat, b: Quat): Quat {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** How far off the bench a pill is, `t` seconds into its turn: 0 to 1. */
function lifted(t: number): number {
  if (t <= 0 || t >= TURN) return 0;
  if (t < RISE) return easeOut(t / RISE);
  if (t > TURN - FALL) return 1 - ramp(t, TURN - FALL, TURN);
  return 1;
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
    aa: at('uAA'),
    cam: at('uCam'),
    right: at('uRight'),
    up: at('uUp'),
    fwd: at('uFwd'),
    light: at('uLight'),
    ground: at('uGround'),
    ink: at('uInk'),
    accent: at('uAccent'),
    amber: at('uAmber'),
    ext: at('uExt'),
    pos: at('uPos'),
    rot: at('uRot'),
    dim: at('uDim'),
    tone: at('uTone'),
    aux: at('uAux'),
    wall: at('uWall'),
    glass: at('uGlass'),
    wallAt: at('uWallAt'),
    glassAt: at('uGlassAt'),
    wallPx: at('uWallPx'),
    glassPx: at('uGlassPx'),
    floor: at('uFloor'),
    fade: at('uFade'),
  };

  // The page's colours: the bench, the bottle green, emerald and amber glass.
  const ground = rgb(options.ground, [0.93, 0.96, 0.94]);
  const ink = rgb(options.text, [0.05, 0.17, 0.13]);
  const accent = rgb(options.accent, [0.04, 0.48, 0.33]);
  const amber = rgb(options.ink2, [0.77, 0.47, 0.11]);
  gl.uniform3fv(U.ground, ground);
  gl.uniform3fv(U.ink, ink);
  gl.uniform3fv(U.accent, accent);
  gl.uniform3fv(U.amber, amber);

  // The bench behind the pills: its two pictures, painted in the page's
  // colours, as textures.
  const bench = paintBench({ ground, ink, amber });
  const hang = (unit: number, plate: Plate, sampler: WebGLUniformLocation | null) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plate.canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(sampler, unit);
    return texture;
  };
  const textures = [hang(0, bench.wall, U.wall), hang(1, bench.glass, U.glass)];
  gl.uniform2f(U.wallPx, bench.wall.canvas.width, bench.wall.canvas.height);
  gl.uniform2f(U.glassPx, bench.glass.canvas.width, bench.glass.canvas.height);
  gl.uniform2f(U.floor, bench.wall.floor, bench.glass.floor);

  const white: Vec3 = [0.985, 0.99, 0.985];
  const chalk: Vec3 = [0.99, 0.975, 0.93];
  const ivory: Vec3 = [0.97, 0.95, 0.87];
  const bottle = mix(mix(ink, accent, 0.45), ground, 0.12);
  const glass = mix(amber, [1, 0.72, 0.3], 0.35);

  const random = mulberry(41);
  const jitter = (by: number) => (random() - 0.5) * 2 * by;
  // Three loose rows, back to front, as if tipped out of a tray.
  const lay = (
    kind: number,
    u: number,
    v: number,
    order: number,
    tone: Vec3,
    aux: Vec3 = white,
    small = false
  ): Pill => {
    const dims: Vec3 =
      kind === TABLET
        ? small
          ? [0.37, 0.125, 0.95]
          : [0.5, 0.155, 1.4]
        : kind === CAPLET
          ? [0.37, 0.15, 0.25]
          : kind === CAPSULE
            ? [0.36, 0.185, 0.03]
            : [0.47, 0.2, 0.27];
    const rest = dims[1] + (kind === CAPSULE ? 0.013 : 0);
    const reach =
      kind === TABLET
        ? dims[0]
        : kind === CAPLET
          ? dims[0] + dims[2]
          : kind === CAPSULE
            ? dims[0] + dims[1] + 0.013
            : dims[0];
    return {
      kind,
      u: u + jitter(0.07),
      v: v + jitter(0.09),
      dims,
      rest,
      bound: reach + 0.05,
      tone,
      aux,
      order,
      yaw: random() * Math.PI * 2,
      spin: 0,
      hover: 0,
      touched: 0,
    };
  };
  const pills: Pill[] = [
    lay(TABLET, -0.8, -0.8, 9, white),
    lay(CAPSULE, -0.26, -0.84, 4, ivory, bottle),
    lay(CAPLET, 0.3, -0.76, 0, chalk),
    lay(SOFTGEL, 0.82, -0.82, 6, glass),
    lay(CAPLET, -0.56, -0.02, 8, white),
    lay(TABLET, 0.02, 0.04, 7, chalk, white, true),
    lay(CAPSULE, 0.6, 0.0, 1, ivory, bottle),
    lay(SOFTGEL, -0.82, 0.8, 3, glass),
    lay(TABLET, -0.24, 0.84, 2, white),
    lay(CAPLET, 0.32, 0.78, 5, white),
    lay(TABLET, 0.84, 0.82, 10, white),
  ];

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = START;
  let pointer: { x: number; y: number } | null = null;

  // The view: set in `resize`, used to draw and to find the pill under the pointer.
  let cam: Vec3 = [0, 8, 8];
  let right: Vec3 = [1, 0, 0];
  let up: Vec3 = [0, 1, 0];
  let fwd: Vec3 = [0, 0, -1];
  let centre = { x: 0, y: 0 };
  let scale = 1;
  let ext = { x: 3, z: 3 };
  let rise = 1;
  let elevation = 0.6;
  let azimuth = -0.24;
  const distance = 9.5;
  // Where the bench's two pictures hang in the scene, and how large the
  // glass is drawn: set in `resize`.
  let glassAt: Vec3 = [0, 0, -5.8];
  let wallAt: Vec3 = [0, 0, -8.6];
  let glassSize = 1;
  // Where, across the canvas, the bench comes in out of the page (CSS pixels).
  let fade = { from: -1, to: 0 };
  // How far the view has leaned toward the pointer, side to side and up and down.
  const lean = { x: 0, y: 0 };

  /**
   * Stands the camera where it belongs for this moment: it drifts a little
   * on its own, and leans a little toward the pointer, so the pills are seen
   * to have depth.
   */
  const look = (atRest = false) => {
    const a = atRest ? azimuth : azimuth + 0.05 * Math.sin(time * 0.19) + lean.x;
    const e = atRest ? elevation : elevation + 0.02 * Math.sin(time * 0.13) + lean.y;
    cam = [
      distance * Math.sin(a) * Math.cos(e),
      distance * Math.sin(e),
      distance * Math.cos(a) * Math.cos(e),
    ];
    fwd = norm([-cam[0], 0.3 - cam[1], -cam[2]]);
    right = norm(cross(fwd, [0, 1, 0]));
    up = cross(right, fwd);
  };

  const pos = new Float32Array(N * 4);
  const rot = new Float32Array(N * 4);
  const dim = new Float32Array(N * 4);
  const tone = new Float32Array(N * 4);
  const aux = new Float32Array(N * 4);

  /** Where a point of the scene falls on the canvas, in CSS pixels. */
  const project = (p: Vec3) => {
    const v: Vec3 = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]];
    const z = dot(v, fwd);
    return {
      x: centre.x + (scale * dot(v, right)) / z,
      y: centre.y - (scale * dot(v, up)) / z,
      size: scale / z,
    };
  };

  /**
   * Sizes and places the view so that the pills, lying at rest, fill `box`
   * (CSS pixels) and sit in the middle of it.
   */
  const fit = (box: { left: number; right: number; top: number; bottom: number }) => {
    look(true);
    centre = { x: 0, y: 0 };
    scale = 1;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const pill of pills) {
      const on = project([pill.u * ext.x, pill.rest, pill.v * ext.z]);
      const reach = pill.bound * on.size;
      x0 = Math.min(x0, on.x - reach);
      x1 = Math.max(x1, on.x + reach);
      y0 = Math.min(y0, on.y - reach * 0.8);
      y1 = Math.max(y1, on.y + reach * 0.8);
    }
    scale = Math.min((box.right - box.left) / (x1 - x0), (box.bottom - box.top) / (y1 - y0));
    centre = {
      x: (box.left + box.right) / 2 - (scale * (x0 + x1)) / 2,
      y: (box.top + box.bottom) / 2 - (scale * (y0 + y1)) / 2,
    };
    look();
  };

  const scene: Scene = {
    // The third pill is at the top of its rise, two already picked behind it.
    stillAt: 0.8,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      const phone = width < 768;
      // The camera stands low enough to see along the bench to the glass and
      // the wall behind the pills. On a phone the bench is a band across the
      // top of the first screen, with the pills in its lower half; on a wider
      // screen it stands to the right of the text, the pills below the
      // middle and the glass above them.
      elevation = phone ? 0.52 : 0.6;
      azimuth = phone ? -0.16 : -0.24;
      ext = phone ? { x: 3.0, z: 2.05 } : { x: 2.7, z: 2.6 };
      rise = phone ? 0.72 : 1.05;
      if (phone) {
        fit({
          left: 0.06 * width,
          right: 0.94 * width,
          top: 0.212 * screen,
          bottom: 0.347 * screen,
        });
      } else {
        // A narrow screen's text column comes further across, so the pills
        // keep further right there.
        const wide = Math.min(1, Math.max(0, (width - 1024) / 416));
        fit({
          left: width * (0.6 - 0.04 * wide),
          right: width * (0.985 - 0.005 * wide),
          top: 0.43 * screen,
          bottom: 0.82 * screen,
        });
      }
      // The glass stands on the bench behind the pills, and the wall behind
      // that, both straight back from where the camera rests. A phone's band
      // is short, so its glass is smaller.
      const back: Vec3 = [-Math.sin(azimuth), 0, -Math.cos(azimuth)];
      const side: Vec3 = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
      const stand = (far: number, across: number): Vec3 => [
        back[0] * far + side[0] * across,
        0,
        back[2] * far + side[2] * across,
      ];
      glassAt = stand(5.8, 0);
      wallAt = stand(8.6, 0);
      glassSize = phone ? 0.8 : 1;
      // On a phone the bench runs the whole width. Beside the text column
      // (58% of the width, 780 at most) it starts where the text ends and is
      // whole by the pills.
      const from = Math.max(Math.min(780, 0.58 * width) - 40, Math.min(0.5 * width, 864));
      fade = phone ? { from: -1, to: 0 } : { from, to: from + 0.12 * width };
    },
    step(dt) {
      time += dt;
      const at = pointer;
      const ease = Math.min(1, dt * 2.2);
      lean.x +=
        ((at ? Math.max(-0.5, Math.min(0.5, (at.x - centre.x) / width)) * 0.16 : 0) - lean.x) *
        ease;
      lean.y +=
        ((at ? Math.max(-0.5, Math.min(0.5, (at.y - centre.y) / height)) * 0.1 : 0) - lean.y) *
        ease;
      look();
      // The pill under the pointer, if any.
      let under = -1;
      if (at) {
        let nearest = Infinity;
        pills.forEach((pill, i) => {
          const on = project([pill.u * ext.x, pill.rest, pill.v * ext.z]);
          const d = Math.hypot(at.x - on.x, at.y - on.y) / on.size;
          if (d < 0.85 && d < nearest) {
            nearest = d;
            under = i;
          }
        });
      }
      const round = time % CYCLE;
      if (round < dt) pills.forEach((pill) => (pill.touched = 0));
      pills.forEach((pill, i) => {
        pill.hover += ((i === under ? 1 : 0) - pill.hover) * Math.min(1, dt * 4.5);
        if (pill.hover > 0.5) pill.touched = 1;
        const up = Math.max(lifted(round - pill.order * STEP), easeOut(pill.hover));
        pill.spin += dt * 0.75 * up;
      });
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      const round = time % CYCLE;
      // Every pill goes back to its own colour as the bench clears.
      const clearing = 1 - ramp(round, CYCLE - CLEAR, CYCLE - 0.3);
      // How far a lifted pill tips to face the reader: further, the lower the camera.
      const facing = 0.62 + 0.6 * Math.max(0, 0.86 - elevation);
      pills.forEach((pill, i) => {
        const since = round - pill.order * STEP;
        const up = Math.max(lifted(since), easeOut(pill.hover));
        const picked =
          Math.max(ramp(since, 0.05, 0.85), pill.touched || easeOut(pill.hover)) * clearing;
        const bob = Math.sin(time * 1.6 + i) * 0.045 * up;
        pos.set([pill.u * ext.x, pill.rest + up * rise + bob, pill.v * ext.z, pill.bound], i * 4);
        // It lies at its own angle; lifted, it turns slowly and tips its face to the reader.
        const lying = turn([0, 1, 0], pill.yaw + pill.spin);
        const tip = turn(right, up * (facing + 0.06 * Math.sin(time * 1.1 + i * 2)));
        rot.set(after(tip, lying), i * 4);
        dim.set([...pill.dims, pill.kind], i * 4);
        tone.set([...pill.tone, picked], i * 4);
        aux.set([...pill.aux, up], i * 4);
      });
      // The light comes low from behind and to the left, and drifts a little,
      // so the shadows on the bench are never quite still.
      const sway = 0.14 * Math.sin(time * 0.23);
      gl.uniform3fv(U.light, norm([-0.52 + sway, 0.6, -0.5 - 0.4 * sway]));
      gl.uniform2f(U.center, centre.x * dpr, (height - centre.y) * dpr);
      gl.uniform1f(U.scale, scale * dpr);
      // On a screen of one pixel per point, four samples smooth the pills' edges.
      gl.uniform1f(U.aa, dpr < 1.5 ? 2 : 1);
      gl.uniform3fv(U.cam, cam);
      gl.uniform3fv(U.right, right);
      gl.uniform3fv(U.up, up);
      gl.uniform3fv(U.fwd, fwd);
      gl.uniform2f(U.ext, ext.x, ext.z);
      gl.uniform4fv(U.pos, pos);
      gl.uniform4fv(U.rot, rot);
      gl.uniform4fv(U.dim, dim);
      gl.uniform4fv(U.tone, tone);
      gl.uniform4fv(U.aux, aux);
      // Each picture of the bench hangs from its own point of the scene, so
      // the glass and the wall shift by different amounts as the view moves.
      const hangAt = (to: WebGLUniformLocation | null, plate: Plate, from: Vec3, size: number) => {
        const on = project(from);
        const unit = on.size * size * dpr;
        gl.uniform4f(
          to,
          on.x * dpr,
          (height - on.y) * dpr,
          1 / (unit * plate.width),
          1 / (unit * plate.height)
        );
      };
      hangAt(U.wallAt, bench.wall, wallAt, 1);
      hangAt(U.glassAt, bench.glass, glassAt, glassSize);
      gl.uniform2f(U.fade, fade.from * dpr, fade.to * dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };

  return play(canvas, scene, options);
};
