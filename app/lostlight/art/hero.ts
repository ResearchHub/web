import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The hero's figure: the night sky over an observatory, as it was before
 * 1957, with nothing human in orbit. Stars turn slowly about the pole over a
 * dark ridge with three domes on it; the largest has its slit open and its
 * telescope out.
 *
 * The verb is "something glints, then is gone". Every nine seconds a run of
 * nine brief points flashes high in the sky, one after another along a line,
 * as something flat and tumbling might catch the sun; a faint square marks
 * the patch of sky the telescope's plate takes in; then the sky is as it
 * was. The telescope turns to follow them.
 *
 * The pointer aims the telescope; rest it on the sky and the next run comes
 * there. Amber is used only for the glints.
 */

const CYCLE = 9;
/** Where in its cycle the figure opens, so the first glints come at once. */
const OPEN_AT = 0.2;
/** How slowly the sky turns, in radians a second. */
const TURN = 0.0012;

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` toward `b` by `t`, as "r, g, b" for a colour at an opacity. */
function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(', ');
}

interface Star {
  /** Angle and distance about the pole, at the start. */
  a: number;
  r: number;
  size: number;
  alpha: number;
  phase: number;
}

interface Dome {
  x: number;
  /** The hemisphere's radius. */
  r: number;
  open: boolean;
}

interface Run {
  x: number;
  y: number;
  heading: number;
}

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = options.ground;
  const skyTop = mix(ground, '#000000', 0.35);
  const skyLow = mix(ground, options.ink2, 0.32);
  const ridge = mix(ground, '#000000', 0.45);
  const wall = mix(ground, options.ink2, 0.12);
  const shellLit = mix(ground, options.ink2, 0.55);
  const shellDark = mix(ground, options.ink2, 0.18);
  const star = mix(options.text, '#ffffff', 0.4);
  const metal = mix(options.ink2, options.text, 0.12);
  const amber = rgb(options.accent).join(', ');
  const core = mix(options.accent, '#ffffff', 0.7);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = OPEN_AT;
  let pointer: { x: number; y: number } | null = null;
  let resting = 0;

  // The layout, set on resize.
  let pole = { x: 0, y: 0 };
  let sector = { from: 0, span: 1 };
  let stars: Star[] = [];
  let horizon = 0;
  let hill = 0;
  let domes: Dome[] = [];
  let pivot = { x: 0, y: 0 };
  let unit = 1;
  /** Where glints may come: a box of sky above the domes. */
  let field = { x: 0, y: 0, w: 1, h: 1 };
  /** The telescope's angle from straight up, eased toward its target. */
  let aim = -0.3;

  const haze = document.createElement('canvas');

  /** The ridge's top at `x`. */
  const ridgeAt = (x: number) =>
    horizon -
    hill *
      (0.42 +
        0.22 * Math.sin(x * 0.0042 + 1.1) +
        0.16 * Math.sin(x * 0.011 + 2.3) +
        0.06 * Math.sin(x * 0.037) +
        (phone ? 0 : 0.5 * (x / width)));

  const layout = () => {
    phone = width < 768;
    const sky = phone ? screen * 0.4 : height;
    pole = { x: width * 0.14, y: -sky * 0.75 };

    // The stars fill a sector about the pole that covers the canvas with room
    // to spare on both sides, so a star that turns out of one side comes back
    // in at the other unseen.
    const corners = [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ].map(([x, y]) => ({
      a: Math.atan2(y - pole.y, x - pole.x),
      r: Math.hypot(x - pole.x, y - pole.y),
    }));
    const from = Math.min(...corners.map((c) => c.a)) - 0.2;
    const to = Math.max(...corners.map((c) => c.a)) + 0.2;
    sector = { from, span: to - from };
    const near = Math.max(0, -pole.y - 4);
    const far = Math.max(...corners.map((c) => c.r)) + 4;
    const area = 0.5 * sector.span * (far * far - near * near);
    const random = mulberry(1950);
    const count = Math.min(4200, Math.round(area / (phone ? 1300 : 1500)));
    stars = Array.from({ length: count }, () => {
      const bright = Math.pow(random(), 9);
      return {
        a: from + random() * sector.span,
        r: Math.sqrt(near * near + random() * (far * far - near * near)),
        size: 0.45 + bright * 1.9 + random() * 0.35,
        alpha: 0.25 + bright * 0.75 + random() * 0.25,
        phase: random() * Math.PI * 2,
      };
    });

    if (phone) {
      horizon = screen * 0.37;
      hill = screen * 0.045;
      const r = Math.min(screen * 0.07, width * 0.14);
      domes = [
        { x: width * 0.24, r: r * 0.58, open: false },
        { x: width * 0.6, r, open: true },
        { x: width * 0.88, r: r * 0.5, open: false },
      ];
      unit = Math.min(width, screen * 0.5);
      field = { x: width * 0.18, y: screen * 0.09, w: width * 0.64, h: screen * 0.12 };
    } else {
      horizon = height * 0.88;
      hill = height * 0.075;
      const r = Math.min(height * 0.12, width * 0.075);
      domes = [
        { x: width * 0.665, r: r * 0.58, open: false },
        { x: width * 0.8, r, open: true },
        { x: width * 0.935, r: r * 0.66, open: false },
      ];
      unit = Math.min(width * 0.42, height);
      field = { x: width * 0.63, y: height * 0.13, w: width * 0.3, h: height * 0.33 };
    }
    const big = domes[1];
    pivot = { x: big.x, y: baseOf(big) - big.r * 0.42 };

    // Runs are placed in this layout's sky; start the telescope on this one.
    runs.clear();
    const run = runFor(moment().k);
    aim = angleTo(run.x, run.y);
    drawHaze();
  };

  /** Where a dome's building stands: the highest point of the ridge under it. */
  const baseOf = (dome: Dome) =>
    Math.min(ridgeAt(dome.x - dome.r), ridgeAt(dome.x), ridgeAt(dome.x + dome.r)) + 2;

  /** The Milky Way: a soft band of haze, drawn once per size at low resolution. */
  const drawHaze = () => {
    const scale = 0.5;
    haze.width = Math.max(1, Math.round(width * scale));
    haze.height = Math.max(1, Math.round(height * scale));
    const h = haze.getContext('2d');
    if (!h) return;
    h.setTransform(scale, 0, 0, scale, 0, 0);
    h.clearRect(0, 0, width, height);
    const random = mulberry(57);
    const [r, g, b] = rgb(options.text);
    // The band runs from low on the left to high on the right.
    for (let i = 0; i < 90; i++) {
      const u = random();
      const x = u * width * 1.1 - width * 0.05;
      const y = (phone ? screen * 0.34 : height * 0.78) - u * (phone ? screen * 0.3 : height * 0.7);
      const spread = (phone ? screen : height) * (0.05 + random() * 0.08);
      const ox = (random() - 0.5) * spread;
      const oy = (random() - 0.5) * spread;
      const grad = h.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, spread);
      const strength = phone ? 0.02 : 0.035;
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${strength + random() * strength * 0.8})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      h.fillStyle = grad;
      h.fillRect(x + ox - spread, y + oy - spread, spread * 2, spread * 2);
    }
  };

  /** The run of glints for cycle `k`: seeded, or where the pointer rests. */
  const runs = new Map<number, Run>();
  const runFor = (k: number, at?: { x: number; y: number }): Run => {
    const cached = runs.get(k);
    if (cached) return cached;
    const random = mulberry(300 + k * 41);
    const run = {
      x: at ? at.x : field.x + (0.15 + random() * 0.7) * field.w,
      y: at ? at.y : field.y + (0.2 + random() * 0.6) * field.h,
      heading: -0.5 + random() * 1.0 + (random() < 0.5 ? Math.PI * 0.5 : 0),
    };
    runs.set(k, run);
    if (runs.size > 6) runs.delete(Math.min(...runs.keys()));
    return run;
  };

  const moment = () => {
    const k = Math.floor(time / CYCLE);
    return { k, t: time - k * CYCLE };
  };

  /** Whether a point is open sky, above the ridge and the domes. */
  const inSky = (x: number, y: number) =>
    y < ridgeAt(x) - (phone ? 10 : 30) && (!phone || y < screen * 0.36);

  /** The telescope's angle from straight up toward a point, within what it can reach. */
  const angleTo = (x: number, y: number) =>
    Math.max(-0.85, Math.min(0.85, Math.atan2(x - pivot.x, pivot.y - y)));

  const drawSky = () => {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, `rgb(${skyTop})`);
    sky.addColorStop(1, `rgb(${skyLow})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(haze, 0, 0, width, height);

    const turn = time * TURN;
    for (const s of stars) {
      // Turned about the pole, wrapped back into the sector.
      let a = s.a + turn - sector.from;
      a = sector.from + (((a % sector.span) + sector.span) % sector.span);
      const x = pole.x + Math.cos(a) * s.r;
      const y = pole.y + Math.sin(a) * s.r;
      if (x < -4 || x > width + 4 || y < -4 || y > horizon) continue;
      const twinkle = s.size > 1.4 ? 0.82 + 0.18 * Math.sin(time * 1.7 + s.phase) : 1;
      ctx.fillStyle = `rgba(${star}, ${Math.min(1, s.alpha * twinkle)})`;
      if (s.size < 1.1) {
        ctx.fillRect(x - s.size / 2, y - s.size / 2, s.size, s.size);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, s.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  /** The run of glints, and the faint square of sky the plate takes in. */
  const drawGlints = () => {
    const { k, t } = moment();
    const run = runFor(k);
    const spacing = unit * (phone ? 0.032 : 0.026);

    // The plate's field: a faint square round the run while it is watched.
    const frame = ramp(t, 0.1, 0.6) * (1 - ramp(t, 5.4, 6.6));
    if (frame > 0) {
      const side = spacing * 13;
      ctx.save();
      ctx.translate(run.x, run.y);
      ctx.rotate(aim * 0.25);
      ctx.strokeStyle = `rgba(${star}, ${0.2 * frame})`;
      ctx.lineWidth = 1;
      const c = side * 0.12;
      const h = side / 2;
      // Only its corners, as a viewfinder shows a field.
      ctx.beginPath();
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        ctx.moveTo(sx * h, sy * h - sy * c);
        ctx.lineTo(sx * h, sy * h);
        ctx.lineTo(sx * h - sx * c, sy * h);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < 9; i++) {
      const since = t - (0.4 + i * 0.16);
      if (since < 0) continue;
      const b = Math.min(1, since / 0.06) * Math.exp(-since / 1.1);
      if (b < 0.01) continue;
      const along = (i - 4) * spacing;
      const x = run.x + Math.cos(run.heading) * along;
      const y = run.y + Math.sin(run.heading) * along;
      const glow = unit * 0.02 * (0.7 + b);
      const g = ctx.createRadialGradient(x, y, 0, x, y, glow);
      g.addColorStop(0, `rgba(${amber}, ${0.75 * b})`);
      g.addColorStop(1, `rgba(${amber}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, glow, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${core}, ${Math.min(1, b * 1.4)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.3 + b * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /** One dome: its building, its shell and, if open, the slit and telescope. */
  const drawDome = (dome: Dome) => {
    const base = baseOf(dome);
    const wallH = dome.r * 0.42;
    const cx = dome.x;
    const cy = base - wallH;
    const r = dome.r;
    // Before the canvas has a size the domes have none either.
    if (r < 1) return;

    // The building, down into the ridge.
    ctx.fillStyle = `rgb(${wall})`;
    ctx.fillRect(cx - r * 0.94, cy, r * 1.88, wallH + hill);
    ctx.strokeStyle = `rgba(${star}, 0.08)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - r * 0.94, cy, r * 1.88, wallH + hill);

    const hemisphere = () => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, 0);
      ctx.closePath();
    };

    if (dome.open) {
      // The dark inside, the telescope, then the shell with its slit cut out.
      hemisphere();
      ctx.fillStyle = `rgb(${ridge})`;
      ctx.fill();

      const len = r * 1.32;
      const tube = r * 0.24;
      ctx.save();
      ctx.translate(pivot.x, pivot.y);
      ctx.rotate(aim);
      ctx.fillStyle = `rgb(${metal})`;
      ctx.fillRect(-tube / 2, -len, tube, len);
      ctx.fillStyle = `rgba(${star}, 0.32)`;
      ctx.fillRect(-tube / 2 - 1.5, -len, tube + 3, Math.max(2, tube * 0.22));
      ctx.fillStyle = `rgba(${ridge}, 0.6)`;
      ctx.fillRect(tube * 0.12, -len, tube * 0.38, len);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      // The slit: a band from the dome's centre out along the telescope.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(aim);
      const slit = r * 0.32;
      ctx.moveTo(-slit / 2, 0);
      ctx.lineTo(-slit / 2, -r * 1.2);
      ctx.lineTo(slit / 2, -r * 1.2);
      ctx.lineTo(slit / 2, 0);
      ctx.closePath();
      ctx.restore();
      ctx.clip('evenodd');
      drawShell(cx, cy, r);
      ctx.restore();
    } else {
      drawShell(cx, cy, r);
      // A closed slit's seam.
      ctx.strokeStyle = `rgba(${ridge}, 0.55)`;
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.06, cy - r * 0.99);
      ctx.lineTo(cx - r * 0.06, cy);
      ctx.stroke();
    }
  };

  const drawShell = (cx: number, cy: number, r: number) => {
    const shell = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.6, cy);
    shell.addColorStop(0, `rgb(${shellLit})`);
    shell.addColorStop(1, `rgb(${shellDark})`);
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = shell;
    ctx.fill();
    // The sky's light along its upper edge.
    ctx.beginPath();
    ctx.arc(cx, cy, r - 0.5, Math.PI * 1.08, Math.PI * 1.62);
    ctx.strokeStyle = `rgba(${star}, 0.3)`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };

  const drawRidge = () => {
    ctx.beginPath();
    ctx.moveTo(-10, height + 10);
    for (let x = -10; x <= width + 10; x += 10) ctx.lineTo(x, ridgeAt(x));
    ctx.lineTo(width + 10, height + 10);
    ctx.closePath();
    ctx.fillStyle = `rgb(${ridge})`;
    ctx.fill();
  };

  const scene: Scene = {
    // Seconds into its play (which opens at OPEN_AT): all nine glints showing.
    stillAt: 1.7,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      const before = Math.floor(time / CYCLE);
      const { t } = moment();
      const there = pointer && inSky(pointer.x, pointer.y) ? pointer : null;
      resting = there ? resting + dt : 0;
      // A pointer resting on the sky brings the next run there, sooner.
      if (there && resting > 0.9 && t > 4.2) {
        time = (before + 1) * CYCLE;
        runs.delete(before + 1);
        runFor(before + 1, there);
        resting = 0;
      } else {
        time += dt;
        const now = Math.floor(time / CYCLE);
        if (now !== before && there) {
          runs.delete(now);
          runFor(now, there);
        }
      }
      const run = runFor(moment().k);
      const target = there ? angleTo(there.x, there.y) : angleTo(run.x, run.y);
      aim += (target - aim) * Math.min(1, dt * 1.6);
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
      resting = 0;
    },
    draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawSky();
      drawGlints();
      // The domes stand on the ridge, which hides their walls' feet.
      for (const dome of domes) drawDome(dome);
      drawRidge();
    },
  };

  return play(canvas, scene, options);
};
