import { clamp01, play, type HeroStart, type Scene } from './scene';

/**
 * A candidate figure for the hero: a glass hourglass. Blue-white sand runs
 * down from the upper bulb in a thin stream and piles in the lower one. Every
 * so often time turns: the stream goes coral-gold from the pile upward, the
 * sand runs back up through the waist and wells out gold on top, and then it
 * cools to white and falls again. The pointer turns time itself: while it is
 * near the glass the sand keeps rising, until the upper bulb is nearly full
 * and holds there, warm; the view also leans a little toward the pointer.
 *
 * It is one fragment shader over the whole canvas. The glass is a surface of
 * revolution (a sphere and a round cone, mirrored at the waist) marched as a
 * signed distance, with a plate at each end and three posts; a ray that
 * meets the glass goes on through the wall and is marched again inside, to
 * the sand or out of the far wall. The sand is never grains: it is the
 * inside of the glass below a surface (a funnel above, a pile below) and a
 * thin cylinder between them. The floor is the page's own ground, so the
 * figure fades into the page with no edge; a dial is drafted on it around
 * the base, as on the blueprint, and goes gold while time runs back.
 */

type Vec3 = [number, number, number];

/** The glass, in its own units: it stands 2 tall, from plate to plate. */
const WALL = 0.015;
const BULB_Y = 0.555;
const BULB_R = 0.405;
/** The round cone from the waist up into the bulb. */
const CONE_R1 = 0.0485;
const CONE_R2 = 0.27;
const CONE_H = 0.36;
const CONE_B = (CONE_R1 - CONE_R2) / CONE_H;
const CONE_A = Math.sqrt(1 - CONE_B * CONE_B);
const BLEND = 0.16;
/** The inside of a bulb ends here, just under its plate. */
const INSIDE_TOP = 0.935;
const FLOOR = -1.022;

/** The share of the sand in the upper bulb: where time turns on its own, and where it stops. */
const LOW = 0.44;
const HIGH = 0.62;
const FULL = 0.9;
/** How fast the share changes, per second, falling and rising. */
const DOWN = 0.026;
const UP = 0.06;
/** The sand fills this much of one bulb. */
const SAND = 0.58;
/** Seconds before the first turn, so a visitor sees one straight away. */
const FIRST_TURN = 1.2;

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** The glass's outline: `r` from the axis, `ym` the height above the waist (see `mirror` in the shader). */
function glass2d(r: number, ym: number): number {
  const bulb = Math.hypot(r, ym - BULB_Y) - BULB_R;
  const k = -CONE_B * r + CONE_A * ym;
  let cone: number;
  if (k < 0) cone = Math.hypot(r, ym) - CONE_R1;
  else if (k > CONE_A * CONE_H) cone = Math.hypot(r, ym - CONE_H) - CONE_R2;
  else cone = CONE_A * r + CONE_B * ym - CONE_R1;
  return smin(bulb, cone, BLEND);
}

/**
 * How wide the inside of a bulb is at each height above the waist, and how
 * much it holds below that height, so the sand's two levels can be found
 * from the share in each bulb.
 */
const STEPS = 256;
const inner = new Float32Array(STEPS + 1);
const held = new Float32Array(STEPS + 1);
for (let i = 0; i <= STEPS; i += 1) {
  const y = (i / STEPS) * INSIDE_TOP;
  const ym = Math.sqrt(y * y + 0.0009) - 0.03;
  let lo = 0;
  let hi = 0.5;
  if (glass2d(0, ym) + WALL >= 0) hi = 0;
  for (let n = 0; n < 24 && hi > 0; n += 1) {
    const mid = (lo + hi) / 2;
    if (glass2d(mid, ym) + WALL < 0) lo = mid;
    else hi = mid;
  }
  inner[i] = hi > 0 ? (lo + hi) / 2 : 0;
  if (i > 0) {
    const mean = (inner[i] * inner[i] + inner[i - 1] * inner[i - 1]) / 2;
    held[i] = held[i - 1] + (Math.PI * mean * INSIDE_TOP) / STEPS;
  }
}
const BULB = held[STEPS];

