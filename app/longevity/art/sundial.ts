import { clamp01, play, type HeroStart, type Scene } from './scene';
import { CROWN, FLOOR, SHAPE_GLSL, STAND } from './sundial-shape';

/**
 * A candidate figure for the hero: a human who is the pointer of a sundial.
 * One standing figure in clear glass, on a low plinth, with the hours marked
 * on the floor in an arc in front of it. A light moves round behind it as the
 * day passes, and its shadow, the hand of the clock, sweeps the marks from
 * the first to the last: the ordinary day, which ends at a heavier mark.
 * There the day does not end. The light turns coral-gold and keeps moving,
 * and new hours appear in gold past the old dial's last one, one after
 * another, with the shadow sweeping on over them. Then the light goes down,
 * the gold hours go with it, and the day starts again. The pointer moves the
 * light: over the dial, the shadow swings to lie toward the cursor, and
 * carried past the last mark it brings out gold hours, which stay a while.
 *
 * It is one fragment shader over the whole canvas. The figure is a signed
 * distance (`sundial-shape.ts`): a ray that meets the glass goes on through
 * the wall and out of the far one. The floor is the page's own ground, so
 * the picture fades into the page with no edge. A point on it is in shadow
 * if a ray from it toward the light meets the figure; the hours are drawn
 * on it by angle and distance from where the figure stands.
 */

type Vec3 = [number, number, number];

const DEG = Math.PI / 180;
/** The marks: the ordinary day's are 0 to `LAST`, the gold ones go on to `END`. */
const LAST = 11;
const END = 19;
/**
 * The turn between one mark and the next: where there is room, and at its
 * least. The first mark lies `LEAD` turns left of straight toward the viewer,
 * so the whole dial, gold hours and all, is spread evenly in front.
 */
const TURN = 4.5 * DEG;
const TURN_MIN = 3 * DEG;
const LEAD = 9.55;
/** Seconds the shadow takes from one mark to the next, in the day and past it. */
const PACE = 0.7;
const PACE_GOLD = 0.85;
/** Seconds the shadow rests on the last gold hour, and the light takes to go down or come up. */
const REST = 2.4;
const DUSK = 1;
/** Where the day is when the figure first shows, so a visitor soon sees it run on. */
const START = 7.2;
/** How tall the figure stands above the floor. */
const HEIGHT = CROWN - FLOOR;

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
// How many canvas pixels a line one CSS pixel wide is, here: fewer where the
// picture is small, so the marks do not run together.
uniform float uDpr;
uniform vec3 uCam, uRight, uUp, uFwd;
// The room's own light, which does not move, and the way to the one that does.
uniform vec3 uLight, uSun;
uniform vec3 uGround, uInk, uGold, uSky;
// The dial: the radius of its ring, the first mark's angle, the turn between
// marks, and how far out the floor is drawn.
uniform vec4 uDial;
// The day: the hour the shadow lies on, the hour the dial has grown to, how
// gold the light is, and how much light there is.
uniform vec4 uDay;

const float FLOOR = ${f(FLOOR)};
const float STAND = ${f(STAND)};
const float LAST = ${f(LAST)};
const float END = ${f(END)};
const float BOUND_R = 0.57;
const float BOUND_LO = ${f(FLOOR - 0.004)};
const float BOUND_HI = ${f(CROWN + 0.02)};
const vec3 WINDOW = vec3(-0.659967, 0.339983, 0.669966);

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
${SHAPE_GLSL}
// The plinth the figure stands on: a low disc on a wider one.
float sdPlinth(vec3 p) {
  float far = p.y - STAND;
  if (far > 0.03) return far;
  float r = length(p.xz);
  vec2 w = abs(vec2(r, p.y - (STAND - 0.019))) - vec2(0.285, 0.012);
  float top = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - 0.007;
  vec2 v = abs(vec2(r, p.y - ${f((STAND - 0.036 + FLOOR) / 2)})) - vec2(0.365, ${f((STAND - 0.036 - FLOOR) / 2 - 0.009)});
  float base = length(max(v, 0.0)) + min(max(v.x, v.y), 0.0) - 0.009;
  return min(top, base);
}

