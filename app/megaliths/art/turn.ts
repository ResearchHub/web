import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Turn to fit. A street wall in Cusco of fitted andesite, under a
 * whitewashed upper storey, with one stone of many angles, the kind every
 * visitor counts the sides of. It is out of its socket and held just in
 * front, turned: its corners stand over the neighbours and its edges cross
 * the socket's. It turns, the edges line up one by one, green, and at one
 * angle only it slides home, every side against a different neighbour.
 *
 * The pointer: across the figure it turns the stone; near the right
 * angle, it is drawn home.
 */

type Pt = [number, number];

/* Geometry ------------------------------------------------------------------ */

function clipHalf(poly: Pt[], a: Pt, n: Pt): Pt[] {
  const out: Pt[] = [];
  const side = (p: Pt) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const sp = side(p);
    const sq = side(q);
    if (sp <= 0) out.push(p);
    if (sp * sq < 0) {
      const k = sp / (sp - sq);
      out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    }
  }
  return out;
}

/** Cells round `sites`; a site's weight pushes its border out (a power diagram). */
function cells(sites: Pt[], weights: number[], rect: Pt[]): Pt[][] {
  return sites.map((s, i) => {
    let cell = rect;
    sites.forEach((o, j) => {
      if (i === j || cell.length === 0) return;
      const dx = o[0] - s[0];
      const dy = o[1] - s[1];
      const d2 = dx * dx + dy * dy || 1;
      const k = 0.5 + (weights[i] - weights[j]) / (2 * d2);
      cell = clipHalf(cell, [s[0] + dx * k, s[1] + dy * k], [dx, dy]);
    });
    return cell;
  });
}

function area(poly: Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function centroid(poly: Pt[]): Pt {
  let x = 0;
  let y = 0;
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const c = p[0] * q[1] - q[0] * p[1];
    x += (p[0] + q[0]) * c;
    y += (p[1] + q[1]) * c;
    a += c;
  }
  if (Math.abs(a) < 1e-6) return poly[0] ?? [0, 0];
  return [x / (3 * a), y / (3 * a)];
}

function tidy(poly: Pt[], min: number): Pt[] {
  const out: Pt[] = [];
  for (const p of poly) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= min) out.push(p);
  }
  while (out.length > 3) {
    const a = out[0];
    const b = out[out.length - 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) >= min) break;
    out.pop();
  }
  return out;
}

function inset(poly: Pt[], d: number): Pt[] {
  const ccw = area(poly) > 0;
  const lines = poly.map((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let nx = -(q[1] - p[1]) / len;
    let ny = (q[0] - p[0]) / len;
    if (!ccw) {
      nx = -nx;
      ny = -ny;
    }
    return { p: [p[0] + nx * d, p[1] + ny * d] as Pt, d: [q[0] - p[0], q[1] - p[1]] as Pt };
  });
  return lines.map((l, i) => {
    const m = lines[(i + lines.length - 1) % lines.length];
    const den = m.d[0] * l.d[1] - m.d[1] * l.d[0];
    if (Math.abs(den) < 1e-6) return l.p;
    const k = ((l.p[0] - m.p[0]) * l.d[1] - (l.p[1] - m.p[1]) * l.d[0]) / den;
    return [m.p[0] + m.d[0] * k, m.p[1] + m.d[1] * k] as Pt;
  });
}

function roundPath(g: CanvasRenderingContext2D | Path2D, poly: Pt[], radius: number) {
  const n = poly.length;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(poly[n - 1], poly[0]);
  g.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % n];
    const o = poly[(i + n - 1) % n];
    const r = Math.min(
      radius,
      0.42 * Math.hypot(p[0] - o[0], p[1] - o[1]),
      0.42 * Math.hypot(q[0] - p[0], q[1] - p[1])
    );
    g.arcTo(p[0], p[1], q[0], q[1], r);
  }
  g.closePath();
}

function polyPath(g: CanvasRenderingContext2D, poly: Pt[], dx = 0, dy = 0) {
  g.beginPath();
  poly.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)));
  g.closePath();
}

interface Block {
  poly: Pt[];
  cell: Pt[];
  centre: Pt;
  seed: number;
}