/** The height above the waist below which a bulb holds `volume`, and how wide it is there. */
function level(volume: number): { y: number; r: number } {
  let lo = 0;
  let hi = STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (held[mid] < volume) lo = mid;
    else hi = mid;
  }
  const span = held[hi] - held[lo];
  const f = span > 0 ? clamp01((volume - held[lo]) / span) : 0;
  return {
    y: ((lo + f) / STEPS) * INSIDE_TOP,
    r: inner[lo] + (inner[hi] - inner[lo]) * f,
  };
}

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
uniform vec3 uCam, uRight, uUp, uFwd, uLight;
uniform vec3 uGround, uInk, uGold, uSky;
// The sand above: its level, the slope of its funnel, the height of the gold
// welling up, how wide the bulb is at the level.
uniform vec4 uTop;
// The sand below: its level, the slope of its pile, the depth of the hollow
// the rising sand leaves, how wide the bulb is at the level.
uniform vec4 uBot;
// The stream: its radius, how far its grain has run, how far up it has
// turned gold (0 at the pile, 1 at the waist), its lower end.
uniform vec4 uStream;
// Gold: in the pile, on top, how wide on top, and over all.
uniform vec4 uGlow;

const float WALL = ${f(WALL)};
const float FLOOR = ${f(FLOOR)};
const float PI = 3.14159265;
const float BOUND_R = 0.69;
const float BOUND_Y = 1.03;
const float DIAL = 0.92;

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

// The height above the waist, either way, flat where the two bulbs meet so
// the waist is a smooth throat and not a crease.
float mirror(float y) {
  return sqrt(y * y + 0.0009) - 0.03;
}

// The glass's outline: q is (distance from the axis, height above the waist).
float glass2d(vec2 q) {
  float bulb = length(q - vec2(0.0, ${f(BULB_Y)})) - ${f(BULB_R)};
  float k = dot(q, vec2(${f(-CONE_B)}, ${f(CONE_A)}));
  float cone = k < 0.0
    ? length(q) - ${f(CONE_R1)}
    : (k > ${f(CONE_A * CONE_H)}
      ? length(q - vec2(0.0, ${f(CONE_H)})) - ${f(CONE_R2)}
      : dot(q, vec2(${f(CONE_A)}, ${f(CONE_B)})) - ${f(CONE_R1)});
  return smin(bulb, cone, ${f(BLEND)});
}

float sdGlass(vec3 p) {
  return glass2d(vec2(length(p.xz), mirror(p.y)));
}

// A plate at each end and three posts between them.
float sdFrame(vec3 p) {
  float r = length(p.xz);
  float ya = abs(p.y);
  // Far from the plates and from the ring the posts stand on, a lower bound will do.
  float far = min(abs(r - 0.53) - 0.032, 0.92 - ya);
  if (far > 0.03) return far;
  vec2 w = abs(vec2(r, ya - 0.985)) - vec2(0.6, 0.022);
  float plate = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - 0.015;
  // A foot under each plate's rim, so the plate is not a plain disc.
  vec2 v = abs(vec2(r - 0.53, ya - 0.94)) - vec2(0.045, 0.012);
  float foot = length(max(v, 0.0)) + min(max(v.x, v.y), 0.0) - 0.008;
  float a = atan(p.z, p.x) - ${f(Math.PI / 6)};
  a = mod(a + PI / 3.0, 2.0 * PI / 3.0) - PI / 3.0;
  vec2 c = r * vec2(cos(a), sin(a)) - vec2(0.53, 0.0);
  // Each post swells a little at its middle and has a collar at each end.
  float girth = 0.0165 + 0.003 * cos(p.y * 1.6) + 0.011 * smoothstep(0.84, 0.92, ya);
  float post = max(length(c) - girth, ya - 0.95);
  return min(min(plate, foot), post);
}

float topSurface(float r) {
  return uTop.x + uTop.y * (sqrt(r * r + 0.0016) - 0.667 * uTop.w)
    + uTop.z * exp(-r * r / 0.012);
}

