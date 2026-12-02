import {
  ALONG,
  BAND,
  BREAK_COUNT,
  CORNER,
  END,
  EXTENT,
  FLOOR,
  FOOT,
  HALF,
  LEAN,
  LIFT,
  MAX_STRANDS,
  S_CORNER,
  WALL,
  bakeMap,
  makeStrands,
  nearestOn,
  reach,
  strokeAt,
  strokeDistance,
} from './kintsugi-cracks';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The hero's figure, option D: a porcelain tea bowl, mended the kintsugi
 * way. It stands on the page's blue, turning slowly, seen from above its
 * rim. Time cracks it: a break starts at the rim and spreads as fine dark
 * lines. Then gold runs along the break and stays, and the bowl is more
 * beautiful than before it broke. After a while the seam fades into the
 * porcelain and another break begins elsewhere, so at any moment the bowl
 * carries some open cracks and some gold. The pointer mends: a crack under
 * it turns to gold, which runs on along the break from there.
 *
 * The bowl is one shape marched in the fragment shader (`kintsugi-cracks.ts`
 * has its profile). The cracks are a map of distances on the bowl laid
 * flat, baked once; each frame only tells the shader how far every crack
 * has spread and how much of it is gold. Everything but the pointer's
 * mending is a function of the time, so any moment can be drawn as a still.
 */

type Vec3 = [number, number, number];

/** One break's round, in seconds: it spreads, lies open, is gilded, holds, and fades. */
const ROUND = 40;
const SPREAD = 6;
const GILD_AT = 12;
const GILD = 5;
const HEAL_AT = 31;
const HEAL = 4;
/** When each break's round begins, so they follow one another round the bowl. */
const PHASE = [17.5, 1.5, 25.5, 33.5, 9.5];
/** How far the bowl is turned when the play starts: an open crack faces the reader, gold to either side. */
const TURNED = 1.76;
/** One turn of the bowl, in seconds. */
const TURN = 96;
/** How fast gold runs along a crack from where the pointer touched it, in bowl units a second. */
const RUN = 0.42;
/** How near a crack the pointer has to come to mend it, on the bowl laid flat. */
const REACH = 0.2;

/** The camera looks at this point from `DISTANCE` away, from this far above the table (radians). */
const TARGET: Vec3 = [0, 0.52, 0];
const DISTANCE = 7.5;
const ELEVATION = 0.6;
/** A ball round the bowl: nothing is marched outside it. */
const BALL = 1.27;

const f = (n: number) => n.toFixed(5);

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
#define NS ${MAX_STRANDS}
uniform vec2 uCenter;
uniform float uScale, uAA, uDist, uTurn, uTexel;
uniform vec3 uCam, uRight, uUp, uFwd, uLight;
uniform vec3 uGround, uWhite, uGold, uInk;
uniform sampler2D uMap;
uniform vec4 uState[NS];
uniform vec4 uMore[NS];
uniform vec3 uTouch;

const float FLOOR = ${f(FLOOR)};
const float CORNER = ${f(CORNER)};
const float LEAN = ${f(LEAN)};
const float WALL = ${f(WALL)};
const float HALF = ${f(HALF)};
const float LIFT = ${f(LIFT)};
const vec2 END = vec2(${f(END[0])}, ${f(END[1])});
const vec2 ALONG = vec2(${f(ALONG[0])}, ${f(ALONG[1])});
const float S_CORNER = ${f(S_CORNER)};
const float EXTENT = ${f(EXTENT)};
const float BAND = ${f(BAND)};
const vec3 FOOT = vec3(${f(FOOT.r)}, ${f(FOOT.w)}, ${f(FOOT.h)});
const vec3 BALL_AT = vec3(${f(TARGET[0])}, ${f(TARGET[1])}, ${f(TARGET[2])});
const float BALL = ${f(BALL)};

float below(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }

// The bowl's profile: a floor, a round corner and a leaning wall, as one stroke.
float stroke(vec2 q) {
  float d = length(vec2(max(q.x - FLOOR, 0.0), q.y));
  vec2 c = q - vec2(FLOOR, CORNER);
  if (c.x >= 0.0 && dot(c, ALONG) <= 0.0) d = min(d, abs(length(c) - CORNER));
  vec2 w = q - END;
  return min(d, length(w - ALONG * clamp(dot(w, ALONG), 0.0, WALL)));
}

