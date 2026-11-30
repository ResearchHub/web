/**
 * The hero's figure: tissue seen from above as a field of fibres, with knots
 * where the fibres are drawn tight and twisted. Each knot holds, cool and
 * still, until it lets go: the fibres spring apart and warmth spreads from
 * the spot, the way a thermal camera would see blood return. Knots let go on
 * their own every few seconds, and under the pointer (or a tap), as under a
 * roller or a hand. Later a knot draws tight again nearby. Illustrative, not
 * data.
 *
 * One full-screen fragment shader draws all of it. The knots themselves are a
 * few numbers stepped here each frame (how tightly each holds, how long since
 * it let go), so a still frame is the same shader at a fixed time.
 */

export interface FieldOptions {
  /** The page ground, so the field sits in it. */
  night: string;
  /** Draw one finished frame and stop (reduced motion). */
  still?: boolean;
  onReady?: () => void;
}

export interface FieldHandle {
  dispose: () => void;
}

const KNOTS = 7;

/**
 * Where knots sit, as shares of the canvas (x from the left, y from the top)
 * with each one's size as a share of its height. Wide screens keep them
 * around the centred headline; tall ones keep fewer, above it.
 */
const WIDE: ReadonlyArray<readonly [number, number, number]> = [
  [0.1, 0.3, 0.085],
  [0.19, 0.7, 0.07],
  [0.35, 0.13, 0.055],
  [0.67, 0.14, 0.06],
  [0.885, 0.3, 0.09],
  [0.8, 0.71, 0.075],
  [0.945, 0.57, 0.05],
];
const TALL: ReadonlyArray<readonly [number, number, number]> = [
  [0.23, 0.115, 0.05],
  [0.78, 0.175, 0.055],
  [0.4, 0.275, 0.042],
  [0.85, 0.335, 0.04],
];

// How a knot springs open: underdamped, so the fibres overshoot and settle.
const SPRING = 70;
const DAMPING = 6.5;
/** Seconds for a knot to draw tight again. */
const FORM = 5;