float botSurface(float r) {
  return uBot.x - uBot.y * (sqrt(r * r + 0.0016) - 0.667 * uBot.w)
    - uBot.z * exp(-r * r / 0.008);
}

// The sand: x is the distance, y is which part (0 above, 1 below, 2 the
// stream). g is glass2d at p.
vec2 sdSand(vec3 p, float g) {
  float r = length(p.xz);
  float inside = g + WALL;
  // Under the waist the sand above ends in a short spout, which the stream leaves.
  float top = max(max(inside, (p.y - topSurface(r)) * 0.62), (min(1.5 * r - 0.085, -0.012) - p.y) * 0.5);
  float bot = max(max(inside, (p.y - botSurface(r)) * 0.62), p.y);
  // The stream's edge wavers as the sand runs.
  float girth = uStream.x * (0.9 + 0.2 * noise(vec3(0.0, p.y * 6.0 - uStream.y * 0.4, 1.7)));
  float stream = uStream.x < 0.002 ? 1.0 : max(max(r - girth, p.y + 0.02), uStream.w - p.y);
  vec2 res = vec2(top, 0.0);
  if (bot < res.x) res = vec2(bot, 1.0);
  if (stream < res.x) res = vec2(stream, 2.0);
  return res;
}

vec3 nGlass(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * sdGlass(p + e.xyy) + e.yyx * sdGlass(p + e.yyx) +
    e.yxy * sdGlass(p + e.yxy) + e.xxx * sdGlass(p + e.xxx));
}

vec3 nFrame(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * sdFrame(p + e.xyy) + e.yyx * sdFrame(p + e.yyx) +
    e.yxy * sdFrame(p + e.yxy) + e.xxx * sdFrame(p + e.xxx));
}

float sandAt(vec3 p) {
  return sdSand(p, sdGlass(p)).x;
}

vec3 nSand(vec3 p) {
  const vec2 e = vec2(0.002, -0.002);
  return normalize(
    e.xyy * sandAt(p + e.xyy) + e.yyx * sandAt(p + e.yyx) +
    e.yxy * sandAt(p + e.yxy) + e.xxx * sandAt(p + e.xxx));
}

// Where a ray is inside the hourglass's bounding cylinder: (near, far).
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
  float y0 = (-BOUND_Y - ro.y) * inv;
  float y1 = (BOUND_Y - ro.y) * inv;
  return vec2(max(max(t0, min(y0, y1)), 0.0), min(t1, max(y0, y1)));
}

