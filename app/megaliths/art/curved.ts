import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The curved wall. The rounded end of a temple wall of the kind at the
 * Coricancha in Cusco, seen from above: courses of dressed andesite, each a
 * little lower than the one below, bending round in one smooth curve. One
 * block is out of its course, pulled straight forward; its face is cut to
 * the curve, and the curve, drawn green along the course's edges, runs on
 * across it. It goes back, and the course is whole.
 *
 * The pointer: lower over the figure, the block comes forward; higher, it
 * goes home.
 */

type Pt = [number, number];

const LOOP = 11;
const E = 0.42;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const stone = mix(mix(text, ground, 0.52), accent, 0.06);
  const deep = mix(text, stone, 0.3);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  let out = 1;
  let aim: number | null = null;
  let seated = 0;

  const geometry = () => {
    const R = box.w * (box.phone ? 0.5 : 0.5);
    const cx = box.x + box.w * 0.5;
    const n = box.phone ? 5 : 6;
    const c = box.h * (box.phone ? 0.075 : 0.062);
    const yBase = box.y + box.h * (box.phone ? 0.46 : 0.5);
    const T = c * 1.2;
    const span = 1.35;
    // Course heights, each a little lower than the one below.
    const hs = [0];
    for (let k = 0; k < n; k++) hs.push(hs[k] + c * (1.18 - 0.07 * k));
    return { R, cx, n, c, yBase, T, span, hs, m: 2, a: 0.3, b: 0.56 };
  };

  /** A point on the wall: at angle `t` round it (0 faces us), height `h`, radius `r`. */
  const P = (t: number, h: number, r: number): Pt => {
    const { cx, yBase } = geometry();
    return [cx + r * Math.sin(t), yBase - h + r * Math.cos(t) * E];
  };

  const arc = (t0: number, t1: number, h: number, r: number, steps = 10): Pt[] =>
    Array.from({ length: steps + 1 }, (_, i) => P(t0 + ((t1 - t0) * i) / steps, h, r));

  const fillPath = (g: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };

  const linePath = (g: CanvasRenderingContext2D, pts: Pt[]) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  };

  /** How a face looking out at angle `t` is lit, from the upper left and in front. */
  const lit = (t: number, base: Rgb): Rgb => {
    const k = Math.max(0, -0.6 * Math.sin(t) + 0.8 * Math.cos(t));
    return mix(mix(base, text, 0.3), WHITE, k * 0.22);
  };

  /** A block's front face, between two angles and two heights, at radius `r`. */
  const front = (
    g: CanvasRenderingContext2D,
    t0: number,
    t1: number,
    h0: number,
    h1: number,
    r: number,
    base: Rgb
  ) => {
    const pts = [...arc(t0, t1, h1, r), ...arc(t1, t0, h0, r)];
    const grad = g.createLinearGradient(P(t0, 0, r)[0], 0, P(t1, 0, r)[0], 0);
    grad.addColorStop(0, css(lit(t0, base)));
    grad.addColorStop(1, css(lit(t1, base)));
    fillPath(g, pts, grad);
    g.lineJoin = 'round';
    g.lineWidth = 1.1;
    g.strokeStyle = css(deep, 0.75);
    g.stroke();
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
    const { R, n, c, T, span, hs, m, a, b, yBase } = geometry();
    const top = hs[n];

    // Behind: hills, then the temple's courtyard, seen over the wall.
    const horizon = box.y + box.h * (box.phone ? 0.06 : 0.12);
    const sky = g.createLinearGradient(0, box.phone ? 0 : box.y - box.h * 0.1, 0, horizon);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.4)));
    g.fillStyle = sky;
    g.fillRect(0, 0, width, horizon);
    const random = mulberry(3);
    const peaks = Array.from({ length: 7 }, () => random());
    g.beginPath();
    g.moveTo(box.x - box.w * 0.2, horizon + 1);
    for (let k = 0; k <= 60; k++) {
      const u = k / 60;
      const f = u * 6;
      const i = Math.floor(f);
      const e = f - i;
      const p = peaks[i] + (peaks[Math.min(6, i + 1)] - peaks[i]) * (e * e * (3 - 2 * e));
      g.lineTo(box.x - box.w * 0.2 + u * box.w * 1.4, horizon - p * c * 2.2);
    }
    g.lineTo(box.x + box.w * 1.2, horizon + 1);
    g.closePath();
    g.fillStyle = css(mix(mix(ground, text, 0.12), accent, 0.06));
    g.fill();
    const court = g.createLinearGradient(0, horizon, 0, yBase);
    court.addColorStop(0, css(mix(mix(ground, ink2, 0.18), WHITE, 0.2)));
    court.addColorStop(1, css(mix(ground, ink2, 0.26)));
    g.fillStyle = court;
    g.fillRect(0, horizon, width, height - horizon);

    // The wall's top, its thickness seen from above.
    fillPath(
      g,
      [...arc(-span, span, top, R, 40), ...arc(span, -span, top, R - T, 40)],
      css(mix(stone, WHITE, 0.2))
    );
    g.lineWidth = 1;
    g.strokeStyle = css(deep, 0.5);
    g.stroke();

    // The courses, joint by joint; course `m` leaves the block's place empty.
    for (let k = 0; k < n; k++) {
      const h0 = hs[k];
      const h1 = hs[k + 1];
      const len = (h1 - h0) * (1.4 + random() * 0.4);
      const cuts: number[] = [];
      if (k === m) {
        for (let t = a; t > -span; t -= (len * (1.2 + random() * 0.8)) / R) cuts.unshift(t);
        cuts.unshift(-span);
        for (let t = b; t < span; t += (len * (1.2 + random() * 0.8)) / R) cuts.push(t);
        cuts.push(span);
      } else {
        cuts.push(-span);
        for (
          let t = -span + (random() * len) / R;
          t < span;
          t += (len * (1.2 + random() * 0.8)) / R
        ) {
          if (t > -span + 0.02) cuts.push(t);
        }
        cuts.push(span);
      }
      for (let i = 0; i + 1 < cuts.length; i++) {
        if (k === m && Math.abs(cuts[i] - a) < 1e-6) continue;
        const shade = mix(stone, random() > 0.5 ? WHITE : text, random() * 0.08);
        front(g, cuts[i], cuts[i + 1], h0, h1, R, shade);
      }
    }

    // The empty place: its back, its bed and the end of the block beyond.
    const h0 = hs[m];
    const h1 = hs[m + 1];
    fillPath(g, [...arc(a, b, h1, R), ...arc(b, a, h0, R)], css(deep));
    g.save();
    g.clip();
    fillPath(g, [...arc(a, b, h1, R - T), ...arc(b, a, h0, R - T)], css(mix(deep, stone, 0.25)));
    fillPath(g, [...arc(a, b, h0, R), ...arc(b, a, h0, R - T)], css(mix(stone, text, 0.15)));
    fillPath(
      g,
      [P(b, h0, R), P(b, h0, R - T), P(b, h1, R - T), P(b, h1, R)],
      css(mix(stone, text, 0.32))
    );
    g.restore();

    // The wall stands on the plaza; its ends fade into the page.
    const bottom = box.y + box.h;
    const below = g.createLinearGradient(0, bottom - box.h * 0.12, 0, bottom);
    below.addColorStop(0, css(ground, 0));
    below.addColorStop(1, css(ground));
    g.fillStyle = below;
    g.fillRect(0, bottom - box.h * 0.12, width, height);
    if (!box.phone) {
      const from = box.x - box.w * 0.1;
      const to = box.x + box.w * 0.18;
      const fade = g.createLinearGradient(from, 0, to, 0);
      fade.addColorStop(0, 'rgb(0 0 0 / 1)');
      fade.addColorStop(1, 'rgb(0 0 0 / 0)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = fade;
      g.fillRect(0, 0, to, height);
      g.globalCompositeOperation = 'source-over';
    }
  };

  const autoAt = (s: number) => {
    const u = s % LOOP;
    return 1 - ramp(u, 2, 5) + ramp(u, 8.6, 10.6);
  };

  const scene: Scene = {
    stillAt: 3.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      box = figureBox(width, height, screen);
      out = aim ?? autoAt(time);
      paintBackdrop();
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      out = approach(out, aim ?? autoAt(time), aim != null ? 2.6 : 1.6, dt);
      seated = out < 0.01 ? seated + dt : 0;
    },
    pointer(x, y) {
      const within = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
      canvas.style.cursor = within ? 'ns-resize' : '';
      if (!within) {
        aim = null;
        return;
      }
      const { a, b, hs, m, R, c } = geometry();
      const mid = P((a + b) / 2, (hs[m] + hs[m + 1]) / 2, R)[1];
      aim = Math.max(0, Math.min(1, (y - mid) / (c * 3)));
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { R, T, hs, m, a, b } = geometry();
      const h0 = hs[m];
      const h1 = hs[m + 1];
      const o = out * T * 1.7;
      const r = R + o;
      const reach = 0.42;

      // The curve along the course's edges, across the gap, in green.
      const green = seated > 0 ? 0.9 - 0.45 * ramp(seated, 1.4, 2.8) : 0.55 + 0.4 * (1 - out);
      ctx.lineCap = 'round';
      for (const h of [h0, h1]) {
        linePath(ctx, arc(a - reach, b + reach, h, R, 24));
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = css(accent, green * (seated > 0 ? 1 : 0.8));
        ctx.stroke();
      }

      if (o > 0.5) {
        // Its shadow on the course below.
        fillPath(
          ctx,
          [...arc(a, b, h0, R), ...arc(b, a, h0 - (h1 - h0) * 0.4 * out, R)],
          css(text, 0.12 * out)
        );
        // The block, forward of the wall: top, near end, face.
        fillPath(ctx, [...arc(a, b, h1, r), ...arc(b, a, h1, r - T)], css(mix(stone, WHITE, 0.24)));
        ctx.lineWidth = 1;
        ctx.strokeStyle = css(deep, 0.6);
        ctx.stroke();
        fillPath(
          ctx,
          [P(a, h0, r), P(a, h0, r - T), P(a, h1, r - T), P(a, h1, r)],
          css(mix(stone, text, 0.12))
        );
        ctx.stroke();
      }
      front(ctx, a, b, h0, h1, r, mix(stone, WHITE, 0.05));
      // Its own face's curve, in green, carrying on the course's.
      for (const h of [h0, h1]) {
        linePath(ctx, arc(a, b, h, r, 12));
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = css(accent, green);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    },
  };

  return play(canvas, scene, options);
};