const LOOP = 12;
/** Within this many radians of true, the stone goes home. */
const SNAP = 0.06;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const stone = mix(mix(text, ground, 0.5), accent, 0.07);
  const deep = mix(text, stone, 0.25);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let wall = { x: 0, y: 0, w: 1, h: 1 };
  let blocks: Block[] = [];
  let key: Block | null = null;
  let face: HTMLCanvasElement | null = null;
  let faceAt: Pt = [0, 0];
  let backdrop: HTMLCanvasElement | null = null;
  let unit = 1;
  /** The stone's turn off true (radians), and how far out of its socket (0 home, 1 out). */
  let turn = 0.6;
  let out = 1;
  let aim: number | null = null;
  let seated = 0;
  let locked = false;

  const layout = () => {
    box = figureBox(width, height, screen);
    if (box.phone) {
      wall = { x: -0.04 * width, y: box.y + box.h * 0.26, w: width * 1.08, h: box.h * 0.8 };
    } else {
      wall = { x: 0.36 * width, y: box.y + box.h * 0.22, w: width * 0.68, h: box.h * 0.7 };
    }
    const rows = box.phone ? 4 : 5;
    const rowH = wall.h / rows;
    unit = rowH;
    const random = mulberry(box.phone ? 41 : 29);
    const rect: Pt[] = [
      [wall.x, wall.y],
      [wall.x + wall.w, wall.y],
      [wall.x + wall.w, wall.y + wall.h],
      [wall.x, wall.y + wall.h],
    ];
    const g: Pt = [box.x + box.w * (box.phone ? 0.5 : 0.48), wall.y + wall.h * 0.55];
    const r = wall.h * 0.22;
    // A ring of stones round the key stone gives it its many sides.
    let sites: Pt[] = [];
    const ring = 12;
    for (let i = 0; i < ring; i++) {
      const t = (i / ring) * Math.PI * 2 + (random() - 0.5) * 0.3;
      const d = r * (1.55 + random() * 0.25);
      sites.push([g[0] + Math.cos(t) * d * 1.1, g[1] + Math.sin(t) * d]);
    }
    for (let row = 0; row < rows; row++) {
      let x = wall.x - rowH * random() * 0.6;
      while (x < wall.x + wall.w + rowH * 0.5) {
        const len = rowH * (0.7 + random() * 0.9);
        const s: Pt = [x + len / 2, wall.y + (row + 0.5 + (random() - 0.5) * 0.6) * rowH];
        if (Math.hypot((s[0] - g[0]) / 1.1, s[1] - g[1]) > r * 2.35) sites.push(s);
        x += len;
      }
    }
    sites.push(g);
    const weights = sites.map((_, i) => (i === sites.length - 1 ? r * r * 1.1 : 0));
    const raw = cells(sites, weights, rect);
    const gap = Math.max(1.4, unit * 0.014);
    blocks = raw
      .map((c, i) => {
        const cell = tidy(c, unit * 0.07);
        const poly = inset(cell, gap);
        return { poly, cell, centre: centroid(poly), seed: i * 13 + 7 };
      })
      .filter((b) => b.poly.length >= 3 && Math.abs(area(b.poly)) > unit * unit * 0.04);
    key = blocks.find((b) => Math.hypot(b.centre[0] - g[0], b.centre[1] - g[1]) < r * 0.6) ?? null;
    face = null;
    paintBackdrop();
  };

  const paintFace = (g: CanvasRenderingContext2D, b: Block) => {
    const xs = b.poly.map((p) => p[0]);
    const ys = b.poly.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const size = Math.min(w, h, unit * 1.1);
    const path = new Path2D();
    roundPath(path, b.poly, size * 0.1);
    const r = mulberry(b.seed)();
    const base: Rgb = mix(stone, r > 0.5 ? WHITE : text, Math.abs(r - 0.5) * 0.24);
    g.fillStyle = css(base);
    g.fill(path);
    g.save();
    g.clip(path);
    const [cx, cy] = b.centre;
    const glow = g.createRadialGradient(
      cx - w * 0.16,
      cy - h * 0.2,
      size * 0.05,
      cx,
      cy,
      Math.max(w, h) * 0.62
    );
    glow.addColorStop(0, css(mix(base, WHITE, 0.16)));
    glow.addColorStop(0.6, css(base, 0));
    glow.addColorStop(1, css(text, 0.18));
    g.fillStyle = glow;
    g.fill(path);
    for (let k = 0; k < 4; k++) {
      g.lineWidth = (4 - k) * size * 0.02;
      g.strokeStyle = css(text, 0.07);
      g.save();
      g.translate(size * 0.02, size * 0.026);
      g.stroke(path);
      g.restore();
      g.strokeStyle = css(WHITE, 0.07);
      g.save();
      g.translate(-size * 0.018, -size * 0.022);
      g.stroke(path);
      g.restore();
    }
    const random = mulberry(b.seed + 1);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    const dots = Math.round((w * h) / 80);
    for (let k = 0; k < dots; k++) {
      g.fillStyle = css(random() > 0.5 ? WHITE : text, 0.05 + random() * 0.05);
      g.fillRect(x0 + random() * w, y0 + random() * h, 1, 1);
    }
    g.restore();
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

    // The whitewashed upper storey, its eave, and a strip of sky.
    const skyFoot = wall.y - unit * 1.5;
    const sky = g.createLinearGradient(0, box.phone ? 0 : box.y - box.h * 0.1, 0, skyFoot);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.4)));
    g.fillStyle = sky;
    g.fillRect(0, 0, width, skyFoot);
    g.fillStyle = css(mix(mix(ink2, text, 0.3), ground, 0.35));
    g.fillRect(wall.x, skyFoot, wall.w, unit * 0.14);
    const plaster = g.createLinearGradient(0, skyFoot, 0, wall.y);
    plaster.addColorStop(0, css(mix(ground, text, 0.1)));
    plaster.addColorStop(0.25, css(mix(ground, WHITE, 0.5)));
    plaster.addColorStop(1, css(mix(ground, WHITE, 0.35)));
    g.fillStyle = plaster;
    g.fillRect(wall.x, skyFoot + unit * 0.14, wall.w, wall.y - skyFoot - unit * 0.14);
    g.fillStyle = css(text, 0.08);
    g.fillRect(wall.x, wall.y - unit * 0.12, wall.w, unit * 0.12);

    // The street.
    const foot = wall.y + wall.h;
    const street = g.createLinearGradient(0, foot, 0, foot + box.h * 0.2);
    street.addColorStop(0, css(mix(mix(ink2, ground, 0.5), text, 0.14)));
    street.addColorStop(1, css(ground));
    g.fillStyle = street;
    g.fillRect(wall.x, foot, wall.w, box.h * 0.2);

    g.fillStyle = css(deep);
    g.strokeStyle = css(deep);
    g.lineWidth = 3;
    for (const b of blocks) {
      polyPath(g, b.cell);
      g.fill();
      g.stroke();
    }
    for (const b of blocks) if (b !== key) paintFace(g, b);

    if (key) {
      g.save();
      polyPath(g, key.cell);
      g.clip();
      const [cx, cy] = key.centre;
      const hollow = g.createLinearGradient(cx - unit, cy - unit, cx + unit, cy + unit);
      hollow.addColorStop(0, css(mix(deep, text, 0.4)));
      hollow.addColorStop(1, css(mix(stone, text, 0.4)));
      g.fillStyle = hollow;
      g.fill();
      g.lineWidth = unit * 0.14;
      g.strokeStyle = css(text, 0.25);
      g.translate(unit * 0.04, unit * 0.04);
      polyPath(g, key.cell);
      g.stroke();
      g.restore();
    }

    if (!box.phone) {
      const fadeTo = wall.x + width * 0.16;
      const fade = g.createLinearGradient(wall.x, 0, fadeTo, 0);
      fade.addColorStop(0, 'rgb(0 0 0 / 1)');
      fade.addColorStop(1, 'rgb(0 0 0 / 0)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = fade;
      g.fillRect(0, 0, fadeTo, height);
      g.globalCompositeOperation = 'source-over';
    }

    if (key) {
      const xs = key.poly.map((p) => p[0]);
      const ys = key.poly.map((p) => p[1]);
      const pad = 4;
      const x0 = Math.min(...xs) - pad;
      const y0 = Math.min(...ys) - pad;
      const fw = Math.max(...xs) - x0 + pad;
      const fh = Math.max(...ys) - y0 + pad;
      const f = document.createElement('canvas');
      f.width = Math.ceil(fw * dpr);
      f.height = Math.ceil(fh * dpr);
      const fg = f.getContext('2d');
      if (fg) {
        fg.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
        paintFace(fg, key);
        face = f;
        faceAt = [x0, y0];
      }
    }
  };

  /** The stone's turn, on its own: swung off, then turning, overshooting less each time, onto true. */
  const autoAt = (s: number) => {
    const u = s % LOOP;
    if (u < 1.2) return 0.7 * ramp(u, 0, 1.2);
    if (u < 9.4) return 0.7 * Math.cos((u - 1.2) * 1.9) * Math.exp(-(u - 1.2) * 0.6);
    return 0.7 * ramp(u, 9.4, 12);
  };

  const scene: Scene = {
    stillAt: 2.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      layout();
      turn = aim ?? autoAt(time);
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      let target = aim ?? autoAt(time);
      const u = time % LOOP;
      // Near true, it is drawn square and home, and stays until turned well off.
      if (aim != null) {
        locked = locked ? Math.abs(target) < 0.2 : Math.abs(target) < SNAP * 1.5;
      } else {
        locked = u > 7 && u < 9.4;
      }
      const home = locked;
      // Near true, it is drawn square and home.
      if (home) target = 0;
      turn = approach(turn, target, aim != null ? 3 : 2.4, dt);
      out = approach(out, home ? 0 : 1, home ? 2.2 : 5, dt);
      seated = out < 0.02 ? seated + dt : 0;
    },
    pointer(x, y) {
      const within =
        x > Math.max(wall.x, box.x) && x < box.x + box.w && y > box.y && y < box.y + box.h;
      canvas.style.cursor = within ? 'ew-resize' : '';
      if (!within || !key) {
        aim = null;
        return;
      }
      aim = ((x - key.centre[0]) / (box.w * 0.4)) * 0.9;
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!key || !face) return;
      const [cx, cy] = key.centre;
      const align = 1 - Math.min(1, Math.abs(turn) / 0.5);

      // The socket's edges, green, brighter the truer the stone.
      if (seated === 0) {
        polyPath(ctx, key.cell);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = css(accent, 0.4 + 0.55 * align * align);
        ctx.stroke();
      }

      const grow = 1 + out * 0.06;
      const depth: Pt = [unit * 0.12 * out, unit * 0.16 * out];
      const placeStone = () => {
        ctx.translate(cx, cy);
        ctx.rotate(turn);
        ctx.scale(grow, grow);
        ctx.translate(-cx, -cy);
      };
      if (out > 0.01) {
        ctx.save();
        ctx.translate(depth[0] * 1.6, depth[1] * 1.8);
        placeStone();
        polyPath(ctx, key.poly);
        ctx.fillStyle = css(text, 0.22 * out);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      placeStone();
      if (out > 0.01) {
        const steps = 8;
        for (let s = steps; s >= 1; s--) {
          const k = s / steps;
          polyPath(ctx, key.poly, depth[0] * k, depth[1] * k);
          ctx.fillStyle = css(mix(stone, text, 0.3 + 0.15 * k));
          ctx.fill();
        }
      }
      ctx.drawImage(face, faceAt[0], faceAt[1], face.width / dpr, face.height / dpr);
      // Its own edges, green with the socket's as they come true.
      if (seated === 0) {
        polyPath(ctx, key.poly);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = css(accent, 0.25 + 0.6 * align * align);
        ctx.stroke();
      }
      ctx.restore();

      // Home: every side against its neighbour, traced once.
      if (seated > 0) {
        const settle = 1 - 0.5 * ramp(seated, 1.8, 3);
        const k = ramp(seated, 0, 1.2);
        const cell = key.cell;
        const sides = Math.ceil(k * cell.length);
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
          const p = cell[i];
          const q = cell[(i + 1) % cell.length];
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
        }
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = css(accent, 0.95 * settle);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
    },
  };

  return play(canvas, scene, options);
};
