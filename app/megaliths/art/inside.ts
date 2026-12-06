import { approach, css, figureBox, mix, rgb, WHITE, type Box } from './paint';
import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Inside the stone. One dressed block stands on the sand below the
 * pyramids, and a lens moves over it. Through the lens the stone shows
 * what it is made of, and the question splits the block down the middle.
 * On the left, stone as it formed on the sea bed: level layers, shells
 * lying flat in them, as a carved block would be. On the right, crushed
 * stone set in a binder: pieces lying every which way, their own layers
 * tilted, round air bubbles, as a cast block would be. What tells the two
 * apart is drawn in green.
 *
 * The pointer: over the block, the lens follows it.
 */

type Pt = [number, number];

/** How much the lens enlarges. */
const ZOOM = 2.6;

interface Shell {
  u: number;
  v: number;
  s: number;
  a: number;
}
interface Fragment extends Shell {
  pts: Pt[];
  tone: number;
  layers: number;
}
interface Dot {
  u: number;
  v: number;
  r: number;
  tone: number;
}

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const ink2 = rgb(options.ink2);
  const accent = rgb(options.accent);
  const sand = mix(ground, ink2, 0.28);
  const front = mix(mix(ground, ink2, 0.5), text, 0.05);
  const top = mix(ground, ink2, 0.28);
  const side = mix(front, text, 0.24);
  const binder = mix(mix(ground, ink2, 0.34), text, 0.16);
  const brass = mix(ink2, text, 0.4);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  let lens: Pt = [0, 0];
  let aim: Pt | null = null;

  /* What the stone is made of, laid out once, in units of the block. ------- */

  const random = mulberry(41);
  const BANDS = 14;
  const bandTones = Array.from({ length: BANDS }, () => random());
  const bandEdge = (k: number, u: number) =>
    k / BANDS + 0.006 * Math.sin(u * 7 + k * 1.7) + 0.003 * Math.sin(u * 19 + k);
  const shells: Shell[] = Array.from({ length: 130 }, () => {
    const band = Math.floor(random() * BANDS);
    return {
      u: random(),
      v: (band + 0.5) / BANDS + (random() - 0.5) * 0.02,
      s: 0.008 + random() * 0.01,
      a: (random() - 0.5) * 0.12,
    };
  });
  const grains: Dot[] = Array.from({ length: 700 }, () => ({
    u: random(),
    v: random(),
    r: 0.0012 + random() * 0.0026,
    tone: random(),
  }));
  const fragments: Fragment[] = Array.from({ length: 480 }, () => {
    const n = 5 + Math.floor(random() * 3);
    const pts: Pt[] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + (random() - 0.5) * 0.6;
      const r = 0.6 + random() * 0.4;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    return {
      u: random(),
      v: random(),
      s: 0.006 + random() * 0.014,
      a: random() * Math.PI * 2,
      pts,
      tone: random(),
      layers: random() * Math.PI,
    };
  });
  const bits: Shell[] = Array.from({ length: 110 }, () => ({
    u: random(),
    v: random(),
    s: 0.006 + random() * 0.008,
    a: random() * Math.PI * 2,
  }));
  const bubbles: Dot[] = Array.from({ length: 90 }, () => ({
    u: random(),
    v: random(),
    r: 0.003 + random() * 0.006,
    tone: random(),
  }));
  const specks: Dot[] = Array.from({ length: 800 }, () => ({
    u: random(),
    v: random(),
    r: 0.001 + random() * 0.002,
    tone: random(),
  }));

  /* Layout ------------------------------------------------------------------ */

  const geometry = () => {
    const bw = box.w * (box.phone ? 0.66 : 0.6);
    const bh = bw * 0.54;
    const dz: Pt = [bw * 0.14, -bw * 0.1];
    const y1 = box.y + box.h * (box.phone ? 0.9 : 0.8);
    const x0 = box.x + box.w * (box.phone ? 0.5 : 0.48) - (bw + dz[0]) / 2;
    return { x0, x1: x0 + bw, y0: y1 - bh, y1, bw, bh, dz, r: bh * 0.5 };
  };

  const X = (u: number) => {
    const { x0, bw } = geometry();
    return x0 + u * bw;
  };
  const Y = (v: number) => {
    const { y0, bh } = geometry();
    return y0 + v * bh;
  };

  /** Where the lens drifts when no one is pointing: across the seam and back. */
  const drift = (t: number): Pt => {
    const { x0, y0, bw, bh } = geometry();
    return [
      x0 + bw * (0.5 + 0.3 * Math.sin(t * 0.3)),
      y0 + bh * (0.5 + 0.16 * Math.sin(t * 0.53 + 1)),
    ];
  };

  /* Drawing ------------------------------------------------------------------ */

  const path = (pts: Pt[]) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
  };

  const edge = (alpha: number, w: number) => {
    ctx.lineJoin = 'round';
    ctx.lineWidth = w;
    ctx.strokeStyle = css(text, alpha);
    ctx.stroke();
  };

  /** The block as anyone would see it: dressed faces, lit from the upper left. `k` thins its lines under the lens. */
  const drawBlock = (k = 1) => {
    const { x0, x1, y0, y1, dz } = geometry();
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, css(mix(front, WHITE, 0.1)));
    grad.addColorStop(1, css(mix(front, text, 0.06)));
    ctx.fillStyle = grad;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = css(top);
    path([
      [x0, y0],
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x0 + dz[0], y0 + dz[1]],
    ]);
    ctx.fill();
    edge(0.55, 1.4 / k);
    ctx.fillStyle = css(side);
    path([
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x1 + dz[0], y1 + dz[1]],
      [x1, y1],
    ]);
    ctx.fill();
    edge(0.55, 1.4 / k);
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  };

  /** Whether a thing at (u, v), `size` across, shows in the lens: only those are drawn. */
  const near = (u: number, v: number, size: number) => {
    const { bw, r } = geometry();
    return Math.hypot(X(u) - lens[0], Y(v) - lens[1]) < r / ZOOM + size * bw * 1.5;
  };

  /** A lens-shaped shell lying in the stone, with its chambers. */
  const drawShell = (s: Shell, whole: boolean, k: number) => {
    if (!near(s.u, s.v, s.s)) return;
    const { bw } = geometry();
    const r = s.s * bw;
    ctx.save();
    ctx.translate(X(s.u), Y(s.v));
    ctx.rotate(s.a);
    ctx.beginPath();
    if (whole) ctx.ellipse(0, 0, r, r * 0.34, 0, 0, Math.PI * 2);
    else ctx.ellipse(0, 0, r, r * 0.34, 0, Math.PI * 0.1, Math.PI * 0.95);
    ctx.fillStyle = css(mix(front, WHITE, 0.4));
    if (whole) ctx.fill();
    ctx.lineWidth = 1 / k;
    ctx.strokeStyle = css(text, 0.55);
    ctx.stroke();
    if (whole) {
      for (const f of [0.66, 0.36]) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * f, r * 0.34 * f, 0, 0, Math.PI * 2);
        ctx.strokeStyle = css(text, 0.3);
        ctx.stroke();
      }
      // Its long axis, level with the layers it lies in.
      ctx.beginPath();
      ctx.moveTo(-r * 1.25, 0);
      ctx.lineTo(r * 1.25, 0);
      ctx.lineWidth = 1.6 / k;
      ctx.strokeStyle = css(accent, 0.85);
      ctx.stroke();
    }
    ctx.restore();
  };

  /** Stone as it formed: level layers, shells flat in them, fine grains. */
  const drawBedded = (k: number) => {
    const steps = 16;
    for (let b = 0; b < BANDS; b++) {
      const pts: Pt[] = [];
      for (let i = 0; i <= steps; i++) pts.push([X(i / steps), Y(bandEdge(b, i / steps))]);
      for (let i = steps; i >= 0; i--) pts.push([X(i / steps), Y(bandEdge(b + 1, i / steps))]);
      path(pts);
      const t = bandTones[b];
      ctx.fillStyle = css(
        t > 0.5 ? mix(front, WHITE, (t - 0.5) * 0.45) : mix(front, text, 0.04 + t * 0.26)
      );
      ctx.fill();
    }
    ctx.lineWidth = 0.9 / k;
    for (let b = 1; b < BANDS; b++) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        if (i) ctx.lineTo(X(u), Y(bandEdge(b, u)));
        else ctx.moveTo(X(u), Y(bandEdge(b, u)));
      }
      ctx.strokeStyle = css(text, b % 4 === 0 ? 0.3 : 0.12);
      ctx.stroke();
    }
    const { bw } = geometry();
    for (const g of grains) {
      if (!near(g.u, g.v, g.r)) continue;
      ctx.fillStyle = css(g.tone > 0.5 ? WHITE : text, g.tone > 0.5 ? 0.5 : 0.3);
      ctx.beginPath();
      ctx.arc(X(g.u), Y(g.v), g.r * bw, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of shells) drawShell(s, true, k);
  };

  /** Stone as it might be cast: crushed pieces in a binder, every which way, with bubbles. */
  const drawCast = (k: number) => {
    const { x0, y0, bw, bh } = geometry();
    ctx.fillStyle = css(binder);
    ctx.fillRect(x0, y0, bw, bh);
    for (const g of specks) {
      if (!near(g.u, g.v, g.r)) continue;
      ctx.fillStyle = css(g.tone > 0.5 ? WHITE : text, 0.3);
      ctx.fillRect(X(g.u), Y(g.v), g.r * bw, g.r * bw);
    }
    for (const f of fragments) {
      if (!near(f.u, f.v, f.s)) continue;
      const r = f.s * bw;
      ctx.save();
      ctx.translate(X(f.u), Y(f.v));
      ctx.rotate(f.a);
      path(f.pts.map(([px, py]) => [px * r, py * r]));
      const t = bandTones[Math.floor(f.tone * BANDS)];
      ctx.fillStyle = css(
        t > 0.5 ? mix(front, WHITE, 0.12 + (t - 0.5) * 0.5) : mix(front, text, 0.06 + t * 0.24)
      );
      ctx.fill();
      ctx.save();
      ctx.clip();
      // The piece's own layers, tilted however it happened to land.
      ctx.rotate(f.layers);
      ctx.lineWidth = 1 / k;
      ctx.strokeStyle = css(accent, 0.75);
      for (let j = -1; j <= 1; j++) {
        ctx.beginPath();
        ctx.moveTo(-r, j * r * 0.34);
        ctx.lineTo(r, j * r * 0.34);
        ctx.stroke();
      }
      ctx.restore();
      path(f.pts.map(([px, py]) => [px * r, py * r]));
      ctx.lineWidth = 1.1 / k;
      ctx.strokeStyle = css(text, 0.5);
      ctx.stroke();
      ctx.restore();
    }
    for (const s of bits) drawShell(s, false, k);
    for (const b of bubbles) {
      if (!near(b.u, b.v, b.r)) continue;
      const r = b.r * bw;
      const x = X(b.u);
      const y = Y(b.v);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = css(mix(binder, text, 0.5));
      ctx.fill();
      ctx.lineWidth = 1.4 / k;
      ctx.strokeStyle = css(accent, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, r * 0.7, Math.PI * 0.15, Math.PI * 0.7);
      ctx.lineWidth = 1.2 / k;
      ctx.strokeStyle = css(WHITE, 0.55);
      ctx.stroke();
    }
  };

  const drawLens = () => {
    const { x0, x1, y0, y1, r } = geometry();
    const [lx, ly] = lens;
    const seam = (x0 + x1) / 2;

    // Its shadow on the stone.
    const shadow = ctx.createRadialGradient(
      lx + r * 0.2,
      ly + r * 0.26,
      r * 0.7,
      lx + r * 0.2,
      ly + r * 0.26,
      r * 1.2
    );
    shadow.addColorStop(0, css(text, 0.22));
    shadow.addColorStop(1, css(text, 0));
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(lx + r * 0.2, ly + r * 0.26, r * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // What it shows, enlarged about its centre.
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(lx, ly);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-lx, -ly);
    if (backdrop) ctx.drawImage(backdrop, 0, 0, width, height);
    drawBlock(ZOOM);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, seam - x0, y1 - y0);
    ctx.clip();
    drawBedded(ZOOM);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(seam, y0, x1 - seam, y1 - y0);
    ctx.clip();
    drawCast(ZOOM);
    ctx.restore();
    // The line between the two answers.
    ctx.beginPath();
    ctx.moveTo(seam, y0);
    ctx.lineTo(seam, y1);
    ctx.setLineDash([5 / ZOOM, 4 / ZOOM]);
    ctx.lineWidth = 1.6 / ZOOM;
    ctx.strokeStyle = css(WHITE, 0.9);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // The glass, its rim and its handle.
    ctx.beginPath();
    ctx.arc(lx, ly, r * 0.86, Math.PI * 1.08, Math.PI * 1.38);
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 0.06;
    ctx.strokeStyle = css(WHITE, 0.55);
    ctx.stroke();
    const hx = Math.SQRT1_2;
    ctx.beginPath();
    ctx.moveTo(lx + r * 1.05 * hx, ly + r * 1.05 * hx);
    ctx.lineTo(lx + r * 1.9 * hx, ly + r * 1.9 * hx);
    ctx.lineWidth = r * 0.26;
    ctx.strokeStyle = css(text, 0.6);
    ctx.stroke();
    ctx.lineWidth = r * 0.2;
    ctx.strokeStyle = css(mix(ink2, text, 0.2));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.lineWidth = r * 0.14;
    ctx.strokeStyle = css(text, 0.6);
    ctx.stroke();
    ctx.lineWidth = r * 0.1;
    ctx.strokeStyle = css(brass);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly, r * 1.0, Math.PI * 1.05, Math.PI * 1.45);
    ctx.lineWidth = r * 0.03;
    ctx.strokeStyle = css(WHITE, 0.45);
    ctx.stroke();
    ctx.lineCap = 'butt';
  };

  /* The setting ---------------------------------------------------------------- */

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
    const { x0, x1, y1, bh, bw } = geometry();
    const horizon = y1 - bh * (box.phone ? 1.25 : 1.5);
    const sky = g.createLinearGradient(0, box.y, 0, horizon);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.35)));
    g.fillStyle = sky;
    g.fillRect(0, 0, width, horizon);
    const pyramid = (cx: number, w: number, fade: number) => {
      const h = w * 0.62;
      g.fillStyle = css(mix(mix(ground, ink2, 0.3), WHITE, fade));
      g.beginPath();
      g.moveTo(cx - w / 2, horizon);
      g.lineTo(cx, horizon - h);
      g.lineTo(cx + w * 0.08, horizon);
      g.closePath();
      g.fill();
      g.fillStyle = css(mix(mix(ground, text, 0.16), WHITE, fade));
      g.beginPath();
      g.moveTo(cx + w * 0.08, horizon);
      g.lineTo(cx, horizon - h);
      g.lineTo(cx + w / 2, horizon);
      g.closePath();
      g.fill();
    };
    pyramid(box.x + box.w * 0.88, box.w * 0.22, 0.45);
    pyramid(box.x + box.w * 0.62, box.w * 0.36, 0.3);
    const sandGrad = g.createLinearGradient(0, horizon, 0, box.y + box.h);
    sandGrad.addColorStop(0, css(mix(sand, WHITE, 0.15)));
    sandGrad.addColorStop(0.5, css(sand));
    sandGrad.addColorStop(1, css(ground));
    g.fillStyle = sandGrad;
    g.fillRect(0, horizon, width, box.y + box.h - horizon + 2);
    g.fillStyle = css(ground);
    g.fillRect(0, box.y + box.h, width, height);
    const shadow = g.createRadialGradient(x1, y1, 2, x1, y1, bw * 0.6);
    shadow.addColorStop(0, css(text, 0.2));
    shadow.addColorStop(1, css(text, 0));
    g.fillStyle = shadow;
    g.beginPath();
    g.ellipse((x0 + x1) / 2 + bw * 0.2, y1 + 2, bw * 0.62, bw * 0.06, 0, 0, Math.PI * 2);
    g.fill();
  };

  const labels = () => {
    const { x0, bw, y1 } = geometry();
    options.onLabels?.([
      { id: 'carved', x: x0 + bw * 0.25, y: y1 + (box.phone ? 8 : 16) },
      { id: 'cast', x: x0 + bw * 0.75, y: y1 + (box.phone ? 8 : 16) },
    ]);
  };

  /* Play ---------------------------------------------------------------------- */

  const scene: Scene = {
    stillAt: 0.3,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      box = figureBox(width, height, visible);
      lens = drift(time);
      paintBackdrop();
      labels();
    },
    step(dt) {
      time += dt;
      const target = aim ?? drift(time);
      lens = [approach(lens[0], target[0], 2.4, dt), approach(lens[1], target[1], 2.4, dt)];
    },
    pointer(x, y) {
      const { x0, x1, y0, y1, r } = geometry();
      if (x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r) {
        aim = [
          Math.min(x1 - r * 0.2, Math.max(x0 + r * 0.2, x)),
          Math.min(y1 - r * 0.2, Math.max(y0 + r * 0.2, y)),
        ];
      } else aim = null;
    },
    pointerOut() {
      aim = null;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBlock();
      // A faint seam on the block itself: the question, not the stone.
      const { x0, x1, y0, y1 } = geometry();
      ctx.beginPath();
      ctx.moveTo((x0 + x1) / 2, y0 + 4);
      ctx.lineTo((x0 + x1) / 2, y1 - 4);
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(text, 0.2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawLens();
    },
  };

  return play(canvas, scene, options);
};
