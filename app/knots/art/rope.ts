import { clamp01, play, ramp, thermal, type HeroStart, type Scene } from './scene';

/**
 * Hero option E, "One knot": a rope of seven strands running across the
 * hero, tied in one overhand knot. It holds, cool and tight. Then it lets
 * go, on its own or under the pointer: the loops open into straight,
 * loosely spread strands and warmth runs out along them from where the knot
 * was. After a while it draws tight again. A figure of speech, not anatomy:
 * the knots this call means are not tied.
 */

const TEXT: [number, number, number] = [244, 238, 230];
const COLD: [number, number, number] = [140, 134, 240];
const STRANDS = 9;
/** Seconds for one play: held, let go, warm, drawn tight again. */
const LOOP = 14.5;
const RELEASE = 3.2;
/** How far the ends rise above the knot before running level, in the knot's units. */
const RISE = 0.9;
/**
 * How far above the rope's own line the knot's top sits, so the knot hangs
 * around the line and the rope dips into it from either side.
 */
const SLACK = 2.2;
const slack = (t: number) => {
  const a = Math.abs(t);
  if (a <= 2.3) return 1;
  const x = Math.max(0, 1 - (a - 2.3) / 1.1);
  return x * x * (3 - 2 * x);
};

/** The knot's parameter: fine through the knot itself, coarse along the ends. */
const T: number[] = [];
for (let t = -3.4; t < -2.3; t += 0.05) T.push(t);
for (let t = -2.3; t < 2.3; t += 0.016) T.push(t);
for (let t = 2.3; t <= 3.4; t += 0.05) T.push(t);

/**
 * An overhand knot in an open strand (a trefoil, as polynomials): where the
 * strand is at `t`, in the knot's own units with y downward from the level
 * of its ends, and how near the eye it is there (`z`), which says which
 * strand passes over at each of its three crossings.
 */
function knot(t: number) {
  const y = t ** 4 - 4 * t * t;
  // Past the knot the ends turn level instead of running on upward.
  const level = y < 0 ? y : RISE * (1 - Math.exp(-y / RISE));
  return { x: t ** 3 - 3 * t, y: RISE - level, z: t ** 5 - 10 * t };
}

/** The same strand pulled straight: where `t` lies along it. */
const straight = (t: number) => (Math.abs(t) <= 2 ? t : t ** 3 - 3 * t);

/** Segments, farthest from the eye first, so nearer ones are drawn over them. */
const ORDER = T.slice(0, -1)
  .map((t, i) => ({ i, z: (knot(t).z + knot(T[i + 1]).z) / 2 }))
  .sort((a, b) => a.z - b.z)
  .map((s) => s.i);