// The bowl on its foot ring, standing on y = 0.
float map(vec3 p) {
  vec2 q = vec2(length(p.xz), p.y);
  float bowl = stroke(q - vec2(0.0, LIFT)) - HALF;
  vec2 b = abs(q - vec2(FOOT.x, FOOT.z * 0.5)) - vec2(FOOT.y - 0.012, FOOT.z * 0.5 - 0.012);
  float foot = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.012;
  float k = 0.035;
  float h = clamp(0.5 + 0.5 * (foot - bowl) / k, 0.0, 1.0);
  return mix(foot, bowl, h) - k * h * (1.0 - h);
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0012, -0.0012);
  return normalize(
    e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)
  );
}

float shadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.02;
  for (int i = 0; i < 30; i++) {
    float h = map(ro + rd * t);
    res = min(res, 7.0 * h / t);
    t += clamp(h, 0.018, 0.2);
    if (res < 0.004 || t > 3.4) break;
  }
  return clamp(res, 0.0, 1.0);
}

float occlusion(vec3 p, vec3 n) {
  float occ = 0.0;
  float w = 1.0;
  for (int i = 1; i <= 4; i++) {
    float h = 0.07 * float(i);
    occ += (h - map(p + n * h)) * w;
    w *= 0.6;
  }
  return clamp(1.0 - 1.6 * occ, 0.0, 1.0);
}

float unpack(vec2 lowHigh) { return (lowHigh.y * 65280.0 + lowHigh.x * 255.0) / 65535.0; }

