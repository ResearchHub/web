import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The last stone. The top of a pyramid on the Giza plateau, seen from just
 * above its corner, high over the desert: the stepped courses of its core
 * fall away below, and a figure on a ledge gives the scale. On the flat top
 * waits a socket; above it hangs the capstone, smooth white limestone, with
 * a tenon under it cut to the socket's shape. It comes down, the tenon
 * finds the socket, and the joint round its foot lights green: a stone that
 * fits its place exactly, set at the top of the largest structure of its age.
 *
 * The pointer: up and down over the figure it raises and lowers the
 * capstone; across, it swings it off the socket while it is high.
 */

type Pt = [number, number];

const Q = Math.SQRT1_2;
/** How far from above the corner is seen: 0 is level, 1 straight down. */
const E = 0.38;
/** One play of the stone on its own: hold high, come down, sit, rise. */
const LOOP = 11;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const ink2 = rgb(options.ink2);
  const accent = rgb(options.accent);
  const sand = mix(ground, ink2, 0.28);
  const core = mix(mix(ground, ink2, 0.44), text, 0.06);
  const fine = mix(mix(ground, WHITE, 0.6), ink2, 0.08);
  const deep = mix(core, text, 0.55);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  /** The capstone's height above its seat, and its swing aside, in pixels. */
  let lift = 0;
  let swing = 0;
  let aim: { lift: number; swing: number } | null = null;
  /** Seconds it has sat home. */
  let seated = 0;

  const geometry = () => {
    const c = box.w * (box.phone ? 0.075 : 0.058);
    const p = c * 1.3;
    const cx = box.x + box.w * (box.phone ? 0.5 : 0.56);
    const seatY = box.y + box.h * (box.phone ? 0.5 : 0.42);
    return {
      /** A course's height, and how far each course steps in from the one below. */
      c,
      run: c * 0.8,
      /** Half the flat top, and the capstone's height. */
      p,
      cap: p * 1.27,
      /** Half the socket, and its depth. */
      t: p * 0.5,
      d: c * 0.85,
      cx,
      seatY,
    };
  };

  /** A point on the pyramid: across one face (x), up (y, from the flat top) and across the other (z). */
  const P = (x: number, y: number, z: number, dx = 0): Pt => {
    const { cx, seatY } = geometry();
    return [cx + dx + (x - z) * Q, seatY - y + (x + z) * Q * E];
  };

  const lerp = (a: Pt, b: Pt, u: number): Pt => [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u,
  ];

  const fillPath = (g: CanvasRenderingContext2D, pts: Pt[], colour: string) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = colour;
    g.fill();
  };

  const strokePath = (
    g: CanvasRenderingContext2D,
    pts: Pt[],
    colour: string,
    w: number,
    close = true
  ) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    if (close) g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = w;
    g.strokeStyle = colour;
    g.stroke();
  };

  /**
   * One course of the core: a square layer of blocks, half `b` across, from
   * `y0` up to `y1`. Its two faces toward us, each split into blocks of
   * uneven length, and its top, which shows as a ledge round the course above.
   */
  const course = (g: CanvasRenderingContext2D, b: number, y0: number, y1: number, seed: number) => {
    const { c } = geometry();
    const random = mulberry(seed);
    const lt = P(-b, y1, b);
    const nt = P(b, y1, b);
    const rt = P(b, y1, -b);
    const ft = P(-b, y1, -b);
    const lb = P(-b, y0, b);
    const nb = P(b, y0, b);
    const rb = P(b, y0, -b);
    fillPath(g, [lt, nt, rt, ft], css(mix(core, WHITE, 0.26)));
    const face = (a: Pt, z: Pt, a0: Pt, z0: Pt, base: Rgb, len: number) => {
      const cuts = [0];
      let u = random() * 0.6 * (c / len);
      while (u < 1) {
        if (u > 0.02) cuts.push(u);
        u += (c * (1.2 + random() * 1.1)) / len;
      }
      cuts.push(1);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const shade = mix(base, random() > 0.5 ? WHITE : text, random() * 0.07);
        fillPath(
          g,
          [
            lerp(a, z, cuts[i]),
            lerp(a, z, cuts[i + 1]),
            lerp(a0, z0, cuts[i + 1]),
            lerp(a0, z0, cuts[i]),
          ],
          css(shade)
        );
      }
      g.lineWidth = 1;
      g.strokeStyle = css(text, 0.22);
      for (const k of cuts.slice(1, -1)) {
        const p = lerp(a, z, k);
        const q = lerp(a0, z0, k);
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.lineTo(q[0], q[1]);
        g.stroke();
      }
    };
    const len = 2 * b * Q;
    face(lt, nt, lb, nb, mix(core, WHITE, 0.1), len);
    face(nt, rt, nb, rb, mix(core, text, 0.2), len);
    // The arris, and the lit edge along each course's top.
    strokePath(g, [lt, nt, rt], css(WHITE, 0.3), 1, false);
    strokePath(g, [lb, nb, rb], css(text, 0.28), 1, false);
    g.beginPath();
    g.moveTo(nt[0], nt[1]);
    g.lineTo(nb[0], nb[1]);
    g.lineWidth = 1;
    g.strokeStyle = css(text, 0.18);
    g.stroke();
  };

  /** A person standing, for the scale: feet at `foot`, `h` tall. */
  const person = (g: CanvasRenderingContext2D, foot: Pt, h: number) => {
    const [x, y] = foot;
    g.fillStyle = css(mix(text, ink2, 0.2), 0.85);
    g.beginPath();
    g.moveTo(x - h * 0.09, y);
    g.lineTo(x - h * 0.11, y - h * 0.62);
    g.quadraticCurveTo(x, y - h * 0.8, x + h * 0.11, y - h * 0.62);
    g.lineTo(x + h * 0.09, y);
    g.closePath();
    g.fill();
    g.beginPath();
    g.arc(x, y - h * 0.87, h * 0.11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css(text, 0.16);
    g.beginPath();
    g.ellipse(x + h * 0.14, y, h * 0.18, h * 0.04, 0, 0, Math.PI * 2);
    g.fill();
  };

  const paintBackdrop = () => {
    const cnv = backdrop ?? document.createElement('canvas');
    backdrop = cnv;
    cnv.width = Math.round(width * dpr);
    cnv.height = Math.round(height * dpr);
    const g = cnv.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = options.ground;
    g.fillRect(0, 0, width, height);
    const { c, run, p, t, d } = geometry();
    const bottom = box.y + box.h;

    // Far below and away: the desert, the haze, and the other pyramids small on the horizon.
    const horizon = box.y + box.h * (box.phone ? 0.1 : 0.14);
    const sky = g.createLinearGradient(0, box.phone ? 0 : box.y - box.h * 0.1, 0, horizon);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.4)));
    g.fillStyle = sky;
    g.fillRect(0, 0, width, horizon);
    const desert = g.createLinearGradient(0, horizon, 0, bottom);
    desert.addColorStop(0, css(mix(ground, WHITE, 0.4)));
    desert.addColorStop(0.12, css(mix(sand, WHITE, 0.3)));
    desert.addColorStop(0.35, css(mix(sand, WHITE, 0.08)));
    desert.addColorStop(1, css(sand));
    g.fillStyle = desert;
    g.fillRect(0, horizon, width, height - horizon);
    const far = (x: number, w: number) => {
      const h = w * 0.62;
      fillPath(
        g,
        [
          [x - w / 2, horizon + 1],
          [x, horizon - h],
          [x + w * 0.06, horizon + 1],
        ],
        css(mix(mix(ground, ink2, 0.24), WHITE, 0.4))
      );
      fillPath(
        g,
        [
          [x + w * 0.06, horizon + 1],
          [x, horizon - h],
          [x + w / 2, horizon + 1],
        ],
        css(mix(mix(ground, text, 0.12), WHITE, 0.4))
      );
    };
    far(box.x + box.w * 0.9, box.w * 0.1);
    far(box.x + box.w * (box.phone ? 0.12 : 0.2), box.w * 0.07);
    // Long shadows of dunes, faint.
    const random = mulberry(5);
    g.strokeStyle = css(text, 0.05);
    g.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const y = horizon + (bottom - horizon) * (0.1 + random() * 0.8);
      const x = box.x + box.w * random();
      g.beginPath();
      g.moveTo(x - box.w * 0.2, y);
      g.quadraticCurveTo(x, y - c * 0.2, x + box.w * 0.2, y);
      g.stroke();
    }

    // The courses, from the lowest that shows up to the flat top.
    let n = 1;
    while (P(p + n * run, -n * c, p + n * run)[1] < height + c && n < 40) n++;
    for (let k = n; k >= 0; k--) course(g, p + k * run, -(k + 1) * c, -k * c, 31 + k * 17);

    // The socket in the flat top: its far walls, its floor, its rim.
    const rim = [P(-t, 0, t), P(t, 0, t), P(t, 0, -t), P(-t, 0, -t)];
    fillPath(g, rim, css(deep));
    g.save();
    g.beginPath();
    rim.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
    g.clip();
    fillPath(
      g,
      [P(-t, -d, t), P(t, -d, t), P(t, -d, -t), P(-t, -d, -t)],
      css(mix(core, text, 0.35))
    );
    fillPath(
      g,
      [P(-t, 0, -t), P(-t, 0, t), P(-t, -d, t), P(-t, -d, -t)],
      css(mix(core, WHITE, 0.02))
    );
    fillPath(
      g,
      [P(-t, 0, -t), P(t, 0, -t), P(t, -d, -t), P(-t, -d, -t)],
      css(mix(core, text, 0.25))
    );
    g.restore();

    // Someone on a ledge, for the scale.
    const k = 2;
    const b = p + (k - 1) * run;
    person(g, P(b + run * 0.5, -k * c, -b * 0.35), c * 1.45);

    // The courses run on below the figure: fade them into the page.
    const below = g.createLinearGradient(0, bottom - box.h * 0.2, 0, bottom + c);
    below.addColorStop(0, css(ground, 0));
    below.addColorStop(1, css(ground));
    g.fillStyle = below;
    g.fillRect(0, bottom - box.h * 0.2, width, height - bottom + box.h * 0.2);
    // From tablet up, the near side fades into the page under the text.
    if (!box.phone) {
      const from = box.x - box.w * 0.3;
      const to = box.x + box.w * 0.14;
      const fade = g.createLinearGradient(from, 0, to, 0);
      fade.addColorStop(0, 'rgb(0 0 0 / 1)');
      fade.addColorStop(1, 'rgb(0 0 0 / 0)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = fade;
      g.fillRect(0, 0, to, height);
      g.globalCompositeOperation = 'source-over';
    }
  };

  /** Where the stone is when no one is pointing. */
  const autoAt = (s: number) => {
    const { cap, p } = geometry();
    const high = cap * 1.5;
    const u = s % LOOP;
    const down = ramp(u, 2, 5.6);
    const up = ramp(u, 9.2, 11);
    const l = high * (1 - down + up);
    return { lift: l, swing: Math.sin(s * 0.9) * p * 0.18 * Math.min(1, l / high) };
  };

  const scene: Scene = {
    stillAt: 4.9,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      box = figureBox(width, height, screen);
      const a = aim ?? autoAt(time);
      lift = a.lift;
      swing = a.swing;
      paintBackdrop();
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      const a = aim ?? autoAt(time);
      const rate = aim ? 2.6 : 1.6;
      lift = approach(lift, a.lift, rate, dt);
      swing = approach(swing, a.swing, rate, dt);
      const { c } = geometry();
      const home = lift < c * 0.04 && Math.abs(swing) < c * 0.04;
      seated = home ? seated + dt : 0;
    },
    pointer(x, y) {
      const within = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
      canvas.style.cursor = within ? 'ns-resize' : '';
      if (!within) {
        aim = null;
        return;
      }
      const { cap, p, seatY, cx } = geometry();
      const high = cap * 1.7;
      const l = Math.min(high, Math.max(0, seatY - cap * 0.55 - y));
      const s = Math.max(-p, Math.min(p, (x - cx) * 0.4)) * Math.min(1, l / (cap * 0.6));
      aim = { lift: l, swing: s };
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { p, cap, t, d, c } = geometry();
      const high = cap * 1.5;
      const near = 1 - Math.min(1, lift / high);
      const l = lift;
      const s = swing;

      // Its shadow on the flat top: sharper and darker as it comes down.
      ctx.save();
      ctx.beginPath();
      [P(-p, 0, p), P(p, 0, p), P(p, 0, -p), P(-p, 0, -p)].forEach((q, i) =>
        i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])
      );
      ctx.closePath();
      ctx.clip();
      const grow = 1 + (l / high) * 0.25;
      const off = s + l * 0.3;
      fillPath(
        ctx,
        [
          P(-p * grow, 0, p * grow, off),
          P(p * grow, 0, p * grow, off),
          P(p * grow, 0, -p * grow, off),
          P(-p * grow, 0, -p * grow, off),
        ],
        css(text, 0.08 + near * 0.16)
      );
      ctx.restore();

      // The socket's rim, green as the stone nears it.
      const fits = seated > 0 ? 1 : near;
      if (seated === 0) {
        strokePath(
          ctx,
          [P(-t, 0, t), P(t, 0, t), P(t, 0, -t), P(-t, 0, -t)],
          css(accent, 0.35 + 0.6 * fits),
          2.6
        );
      }

      // The tenon under the stone: what of it is above the flat top.
      const tt = t * 0.96;
      const y0 = Math.max(0, l - d);
      if (l > 0.5) {
        fillPath(
          ctx,
          [P(-tt, l, tt, s), P(tt, l, tt, s), P(tt, y0, tt, s), P(-tt, y0, tt, s)],
          css(mix(fine, text, 0.06))
        );
        fillPath(
          ctx,
          [P(tt, l, tt, s), P(tt, l, -tt, s), P(tt, y0, -tt, s), P(tt, y0, tt, s)],
          css(mix(fine, text, 0.24))
        );
        strokePath(
          ctx,
          [P(-tt, y0, tt, s), P(tt, y0, tt, s), P(tt, y0, -tt, s)],
          css(accent, 0.45 + 0.5 * fits),
          2.6,
          false
        );
      }

      // The capstone: two faces toward us, lit from the left.
      const apex = P(0, l + cap, 0, s);
      const L = P(-p, l, p, s);
      const N = P(p, l, p, s);
      const R = P(p, l, -p, s);
      const left = ctx.createLinearGradient(L[0], apex[1], N[0], N[1]);
      left.addColorStop(0, css(mix(fine, WHITE, 0.45)));
      left.addColorStop(1, css(mix(fine, WHITE, 0.12)));
      fillPath(ctx, [L, N, apex], css(fine));
      ctx.fillStyle = left;
      ctx.fill();
      fillPath(ctx, [N, R, apex], css(mix(fine, text, 0.2)));
      strokePath(ctx, [L, N, R, apex], css(text, 0.4), 1.2);
      ctx.beginPath();
      ctx.moveTo(N[0], N[1]);
      ctx.lineTo(apex[0], apex[1]);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(WHITE, 0.6);
      ctx.stroke();
      // A glint at the tip.
      const glint = ctx.createRadialGradient(apex[0], apex[1], 0, apex[0], apex[1], c * 0.9);
      glint.addColorStop(0, css(WHITE, 0.7));
      glint.addColorStop(1, css(WHITE, 0));
      ctx.fillStyle = glint;
      ctx.fillRect(apex[0] - c, apex[1] - c, c * 2, c * 2);

      // Home: the joint round its foot lights green, then settles.
      if (seated > 0) {
        const on = ramp(seated, 0, 0.35);
        const glow = on * (1 - 0.4 * ramp(seated, 1.4, 2.6));
        strokePath(ctx, [L, N, R], css(accent, 0.95 * glow), 2.4, false);
        const sweep = ramp(seated, 0, 0.9);
        if (sweep < 1) {
          const q = sweep < 0.5 ? lerp(L, N, sweep * 2) : lerp(N, R, (sweep - 0.5) * 2);
          const spark = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], c * 0.5);
          spark.addColorStop(0, css(WHITE, 0.9));
          spark.addColorStop(1, css(WHITE, 0));
          ctx.fillStyle = spark;
          ctx.fillRect(q[0] - c, q[1] - c, c * 2, c * 2);
        }
      }
    },
  };

  return play(canvas, scene, options);
};