vec3 nGlass(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * sdGlass(p + e.xyy) + e.yyx * sdGlass(p + e.yyx) +
    e.yxy * sdGlass(p + e.yxy) + e.xxx * sdGlass(p + e.xxx));
}

vec3 nPlinth(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * sdPlinth(p + e.xyy) + e.yyx * sdPlinth(p + e.yyx) +
    e.yxy * sdPlinth(p + e.yxy) + e.xxx * sdPlinth(p + e.xxx));
}

// Where a ray is inside the figure's bounding cylinder: (near, far).
vec2 bound(vec3 ro, vec3 rd) {
  float a = dot(rd.xz, rd.xz);
  float b = dot(ro.xz, rd.xz);
  float c = dot(ro.xz, ro.xz) - BOUND_R * BOUND_R;
  float h = b * b - a * c;
  if (h < 0.0 || a < 1e-6) return vec2(1.0, -1.0);
  h = sqrt(h);
  float t0 = (-b - h) / a;
  float t1 = (-b + h) / a;
  float inv = 1.0 / (abs(rd.y) < 1e-5 ? 1e-5 : rd.y);
  float y0 = (BOUND_LO - ro.y) * inv;
  float y1 = (BOUND_HI - ro.y) * inv;
  return vec2(max(max(t0, min(y0, y1)), 0.0), min(t1, max(y0, y1)));
}

// The colour of the light: daylight, or gold past the day's end.
vec3 sunlight() {
  return mix(mix(uSky, vec3(1.0), 0.6), uGold, uDay.z);
}