vec3 shade(vec3 p, vec3 n, vec3 rd, float t) {
  vec3 v = -rd;
  float lit = shadow(p + n * 0.012, uLight);
  float ao = occlusion(p, n);

  // Where on the bowl this is: how far along its stroke, and round its axis.
  float azimuth = atan(p.z, p.x);
  vec2 q = vec2(length(p.xz), p.y - LIFT);
  vec2 w = q - END;
  vec2 c = q - vec2(FLOOR, CORNER);
  float along = dot(w, ALONG);
  float s;
  float radius;
  float outside;
  vec2 dir;
  if (along > 0.0) {
    s = S_CORNER + min(along, WALL);
    dir = ALONG;
    radius = END.x + (s - S_CORNER) * ALONG.x;
    outside = dot(w, vec2(ALONG.y, -ALONG.x));
  } else if (c.x > 0.0) {
    float ph = clamp(atan(c.x, -c.y), 0.0, LEAN);
    s = FLOOR + CORNER * ph;
    dir = vec2(cos(ph), sin(ph));
    radius = FLOOR + CORNER * sin(ph);
    outside = length(c) - CORNER;
  } else {
    s = clamp(q.x, 0.0, FLOOR);
    dir = vec2(1.0, 0.0);
    radius = s;
    outside = -q.y;
  }

  // Glazed porcelain: sky from above, the page's blue from below, one soft
  // lamp, and the lamp's window and a rim of sky in the glaze.
  vec3 sky = vec3(0.93, 0.96, 1.0);
  vec3 bounce = uGround * 1.25 + 0.12;
  vec3 ambient = mix(bounce, sky, smoothstep(0.0, 1.0, n.y * 0.4 + 0.6));
  float facing = dot(n, uLight);
  float wrap = clamp(facing * 0.45 + 0.55, 0.0, 1.0);
  vec3 glaze = uWhite;
  // A cobalt line under the lip and a finer one below it, outside only.
  float band = max(
    below(0.011, 0.014, abs(s - (S_CORNER + WALL - 0.105))),
    0.8 * below(0.0035, 0.006, abs(s - (S_CORNER + WALL - 0.15)))
  ) * smoothstep(0.0, 0.01, outside);
  glaze = mix(glaze, uGround * 0.85, band * 0.9);
  // Inside the bowl the porcelain lights itself: its shade is paler than outside.
  float hollow = below(-0.012, 0.0, outside);
  vec3 col = glaze * (
    ambient * (0.5 + 0.08 * wrap) * ao +
    vec3(0.86, 0.91, 1.0) * 0.1 * hollow +
    vec3(1.0, 0.98, 0.95) * clamp(facing, 0.0, 1.0) * lit * 0.44
  );
  vec3 h = normalize(uLight + v);
  vec3 r = reflect(rd, n);
  vec3 lx = normalize(cross(uLight, vec3(0.0, 1.0, 0.0)));
  vec3 ly = cross(lx, uLight);
  float window = below(0.2, 0.3, abs(dot(r, lx))) * below(0.09, 0.17, abs(dot(r, ly))) * step(0.0, dot(r, uLight));
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  col += vec3(1.0) * (window * 0.17 + pow(max(dot(n, h), 0.0), 140.0) * 0.55) * lit;
  col += mix(sky, bounce, clamp(-r.y, 0.0, 1.0)) * fresnel * 0.2 * ao;

  // The bowl laid flat, and the nearest crack on it.
  float turned = azimuth - uTurn;
  vec2 spoke = vec2(cos(turned), sin(turned));
  vec2 laid = s * spoke;
  col += uGold * uTouch.z * 0.12 * exp(-dot(laid - uTouch.xy, laid - uTouch.xy) / 0.06);
  vec2 uv = laid / (2.0 * EXTENT) + 0.5;
  vec4 m = texture2D(uMap, uv);
  float far = unpack(m.rg);
  // No crack is drawn on the foot ring: it stands under the stroke, where the map does not reach.
  if (far > 0.999 || p.y < LIFT - HALF + 0.004) return col;

  // The map's distances are on the flat disc, where a ring of the bowl is
  // drawn longer than it is; this brings them back to the bowl's own.
  float e = uTexel * 1.5;
  vec2 g = vec2(
    unpack(texture2D(uMap, uv + vec2(e, 0.0)).rg) - unpack(texture2D(uMap, uv - vec2(e, 0.0)).rg),
    unpack(texture2D(uMap, uv + vec2(0.0, e)).rg) - unpack(texture2D(uMap, uv - vec2(0.0, e)).rg)
  );
  float steep = length(g);
  vec2 away = steep > 0.00001 ? g / steep : spoke;
  float squeeze = s > 0.02 ? radius / s : 1.0;
  float ar = dot(away, spoke);
  float at = dot(away, vec2(-spoke.y, spoke.x));
  float d = far * BAND / sqrt(ar * ar + at * at / (squeeze * squeeze));
  vec3 es = vec3(dir.x * cos(azimuth), dir.y, dir.x * sin(azimuth));
  vec3 et = vec3(-sin(azimuth), 0.0, cos(azimuth));
  vec3 off = normalize(es * ar + et * (at / squeeze));

  // Which crack, how far along it, and what has happened to it.
  float code = unpack(m.ba) * float(NS);
  float id = floor(code);
  float a = clamp((code - id - 0.002) / 0.996, 0.0, 1.0);
  vec4 st = vec4(0.0);
  vec4 mo = vec4(0.0, 0.0, 0.0, 1.0);
  for (int i = 0; i < NS; i++) {
    if (float(i) == id) {
      st = uState[i];
      mo = uMore[i];
    }
  }
  float len = mo.w;
  float px = t / (uScale * uDist);
  float soft = 0.012 / len;

  // The crack: a hairline that tapers to its tip.
  float cracked = below(st.x - soft, st.x, a);
  float tip = pow(clamp((st.x - a) * len / 0.16, 0.0, 1.0), 0.6);
  float hair = (0.0036 + 0.0014 * sin(a * len * 38.0 + id * 2.1)) * tip;
  float wide = max(hair, px * 0.6);
  float crack = below(wide - px * 0.7, wide + px * 0.7, d) * cracked * hair / wide;

  // The gold: from the break's start, and from wherever the pointer touched.
  float fromStart = below(st.y - soft, st.y, a);
  float fromTouch = smoothstep(st.z - soft, st.z, a) * below(st.w, st.w + soft, a);
  float gilt = max(fromStart, fromTouch) * cracked;
  float swell = max(
    clamp((st.y - a) * len / 0.14, 0.0, 1.0) * fromStart,
    clamp(min(a - st.z, st.w - a) * len / 0.14, 0.0, 1.0) * fromTouch
  );
  float seam = 0.0185 * (0.4 + 0.6 * smoothstep(0.0, 1.0, swell));
  seam *= 0.9 + 0.14 * sin(a * len * 8.0 + id * 1.3);
  seam *= 0.3 + 0.7 * below(1.0 - 0.12 / len, 1.0, a);
  seam *= 1.0 - mo.x;
  float gold = below(seam - px, seam + px, d) * gilt * below(0.75, 1.0, mo.x);

  // Lacquer stands a little proud of the glaze: a round bead of gold, dark
  // at its edges and pale along its crown, that catches the lamp.
  float bead = clamp(d / max(seam, 0.0001), 0.0, 1.0);
  vec3 nb = normalize(n + off * bead * 1.1);
  vec3 rb = reflect(rd, nb);
  float catches = clamp(dot(nb, uLight), 0.0, 1.0) * lit;
  vec3 dim = uGold * vec3(0.68, 0.48, 0.27);
  vec3 bright = mix(uGold, vec3(1.0, 0.9, 0.62), 0.45);
  float crown = (1.0 - bead) * (1.0 - bead);
  vec3 metal = mix(dim, bright, smoothstep(0.0, 1.0, 0.16 + 0.5 * catches + 0.2 * (rb.y * 0.5 + 0.5) + 0.3 * crown));
  metal *= 0.78 + 0.22 * ao;
  metal += vec3(1.0, 0.95, 0.8) * pow(max(dot(nb, h), 0.0), 24.0) * (0.3 + 0.7 * lit) * 0.8;
  metal += vec3(1.0, 0.92, 0.7) * crown * 0.14;
  float glowWide = 0.08 / len;
  float glow = exp(-pow((a - st.y) / glowWide, 2.0)) * mo.y;
  glow = max(glow, max(exp(-pow((a - st.z) / glowWide, 2.0)), exp(-pow((a - st.w) / glowWide, 2.0))) * mo.z);
  metal += vec3(1.0, 0.9, 0.72) * glow * 0.55;

  float edge = below(seam, seam + 0.006 + px, d) * gilt * (1.0 - mo.x);
  col *= 1.0 - 0.12 * edge;
  col = mix(col, uInk * (0.7 + 0.3 * ao), crack * (1.0 - gilt));
  return mix(col, metal, gold);
}