const mix = (a: [number, number, number], b: [number, number, number], f: number, alpha: number) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)} ${Math.round(a[1] + (b[1] - a[1]) * f)} ${Math.round(
    a[2] + (b[2] - a[2]) * f
  )} / ${alpha})`;

export const createRope: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');

  let W = 1;
  let H = 1;
  let dpr = 1;
  /** Where the knot sits on the rope's line, and the size of its unit, in CSS pixels. */
  let cx = 0;
  let lineY = 0;
  let unit = 70;
  let time = 0;
  /** Seconds into the current play; a touch moves it straight to the release. */
  let phase = 0;
  let hold = 1;
  let velocity = 0;

  // Each strand's points for this frame, and the rope's own centre line.
  const xs = new Float32Array(T.length * STRANDS);
  const ys = new Float32Array(T.length * STRANDS);
  const mx = new Float32Array(T.length);
  const my = new Float32Array(T.length);

  const scene: Scene = {
    stillAt: 4.1,
    resize(w, h, ratio) {
      W = w;
      H = h;
      dpr = ratio;
      if (w / h < 0.9) {
        cx = 0.5 * w;
        lineY = 176;
        unit = 34;
      } else {
        cx = 0.735 * w;
        unit = Math.max(50, Math.min(76, h * 0.08));
        lineY = h * 0.43;
      }
    },
    step(dt) {
      time += dt;
      phase += dt;
      if (phase >= LOOP) phase -= LOOP;
      if (phase < RELEASE) {
        hold = 1;
        velocity = 0;
      } else if (phase < 9.2) {
        // Let go: it springs open, a little past straight, and settles.
        velocity += (-46 * hold - 7.5 * velocity) * dt;
        hold += velocity * dt;
      } else {
        const e = ramp(phase, 9.2, 13.6);
        hold = e;
        velocity = 0;
      }
    },
    draw() {
      const since = phase - RELEASE;
      const warmth = since < 0 ? 0 : ramp(since, 0.05, 0.5) * (1 - ramp(phase, 8.2, 10.4));
      const reach = since < 0 ? 0 : 0.6 + 22 * (1 - Math.exp(-since * 0.55));
      const tight = clamp01(hold);
      // Tight, the strands lie close; let go, they spread.
      const spacing = (unit / 70) * (7 + 6.5 * (1 - tight));
      const breath = 1 + 0.012 * Math.sin(time * 0.9) * tight;

      // Where every strand runs, this frame.
      for (let i = 0; i < T.length; i++) {
        const t = T[i];
        const k = knot(t);
        const x = straight(t) + (k.x - straight(t)) * hold;
        mx[i] = cx + unit * breath * x;
        my[i] = lineY + unit * breath * (k.y - SLACK * slack(t)) * hold;
      }
      for (let i = 0; i < T.length; i++) {
        const a = Math.max(0, i - 1);
        const b = Math.min(T.length - 1, i + 1);
        const dx = mx[b] - mx[a];
        const dy = my[b] - my[a];
        const length = Math.hypot(dx, dy) || 1;
        for (let j = 0; j < STRANDS; j++) {
          const o = (j - (STRANDS - 1) / 2) * spacing;
          const sway = (1 - tight) * 3 * Math.sin(mx[i] / 150 + j * 1.3 + time * 0.5);
          xs[i * STRANDS + j] = mx[i] - (dy / length) * o;
          ys[i * STRANDS + j] = my[i] + (dx / length) * o + sway;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';

      // Warmth where the knot was.
      if (since > 0) {
        const cy = lineY;
        const size = unit * (2 + 4 * (1 - Math.exp(-since * 0.9)));
        const alpha = 0.42 * Math.exp(-since * 0.42) * (1 - ramp(phase, 8.2, 10.4));
        const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, size);
        bloom.addColorStop(0, `rgb(255 186 77 / ${alpha})`);
        bloom.addColorStop(0.45, `rgb(255 125 69 / ${alpha * 0.4})`);
        bloom.addColorStop(1, 'rgb(230 71 123 / 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(cx - size, cy - size, size * 2, size * 2);
      }

      const band = spacing * (STRANDS - 1) + 9;
      for (const i of ORDER) {
        const t = T[i];
        // Where strands cross, the nearer rope hides the one behind it.
        if (tight > 0.04 && Math.abs(t) < 2.35) {
          ctx.lineCap = 'butt';
          ctx.strokeStyle = options.night;
          ctx.lineWidth = band;
          ctx.beginPath();
          ctx.moveTo(mx[i], my[i]);
          ctx.lineTo(mx[i + 1], my[i + 1]);
          ctx.stroke();
          ctx.lineCap = 'round';
        }
        // Warm out from the knot along the strand, as far as it has reached.
        const along = Math.abs(straight(t));
        const heat = warmth * clamp01(1.15 - along / reach);
        for (let j = 0; j < STRANDS; j++) {
          const shade = 0.5 + ((j * 5) % 4) * 0.11;
          ctx.strokeStyle =
            heat > 0.02
              ? thermal(0.3 + 0.7 * heat * (0.75 + 0.25 * shade), 0.55 + 0.45 * heat)
              : mix(TEXT, COLD, 0.55 * tight, shade);
          ctx.lineWidth = 1.25 + 0.5 * heat;
          const a = i * STRANDS + j;
          const b = a + STRANDS;
          ctx.beginPath();
          ctx.moveTo(xs[a], ys[a]);
          ctx.lineTo(xs[b], ys[b]);
          ctx.stroke();
        }
      }
    },
    pointer(x, y) {
      if (phase >= RELEASE || hold < 0.8) return;
      if (Math.hypot(x - cx, y - lineY) < unit * 3) phase = RELEASE;
    },
  };

  return play(canvas, scene, options);
};
