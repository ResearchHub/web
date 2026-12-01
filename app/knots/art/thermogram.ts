import { fullScreenQuad, hexToRgb } from './gl';
import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option B, "Thermogram": a back as a thermal camera would show it, warm
 * through the middle and cooler at the edges, breathing slowly. Knots are
 * cold spots where they are said to gather (the neck and shoulders, beside
 * the spine, the hips): a dark core with a faint ring round it, so each
 * reads as a mark against the warm skin. Each holds until it lets go on its
 * own or under the pointer, and then the spot floods warm and the warmth
 * spreads. An illustration, not a thermal image: the body is a few rounded
 * shapes and the temperatures are invented.
 */

/** Where knots sit on the back, in the body's own units, with each one's size. */
const SPOTS: ReadonlyArray<readonly [number, number, number]> = [
  [-0.105, 0.285, 0.03],
  [0.125, 0.268, 0.034],
  [-0.058, 0.17, 0.028],
  [0.078, 0.112, 0.026],
  [-0.172, 0.058, 0.029],
  [0.05, -0.11, 0.028],
  [-0.076, -0.25, 0.03],
  [0.142, -0.4, 0.033],
  [-0.15, -0.44, 0.031],
  // The neck, a shoulder blade, a flank and the low spine.
  [-0.018, 0.352, 0.024],
  [0.186, 0.15, 0.027],
  [-0.108, -0.1, 0.027],
  [0.02, -0.335, 0.028],
];
const N = SPOTS.length;

const SPRING = 60;
const DAMPING = 9;
const FORM = 5;