// What the glass mirrors: a dim blue room, lighter overhead, with a tall
// soft window to the left and a thin strip of light to the right.
vec3 room(vec3 d) {
  vec3 col = uGround * mix(0.12, 0.6, smoothstep(-0.7, 0.9, d.y));
  vec3 w = normalize(vec3(-0.66, 0.34, 0.67));
  vec3 wx = normalize(cross(vec3(0.0, 1.0, 0.0), w));
  vec3 wy = cross(w, wx);
  float facing = dot(d, w);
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

// How much of the light reaches a point on the floor: 1 lit, 0 in shadow.
float shadow(vec3 p) {
  vec2 tb = bound(p, uLight);
  if (tb.x > tb.y) return 1.0;
  float res = 1.0;
  float t = max(tb.x, 0.02);
  for (int i = 0; i < 20; i++) {
    vec3 q = p + uLight * t;
    float d = min(sdGlass(q), sdFrame(q));
    res = min(res, 7.0 * d / t);
    t += clamp(d, 0.035, 0.25);
    if (res < 0.01 || t > tb.y) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

// The squared distance from a ray to the stretch of the axis between two heights.
float toAxis(vec3 ro, vec3 rd, float lo, float hi) {
  float b = rd.y;
  float den = max(1.0 - b * b, 1e-4);
  float sc = (b * ro.y - dot(rd, ro)) / den;
  vec3 c = ro + rd * sc;
  c.y -= clamp(c.y, lo, hi);
  return dot(c, c);
}

// The floor and the air: the page's ground, with the hourglass's shadow,
// the light its bulbs gather, and the gold it throws when time turns.
vec3 backdrop(vec3 ro, vec3 rd) {
  vec3 col = uGround;
  if (rd.y > -0.001) return col;
  float t = (FLOOR - ro.y) / rd.y;
  vec3 p = ro + rd * t;
  float r = length(p.xz);
  if (r > 2.4) return col;
  float fade = 1.0 - smoothstep(0.8, 2.3, r);
  float lit = shadow(p + vec3(0.0, 0.003, 0.0));
  float under = 1.0 - smoothstep(0.5, 0.92, r);
  float dark = 0.27 * (1.0 - lit) * fade + 0.34 * under * under;
  // Light gathered by each bulb falls as a soft bright spot inside the shadow.
  vec3 c1 = cross(vec3(0.0, ${f(BULB_Y)}, 0.0) - p, uLight);
  vec3 c2 = cross(vec3(0.0, ${f(-BULB_Y)}, 0.0) - p, uLight);
  float gather = exp(-dot(c1, c1) / 0.016) + exp(-dot(c2, c2) / 0.016);
  col *= 1.0 - dark;
  col += mix(uSky, vec3(1.0), 0.3) * 0.085 * gather * fade * (1.0 - lit);
  col += uGold * uGlow.w * (0.13 * exp(-r * r / 0.5) * (1.0 - 0.7 * under)
    + 0.16 * exp(-dot(c2, c2) / 0.03) * fade);

  // Drafted on the floor around it, as on the blueprint: a dial with a mark
  // for each hour. It goes gold while time runs back.
  float px = t / (uScale * uDist);
  vec2 out2 = p.xz / max(r, 1e-4);
  vec2 view = normalize(rd.xz);
  float along = dot(out2, view);
  float across = out2.x * view.y - out2.y * view.x;
  float steep = max(-rd.y, 0.05);
  float fr = px * length(vec2(along / steep, across));
  float ft = px * length(vec2(across / steep, along));
  float ring = clamp(0.5 + (0.6 * fr - abs(r - DIAL)) / fr, 0.0, 1.0);
  float turn = atan(p.z, p.x) * (12.0 / (2.0 * PI)) + 0.5;
  float arc = abs(turn - floor(turn + 0.5)) * (2.0 * PI / 12.0) * r;
  float tick = clamp(0.5 + (0.75 * ft - arc) / ft, 0.0, 1.0)
    * clamp(0.5 + (0.035 - abs(r - DIAL - 0.035)) / fr, 0.0, 1.0);
  float drawn = max(ring * 0.42, tick * 0.8);
  vec3 chalk = mix(mix(uSky, vec3(1.0), 0.6), uGold, 0.85 * uGlow.w);
  col = mix(col, chalk, drawn * (0.5 + 0.25 * uGlow.w) * (0.35 + 0.65 * lit));
  return col;
}

vec3 shadeFrame(vec3 p, vec3 rd) {
  vec3 n = nFrame(p);
  float dif = max(dot(n, uLight), 0.0);
  float sky = 0.5 + 0.5 * n.y;
  float near = clamp(sdGlass(p + n * 0.09) / 0.09, 0.0, 1.0);
  float ao = 0.5 + 0.5 * near;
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
  // The gold lights the plate it stands on and the one above it.
  float r = length(p.xz);
  col += uGold * uGlow.w * 0.3 * max(-n.y * sign(p.y), 0.0) * exp(-r * r / 0.22);
  return col;
}

vec3 shadeSand(vec3 p, float part) {
  vec3 n = nSand(p);
  float r = length(p.xz);
  float gold = 0.0;
  if (part < 0.5) {
    gold = uGlow.y * exp(-r * r / uGlow.z);
  } else if (part < 1.5) {
    gold = uGlow.x * exp(-r * r / 0.022);
  } else {
    float h = (p.y - uStream.w) / max(-uStream.w, 0.01);
    gold = 1.0 - smoothstep(uStream.z - 0.08, uStream.z + 0.08, h);
  }
  float wrap = clamp(dot(n, uLight) * 0.55 + 0.45, 0.0, 1.0);
  vec3 base = mix(uInk, uSky, 0.13) * (0.95 + 0.05 * noise(p * 110.0));
  vec3 col = base * (0.36 + 0.68 * wrap);
  // The shaded side takes the blue of the room.
  col = mix(col, col * mix(uGround, vec3(1.0), 0.45) * 1.25, 0.5 * (1.0 - wrap));
  if (part > 1.5) {
    // The stream's grain runs with the sand: down when it falls, up when it rises.
    col *= 0.84 + 0.28 * noise(vec3(p.x * 60.0, p.y * 17.0 - uStream.y, p.z * 60.0));
  }
  vec3 hot = mix(uGold, vec3(1.0, 0.94, 0.82), 0.3 * wrap) * (0.84 + 0.36 * wrap);
  col = mix(col, hot, clamp(gold, 0.0, 1.0));
  // The gold lights the white sand beside it.
  col += uGold * 0.2 * uGlow.w * exp(-r * r / 0.05) * (1.0 - gold);
  return col;
}

vec3 render(vec2 frag) {
  vec2 s = (frag - uCenter) / uScale;
  vec3 rd = normalize(uFwd * uDist + uRight * s.x + uUp * s.y);
  vec3 ro = uCam;
  vec2 tb = bound(ro, rd);
  if (tb.x > tb.y) return backdrop(ro, rd);

  // To the glass or the frame.
  float pixel = 1.0 / (uScale * uDist);
  float t = tb.x;
  float what = -1.0;
  float miss = 1e3;
  float missWhat = 0.0;
  for (int i = 0; i < 80; i++) {
    vec3 p = ro + rd * t;
    float dg = sdGlass(p);
    float df = sdFrame(p);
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
    vec3 col = backdrop(ro, rd);
    float edge = clamp(1.0 - miss, 0.0, 1.0);
    vec3 line = missWhat < 0.5 ? mix(uSky, vec3(1.0), 0.35) : mix(uSky, uInk, 0.3) * 0.8;
    return mix(col, line, edge * (missWhat < 0.5 ? 0.5 : 0.75));
  }
  vec3 p = ro + rd * t;
  if (what > 0.5) return shadeFrame(p, rd);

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

  // Across the hollow, to the sand or the far wall.
  float hit = 0.0;
  float part = 0.0;
  if (hollow > 0.5) {
    for (int i = 0; i < 64; i++) {
      vec3 q = ro + rd * ti;
      float g = sdGlass(q);
      vec2 sand = sdSand(q, g);
      float wall = -(g + WALL);
      if (sand.x < 0.0012) {
        hit = 1.0;
        part = sand.y;
        break;
      }
      if (wall < 0.0012) {
        hit = 2.0;
        break;
      }
      ti += min(sand.x, wall);
      // Still skimming a surface when the steps run out: take the nearer one.
      if (i == 63) {
        hit = sand.x < wall ? 1.0 : 2.0;
        part = sand.y;
      }
    }
  }
  vec3 q = ro + rd * ti;
  vec3 col;
  if (hit > 0.5 && hit < 1.5) {
    col = shadeSand(q, part);
  } else {
    // Out of the far wall: a post behind, or the floor.
    col = backdrop(ro, rd);
    float tf = ti + 0.06;
    for (int i = 0; i < 28; i++) {
      vec3 b = ro + rd * tf;
      float d = sdFrame(b);
      if (d < 0.001) {
        col = mix(col, shadeFrame(b, rd), 0.32);
        break;
      }
      tf += d;
      if (tf > tb.y) break;
    }
    if (hit > 1.5) {
      // The far wall mirrors the room too, more faintly.
      vec3 nb = -nGlass(q);
      float fb = 0.03 + 0.97 * pow(1.0 - clamp(dot(nb, -rd), 0.0, 1.0), 5.0);
      col += room(reflect(rd, nb)) * fb * 0.4;
    }
  }

  // The gold glows in the glass around the stream and where it wells up.
  float around = toAxis(ro, rd, uStream.w, 0.0);
  float crown = toAxis(ro, rd, uTop.x - 0.08, uTop.x + 0.02);
  col += uGold * (uGlow.w * (0.3 * exp(-around / 0.003) + 0.14 * exp(-around / 0.04))
    + uGlow.y * 0.16 * exp(-crown / 0.05));

  // The glass itself: a faint veil, the room mirrored in it, and its wall
  // seen along its length at the outline, where it gathers light on the
  // side the window is and goes dim on the other.
  float rim = pow(1.0 - ndv, 3.0);
  float side = 0.5 + 0.5 * dot(n, normalize(vec3(-0.66, 0.34, 0.67)));
  col = mix(col, uSky, 0.025 + 0.05 * rim);
  col *= 1.0 - 0.22 * rim * (1.0 - side);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  col += min(room(reflect(rd, n)) * fresnel, vec3(0.8));
  float edge = 1.0 - hollow;
  col = mix(col, mix(uSky, vec3(1.0), 0.5), (0.12 + 0.44 * side * side) * edge + 0.08 * rim);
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
    light: at('uLight'),
    top: at('uTop'),
    bot: at('uBot'),
    stream: at('uStream'),
    glow: at('uGlow'),
  };

  // The page's colours: the cyanotype ground, the white line, the lighter
  // blue line, and the coral-gold that means renewed.
  gl.uniform3fv(at('uGround'), rgb(options.ground, [0.075, 0.243, 0.557]));
  gl.uniform3fv(at('uInk'), rgb(options.text, [0.953, 0.969, 1]));
  gl.uniform3fv(at('uGold'), rgb(options.accent, [1, 0.678, 0.4]));
  gl.uniform3fv(at('uSky'), rgb(options.ink2, [0.486, 0.737, 0.969]));
  gl.uniform3fv(U.light, norm([-0.24, 0.9, 0.42]));

  let width = 1;
  let height = 1;
  let dpr = 1;
  let centre = { x: 0, y: 0 };
  let scale = 100;
  let streamRadius = 0.0125;
  let pointer: { x: number; y: number } | null = null;

  // The play.
  let time = 0;
  let fill = LOW + FIRST_TURN * DOWN;
  let rising = false;
  /** -1 falling, +1 rising, and between as it turns. */
  let flow = -1;
  let run = 0;
  let front = -0.15;
  let goldPile = 0;
  let goldTop = 0.3;
  let goldSpread = 0.2;
  let glow = 0;
  let well = 0;
  let hollow = 0;
  let funnel = 0.5;
  let pile = 0.55;
  let open = 1;
  let leanX = 0;
  let leanY = 0;

  const DISTANCE = 7.2;

  const scene: Scene = {
    // The gold has climbed most of the stream; the sand above it still falls white.
    stillAt: FIRST_TURN + 0.62,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (width < 768) {
        // A phone: whole, in the top of the first screen, above the text.
        // Under the logo's row and above the text's scrim.
        const top = Math.max(64, 0.078 * visible);
        const tall = 0.338 * visible - top;
        scale = Math.min(tall / 2.12, (0.8 * width) / 1.4);
        centre = { x: 0.5 * width, y: top + 0.5 * tall };
        streamRadius = 0.019;
      } else {
        // Right of the text column and clear of the right edge. A narrow
        // screen's text column comes further across, so the glass keeps
        // further right there.
        const wide = clamp01((width - 1024) / 416);
        const left = width * (0.62 - 0.06 * wide);
        const right = width * 0.985;
        const top = 0.12 * visible;
        const bottom = 0.9 * visible;
        scale = Math.min((bottom - top) / 2.22, (right - left) / 1.5);
        centre = { x: (left + right) / 2, y: (top + bottom) / 2 - 0.01 * visible };
        streamRadius = 0.0125;
      }
    },
    step(dt) {
      time += dt;

      // The pointer turns time while it is near the glass, and the view
      // leans a little toward it wherever it is.
      const at = pointer;
      let near = false;
      let wantX = 0;
      let wantY = 0;
      if (at) {
        const dx = (at.x - centre.x) / (1.0 * scale);
        const dy = (at.y - centre.y) / (1.5 * scale);
        near = dx * dx + dy * dy < 1;
        wantX = Math.max(-1, Math.min(1, (at.x - centre.x) / (0.5 * width)));
        wantY = Math.max(-1, Math.min(1, (at.y - centre.y) / (0.5 * height)));
      }
      leanX = ease(leanX, wantX, 0.6, dt);
      leanY = ease(leanY, wantY, 0.6, dt);

      if (near) rising = true;
      else if (rising && fill >= HIGH) rising = false;
      else if (!rising && fill <= LOW) rising = true;

      // Rising, the sand stops when the upper bulb is nearly full; falling
      // from above its usual share, it hurries back to it.
      let want: number;
      if (rising) want = fill >= FULL ? 0 : near ? 1.7 : 1;
      else want = -(1 + 5 * clamp01((fill - HIGH) / (FULL - HIGH)));
      flow = ease(flow, want, 0.3, dt);
      fill = Math.min(FULL + 0.01, Math.max(0.05, fill + flow * (flow > 0 ? UP : DOWN) * dt));
      run += flow * 6.5 * dt;

      // Gold climbs the stream from the pile, then wells out on top and
      // spreads; when time runs on, it cools from the waist down.
      front = Math.max(-0.15, Math.min(1.15, front + (rising ? 1 : -1) * 1.45 * dt));
      const arriving = rising && front > 1 && flow > 0.15;
      goldPile = ease(goldPile, rising ? 1 : 0, rising ? 0.3 : 1.1, dt);
      goldTop = ease(goldTop, arriving ? 1 : near ? 0.5 : 0, arriving ? 0.5 : 2.8, dt);
      if (arriving) goldSpread = Math.min(0.36, goldSpread + 0.045 * dt);
      else if (goldTop < 0.03) goldSpread = 0.1;
      glow = ease(glow, rising ? (want === 0 ? 0.35 : 1) : 0, rising ? 0.45 : 1.3, dt);
      well = ease(well, arriving ? 0.034 : 0, 0.45, dt);
      hollow = ease(hollow, rising ? 0.07 : 0, 0.5, dt);
      funnel = ease(funnel, rising ? 0.22 : 0.5, 3.2, dt);
      pile = ease(pile, rising ? 0.34 : 0.55, 3.2, dt);
      open = ease(open, want === 0 ? 0 : 1, 0.4, dt);
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      // The view turns slowly from side to side, so the light slides on the
      // glass, and leans toward the pointer.
      const azimuth = 0.13 + 0.1 * Math.sin((time * Math.PI * 2) / 27 + 0.6) + 0.14 * leanX;
      const elevation = (width < 768 ? 0.2 : 0.215) - 0.05 * leanY;
      const ce = Math.cos(elevation);
      const away: Vec3 = [Math.sin(azimuth) * ce, Math.sin(elevation), Math.cos(azimuth) * ce];
      const fwd: Vec3 = [-away[0], -away[1], -away[2]];
      const right = norm(cross(fwd, [0, 1, 0]));
      const up = cross(right, fwd);
      gl.uniform3f(U.cam, away[0] * DISTANCE, away[1] * DISTANCE, away[2] * DISTANCE);
      gl.uniform3fv(U.right, right);
      gl.uniform3fv(U.up, up);
      gl.uniform3fv(U.fwd, fwd);
      gl.uniform1f(U.dist, DISTANCE);
      gl.uniform2f(U.center, centre.x * dpr, (height - centre.y) * dpr);
      gl.uniform1f(U.scale, scale * dpr);
      gl.uniform1f(U.aa, dpr < 1.5 ? 2 : 1);

      const above = level(fill * SAND * BULB);
      const below = level(BULB - (1 - fill) * SAND * BULB);
      const tip = -below.y + pile * (0.667 * below.r - 0.04) - hollow;
      gl.uniform4f(U.top, above.y, funnel, well, above.r);
      gl.uniform4f(U.bot, -below.y, pile, hollow, below.r);
      gl.uniform4f(
        U.stream,
        streamRadius * (0.55 + 0.45 * clamp01(Math.abs(flow) * 2)) * open,
        run,
        front,
        tip - 0.012
      );
      gl.uniform4f(U.glow, goldPile, goldTop, goldSpread * goldSpread, glow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };

  return play(canvas, scene, options);
};
