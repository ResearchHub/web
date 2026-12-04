import { approach, css, figureBox, mix, rgb, WHITE, type Box } from './paint';
import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * The scan. Two stones that met in a joint, opened like a book so the two
 * faces that touched inside the wall lie side by side. A scanning line
 * sweeps out from the hinge across both at once, and behind it each face's
 * relief is drawn as contour lines, in green: the same lines on both,
 * mirrored, because each face is the other's negative. A bump on one is a
 * hollow on the other, and the light on them says so.
 *
 * The pointer: across the figure it moves the scanning line, out from the
 * hinge or back toward it.
 */

type Seg = [number, number, number, number];

/** A joint face's outline, in the face's own square (0 to 1), as if on the left of the hinge. */
const OUTLINE: [number, number][] = [
  [0.08, 0.2],
  [0.42, 0.04],
  [1, 0.08],
  [1, 0.94],
  [0.5, 1],
  [0.12, 0.86],
  [0, 0.52],
];

const LOOP = 10;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const stone = mix(mix(text, ground, 0.52), ink2, 0.08);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  /** The relief, lit, of the left face and the right; and the contour lines of the left. */
  let faces: [HTMLCanvasElement | null, HTMLCanvasElement | null] = [null, null];
  let lines: Seg[] = [];
  /** How far the scan has run out from the hinge: 0 to 1. */
  let reach = 0;
  let aim: number | null = null;

  // The relief: a few long waves, and some knobs and dents.
  const random = mulberry(14);
  const waves = Array.from({ length: 5 }, () => ({
    a: 0.12 + random() * 0.18,
    f: 0.6 + random() * 2,
    g: 0.6 + random() * 2,
    p: random() * Math.PI * 2,
  }));
  const knobs = Array.from({ length: 6 }, () => ({
    x: 0.15 + random() * 0.75,
    y: 0.15 + random() * 0.7,
    r: 0.07 + random() * 0.12,
    a: (random() > 0.5 ? 1 : -1) * (0.3 + random() * 0.4),
  }));
  const relief = (u: number, v: number) => {
    let h = 0;
    for (const w of waves) h += w.a * Math.sin(Math.PI * 2 * (w.f * u + w.g * v) * 0.5 + w.p);
    for (const k of knobs) {
      const d2 = ((u - k.x) ** 2 + (v - k.y) ** 2) / (k.r * k.r);
      h += k.a * Math.exp(-d2);
    }
    return h;
  };

  const geometry = () => {
    const fw = box.w * (box.phone ? 0.42 : 0.44);
    const fh = Math.min(box.h * (box.phone ? 0.66 : 0.6), fw * 0.95);
    const hinge = box.x + box.w * 0.5;
    const top = box.y + box.h * (box.phone ? 0.22 : 0.26);
    const gap = box.w * 0.035;
    const thick = fh * 0.08;
    return { fw, fh, hinge, top, gap, thick };
  };

  /** Where a point of the left face (u from its outer edge to the hinge) and the right (mirrored) lands. */
  const at = (side: 0 | 1, u: number, v: number): [number, number] => {
    const { fw, fh, hinge, top, gap } = geometry();
    return side === 0
      ? [hinge - gap / 2 - fw + u * fw, top + v * fh]
      : [hinge + gap / 2 + (1 - u) * fw, top + v * fh];
  };

  const outlinePath = (g: CanvasRenderingContext2D, side: 0 | 1, dy = 0) => {
    g.beginPath();
    OUTLINE.forEach(([u, v], i) => {
      const [x, y] = at(side, u, v);
      if (i) g.lineTo(x, y + dy);
      else g.moveTo(x, y + dy);
    });
    g.closePath();
  };

  /** Contour lines of the relief, by marching squares. */
  const contours = () => {
    const N = 64;
    const grid: number[][] = [];
    for (let j = 0; j <= N; j++) {
      grid.push([]);
      for (let i = 0; i <= N; i++) grid[j].push(relief(i / N, j / N));
    }
    const out: Seg[] = [];
    const step = 0.09;
    for (let level = -1.2; level <= 1.2; level += step) {
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const c = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
          const pts: [number, number][] = [];
          const corner: [number, number][] = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ];
          for (let e = 0; e < 4; e++) {
            const a = c[e] - level;
            const b = c[(e + 1) % 4] - level;
            if (a * b < 0) {
              const k = a / (a - b);
              const p = corner[e];
              const q = corner[(e + 1) % 4];
              pts.push([(p[0] + (q[0] - p[0]) * k) / N, (p[1] + (q[1] - p[1]) * k) / N]);
            }
          }
          if (pts.length >= 2) out.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
          if (pts.length === 4) out.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
        }
      }
    }
    return out;
  };

  /** A face's relief, lit from the upper left; the right face is the left's negative. */
  const paintFace = (side: 0 | 1) => {
    const { fw, fh } = geometry();
    const W = Math.max(8, Math.round(fw * 0.6));
    const H = Math.max(8, Math.round(fh * 0.6));
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    if (!g) return null;
    const img = g.createImageData(W, H);
    // The height as drawn: the right face mirrored, and negative.
    const shown = (x: number, y: number) => (side === 0 ? relief(x, y) : -relief(1 - x, y));
    const e = 0.004;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const px = x / W;
        const py = y / H;
        const dx = (shown(px + e, py) - shown(px - e, py)) / (2 * e);
        const dy = (shown(px, py + e) - shown(px, py - e)) / (2 * e);
        // Lit from the upper left: slopes that rise toward it are dark, those that fall away are bright.
        const lit = Math.max(-1, Math.min(1, -(dx + dy) * 0.12));
        const col = lit > 0 ? mix(stone, WHITE, lit * 0.4) : mix(stone, text, -lit * 0.45);
        const k = (y * W + x) * 4;
        img.data[k] = col[0];
        img.data[k + 1] = col[1];
        img.data[k + 2] = col[2];
        img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  };

  const paintBackdrop = () => {
    const c = backdrop ?? document.createElement('canvas');
    backdrop = c;
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = options.ground;
    g.fillRect(0, 0, width, height);
    const { fw, fh, hinge, top, thick } = geometry();
    // A table under a lamp: a pool of light.
    const pool = g.createRadialGradient(hinge, top + fh * 0.5, 0, hinge, top + fh * 0.5, fw * 1.6);
    pool.addColorStop(0, css(mix(ground, WHITE, 0.4)));
    pool.addColorStop(1, css(ground));
    g.fillStyle = pool;
    g.fillRect(0, 0, width, height);
    for (const side of [0, 1] as const) {
      // The slab's thickness, under its face, and its shadow.
      g.save();
      g.translate(6, thick + 8);
      outlinePath(g, side);
      g.fillStyle = css(text, 0.14);
      g.filter = 'blur(8px)';
      g.fill();
      g.restore();
      g.filter = 'none';
      for (let k = thick; k > 0; k -= 1) {
        outlinePath(g, side, k);
        g.fillStyle = css(mix(stone, text, 0.35 + (0.15 * k) / thick));
        g.fill();
      }
      const face = faces[side];
      if (face) {
        g.save();
        outlinePath(g, side);
        g.clip();
        const [x0, y0] = at(side, side === 0 ? 0 : 1, 0);
        g.drawImage(face, x0, y0, fw, fh);
        g.restore();
      }
      outlinePath(g, side);
      g.lineJoin = 'round';
      g.lineWidth = 1.2;
      g.strokeStyle = css(text, 0.45);
      g.stroke();
    }
    // An arc over the hinge: these two faces met.
    const r = fw * 0.5;
    g.beginPath();
    g.arc(hinge, top - fh * 0.02 + r * 0.45, r, Math.PI * 1.22, Math.PI * 1.78);
    g.setLineDash([3, 5]);
    g.lineWidth = 1.4;
    g.strokeStyle = css(text, 0.35);
    g.stroke();
    g.setLineDash([]);
  };

  const autoAt = (s: number) => 0.5 - 0.5 * Math.cos((s / LOOP) * Math.PI * 2);

  const scene: Scene = {
    stillAt: 3.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      box = figureBox(width, height, screen);
      faces = [paintFace(0), paintFace(1)];
      if (!lines.length) lines = contours();
      paintBackdrop();
      reach = aim ?? autoAt(time);
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      reach = approach(reach, aim ?? autoAt(time), aim != null ? 3 : 2, dt);
    },
    pointer(x, y) {
      const within = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
      canvas.style.cursor = within ? 'ew-resize' : '';
      if (!within) {
        aim = null;
        return;
      }
      const { hinge, fw, gap } = geometry();
      aim = Math.max(0, Math.min(1, (Math.abs(x - hinge) - gap / 2) / fw));
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { fh, top } = geometry();
      const from = 1 - reach;
      for (const side of [0, 1] as const) {
        ctx.save();
        outlinePath(ctx, side);
        ctx.clip();
        // Behind the line, the relief as contours.
        ctx.beginPath();
        for (const [u1, v1, u2, v2] of lines) {
          if (u1 < from && u2 < from) continue;
          const a = at(side, u1, v1);
          const b = at(side, u2, v2);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = css(accent, 0.85);
        ctx.stroke();
        // The scanned part, a little brighter.
        const [lx] = at(side, from, 0);
        const [hx] = at(side, 1, 0);
        ctx.fillStyle = css(WHITE, 0.08);
        ctx.fillRect(Math.min(lx, hx), top, Math.abs(hx - lx), fh);
        ctx.restore();
        // The scanning line, glowing, over and a little beyond the face.
        const [x] = at(side, from, 0);
        const glow = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
        glow.addColorStop(0, css(WHITE, 0));
        glow.addColorStop(0.5, css(WHITE, 0.55));
        glow.addColorStop(1, css(WHITE, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(x - 10, top - fh * 0.04, 20, fh * 1.08);
        ctx.beginPath();
        ctx.moveTo(x, top - fh * 0.04);
        ctx.lineTo(x, top + fh * 1.04);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = css(accent);
        ctx.stroke();
      }
    },
  };

  return play(canvas, scene, options);
};