// What lies under the bowl: its shadow on the page, and a little light around it.
vec4 ground(vec3 ro, vec3 rd) {
  if (rd.y > -0.001) return vec4(0.0);
  vec3 g = ro - rd * (ro.y / rd.y);
  float r2 = dot(g.xz, g.xz);
  if (r2 > 30.0) return vec4(0.0);
  float d = map(g + vec3(0.0, 0.002, 0.0));
  float lit = 1.0;
  vec3 oc = g - BALL_AT;
  float b = dot(oc, uLight);
  float disc = b * b - dot(oc, oc) + BALL * BALL;
  if (disc > 0.0 && sqrt(disc) - b > 0.0) lit = shadow(g + vec3(0.0, 0.004, 0.0), uLight);
  float contact = below(0.0, 0.34, d);
  float dark = clamp((1.0 - lit) * 0.5 + contact * contact * 0.4, 0.0, 0.78);
  float halo = 0.05 * exp(-r2 / 3.4);
  return vec4(uGround * 0.22 * dark + vec3(halo) * (1.0 - dark), dark + halo * (1.0 - dark));
}

// One ray: the bowl if it meets it, softened at its outline, over the ground.
vec4 render(vec2 frag) {
  vec2 uv = (frag - uCenter) / uScale;
  vec3 rd = normalize(uFwd * uDist + uRight * uv.x + uUp * uv.y);
  vec3 ro = uCam;
  vec3 oc = ro - BALL_AT;
  float b = dot(oc, rd);
  float disc = b * b - dot(oc, oc) + BALL * BALL;
  if (disc < 0.0) return ground(ro, rd);
  disc = sqrt(disc);
  float t = max(-b - disc, 0.0);
  float end = -b + disc;
  float near = 1000.0;
  float nearAt = t;
  bool hit = false;
  for (int i = 0; i < 96; i++) {
    float d = map(ro + rd * t);
    if (d < near * t) {
      near = d / t;
      nearAt = t;
    }
    if (d < 0.0005) {
      hit = true;
      break;
    }
    t += d * 0.92;
    if (t > end) break;
  }
  float cover = 1.0;
  if (!hit) {
    cover = below(0.0, 1.2, near * uScale * uDist);
    if (cover <= 0.0) return ground(ro, rd);
    t = nearAt;
  }
  vec3 p = ro + rd * t;
  vec3 n = normalAt(p);
  if (!hit) p -= n * map(p);
  vec3 col = shade(p, n, rd, t);
  if (cover >= 1.0) return vec4(col, 1.0);
  return vec4(col * cover, cover) + ground(ro, rd) * (1.0 - cover);
}