const VERT = /* glsl */ `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform vec2 uRes;
  uniform float uTime;
  uniform float uLines;
  uniform vec3 uNight;
  uniform vec3 uKnot[${KNOTS}];   // x, y, size
  uniform vec3 uState[${KNOTS}];  // hold, twist direction, unused
  uniform vec3 uHeat[${KNOTS}];   // where it let go (x, y), seconds since (-1: never)
  uniform vec3 uPointer;          // x, y, pressure

  float hash(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }
  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  // A thermal camera's ramp, from held (cool) to just released (warm).
  vec3 thermal(float h) {
    float x = clamp(h, 0.0, 1.0) * 5.0;
    vec3 col = mix(vec3(0.34, 0.31, 0.78), vec3(0.64, 0.25, 0.70), clamp(x, 0.0, 1.0));
    col = mix(col, vec3(0.90, 0.28, 0.48), clamp(x - 1.0, 0.0, 1.0));
    col = mix(col, vec3(1.00, 0.49, 0.27), clamp(x - 2.0, 0.0, 1.0));
    col = mix(col, vec3(1.00, 0.73, 0.30), clamp(x - 3.0, 0.0, 1.0));
    col = mix(col, vec3(1.00, 0.93, 0.78), clamp(x - 4.0, 0.0, 1.0));
    return col;
  }

  void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    float t = uTime;
    vec2 q = p;

    // The whole field drifts, and swells with a slow breath.
    q.y += 0.030 * sin(q.x * 1.6 + t * 0.13) + 0.013 * sin(q.x * 3.9 - t * 0.09 + 1.3);
    q.y *= 1.0 + 0.012 * sin(t * 0.85);

    // A hand or a roller under the pointer: the fibres part a little.
    vec2 dm = p - uPointer.xy;
    float gm = exp(-dot(dm, dm) / 0.010) * uPointer.z;
    q.y -= dm.y * gm * 0.30;

    float heat = gm * 0.10;
    float cold = 0.0;
    for (int i = 0; i < ${KNOTS}; i++) {
      vec3 k = uKnot[i];
      float hold = uState[i].x;
      vec2 d = q - k.xy;
      float s = dot(d, d) / (k.z * k.z);
      float g = exp(-s);
      // Twisted, then drawn tight: fibres gather toward the knot's centre.
      // The pull falls off slowly (so no fibre folds back on itself) and
      // leaves the fibres around the knot spread thin.
      float pull = exp(-s / 9.0) / (1.0 + s);
      float a = uState[i].y * 0.9 * g * hold;
      float cs = cos(a);
      float sn = sin(a);
      d = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
      d.y *= 1.0 + (hold > 0.0 ? 6.0 : 1.3) * hold * pull;
      q = k.xy + d;
      cold += g * clamp(hold, 0.0, 1.0);

      // Warmth spreads from where a knot let go: a ring that widens and
      // fades, and a glow that lingers at the spot.
      float age = uHeat[i].z;
      if (age >= 0.0) {
        float r = length(p - uHeat[i].xy);
        float reach = 0.05 + 0.46 * (1.0 - exp(-age * 0.75));
        float width = 0.03 + 0.07 * (1.0 - exp(-age * 0.6));
        float ring = exp(-pow((r - reach) / width, 2.0)) * exp(-age * 0.5);
        float core = exp(-r * r / (k.z * k.z * 6.0)) * exp(-age * 0.2) * smoothstep(0.0, 0.3, age);
        heat += ring * 0.7 + core * 0.95;
      }
    }
    cold = clamp(cold, 0.0, 1.0);

    // The fibres: one thin line per stripe, each a little different.
    float v = q.y * uLines;
    float rnd = hash(floor(v));
    float f = abs(fract(v) - 0.5);
    #ifdef HAS_DERIV
    float aa = fwidth(v);
    #else
    float aa = uLines / uRes.y * (1.0 + 6.0 * cold);
    #endif
    float w = mix(0.045, 0.10, rnd);
    float line = 1.0 - smoothstep(w - aa, w + aa, f);
    float along = 0.35 + 0.65 * (0.5 + 0.5 * sin(q.x * (1.5 + rnd * 4.0) + rnd * 37.0 + t * (0.12 + rnd * 0.2)));
    // Where fibres crowd closer than a pixel, draw their average.
    float dense = smoothstep(0.35, 0.9, aa);
    line = mix(line, 0.3, dense);
    along = mix(along, 0.75, dense);
    float tone = mix(rnd, 0.5, dense);

    float h = clamp(heat, 0.0, 1.0);
    vec3 cool = mix(vec3(0.33, 0.31, 0.50), vec3(0.66, 0.63, 0.80), tone);
    cool = mix(cool, vec3(0.50, 0.47, 1.00), cold * 0.75);
    vec3 ink = mix(cool, thermal(0.25 + 0.75 * h), smoothstep(0.03, 0.45, h));
    float amount = line * along * (0.30 + 0.55 * cold + h);

    vec3 col = uNight;
    col += vec3(0.07, 0.05, 0.20) * cold * 0.35;
    col += thermal(0.2 + 0.6 * h) * h * h * 0.22;
    col += ink * amount;
    col += (hash2(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.018;
    gl_FragColor = vec4(col, 1.0);
  }
`;