const FRAG = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform vec2 uRes;
  uniform float uTime;
  uniform vec3 uNight;
  uniform vec3 uBody;          // where the body sits (x, y) and how large
  uniform vec3 uKnot[${N}];    // x, y, size, in the body's units
  uniform vec3 uState[${N}];   // hold, seconds since it let go (-1: never), unused
  uniform vec3 uPointer;       // x, y in the body's units, pressure

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
      mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float ellipse(vec2 p, vec2 c, vec2 r) {
    return (length((p - c) / r) - 1.0) * min(r.x, r.y);
  }
  float capsule(vec2 p, vec2 a, vec2 b, float r) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - r;
  }
  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  // A back, from behind: distance to its outline, negative inside. The rib
  // cage widens and the shoulders lift a little with the breath.
  float body(vec2 p, float breath) {
    p.x = abs(p.x);
    float lift = 0.006 * breath;
    float d = ellipse(p, vec2(0.0, 0.06 + lift * 0.6), vec2(0.215 * (1.0 + 0.02 * breath), 0.235));
    d = smin(d, ellipse(p, vec2(0.0, -0.20), vec2(0.172, 0.20)), 0.08);
    d = smin(d, ellipse(p, vec2(0.0, -0.50), vec2(0.225, 0.19)), 0.09);
    d = smin(d, capsule(p, vec2(0.0, 0.265), vec2(0.245, 0.215 + lift), 0.062), 0.07);
    // A short, sturdy neck: about a third of the head's height shows.
    d = smin(d, capsule(p, vec2(0.0, 0.30), vec2(0.0, 0.42), 0.058), 0.07);
    // The head, a little under half as wide as the shoulders: the skull, the
    // jaw under it narrowing to the neck, and the ears.
    float head = ellipse(p, vec2(0.0, 0.565), vec2(0.106, 0.112));
    head = smin(head, ellipse(p, vec2(0.0, 0.468), vec2(0.086, 0.072)), 0.035);
    head = smin(head, ellipse(p, vec2(0.107, 0.515), vec2(0.011, 0.026)), 0.012);
    d = smin(d, head, 0.014);
    float arm = capsule(p, vec2(0.268, 0.205 + lift), vec2(0.318, -0.17), 0.058);
    arm = smin(arm, capsule(p, vec2(0.318, -0.17), vec2(0.345, -0.62), 0.047), 0.04);
    return smin(d, arm, 0.035);
  }

  // The camera's palette: the night ground, then cool to warm.
  vec3 palette(float t) {
    vec3 c = mix(uNight, vec3(0.10, 0.09, 0.30), smoothstep(0.0, 0.18, t));
    c = mix(c, vec3(0.34, 0.20, 0.62), smoothstep(0.15, 0.36, t));
    c = mix(c, vec3(0.72, 0.22, 0.56), smoothstep(0.33, 0.52, t));
    c = mix(c, vec3(0.96, 0.36, 0.33), smoothstep(0.50, 0.66, t));
    c = mix(c, vec3(1.00, 0.66, 0.28), smoothstep(0.64, 0.82, t));
    c = mix(c, vec3(1.00, 0.93, 0.76), smoothstep(0.82, 1.0, t));
    return c;
  }

  void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    vec2 b = (p - uBody.xy) / uBody.z;
    float breath = sin(uTime * 0.9);
    float d = body(b, breath);
    float edge = 1.5 / (uRes.y * uBody.z);
    float inside = smoothstep(edge, -edge, d);
    float depth = clamp(-d, 0.0, 0.2);
    float ax = abs(b.x);

    // The skin's own warmth: cooler at the rim, the arms and the hair;
    // warmer down the spine, under the arms and over the lower back.
    float T = 0.41 + 0.29 * smoothstep(0.0, 0.11, depth);
    T += 0.10 * exp(-pow(b.x / 0.034, 2.0)) * smoothstep(-0.62, -0.30, b.y) * smoothstep(0.42, 0.24, b.y);
    T -= 0.07 * exp(-(pow((ax - 0.125) / 0.07, 2.0) + pow((b.y - 0.11) / 0.10, 2.0)));
    T += 0.06 * exp(-(pow((ax - 0.212) / 0.04, 2.0) + pow((b.y - 0.08) / 0.07, 2.0)));
    T += 0.05 * exp(-(pow(b.x / 0.12, 2.0) + pow((b.y + 0.36) / 0.10, 2.0)));
    T -= 0.11 * smoothstep(0.235, 0.29, ax) * smoothstep(0.12, -0.12, b.y);
    // Hair is cool, but not so cool that the skull is lost against the night.
    T -= 0.15 * smoothstep(0.46, 0.58, b.y);
    T += 0.05 * (noise(b * 9.0 + 3.0) - 0.5) + 0.03 * (noise(b * 21.0 - 7.0) - 0.5);
    T += 0.012 * breath * smoothstep(0.15, 0.0, ax);

    // Knots: a cold spot while it holds, deep at its core and cool for a
    // little way round it; a flood of warmth, spreading, once it lets go.
    // The mark is a thin ring round each held knot, drawn over the
    // palette so a knot shows on cool skin as well as warm.
    float mark = 0.0;
    for (int i = 0; i < ${N}; i++) {
      vec3 k = uKnot[i];
      float hold = clamp(uState[i].x, 0.0, 1.0);
      float r = length(b - k.xy);
      float size = k.z * (1.0 + 0.07 * sin(uTime * 1.3 + float(i) * 1.9));
      float g = exp(-r * r / (size * size));
      T -= 0.05 * hold * exp(-r * r / (size * size * 4.0));
      T = mix(T, 0.24, 0.94 * hold * g);
      mark += hold * exp(-pow((r - 1.5 * size) / (0.1 * size), 2.0));
      float age = uState[i].y;
      if (age >= 0.0) {
        float reach = 0.02 + 0.21 * (1.0 - exp(-age * 0.8));
        float width = 0.016 + 0.034 * (1.0 - exp(-age * 0.7));
        float ring = exp(-pow((r - reach) / width, 2.0)) * exp(-age * 0.6);
        float core = exp(-r * r / (k.z * k.z * 9.0)) * exp(-age * 0.22) * smoothstep(0.0, 0.25, age);
        T += 0.52 * core + 0.30 * ring;
      }
    }
    // A hand near the skin warms it a little.
    vec2 dp = b - uPointer.xy;
    T += 0.07 * exp(-dot(dp, dp) / 0.004) * uPointer.z;
    T = clamp(T, 0.0, 1.0);

    // Off the body, only a faint halo of its heat.
    float halo = 0.17 * exp(-max(d, 0.0) * 24.0);
    float tt = mix(halo, T, inside);
    vec3 col = palette(tt);

    #ifdef HAS_DERIV
    // Isotherms: fine lines where the temperature crosses each level.
    float level = tt * 13.0;
    float fw = fwidth(level);
    float f = fract(level);
    float iso = 1.0 - smoothstep(fw * 0.7, fw * 1.7, min(f, 1.0 - f));
    col += iso * 0.075 * inside;
    #endif

    col += vec3(0.66, 0.74, 1.0) * 0.11 * min(mark, 1.0) * inside;

    // The camera's reticle follows the pointer.
    float rr = length(dp);
    float reticle = 1.0 - smoothstep(0.0, 2.0 * edge, abs(rr - 0.05));
    float tick = (1.0 - smoothstep(0.0, 1.5 * edge, min(abs(dp.x), abs(dp.y)))) * step(0.058, rr) * step(rr, 0.078);
    col += vec3(1.0, 0.95, 0.86) * (reticle * 0.55 + tick * 0.7) * uPointer.z;

    col += (hash2(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.022;
    gl_FragColor = vec4(col, 1.0);
  }
`;

interface Spot {
  x: number;
  y: number;
  size: number;
  hold: number;
  velocity: number;
  /** Seconds since it let go; -1 before it ever has. */
  age: number;
  state: 'held' | 'released' | 'forming';
  rest: number;
  forming: number;
}

export const createThermogram: HeroStart = (canvas, options) => {
  const quad = fullScreenQuad(canvas, FRAG);
  const { gl } = quad;
  const u = {
    res: quad.uniform('uRes'),
    time: quad.uniform('uTime'),
    night: quad.uniform('uNight'),
    body: quad.uniform('uBody'),
    knot: quad.uniform('uKnot'),
    state: quad.uniform('uState'),
    pointer: quad.uniform('uPointer'),
  };
  gl.uniform3fv(u.night, hexToRgb(options.night));

  const random = mulberry(11);
  const spots: Spot[] = SPOTS.map(([x, y, size]) => ({
    x,
    y,
    size,
    hold: 1,
    velocity: 0,
    age: -1,
    state: 'held',
    rest: 9,
    forming: 1,
  }));
  const knotData = new Float32Array(N * 3);
  const stateData = new Float32Array(N * 3);

  // The body's place on the canvas, in units of the canvas's height.
  const body = { x: 0, y: 0, scale: 1 };
  let width = 1;
  let height = 1;
  let time = 0;
  // The first to let go is one that shows on every screen: the right shoulder.
  let nextAuto = 1.4;
  let first = true;
  const pointer = { x: 9, y: 9, tx: 9, ty: 9, press: 0, lastMove: -10 };

  const release = (spot: Spot) => {
    if (spot.state !== 'held') return;
    spot.state = 'released';
    spot.velocity = -4;
    spot.age = 0;
    spot.rest = 8 + random() * 5;
  };

  const scene: Scene = {
    stillAt: 2.7,
    resize(w, h, dpr) {
      width = w;
      height = h;
      gl.viewport(0, 0, Math.round(w * dpr), Math.round(h * dpr));
      gl.uniform2f(u.res, Math.round(w * dpr), Math.round(h * dpr));
      const aspect = w / h;
      // The hero sets its text beside the figure from 768px wide, and above
      // it below that; the figure follows the same rule.
      if (w < 768) {
        // Head and shoulders across the top, above the text.
        body.scale = Math.min((0.86 * w) / 0.66, 520) / h;
        body.x = 0;
        body.y = 0.5 - 64 / h - 0.677 * body.scale;
      } else {
        // The whole back, to the right of the text: as large as the height
        // allows, but never more than about two fifths of the width.
        body.scale = Math.min(0.86, 0.609 * aspect);
        body.x = 0.455 * aspect - 0.345 * body.scale;
        body.y = -0.115;
      }
    },
    step(dt) {
      time += dt;
      spots.forEach((spot, i) => {
        if (spot.age >= 0) spot.age += dt;
        if (spot.state === 'released') {
          spot.velocity += (-SPRING * spot.hold - DAMPING * spot.velocity) * dt;
          spot.hold += spot.velocity * dt;
          if (spot.age > spot.rest) {
            spot.state = 'forming';
            spot.forming = 0;
            spot.hold = 0;
            spot.velocity = 0;
            // It gathers again close by, not in quite the same place.
            spot.x = SPOTS[i][0] + (random() - 0.5) * 0.03;
            spot.y = SPOTS[i][1] + (random() - 0.5) * 0.03;
          }
        } else if (spot.state === 'forming') {
          spot.forming = Math.min(1, spot.forming + dt / FORM);
          const e = spot.forming;
          spot.hold = e * e * (3 - 2 * e);
          if (spot.forming >= 1) spot.state = 'held';
        }
      });

      nextAuto -= dt;
      if (nextAuto <= 0) {
        nextAuto = 2.6 + random() * 2.2;
        if (time - pointer.lastMove > 3) {
          const held = spots.filter((s) => s.state === 'held');
          if (first) release(spots[1]);
          else if (held.length > 3) release(held[Math.floor(random() * held.length)]);
          first = false;
        }
      }

      const ease = 1 - Math.exp(-dt * 14);
      pointer.x += (pointer.tx - pointer.x) * ease;
      pointer.y += (pointer.ty - pointer.y) * ease;
      const pressing = time - pointer.lastMove < 1.4 ? 1 : 0;
      pointer.press += (pressing - pointer.press) * (1 - Math.exp(-dt * 4));
    },
    draw() {
      spots.forEach((spot, i) => {
        knotData.set([spot.x, spot.y, spot.size], i * 3);
        stateData.set([spot.hold, spot.age, 0], i * 3);
      });
      gl.uniform1f(u.time, time);
      gl.uniform3f(u.body, body.x, body.y, body.scale);
      gl.uniform3fv(u.knot, knotData);
      gl.uniform3fv(u.state, stateData);
      gl.uniform3f(u.pointer, pointer.x, pointer.y, pointer.press);
      quad.draw();
    },
    pointer(px, py) {
      const x = ((px - width / 2) / height - body.x) / body.scale;
      const y = ((height / 2 - py) / height - body.y) / body.scale;
      if (pointer.press < 0.05) {
        pointer.x = x;
        pointer.y = y;
      }
      pointer.tx = x;
      pointer.ty = y;
      pointer.lastMove = time;
      for (const spot of spots) {
        const reach = Math.max(spot.size * 1.6, 0.036);
        if (spot.hold > 0.6 && Math.hypot(spot.x - x, spot.y - y) < reach) release(spot);
      }
    },
    dispose: quad.dispose,
  };

  return play(canvas, scene, options);
};