void main() {
  vec4 sum = vec4(0.0);
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      if (float(i) < uAA && float(j) < uAA) {
        vec2 o = uAA > 1.5 ? (vec2(float(i), float(j)) - 0.5) * 0.5 : vec2(0.0);
        sum += render(gl_FragCoord.xy + o);
      }
    }
  }
  gl_FragColor = sum / (uAA * uAA);
}
`;

/** "#133e8e" as three numbers from 0 to 1. */
function rgb(hex: string, fallback: Vec3): Vec3 {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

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

/** Where one break is in its round: how far it has spread and been gilded (in bowl units), and how far it has faded. */
function breakAt(time: number, system: number, length: number) {
  const tau = (((time + PHASE[system]) % ROUND) + ROUND) % ROUND;
  if (tau >= HEAL_AT + HEAL) return { tau, spread: 0, gold: 0, heal: 0 };
  return {
    tau,
    spread: ramp(tau, 0, SPREAD) * 1.12 * length,
    gold: ramp(tau, GILD_AT, GILD_AT + GILD) * 1.12 * length,
    heal: ramp(tau, HEAL_AT, HEAL_AT + HEAL),
  };
}

export const createHero: HeroStart = (canvas, options) => {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: true,
    premultipliedAlpha: true,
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
    dist: at('uDist'),
    turn: at('uTurn'),
    texel: at('uTexel'),
    cam: at('uCam'),
    right: at('uRight'),
    up: at('uUp'),
    fwd: at('uFwd'),
    light: at('uLight'),
    ground: at('uGround'),
    white: at('uWhite'),
    gold: at('uGold'),
    ink: at('uInk'),
    map: at('uMap'),
    state: at('uState'),
    more: at('uMore'),
    touch: at('uTouch'),
  };

  // The page's colours: its blue under the bowl and in the glaze's shade,
  // its white for the porcelain, its warm accent for the gold.
  const ground = rgb(options.ground, [0.075, 0.243, 0.557]);
  const deep = rgb(options.ground2, [0.063, 0.212, 0.475]);
  gl.uniform3fv(U.ground, ground);
  gl.uniform3fv(U.white, rgb(options.text, [0.953, 0.969, 1]));
  gl.uniform3fv(U.gold, rgb(options.accent, [1, 0.678, 0.4]));
  gl.uniform3fv(U.ink, [deep[0] * 0.28, deep[1] * 0.28, deep[2] * 0.3]);
  gl.uniform3fv(U.light, norm([-0.52, 0.7, 0.5]));
  gl.uniform1f(U.dist, DISTANCE);

  // The cracks, and the map of them the shader reads.
  const strands = makeStrands(mulberry(7));
  const reaches = Array.from({ length: BREAK_COUNT }, (_, system) => reach(strands, system));
  const size = window.innerWidth >= 768 ? 2048 : 1024;
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    size,
    size,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    bakeMap(strands, size)
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U.map, 0);
  gl.uniform1f(U.texel, 1 / size);
  gl.clearColor(0, 0, 0, 0);

  /** What the pointer has gilded of each crack: a stretch of it (0 to 1 along), growing at both ends. */
  const touched = strands.map(() => ({ on: false, lo: 2, hi: -1 }));
  const state = new Float32Array(MAX_STRANDS * 4);
  const more = new Float32Array(MAX_STRANDS * 4);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let time = 0;
  let pointer: { x: number; y: number } | null = null;
  let centre = { x: 0, y: 0 };
  let scale = 1;
  // The view leans a little toward the pointer, and the lamp's glow follows it onto the bowl.
  const lean = { x: 0, y: 0 };
  const touch = { x: 0, y: 0, on: 0 };
  let cam: Vec3 = [0, 0, 0];
  let right: Vec3 = [1, 0, 0];
  let up: Vec3 = [0, 1, 0];
  let fwd: Vec3 = [0, 0, -1];

  const look = () => {
    const az = lean.x;
    const el = ELEVATION + lean.y;
    const from: Vec3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    cam = [
      TARGET[0] + from[0] * DISTANCE,
      TARGET[1] + from[1] * DISTANCE,
      TARGET[2] + from[2] * DISTANCE,
    ];
    fwd = [-from[0], -from[1], -from[2]];
    right = norm(cross(fwd, [0, 1, 0]));
    up = cross(right, fwd);
  };

  const turnAt = () => TURNED + (time * Math.PI * 2) / TURN;

  /** Where the pointer's ray meets the bowl, on the bowl laid flat; null if it misses. */
  const meet = (x: number, y: number): [number, number] | null => {
    const u = (x - centre.x) / scale;
    const v = (centre.y - y) / scale;
    const rd = norm([
      fwd[0] * DISTANCE + right[0] * u + up[0] * v,
      fwd[1] * DISTANCE + right[1] * u + up[1] * v,
      fwd[2] * DISTANCE + right[2] * u + up[2] * v,
    ]);
    const oc: Vec3 = [cam[0] - TARGET[0], cam[1] - TARGET[1], cam[2] - TARGET[2]];
    const b = oc[0] * rd[0] + oc[1] * rd[1] + oc[2] * rd[2];
    const disc = b * b - (oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2]) + BALL * BALL;
    if (disc < 0) return null;
    let t = Math.max(0, -b - Math.sqrt(disc));
    const end = -b + Math.sqrt(disc);
    for (let i = 0; i < 80 && t < end; i += 1) {
      const px = cam[0] + rd[0] * t;
      const py = cam[1] + rd[1] * t;
      const pz = cam[2] + rd[2] * t;
      const r = Math.hypot(px, pz);
      const d = strokeDistance(r, py - LIFT) - HALF;
      if (d < 0.003) {
        const s = strokeAt(r, py - LIFT);
        const a = Math.atan2(pz, px) - turnAt();
        return [s * Math.cos(a), s * Math.sin(a)];
      }
      t += d * 0.92;
    }
    return null;
  };

  /** How far each crack has spread and been gilded at this moment (0 to 1 along it, or past 1 when done). */
  const strandAt = (i: number) => {
    const strand = strands[i];
    const round = breakAt(time, strand.system, reaches[strand.system]);
    return {
      round,
      crack: Math.min(1.25, Math.max(0, (round.spread - strand.offset) / strand.len)),
      gold: Math.min(1.25, Math.max(0, (round.gold - strand.offset) / strand.len)),
    };
  };

  /** Gold starts on crack `i` at `a` along it, or the stretch already there grows to take it in. */
  const gild = (i: number, a: number) => {
    const mark = touched[i];
    if (!mark.on) {
      mark.on = true;
      mark.lo = a - 0.004;
      mark.hi = a + 0.004;
    } else if (a > mark.lo - 0.2 && a < mark.hi + 0.2) {
      mark.lo = Math.min(mark.lo, a);
      mark.hi = Math.max(mark.hi, a);
    }
  };

  const scene: Scene = {
    // Gold is halfway along the crack that faces the reader; two seams are
    // already gold, and one crack lies open.
    stillAt: 4.5,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      // The bowl is about 2.2 across and 1.75 tall as seen, its middle a
      // little above the point the camera looks at.
      if (width < 768) {
        // A phone: the bowl in the top of the first screen, under the bar.
        scale = Math.min((0.84 * width) / 2.2, (0.27 * visible) / 1.7);
        centre = { x: 0.5 * width, y: 0.2 * visible + 0.16 * scale };
      } else {
        // Wider: right of the text column and clear of it, in the middle of the first screen.
        const left = Math.min(780, 0.58 * width) + 12;
        const edge = width - Math.max(40, 0.06 * width);
        scale = Math.min((edge - left) / 2.34, (0.66 * visible) / 1.75, 420);
        centre = { x: (left + edge) / 2 - 0.04 * scale, y: 0.5 * visible + 0.2 * scale };
      }
      look();
    },
    step(dt) {
      time += dt;
      const ease = Math.min(1, dt * 2.4);
      const p = pointer;
      lean.x +=
        ((p ? Math.max(-1, Math.min(1, (p.x - centre.x) / (2.4 * scale))) * 0.14 : 0) - lean.x) *
        ease;
      lean.y +=
        ((p ? Math.max(-1, Math.min(1, (p.y - centre.y) / (2.4 * scale))) * 0.07 : 0) - lean.y) *
        ease;
      look();

      const flat = p ? meet(p.x, p.y) : null;
      touch.on += ((flat ? 1 : 0) - touch.on) * Math.min(1, dt * 5);
      if (flat) {
        touch.x = flat[0];
        touch.y = flat[1];
      }

      strands.forEach((strand, i) => {
        const now = strandAt(i);
        const mark = touched[i];
        // A break that has faded and begun again has forgotten the pointer.
        if (now.round.tau >= HEAL_AT + HEAL || now.crack <= 0) {
          mark.on = false;
          mark.lo = 2;
          mark.hi = -1;
          return;
        }
        if (flat && now.round.tau < HEAL_AT) {
          const near = nearestOn(strand, flat[0], flat[1]);
          if (near.distance < REACH && near.at < now.crack - 0.02) gild(i, near.at);
        }
        if (!mark.on) return;
        const grow = (RUN * dt) / strand.len;
        mark.lo = Math.max(-0.1, mark.lo - grow);
        mark.hi = Math.min(Math.min(1.2, now.crack), mark.hi + grow);
        // Gold runs on into the crack this one forks from, and into those that fork from it.
        if (mark.lo <= 0 && strand.parent >= 0) gild(strand.parent, strand.at);
        strands.forEach((other, j) => {
          if (other.parent === i && other.at > mark.lo && other.at < mark.hi) gild(j, 0);
        });
      });
    },
    draw() {
      strands.forEach((strand, i) => {
        const now = strandAt(i);
        const mark = touched[i];
        state.set([now.crack, now.gold, mark.on ? mark.lo : 2, mark.on ? mark.hi : -1], i * 4);
        const running = now.gold > 0 && now.gold < 1.05 ? 1 : 0;
        const spreading =
          mark.on && (mark.lo > -0.05 || mark.hi < Math.min(1.05, now.crack)) ? 1 : 0;
        more.set([now.round.heal, running, spreading, strand.len], i * 4);
      });
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // Only the bowl, its shadow and the light around it are drawn.
      const x0 = Math.max(0, Math.floor((centre.x - 3.4 * scale) * dpr));
      const x1 = Math.min(canvas.width, Math.ceil((centre.x + 3.4 * scale) * dpr));
      const y0 = Math.max(0, Math.floor((height - centre.y - 2.6 * scale) * dpr));
      const y1 = Math.min(canvas.height, Math.ceil((height - centre.y + 2.4 * scale) * dpr));
      if (x1 <= x0 || y1 <= y0) return;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
      gl.uniform2f(U.center, centre.x * dpr, (height - centre.y) * dpr);
      gl.uniform1f(U.scale, scale * dpr);
      // On a screen of one pixel per point, four samples smooth the bowl's edges.
      gl.uniform1f(U.aa, dpr < 1.5 ? 2 : 1);
      gl.uniform1f(U.turn, turnAt());
      gl.uniform3fv(U.cam, cam);
      gl.uniform3fv(U.right, right);
      gl.uniform3fv(U.up, up);
      gl.uniform3fv(U.fwd, fwd);
      gl.uniform4fv(U.state, state);
      gl.uniform4fv(U.more, more);
      gl.uniform3f(U.touch, touch.x, touch.y, touch.on);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };

  return play(canvas, scene, options);
};
