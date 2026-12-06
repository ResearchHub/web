import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The great stone. A terrace wall of the kind at Sacsayhuamán, above Cusco,
 * built of huge many-sided blocks with the mountains behind, and someone at
 * its foot for the scale. One stone, the largest, is out of the wall and
 * stands forward of it; its socket is an empty many-sided hole whose every
 * edge belongs to a neighbour. The stone comes back, and as it nears, the
 * socket's edges light green one by one; home, the joint round it closes to
 * a hairline. Twelve sides, each fitted to a different stone.
 *
 * The pointer: over the wall, the stone follows it; brought near its
 * socket, it is drawn in and sits home.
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

/** One play on its own: out and drifting, back, home, out again. */
const LOOP = 12;

/* The figure ---------------------------------------------------------------- */

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  // A pale grey limestone, warmer than the andesite of the town below.
  const stone = mix(mix(text, ground, 0.62), ink2, 0.08);
  const deep = mix(text, stone, 0.3);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let wall = { x: 0, y: 0, w: 1, h: 1 };
  let blocks: Block[] = [];
  let great: Block | null = null;
  let face: HTMLCanvasElement | null = null;
  let faceAt: Pt = [0, 0];
  let backdrop: HTMLCanvasElement | null = null;
  let unit = 1;
  /** The great stone's offset from home, and how far forward of the wall (0 home, 1 clear). */
  let off: Pt = [0, 0];
  let out = 1;
  let aim: Pt | null = null;
  let seated = 0;

  const layout = () => {
    box = figureBox(width, height, screen);
    if (box.phone) {
      wall = { x: -0.04 * width, y: box.y + box.h * 0.3, w: width * 1.08, h: box.h * 0.74 };
    } else {
      wall = { x: 0.36 * width, y: box.y + box.h * 0.3, w: width * 0.68, h: box.h * 0.6 };
    }
    const rows = box.phone ? 3 : 4;
    const rowH = wall.h / rows;
    unit = rowH;
    const random = mulberry(box.phone ? 17 : 23);
    const rect: Pt[] = [
      [wall.x, wall.y],
      [wall.x + wall.w, wall.y],
      [wall.x + wall.w, wall.y + wall.h],
      [wall.x, wall.y + wall.h],
    ];
    // The great stone sits low in the wall; the stones round it are smaller.
    const g: Pt = [box.x + box.w * (box.phone ? 0.42 : 0.4), wall.y + wall.h * 0.62];
    const r = wall.h * 0.3;
    let sites: Pt[] = [];
    for (let row = 0; row < rows; row++) {
      let x = wall.x - rowH * random() * 0.6;
      while (x < wall.x + wall.w + rowH * 0.5) {
        const len = rowH * (0.6 + random() * 1.1);
        const s: Pt = [x + len / 2, wall.y + (row + 0.5 + (random() - 0.5) * 0.7) * rowH];
        if (Math.hypot((s[0] - g[0]) * 0.8, s[1] - g[1]) > r * 1.15) sites.push(s);
        x += len;
      }
    }
    sites.push(g);
    const weights = sites.map((_, i) => (i === sites.length - 1 ? r * r * 0.9 : 0));
    // Relax the small stones once, so none is a sliver.
    sites = cells(sites, weights, rect).map((cell, i) =>
      i === sites.length - 1 ? g : centroid(cell)
    );
    const raw = cells(sites, weights, rect);
    const gap = Math.max(1.6, unit * 0.016);
    blocks = raw
      .map((c, i) => {
        const cell = tidy(c, unit * 0.08);
        const poly = inset(cell, gap);
        return { poly, cell, centre: centroid(poly), seed: i * 11 + 5 };
      })
      .filter((b) => b.poly.length >= 3 && Math.abs(area(b.poly)) > unit * unit * 0.05);
    great =
      blocks.find((b) => Math.hypot(b.centre[0] - g[0], b.centre[1] - g[1]) < r * 0.5) ?? null;
    face = null;
    paintBackdrop();
  };

  /** A stone's face, pillowed and lit from the upper left, drawn on `g` (or its own canvas). */
  const paintFace = (g: CanvasRenderingContext2D, b: Block) => {
    const xs = b.poly.map((p) => p[0]);
    const ys = b.poly.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const size = Math.min(w, h, unit * 1.1);
    const path = new Path2D();
    roundPath(path, b.poly, size * 0.12);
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
    glow.addColorStop(0, css(mix(base, WHITE, 0.18)));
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
      g.strokeStyle = css(WHITE, 0.08);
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

  /** A person standing, for the scale. */
  const person = (g: CanvasRenderingContext2D, x: number, y: number, h: number) => {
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
    g.fillStyle = css(text, 0.14);
    g.beginPath();
    g.ellipse(x + h * 0.16, y, h * 0.2, h * 0.04, 0, 0, Math.PI * 2);
    g.fill();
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

    const skyTop = box.phone ? 0 : box.y - box.h * 0.1;
    const skyFoot = wall.y + wall.h * 0.3;
    const sky = g.createLinearGradient(0, skyTop, 0, skyFoot);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.4)));
    g.fillStyle = sky;
    g.fillRect(0, skyTop, width, skyFoot - skyTop);
    const ridge = (base: number, amp: number, seed: number, colour: Rgb) => {
      const random = mulberry(seed);
      const peaks = Array.from({ length: 7 }, () => random());
      g.beginPath();
      g.moveTo(wall.x, skyFoot);
      const steps = 60;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const f = u * (peaks.length - 1);
        const i = Math.floor(f);
        const a = peaks[i];
        const b = peaks[Math.min(peaks.length - 1, i + 1)];
        const e = f - i;
        g.lineTo(wall.x + u * wall.w, base - (a + (b - a) * (e * e * (3 - 2 * e))) * amp);
      }
      g.lineTo(wall.x + wall.w, skyFoot);
      g.closePath();
      g.fillStyle = css(colour);
      g.fill();
    };
    const range = box.phone ? box.h * 0.3 : box.h * 0.22;
    ridge(wall.y + wall.h * 0.04, range, 3, mix(mix(ground, text, 0.09), accent, 0.05));
    ridge(
      wall.y + wall.h * 0.06 + range * 0.3,
      range * 0.6,
      8,
      mix(mix(ground, text, 0.16), accent, 0.06)
    );
    // The grass on the terrace above, a band over the wall's top.
    g.fillStyle = css(mix(mix(ground, accent, 0.12), text, 0.08));
    g.fillRect(wall.x, wall.y - unit * 0.12, wall.w, unit * 0.16);

    // The ground at the wall's foot.
    const foot = wall.y + wall.h;
    const field = g.createLinearGradient(0, foot, 0, foot + box.h * 0.22);
    field.addColorStop(0, css(mix(mix(ground, accent, 0.1), text, 0.12)));
    field.addColorStop(1, css(ground));
    g.fillStyle = field;
    g.fillRect(wall.x, foot, wall.w, box.h * 0.22);

    // The joints, then the stones, all but the great one.
    g.fillStyle = css(deep);
    g.strokeStyle = css(deep);
    g.lineWidth = 3;
    for (const b of blocks) {
      polyPath(g, b.cell);
      g.fill();
      g.stroke();
    }
    for (const b of blocks) if (b !== great) paintFace(g, b);

    // Its socket: a hollow in the wall, shadowed on its upper left.
    if (great) {
      g.save();
      polyPath(g, great.cell);
      g.clip();
      const [cx, cy] = great.centre;
      const hollow = g.createLinearGradient(cx - unit, cy - unit, cx + unit, cy + unit);
      hollow.addColorStop(0, css(mix(deep, text, 0.4)));
      hollow.addColorStop(1, css(mix(stone, text, 0.42)));
      g.fillStyle = hollow;
      g.fill();
      g.lineWidth = unit * 0.16;
      g.strokeStyle = css(text, 0.25);
      g.translate(unit * 0.05, unit * 0.05);
      polyPath(g, great.cell);
      g.stroke();
      g.restore();
    }

    // Someone at the foot of the wall.
    const gx = great ? Math.max(...great.poly.map((p) => p[0])) : box.x + box.w * 0.7;
    person(g, gx + unit * (box.phone ? 0.45 : 0.6), foot + unit * 0.06, unit * 0.62);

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

    // The great stone's own face, once.
    if (great) {
      const xs = great.poly.map((p) => p[0]);
      const ys = great.poly.map((p) => p[1]);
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
        paintFace(fg, great);
        face = f;
        faceAt = [x0, y0];
      }
    }
  };

  /** Where the stone is, on its own: out up and to one side, drifting, then home. */
  const autoAt = (s: number): { off: Pt; out: number } => {
    const u = s % LOOP;
    const away = 1 - ramp(u, 3.2, 6.2) + ramp(u, 9.6, 11.6);
    const drift: Pt = [Math.sin(s * 0.5) * unit * 0.25, Math.cos(s * 0.37) * unit * 0.12];
    return {
      off: [(unit * 0.75 + drift[0]) * away, (-unit * 0.7 + drift[1]) * away],
      out: Math.min(1, away * 1.6),
    };
  };

  const scene: Scene = {
    stillAt: 5.2,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      layout();
      const a = autoAt(time);
      off = a.off;
      out = a.out;
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      let targetOff: Pt;
      let targetOut: number;
      if (aim && great) {
        const dx = aim[0] - great.centre[0];
        const dy = aim[1] - great.centre[1];
        const d = Math.hypot(dx, dy);
        // Near its socket, it is drawn home.
        const pull = ramp(d, unit * 0.5, unit * 1.1);
        targetOff = [dx * pull, dy * pull];
        targetOut = Math.min(1, pull * 1.6);
      } else {
        const a = autoAt(time);
        targetOff = a.off;
        targetOut = a.out;
      }
      off = [approach(off[0], targetOff[0], 2.2, dt), approach(off[1], targetOff[1], 2.2, dt)];
      out = approach(out, targetOut, 2.6, dt);
      const home = Math.hypot(off[0], off[1]) < unit * 0.03 && out < 0.03;
      seated = home ? seated + dt : 0;
    },
    pointer(x, y) {
      const within =
        x > Math.max(wall.x, box.x) && x < wall.x + wall.w && y > box.y && y < box.y + box.h;
      aim = within ? [x, y] : null;
      canvas.style.cursor = within ? 'move' : '';
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!great || !face) return;
      const dist = Math.hypot(off[0], off[1]);
      const near = 1 - Math.min(1, dist / (unit * 1.6));

      // The socket's edges, each a neighbour's, green as the stone nears.
      if (seated === 0) {
        const cell = great.cell;
        const [cx, cy] = great.centre;
        cell.forEach((p, i) => {
          const q = cell[(i + 1) % cell.length];
          // The edges nearest the stone light first.
          const mx = (p[0] + q[0]) / 2 - cx;
          const my = (p[1] + q[1]) / 2 - cy;
          const facing = (mx * off[0] + my * off[1]) / ((Math.hypot(mx, my) || 1) * (dist || 1));
          const k = Math.min(1, Math.max(0, near * 1.4 - 0.3 + facing * 0.25));
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
          ctx.lineCap = 'round';
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = css(accent, 0.45 + 0.5 * k);
          ctx.stroke();
        });
        ctx.lineCap = 'butt';
      }

      const [cx, cy] = great.centre;
      const grow = 1 + out * 0.05;
      const depth: Pt = [unit * 0.16 * out, unit * 0.22 * out];

      // Its shadow on the wall behind.
      if (out > 0.01) {
        ctx.save();
        ctx.translate(cx + off[0] + depth[0] * 2.2, cy + off[1] + depth[1] * 2.4);
        ctx.scale(grow, grow);
        ctx.translate(-cx, -cy);
        polyPath(ctx, great.poly);
        ctx.fillStyle = css(text, 0.2 * out);
        ctx.fill();
        ctx.restore();
      }

      // Its sides, then its face: forward of the wall, a little larger.
      ctx.save();
      ctx.translate(cx + off[0], cy + off[1]);
      ctx.scale(grow, grow);
      ctx.translate(-cx, -cy);
      if (out > 0.01) {
        const steps = 10;
        for (let s = steps; s >= 1; s--) {
          const k = s / steps;
          polyPath(ctx, great.poly, depth[0] * k, depth[1] * k);
          ctx.fillStyle = css(mix(stone, text, 0.3 + 0.15 * k));
          ctx.fill();
        }
      }
      ctx.drawImage(face, faceAt[0], faceAt[1], face.width / dpr, face.height / dpr);
      ctx.restore();

      // Home: the joint closes, and a green hairline runs once round it.
      if (seated > 0) {
        const sweep = ramp(seated, 0, 1.4);
        const settle = 1 - 0.5 * ramp(seated, 1.8, 3);
        const cell = great.cell;
        let total = 0;
        const lens = cell.map((p, i) => {
          const q = cell[(i + 1) % cell.length];
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          total += l;
          return l;
        });
        let left = sweep * total;
        ctx.beginPath();
        ctx.moveTo(cell[0][0], cell[0][1]);
        for (let i = 0; i < cell.length && left > 0; i++) {
          const p = cell[i];
          const q = cell[(i + 1) % cell.length];
          const k = Math.min(1, left / lens[i]);
          ctx.lineTo(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k);
          left -= lens[i];
        }
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2;
        ctx.strokeStyle = css(accent, 0.95 * settle);
        ctx.stroke();
      }
    },
  };

  return play(canvas, scene, options);
};