// What the glass mirrors: a dim blue room, lighter overhead, with a tall
// soft window to the left and a thin strip of light to the right.
vec3 room(vec3 d) {
  vec3 col = uGround * mix(0.12, 0.6, smoothstep(-0.7, 0.9, d.y));
  vec3 wx = normalize(cross(vec3(0.0, 1.0, 0.0), WINDOW));
  vec3 wy = cross(WINDOW, wx);
  float facing = dot(d, WINDOW);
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

// How much of the moving light reaches a point on the floor: 1 lit, 0 in
// the figure's shadow.
float shadow(vec3 p) {
  // The plinth's two discs, worked out where the ray to the light crosses
  // the height of each one's top.
  float t1 = (STAND - 0.036 - p.y) / uSun.y;
  float t2 = (STAND - p.y) / uSun.y;
  float plinth = min(
    smoothstep(0.35, 0.385, length(p.xz + uSun.xz * t1)),
    smoothstep(0.27, 0.3, length(p.xz + uSun.xz * t2)));
  vec2 tb = bound(p, uSun);
  if (tb.x > tb.y) return plinth;
  // The figure itself stands above the plinth.
  float res = 1.0;
  float t = max(tb.x, t2);
  float before = 1e9;
  for (int i = 0; i < 44; i++) {
    float d = sdWhole(p + uSun * t);
    if (d < 0.001) {
      res = 0.0;
      break;
    }
    // Where the ray came closest between this step and the last, so the
    // shadow's edge has no rings in it.
    float y = d * d / (2.0 * before);
    float e = sqrt(max(d * d - y * y, 0.0));
    res = min(res, 26.0 * e / max(t - t2 - y, 0.001));
    before = d;
    t += clamp(d, 0.012, 0.3);
    if (res < 0.01 || t > tb.y) break;
  }
  res = clamp(res, 0.0, 1.0);
  return min(plinth, res * res * (3.0 - 2.0 * res));
}

// The floor: the page's ground, lit where the light falls and dark in the
// figure's shadow, with the hours marked on it.
vec3 floorAt(vec3 ro, vec3 rd) {
  vec3 col = uGround;
  if (rd.y > -0.001) return col;
  float t = (FLOOR - ro.y) / rd.y;
  vec3 p = ro + rd * t;
  float r = length(p.xz);
  if (r > uDial.w) return col;
  float R = uDial.x;
  float fade = 1.0 - smoothstep(R + 0.5, uDial.w, r);
  float day = uDay.w;

  // How much floor one pixel covers here, out from the figure and round it.
  float px = t / (uScale * uDist);
  vec2 out2 = p.xz / max(r, 1e-4);
  vec2 view = normalize(rd.xz + vec2(0.0, -1e-5));
  float along = dot(out2, view);
  float across = out2.x * view.y - out2.y * view.x;
  float steep = max(-rd.y, 0.05);
  float fr = px * length(vec2(along / steep, across));
  float ft = px * length(vec2(across / steep, along));

  // Where this is on the dial: its hour, and the nearest mark.
  float h = (atan(p.x, p.z) - uDial.y) / uDial.z;
  float n = floor(h + 0.5);
  float off = abs(h - n) * uDial.z * r;
  float grown = clamp(uDay.y, LAST, END);

  // The light lies in a soft pool round the figure, toward the light and
  // behind the figure from its shadow.
  float lit = shadow(p);
  vec2 lee = p.xz + 0.5 * R * normalize(uSun.xz);
  float pool = exp(-dot(lee, lee) / (0.8 * R * R));
  col += sunlight() * (0.05 + 0.05 * uDay.z) * pool * day * lit * fade;
  // The stretch the dial has grown is lit gold: a wedge of warm light from
  // the figure's feet out past the new hours, brightest along the ring.
  float wedge = smoothstep(LAST - 0.2, LAST + 0.6, h)
    * (1.0 - smoothstep(grown + 0.15, grown + 1.0, h))
    * smoothstep(0.0, 0.7, grown - LAST);
  float span = smoothstep(0.2 * R, 0.8 * R, r) * (1.0 - smoothstep(R + 0.42, R + 0.95, r));
  float band = exp(-(r - R - 0.16) * (r - R - 0.16) / 0.07);
  float gilded = wedge * (0.2 * span + 0.3 * band) * fade;
  col = col * (1.0 - 0.35 * gilded) + uGold * gilded * (0.25 + 0.75 * lit);
  // The shadow lies over all of it.
  float under = 1.0 - smoothstep(0.3, 0.62, r);
  col *= 1.0 - 0.58 * (1.0 - lit) * day * fade - 0.3 * under * under;

  // The hours: a ring, and a mark for each. The first is a little heavier
  // and the last of the ordinary day is a stop, tall and thick, that crosses
  // the ring. Past it, the gold ones the day has reached, heavier and
  // longer than the white.
  float isGold = step(LAST + 0.5, n);
  float isStop = abs(n - LAST) < 0.5 ? 1.0 : 0.0;
  float isFirst = abs(n) < 0.5 ? 1.0 : 0.0;
  float shown = (n < -0.5 || n > END + 0.5)
    ? 0.0
    : mix(1.0, smoothstep(n - 0.75, n - 0.15, uDay.y), isGold);
  // The mark the shadow lies on is struck: brighter, and a little longer.
  float struck = exp(-(n - uDay.x) * (n - uDay.x) / 0.16) * day;
  float from = R - 0.1 * isStop;
  float to = R + mix(mix(mix(0.2, 0.3, isFirst), 0.46, isStop), 0.36, isGold) * (0.3 + 0.7 * shown)
    + 0.05 * struck;
  float halfw = mix(mix(mix(1.5, 2.0, isFirst), 2.8, isStop), 2.3, isGold) * uDpr;
  float tick = clamp(0.5 + (halfw * ft - off) / ft, 0.0, 1.0)
    * clamp(0.5 + (0.5 * (to - from) - abs(r - 0.5 * (from + to))) / fr, 0.0, 1.0);
  float ring = clamp(0.5 + (0.9 * uDpr * fr - abs(r - R)) / fr, 0.0, 1.0);
  float ringGold = clamp(0.5 + (1.4 * uDpr * fr - abs(r - R)) / fr, 0.0, 1.0);
  float perHour = uDial.z * r / ft;
  float inDay = clamp(0.5 + h * perHour, 0.0, 1.0) * clamp(0.5 + (LAST - h) * perHour, 0.0, 1.0);
  float inGold = clamp(0.5 + (h - LAST) * perHour, 0.0, 1.0)
    * clamp(0.5 + (grown - h) * perHour, 0.0, 1.0)
    * smoothstep(LAST, LAST + 0.3, uDay.y);
  vec3 chalk = mix(uSky, vec3(1.0), 0.9);
  vec3 gilt = mix(uGold, vec3(1.0, 0.95, 0.85), 0.14 + 0.3 * struck);
  // A gold hour glows on the floor round it.
  float beside = max(abs(r - 0.5 * (from + to)) - 0.5 * (to - from), 0.0);
  float halo = exp(-(off * off + beside * beside) / 0.004) * isGold * shown;
  col += uGold * (0.2 + 0.2 * struck) * halo * fade;
  col = mix(col, chalk,
    max(ring * inDay * 0.62, tick * (1.0 - isGold) * shown * (0.9 + 0.1 * struck)) * fade);
  col = mix(col, gilt, max(ringGold * inGold * 0.95, tick * isGold * shown) * fade);
  return col;
}

vec3 shadePlinth(vec3 p, vec3 rd) {
  vec3 n = nPlinth(p);
  float dif = max(dot(n, uLight), 0.0);
  float sky = 0.5 + 0.5 * n.y;
  float near = clamp(sdGlass(p + n * 0.07) / 0.07, 0.0, 1.0);
  float ao = 0.55 + 0.45 * near;
  vec3 base = mix(uSky, uInk, 0.55);
  vec3 col = base * (0.26 + 0.22 * sky + 0.56 * dif) * ao;
  col = mix(col, uGround * 1.2, 0.4 * (1.0 - sky));
  vec3 h = normalize(uLight - rd);
  col += 0.26 * pow(max(dot(n, h), 0.0), 60.0);
  float facing = max(dot(n, -rd), 0.0);
  float rim = pow(1.0 - facing, 3.0);
  col += uSky * 0.1 * rim;
  // Glazed: it mirrors the window a little.
  col += min(room(reflect(rd, n)) * (0.025 + 0.4 * pow(1.0 - facing, 5.0)), vec3(0.5));
  // The moving light on its top, gold past the day's end.
  col = mix(col, col * mix(vec3(1.0), uGold * 1.25, 0.36), uDay.z * max(n.y, 0.0) * uDay.w);
  return col;
}

vec3 render(vec2 frag) {
  vec2 s = (frag - uCenter) / uScale;
  vec3 rd = normalize(uFwd * uDist + uRight * s.x + uUp * s.y);
  vec3 ro = uCam;
  vec2 tb = bound(ro, rd);
  if (tb.x > tb.y) return floorAt(ro, rd);

  // To the glass or the plinth.
  float pixel = 1.0 / (uScale * uDist);
  float t = tb.x;
  float what = -1.0;
  float miss = 1e3;
  float missWhat = 0.0;
  for (int i = 0; i < 90; i++) {
    vec3 p = ro + rd * t;
    float dg = sdGlass(p);
    float df = sdPlinth(p);
    float d = min(dg, df);
    float cover = d / (pixel * t);
    if (cover < miss) {
      miss = cover;
      missWhat = dg < df ? 0.0 : 1.0;
    }
    if (d < 0.0007) {
      what = dg < df ? 0.0 : 1.0;
      break;
    }
    t += max(d, 0.001);
    if (t > tb.y) break;
  }
  if (what < -0.5) {
    // A near miss softens the outline.
    vec3 col = floorAt(ro, rd);
    float edge = clamp(1.0 - miss, 0.0, 1.0);
    vec3 line = missWhat < 0.5 ? mix(uSky, vec3(1.0), 0.35) : mix(uSky, uInk, 0.3) * 0.8;
    return mix(col, line, edge * (missWhat < 0.5 ? 0.5 : 0.75));
  }
  vec3 p = ro + rd * t;
  if (what > 0.5) return shadePlinth(p, rd);

  vec3 n = nGlass(p);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);

  // Through the wall. A ray near the outline never reaches the hollow: it
  // only runs along inside the wall and comes out again.
  float ti = t + 0.002;
  float hollow = 0.0;
  for (int i = 0; i < 40; i++) {
    float g = sdGlass(ro + rd * ti);
    if (g > 0.0) break;
    if (g + WALL < -0.0013) {
      hollow = 1.0;
      break;
    }
    ti += max(g + WALL + 0.002, 0.0008);
  }

  // Across the hollow to the far wall.
  float far = 0.0;
  if (hollow > 0.5) {
    for (int i = 0; i < 48; i++) {
      float wall = -(sdGlass(ro + rd * ti) + WALL);
      if (wall < 0.0012) {
        far = 1.0;
        break;
      }
      ti += wall;
    }
  }

  // What is seen through it: the plinth behind, or the floor.
  vec3 col = floorAt(ro, rd);
  float tf = ti + 0.03;
  for (int i = 0; i < 24; i++) {
    vec3 b = ro + rd * tf;
    float d = sdPlinth(b);
    if (d < 0.001) {
      col = mix(col, shadePlinth(b, rd), 0.5);
      break;
    }
    tf += d;
    if (tf > tb.y) break;
  }
  if (far > 0.5) {
    // The far wall mirrors the room too, more faintly.
    vec3 nb = -nGlass(ro + rd * ti);
    float fb = 0.03 + 0.97 * pow(1.0 - clamp(dot(nb, -rd), 0.0, 1.0), 5.0);
    col += room(reflect(rd, nb)) * fb * 0.4;
  }

  // The glass itself: a faint veil, the room mirrored in it, and its wall
  // seen along its length at the outline, where it gathers light on the
  // side the window is and goes dim on the other.
  float rim = pow(1.0 - ndv, 3.0);
  float side = 0.5 + 0.5 * dot(n, WINDOW);
  col = mix(col, uSky, 0.03 + 0.05 * rim);
  col *= 1.0 - 0.22 * rim * (1.0 - side);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  col += min(room(reflect(rd, n)) * fresnel, vec3(0.8));
  float edge = 1.0 - hollow;
  col = mix(col, mix(mix(uSky, vec3(1.0), 0.5), uGold, 0.5 * uDay.z),
    (0.12 + 0.44 * side * side) * edge + 0.08 * rim);
  // The moving light catches the edges that face it.
  float toSun = smoothstep(-0.3, 0.7, dot(n, uSun));
  col += sunlight() * (0.16 + 0.3 * uDay.z) * toSun * (0.4 * edge + 0.6 * rim) * uDay.w;
  return col;
}