interface Knot {
  /** Its place, in the shader's units: y from -0.5 to 0.5, x by the aspect. */
  x: number;
  y: number;
  size: number;
  /** 1 held tight, 0 let go; it dips below zero as the fibres overshoot. */
  hold: number;
  velocity: number;
  twist: number;
  /** `parked`: not in this layout (tall screens show fewer knots). */
  state: 'held' | 'released' | 'forming' | 'parked';
  /** Where it last let go, and how long ago (-1: never). */
  heatX: number;
  heatY: number;
  age: number;
  /** Seconds a released knot rests before drawing tight again. */
  rest: number;
  /** Progress of drawing tight, 0–1. */
  forming: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [0.043, 0.039, 0.071];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Could not create a shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader failed to compile: ${log}`);
  }
  return shader;
}

/** Starts the field on `canvas`. Throws when WebGL is unavailable. */
export function createField(canvas: HTMLCanvasElement, options: FieldOptions): FieldHandle {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) throw new Error('WebGL is unavailable');

  const hasDerivatives = gl.getExtension('OES_standard_derivatives') != null;
  const prefix = hasDerivatives
    ? '#extension GL_OES_standard_derivatives : enable\n#define HAS_DERIV 1\n'
    : '';
  const program = gl.createProgram();
  if (!program) throw new Error('Could not create a program');
  const vert = compile(gl, gl.VERTEX_SHADER, VERT);
  const frag = compile(gl, gl.FRAGMENT_SHADER, prefix + FRAG);
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Program failed to link: ${gl.getProgramInfoLog(program)}`);
  }
  gl.useProgram(program);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {
    res: gl.getUniformLocation(program, 'uRes'),
    time: gl.getUniformLocation(program, 'uTime'),
    lines: gl.getUniformLocation(program, 'uLines'),
    night: gl.getUniformLocation(program, 'uNight'),
    knot: gl.getUniformLocation(program, 'uKnot'),
    state: gl.getUniformLocation(program, 'uState'),
    heat: gl.getUniformLocation(program, 'uHeat'),
    pointer: gl.getUniformLocation(program, 'uPointer'),
  };
  gl.uniform3fv(u.night, hexToRgb(options.night));

  const knots: Knot[] = [];
  const knotData = new Float32Array(KNOTS * 3);
  const stateData = new Float32Array(KNOTS * 3);
  const heatData = new Float32Array(KNOTS * 3);

  let aspect = 1;
  let layout: typeof WIDE = WIDE;

  /** A knot's home in the current layout, nudged so no two visits look alike. */
  const place = (knot: Knot, i: number, jitter: number) => {
    if (i >= layout.length) return;
    const [fx, fy, size] = layout[i];
    const spread = layout === WIDE ? 0.035 : 0.02;
    knot.x = (fx - 0.5) * aspect + (Math.random() - 0.5) * 2 * spread * jitter;
    knot.y = 0.5 - fy + (Math.random() - 0.5) * 2 * spread * jitter;
    knot.size = size * (1 + (Math.random() - 0.5) * 0.3 * jitter);
  };

  for (let i = 0; i < KNOTS; i++) {
    knots.push({
      x: 0,
      y: 0,
      size: 0.06,
      hold: 1,
      velocity: 0,
      twist: i % 2 === 0 ? 1 : -1,
      state: 'held',
      heatX: 0,
      heatY: 0,
      age: -1,
      rest: 9,
      forming: 1,
    });
  }

  const release = (knot: Knot) => {
    if (knot.state !== 'held') return;
    knot.state = 'released';
    knot.velocity = -3;
    knot.heatX = knot.x;
    knot.heatY = knot.y;
    knot.age = 0;
    knot.rest = 8 + Math.random() * 5;
  };

  // The pointer, eased toward where it last was; its pressure fades when idle.
  const pointer = { x: 9, y: 9, tx: 9, ty: 9, press: 0, lastMove: -10 };
  let time = 0;
  let nextAuto = 1.6;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(u.res, width, height);
    aspect = width / height;
    layout = aspect < 0.9 ? TALL : WIDE;
    gl.uniform1f(u.lines, 46);
    knots.forEach((knot, i) => {
      if (i >= layout.length) {
        knot.state = 'parked';
        knot.hold = 0;
        knot.velocity = 0;
        knot.age = -1;
      } else if (knot.state === 'parked') {
        knot.state = 'forming';
        knot.forming = 0;
      }
      place(knot, i, 0);
    });
  };

  const draw = () => {
    knots.forEach((knot, i) => {
      knotData.set([knot.x, knot.y, knot.size], i * 3);
      stateData.set([knot.hold, knot.twist, 0], i * 3);
      heatData.set([knot.heatX, knot.heatY, knot.age], i * 3);
    });
    gl.uniform1f(u.time, time);
    gl.uniform3fv(u.knot, knotData);
    gl.uniform3fv(u.state, stateData);
    gl.uniform3fv(u.heat, heatData);
    gl.uniform3f(u.pointer, pointer.x, pointer.y, pointer.press);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const step = (dt: number) => {
    time += dt;
    knots.forEach((knot, i) => {
      if (knot.age >= 0) knot.age += dt;
      if (knot.state === 'released') {
        knot.velocity += (-SPRING * knot.hold - DAMPING * knot.velocity) * dt;
        knot.hold += knot.velocity * dt;
        if (knot.age > knot.rest) {
          knot.state = 'forming';
          knot.forming = 0;
          knot.hold = 0;
          knot.velocity = 0;
          place(knot, i, 1);
        }
      } else if (knot.state === 'forming') {
        knot.forming = Math.min(1, knot.forming + dt / FORM);
        const e = knot.forming;
        knot.hold = e * e * (3 - 2 * e);
        if (knot.forming >= 1) knot.state = 'held';
      }
    });

    // One lets go on its own every few seconds, unless a visitor is at it.
    nextAuto -= dt;
    if (nextAuto <= 0) {
      nextAuto = 2.8 + Math.random() * 2.4;
      if (time - pointer.lastMove > 3) {
        const held = knots.filter((k) => k.state === 'held');
        if (held.length > 1) release(held[Math.floor(Math.random() * held.length)]);
      }
    }

    const ease = 1 - Math.exp(-dt * 12);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    const pressing = time - pointer.lastMove < 1.2 ? 1 : 0;
    pointer.press += (pressing - pointer.press) * (1 - Math.exp(-dt * 4));
  };

  const onPointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.height === 0) return;
    const x = (event.clientX - rect.left - rect.width / 2) / rect.height;
    const y = (rect.height / 2 - (event.clientY - rect.top)) / rect.height;
    if (Math.abs(y) > 0.5 || Math.abs(x) > aspect / 2) return;
    if (pointer.press < 0.05) {
      pointer.x = x;
      pointer.y = y;
    }
    pointer.tx = x;
    pointer.ty = y;
    pointer.lastMove = time;
    for (const knot of knots) {
      const reach = Math.max(knot.size * 1.1, 0.05);
      if (knot.hold > 0.6 && Math.hypot(knot.x - x, knot.y - y) < reach) release(knot);
    }
  };

  let frame = 0;
  let last = 0;
  let visible = true;
  let ready = false;
  const markReady = () => {
    if (ready) return;
    ready = true;
    options.onReady?.();
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    step(dt);
    draw();
    markReady();
  };

  /** One finished frame: most knots held, one a moment after letting go. */
  const drawStill = () => {
    time = 20;
    const warm = Math.min(4, layout.length - 1);
    knots.forEach((knot, i) => {
      knot.age = -1;
      if (i >= layout.length) {
        knot.state = 'parked';
        knot.hold = 0;
      } else if (i === warm) {
        knot.state = 'released';
        knot.hold = 0;
        knot.heatX = knot.x;
        knot.heatY = knot.y;
        knot.age = 1.3;
      } else {
        knot.state = 'held';
        knot.hold = 1;
      }
    });
    draw();
    markReady();
  };

  resize();
  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (options.still) drawStill();
  });
  resizeObserver.observe(canvas);

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  intersection.observe(canvas);

  if (options.still) {
    drawStill();
  } else {
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    frame = requestAnimationFrame(loop);
  }

  return {
    dispose: () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    },
  };
}
