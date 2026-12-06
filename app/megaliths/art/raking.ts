import { approach, css, figureBox, mix, rgb, WHITE, type Box } from './paint';
import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Raking light. A block of the kind found at Pumapunku, andesite cut with an
 * H-shaped recess and sharp inner corners, lies on the high plain below the
 * Andes. The sun crosses the sky; where its light falls low and sideways it
 * rakes across the stone, and the fine marks on its faces stand out, in
 * green, as the evidence they are. When the sun is high and square on, they
 * all but vanish: the same stone reads differently under different light.
 *
 * The pointer moves the sun: across the sky with the cursor, low where the
 * cursor is low. The recess's shadows and the marks follow at once.
 */

type Pt = [number, number];
type V3 = [number, number, number];

/** The H recess, as corners on the front face (0 to 1 across, 0 to 1 down). */
const H: Pt[] = [
  [0.22, 0.2],
  [0.42, 0.2],
  [0.42, 0.42],
  [0.58, 0.42],
  [0.58, 0.2],
  [0.78, 0.2],
  [0.78, 0.8],
  [0.58, 0.8],
  [0.58, 0.58],
  [0.42, 0.58],
  [0.42, 0.8],
  [0.22, 0.8],
];

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const stone = mix(mix(text, ground, 0.5), accent, 0.04);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let sky: HTMLCanvasElement | null = null;
  let land: HTMLCanvasElement | null = null;
  /** The sun: across (-1 left to 1 right) and up (0 on the horizon to 1 high). */
  let across = -0.8;
  let up = 0.18;
  let target: { across: number; up: number } | null = null;
  let lastPointer = -10;
  let auto = 0;

  const geometry = () => {
    const w = box.w * (box.phone ? 0.62 : 0.66);
    const h = w * 0.42;
    const dz: Pt = [w * 0.2, -w * 0.13];
    const base = box.y + box.h * (box.phone ? 0.92 : 0.76);
    const x0 = box.x + (box.w - w - dz[0]) / 2 + (box.phone ? 0 : box.w * 0.02);
    const horizon = base - h - Math.abs(dz[1]) - (box.phone ? box.h * 0.1 : box.h * 0.14);
    return { x0, x1: x0 + w, y0: base - h, y1: base, w, h, dz, horizon };
  };

  /** Where the sun is in the sky, and the direction its light comes from. */
  const sun = () => {
    const { horizon } = geometry();
    const az = across * 1.2;
    const el = 0.05 + up * 1.05;
    const L: V3 = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
    const x = box.x + box.w * (0.5 + across * 0.44);
    const y = horizon - up * (horizon - box.y) * 0.9;
    return { L, x, y, el };
  };

  const shade = (n: V3, L: V3) => clamp01(n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
  const lit = (n: V3, L: V3, base = stone) =>
    css(mix(mix(base, text, 0.42), mix(base, WHITE, 0.32), 0.15 + 0.85 * shade(n, L)));

  const path = (pts: Pt[]) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
  };

  const paintBackdrop = () => {
    const { horizon, y1 } = geometry();
    sky = sky ?? document.createElement('canvas');
    land = land ?? document.createElement('canvas');
    for (const c of [sky, land]) {
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
    const s = sky.getContext('2d');
    const g = land.getContext('2d');
    if (!s || !g) return;
    s.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.fillStyle = options.ground;
    s.fillRect(0, 0, width, height);
    const air = s.createLinearGradient(0, box.y, 0, horizon);
    air.addColorStop(0, css(ground));
    air.addColorStop(0.55, css(mix(ground, ink2, 0.22)));
    air.addColorStop(1, css(mix(mix(ground, ink2, 0.55), WHITE, 0.15)));
    s.fillStyle = air;
    s.fillRect(0, 0, width, horizon + 2);

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    // The Andes: a far range with snow, and a nearer one.
    const range = (base: number, amp: number, seed: number, fill: string, snow: boolean) => {
      const random = mulberry(seed);
      const peaks = Array.from({ length: 9 }, () => random());
      const pts: Pt[] = [];
      const steps = 80;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const f = u * (peaks.length - 1);
        const i = Math.floor(f);
        const e = f - i;
        const a = peaks[i];
        const b = peaks[Math.min(peaks.length - 1, i + 1)];
        // Sharp at the peaks, not rounded: a mountain, not a dune.
        const v = a + (b - a) * e;
        pts.push([u * width, base - v * amp]);
      }
      g.beginPath();
      g.moveTo(0, base + 2);
      pts.forEach((p) => g.lineTo(p[0], p[1]));
      g.lineTo(width, base + 2);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      if (snow) {
        g.save();
        g.clip();
        g.fillStyle = css(WHITE, 0.7);
        g.beginPath();
        g.moveTo(0, base - amp * 0.62);
        pts.forEach((p) => g.lineTo(p[0], Math.min(p[1] + amp * 0.12, base - amp * 0.62)));
        g.lineTo(width, base - amp * 0.62);
        g.lineTo(width, 0);
        g.lineTo(0, 0);
        g.closePath();
        g.fill();
        g.restore();
      }
    };
    const amp = box.phone ? box.h * 0.32 : box.h * 0.2;
    range(horizon, amp, 3, css(mix(mix(ground, text, 0.2), ink2, 0.12)), false);
    range(horizon, amp * 0.45, 11, css(mix(mix(ground, text, 0.3), ink2, 0.12)), false);
    // The plain: dry grass, paler toward the horizon.
    const plain = g.createLinearGradient(0, horizon, 0, box.y + box.h);
    plain.addColorStop(0, css(mix(mix(ground, ink2, 0.3), WHITE, 0.1)));
    plain.addColorStop(0.6, css(mix(ground, ink2, 0.26)));
    plain.addColorStop(1, css(ground));
    g.fillStyle = plain;
    g.fillRect(0, horizon, width, box.y + box.h - horizon);
    g.fillStyle = css(ground);
    g.fillRect(0, box.y + box.h, width, height);
    g.strokeStyle = css(text, 0.07);
    g.lineWidth = 1;
    const random = mulberry(8);
    for (let k = 0; k < 7; k++) {
      const y = horizon + (y1 + 20 - horizon) * (0.15 + k * 0.13);
      const x = box.x + random() * box.w * 0.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + box.w * (0.15 + random() * 0.3), y + 1);
      g.stroke();
    }
  };

  /** Fine tool marks across a face, standing out as the light rakes across it. */
  const marks = (
    region: Pt[],
    at: (u: number, v: number) => Pt,
    seed: number,
    rake: number,
    toward: Pt
  ) => {
    if (rake < 0.02) return;
    ctx.save();
    path(region);
    ctx.clip();
    const random = mulberry(seed);
    ctx.lineCap = 'round';
    // Tracks of a tool across the face: rows of short parallel strokes.
    for (let row = 0; row < 7; row++) {
      const v = 0.08 + row * 0.135 + (random() - 0.5) * 0.03;
      let u = 0.02 + random() * 0.05;
      while (u < 0.97) {
        const len = 0.035 + random() * 0.025;
        const a = at(u, v);
        const b = at(u + len * 0.35, v + 0.06);
        // The groove: its shadowed edge away from the light, its lit edge toward it.
        ctx.strokeStyle = css(mix(text, accent, 0.7), 0.8 * rake);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(a[0] - toward[0], a[1] - toward[1]);
        ctx.lineTo(b[0] - toward[0], b[1] - toward[1]);
        ctx.stroke();
        ctx.strokeStyle = css(mix(accent, WHITE, 0.6), 0.9 * rake);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(a[0] + toward[0] * 0.6, a[1] + toward[1] * 0.6);
        ctx.lineTo(b[0] + toward[0] * 0.6, b[1] + toward[1] * 0.6);
        ctx.stroke();
        u += len + 0.012;
      }
    }
    ctx.restore();
  };

  const drawBlock = () => {
    const { x0, x1, y0, y1, w, h, dz } = geometry();
    const { L } = sun();
    const face = (u: number, v: number): Pt => [x0 + u * w, y0 + v * h];
    const frontPoly: Pt[] = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
    const topPoly: Pt[] = [
      [x0, y0],
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x0 + dz[0], y0 + dz[1]],
    ];
    const sidePoly: Pt[] = [
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x1 + dz[0], y1 + dz[1]],
      [x1, y1],
    ];

    // Its shadow on the ground, cast away from the sun.
    const k = Math.min(3, (h * 0.9) / Math.max(0.12, L[1]));
    const sx = -L[0] * k;
    const sz = -L[2] * k * 0.5;
    ctx.save();
    ctx.fillStyle = css(text, 0.2);
    ctx.filter = 'blur(5px)';
    path([
      [x0, y1],
      [x1, y1],
      [x1 + dz[0], y1 + dz[1]],
      [x1 + dz[0] + sx - sz * 0.9, y1 + dz[1] + sz * 0.6],
      [x0 + sx - sz * 0.9, y1 + sz * 0.6],
    ]);
    ctx.fill();
    ctx.restore();

    const edge = () => {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = css(text, 0.5);
      ctx.stroke();
    };
    path(topPoly);
    ctx.fillStyle = lit([0, 1, 0], L);
    ctx.fill();
    edge();
    path(sidePoly);
    ctx.fillStyle = lit([1, 0, 0], L);
    ctx.fill();
    edge();
    path(frontPoly);
    ctx.fillStyle = lit([0, 0, 1], L);
    ctx.fill();
    edge();

    // The recess: its floor, in shadow except where the light reaches through.
    const depth = 0.22;
    const opening = H.map(([u, v]) => face(u, v));
    const into: Pt = [dz[0] * depth, dz[1] * depth];
    const floor = opening.map(([x, y]) => [x + into[0], y + into[1]] as Pt);
    // Where light passing the rim lands on the floor, on the screen.
    const lz = Math.max(0.15, L[2]);
    const d = w * 0.13;
    const reach: Pt = [(-L[0] * d) / lz + into[0], (L[1] * d) / lz + into[1]];
    ctx.save();
    path(opening);
    ctx.clip();
    ctx.fillStyle = css(mix(stone, text, 0.55));
    ctx.fill();
    path(floor);
    ctx.fillStyle = lit([0, 0, 1], L, mix(stone, text, 0.3));
    ctx.fill();
    // The walls we can see: the recess's left and lower walls, which face up and right.
    for (let i = 0; i < opening.length; i++) {
      const a = opening[i];
      const b = opening[(i + 1) % opening.length];
      const ex = b[0] - a[0];
      const ey = b[1] - a[1];
      // H is wound clockwise on the screen; its outward normal is (ey, -ex).
      const len = Math.hypot(ex, ey) || 1;
      const nOut: Pt = [ey / len, -ex / len];
      if (nOut[0] * -1 + nOut[1] * 1 <= 0) continue;
      // The wall's surface faces into the recess: -nOut, on the screen; y flips for 3D.
      const n3: V3 = [-nOut[0], nOut[1], 0];
      path([a, b, [b[0] + into[0], b[1] + into[1]], [a[0] + into[0], a[1] + into[1]]]);
      ctx.fillStyle = lit(n3, L, mix(stone, text, 0.15));
      ctx.fill();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = css(text, 0.25);
      ctx.stroke();
    }
    // Shadow over the floor where the rim blocks the sun.
    ctx.save();
    path(floor);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(x0 - w, y0 - h * 2, w * 3, h * 4);
    const shifted = opening.map(([x, y]) => [x + reach[0], y + reach[1]] as Pt);
    shifted
      .slice()
      .reverse()
      .forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = css(text, 0.32);
    ctx.fill('evenodd');
    ctx.restore();
    ctx.restore();
    path(opening);
    edge();

    // The marks. How strongly the light rakes a face: lit, but at a glancing angle.
    const frontLight = L[2];
    const rakeFront = frontLight > 0 ? clamp01((1 - frontLight) * 1.6 - 0.15) : 0;
    const toward: Pt = [L[0] * 1.6, -L[1] * 1.6];
    // The front, outside the recess.
    ctx.save();
    path(frontPoly);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(x0 - 2, y0 - 2, w + 4, h + 4);
    opening
      .slice()
      .reverse()
      .forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.clip('evenodd');
    marks(frontPoly, face, 4, rakeFront, toward);
    ctx.restore();
    // The top, raked when the sun is low.
    const rakeTop = L[1] > 0 ? clamp01((1 - L[1]) * 1.3 - 0.35) : 0;
    marks(topPoly, (u, v) => [x0 + u * w + dz[0] * v, y0 + dz[1] * v], 9, rakeTop, [
      L[0] * 1.4,
      L[2] * 0.6,
    ]);
  };

  const drawSun = () => {
    const { x, y, el } = sun();
    const warm = mix(ink2, WHITE, 0.15 + 0.5 * clamp01(el));
    const r = box.phone ? 15 : 24;
    const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 7);
    glow.addColorStop(0, css(warm, 0.75));
    glow.addColorStop(0.35, css(warm, 0.25));
    glow.addColorStop(1, css(warm, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
    ctx.fillStyle = css(mix(warm, WHITE, 0.55));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const scene: Scene = {
    stillAt: 2.5,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      box = figureBox(width, height, screen);
      paintBackdrop();
    },
    step(dt) {
      time += dt;
      const idle = time - lastPointer > 2.5;
      if (idle || !target) {
        // On its own: a slow day, low at each end, back and forth.
        auto += dt;
        const phase = Math.sin(auto * ((Math.PI * 2) / 18) - 1.2);
        const want = { across: phase * 0.85, up: 0.1 + 0.5 * (1 - Math.abs(phase)) ** 1.5 };
        across = approach(across, want.across, 0.6, dt);
        up = approach(up, want.up, 0.6, dt);
      } else {
        across = approach(across, target.across, 1.4, dt);
        up = approach(up, target.up, 1.4, dt);
      }
    },
    pointer(x, y) {
      const { horizon } = geometry();
      if (x < box.x - box.w * 0.1 || y > box.y + box.h) {
        canvas.style.cursor = '';
        return;
      }
      lastPointer = time;
      canvas.style.cursor = 'pointer';
      target = {
        across: Math.max(-1, Math.min(1, ((x - box.x) / box.w - 0.5) / 0.44)),
        up: clamp01((horizon - y) / ((horizon - box.y) * 0.9)),
      };
    },
    pointerOut() {
      target = null;
      lastPointer = time - 2.5;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (sky) ctx.drawImage(sky, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawSun();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (land) ctx.drawImage(land, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBlock();
    },
  };

  return play(canvas, scene, options);
};