void main() {
  vec3 col = render(gl_FragCoord.xy);
  if (uAA > 1.5) {
    col = 0.5 * (col + render(gl_FragCoord.xy + vec2(0.5, 0.37)));
  }
  col += (hash(vec3(gl_FragCoord.xy, 7.0)) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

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

const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

/** Where the room's own light comes from. */
const LIGHT = norm([-0.24, 0.9, 0.42]);
/** How far off the view stands. */
const DISTANCE = 14;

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
    dpr: at('uDpr'),
    cam: at('uCam'),
    right: at('uRight'),
    up: at('uUp'),
    fwd: at('uFwd'),
    sun: at('uSun'),
    dial: at('uDial'),
    day: at('uDay'),
  };

  // The page's colours: the cyanotype ground, the white line, the lighter
  // blue line, and the coral-gold that means renewed.
  gl.uniform3fv(at('uGround'), rgb(options.ground, [0.075, 0.243, 0.557]));
  gl.uniform3fv(at('uInk'), rgb(options.text, [0.953, 0.969, 1]));
  gl.uniform3fv(at('uGold'), rgb(options.accent, [1, 0.678, 0.4]));
  gl.uniform3fv(at('uSky'), rgb(options.ink2, [0.486, 0.737, 0.969]));
  gl.uniform3fv(at('uLight'), LIGHT);

  let width = 1;
  let height = 1;
  let dpr = 1;
  /** Where the figure stands on the canvas, and how large a unit is there. */
  let centre = { x: 0, y: 0 };
  let scale = 100;
  /** The first mark's angle and the turn between marks, as the space allows. */
  let first = -LEAD * TURN;
  let turn = TURN;
  /** The radius of the ring of hours, and how high the view and the light stand. */
  let ring = 2;
  let elevation = 0.6;
  let sunHeight = 55 * DEG;
  /** The view: where it stands and the three directions of its frame. */
  let cam: Vec3 = [0, 0, DISTANCE];
  let right: Vec3 = [1, 0, 0];
  let up: Vec3 = [0, 1, 0];
  let fwd: Vec3 = [0, 0, -1];
  let pointer: { x: number; y: number } | null = null;

  // The day.
  /** The mark the shadow lies on, counted from the first. */
  let hour = START;
  /** The hour the dial has grown to: gold marks show up to here. */
  let reach = START;
  /** How long the shadow has been back inside what the dial has grown to. */
  let lingered = 0;
  let warm = 0;
  let light = 1;
  let part: 'day' | 'rest' | 'dusk' | 'dawn' = 'day';
  let rested = 0;

  /** The hour under a point of the canvas, if it is on the dial. */
  function hourAt(x: number, y: number): number | null {
    const sx = (x - centre.x) / scale;
    const sy = (centre.y - y) / scale;
    const d = norm([
      fwd[0] * DISTANCE + right[0] * sx + up[0] * sy,
      fwd[1] * DISTANCE + right[1] * sx + up[1] * sy,
      fwd[2] * DISTANCE + right[2] * sx + up[2] * sy,
    ]);
    if (d[1] > -0.02) return null;
    const t = (FLOOR - cam[1]) / d[1];
    const px = cam[0] + d[0] * t;
    const pz = cam[2] + d[2] * t;
    const r = Math.hypot(px, pz);
    const angle = Math.atan2(px, pz);
    // On the floor round the dial, and not behind the figure.
    if (r < 0.5 || r > ring + 1.1 || Math.abs(angle) > 2.1) return null;
    return Math.max(-0.4, Math.min(END + 0.25, (angle - first) / turn));
  }

  const scene: Scene = {
    // The shadow lies on the fifth gold hour, past the old dial's last mark.
    stillAt: (LAST - START) * PACE + 5.3 * PACE_GOLD,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      const phone = width < 768;
      // The space the layout leaves: on a phone the top of the first
      // screen, under the logo's row and above the text's scrim; otherwise
      // right of the text column and clear of the right edge.
      const left = phone ? 0.03 * width : Math.min(780, 0.58 * width) + 0.012 * width;
      const rightEdge = phone ? 0.97 * width : width - Math.max(14, 0.012 * width);
      const top = phone ? Math.max(64, 0.078 * visible) : 0.085 * visible;
      const bottom = phone ? 0.325 * visible : 0.95 * visible;
      const wide = rightEdge - left;
      const tall = bottom - top;
      // A phone's band is wide and low, so the view is lower there and the
      // dial lies flatter.
      elevation = phone ? 0.25 : 0.54;
      const se = Math.sin(elevation);
      const crown = HEIGHT * Math.cos(elevation) + 0.12;
      const least = phone ? 2.4 : 2.15;
      const most = phone ? 3.0 : 2.6;
      // Where the space is narrow, the hours sit closer together round the
      // ring, so the figure can stand larger.
      const fits = (wide * (crown + least * se)) / (tall * least);
      turn = Math.max(TURN_MIN, Math.min(TURN, Math.asin(Math.min(1, fits / 2)) / LEAD));
      first = -LEAD * turn;
      const span = Math.sin(-first) + Math.sin(first + END * turn);
      // The dial as large as makes the picture fill its space both ways,
      // within what still reads as a person and their shadow.
      let outer = (wide * crown) / (tall * span - wide * se);
      if (!(outer > 0)) outer = most;
      outer = Math.max(least, Math.min(most, outer));
      ring = outer - 0.5;
      // Things nearer the view are a little larger: leave room for that.
      scale = 0.91 * Math.min(wide / (span * outer), tall / (crown + outer * se));
      const across = span * outer * scale;
      const down = (crown + outer * se) * scale;
      centre = {
        x: left + (wide - across) / 2 + Math.sin(-first) * outer * scale,
        y: top + (tall - down) / 2 + crown * scale,
      };
      // The light stands so that the shadow's head lies across the marks.
      sunHeight = Math.atan2(HEIGHT, ring + 0.3);
      const ce = Math.cos(elevation);
      const away: Vec3 = [0, se, ce];
      fwd = [-away[0], -away[1], -away[2]];
      right = norm(cross(fwd, [0, 1, 0]));
      up = cross(right, fwd);
      cam = [away[0] * DISTANCE, FLOOR + away[1] * DISTANCE, away[2] * DISTANCE];
    },
    step(dt) {
      const held = pointer ? hourAt(pointer.x, pointer.y) : null;
      if (held != null) {
        // The pointer moves the light: the shadow swings to lie toward it.
        hour = ease(hour, held, 0.16, dt);
        light = Math.min(1, light + dt / DUSK);
        part = 'day';
      } else if (part === 'day') {
        hour += dt / (hour < LAST ? PACE : PACE_GOLD);
        if (hour >= END) {
          hour = END;
          part = 'rest';
          rested = 0;
        }
      } else if (part === 'rest') {
        rested += dt;
        if (rested > REST) part = 'dusk';
      } else if (part === 'dusk') {
        // The light goes down, and the gold hours with it.
        light -= dt / DUSK;
        reach = Math.max(LAST - 0.5, reach - (dt / DUSK) * (END - LAST + 1));
        if (light <= 0) {
          light = 0;
          hour = -0.5;
          reach = hour;
          part = 'dawn';
        }
      } else {
        light += dt / DUSK;
        hour += dt / PACE;
        if (light >= 1) {
          light = 1;
          part = 'day';
        }
      }

      // The dial grows as the shadow passes its last mark. Carried back, the
      // gold hours stay a while and then go, the furthest first.
      if (part !== 'dusk') {
        if (hour >= reach) {
          reach = hour;
          lingered = 0;
        } else {
          lingered += dt;
          if (lingered > 3) reach = Math.max(hour, reach - 2.5 * dt);
        }
      }
      warm = ease(warm, smooth(hour - (LAST - 0.1)), 0.35, dt);
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      const angle = first + hour * turn;
      const cs = Math.cos(sunHeight);
      gl.uniform3fv(U.cam, cam);
      gl.uniform3fv(U.right, right);
      gl.uniform3fv(U.up, up);
      gl.uniform3fv(U.fwd, fwd);
      gl.uniform3f(U.sun, -Math.sin(angle) * cs, Math.sin(sunHeight), -Math.cos(angle) * cs);
      gl.uniform1f(U.dist, DISTANCE);
      gl.uniform2f(U.center, centre.x * dpr, (height - centre.y) * dpr);
      gl.uniform1f(U.scale, scale * dpr);
      gl.uniform1f(U.aa, dpr < 1.5 ? 2 : 1);
      gl.uniform1f(U.dpr, dpr * Math.max(0.6, Math.min(1, scale / 150)));
      gl.uniform4f(U.dial, ring, first, turn, ring + 1.5);
      gl.uniform4f(U.day, hour, reach, warm, smooth(light));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };

  return play(canvas, scene, options);
};
