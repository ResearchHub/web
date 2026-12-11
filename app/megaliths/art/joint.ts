import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * The joint. A fitted stone wall of the kind built in Cusco, in a street
 * under a whitewashed upper storey, lit from the upper left. One block at a
 * time draws forward out of its socket, clear of the wall, and the faces
 * that met inside the joint come into view: the block's own sides and the
 * walls of the empty socket. A green line sweeps across them and their
 * fine marks light up, because those hidden faces are where the evidence
 * lies. Then it slides home and another goes.
 *
 * The pointer: the block under it draws out at once and stays out while it
 * is there; it goes home a moment after the pointer leaves.
 */

type Pt = [number, number];

interface Block {
  /** The block's outline as laid, inset from its neighbours by the joint. */
  poly: Pt[];
  /** Its whole cell, joint included: the dark between the stones. */
  cell: Pt[];
  centre: Pt;
  /** Its face, drawn once with its shading, and where that drawing sits. */
  face: HTMLCanvasElement | null;
  faceAt: Pt;
  /** How far it is drawn out: 0 is home, 1 just clear of the wall. */
  t: number;
  target: number;
  /** Seconds it has stood clear of the wall (for the sweep). */
  out: number;
  seed: number;
  /** Whether it may be drawn out: whole, and clear of the text. */
  movable: boolean;
  /** How far, and which way, it is set aside once clear of the wall. */
  slide: number;
}

/** Fully out: clear of the wall (1.12), then set aside to show the socket (2). */
const OUT_T = 2;

/* Geometry ------------------------------------------------------------------ */

function clipHalf(poly: Pt[], a: Pt, n: Pt): Pt[] {
  // Keep the side where (p - a) · n <= 0.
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

function voronoi(sites: Pt[], rect: Pt[]): Pt[][] {
  return sites.map((s, i) => {
    let cell = rect;
    sites.forEach((o, j) => {
      if (i === j || cell.length === 0) return;
      const m: Pt = [(s[0] + o[0]) / 2, (s[1] + o[1]) / 2];
      cell = clipHalf(cell, m, [o[0] - s[0], o[1] - s[1]]);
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

/** Drops corners closer together than `min`, so short edges do not fold when inset. */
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

/** A convex outline moved inward by `d` on every edge. */
function inset(poly: Pt[], d: number): Pt[] {
  const ccw = area(poly) > 0;
  const lines = poly.map((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    // Inward normal.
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
    // Where line m meets line l.
    const den = m.d[0] * l.d[1] - m.d[1] * l.d[0];
    if (Math.abs(den) < 1e-6) return l.p;
    const k = ((l.p[0] - m.p[0]) * l.d[1] - (l.p[1] - m.p[1]) * l.d[0]) / den;
    return [m.p[0] + m.d[0] * k, m.p[1] + m.d[1] * k] as Pt;
  });
}

function inside(poly: Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** A rounded outline, for a pillowed face. */
function roundPath(ctx: CanvasRenderingContext2D | Path2D, poly: Pt[], radius: number) {
  const n = poly.length;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(poly[n - 1], poly[0]);
  ctx.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % n];
    const o = poly[(i + n - 1) % n];
    const r = Math.min(
      radius,
      0.42 * Math.hypot(p[0] - o[0], p[1] - o[1]),
      0.42 * Math.hypot(q[0] - p[0], q[1] - p[1])
    );
    ctx.arcTo(p[0], p[1], q[0], q[1], r);
  }
  ctx.closePath();
}

function polyPath(ctx: CanvasRenderingContext2D, poly: Pt[], dx = 0, dy = 0) {
  ctx.beginPath();
  poly.forEach((p, i) => (i ? ctx.lineTo(p[0] + dx, p[1] + dy) : ctx.moveTo(p[0] + dx, p[1] + dy)));
  ctx.closePath();
}

/* The figure ---------------------------------------------------------------- */

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  // The stone: a grey-brown andesite between the ink and the page, a little green.
  const stone = mix(mix(text, ground, 0.5), accent, 0.06);
  const deep = mix(text, stone, 0.25);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let wall = { x: 0, y: 0, w: 1, h: 1 };
  let blocks: Block[] = [];
  let backdrop: HTMLCanvasElement | null = null;
  /** The depth of a block, as a shift on the screen: toward the lower right. */
  let depth: Pt = [0, 0];
  let hovered: Block | null = null;
  let lastPointer = -10;
  let autoIndex = 0;
  let autoAt = 0;
  let auto: Block | null = null;
  /** The order blocks are drawn out in on their own. */
  let order: Block[] = [];

  const layout = () => {
    box = figureBox(width, height, screen);
    if (box.phone) {
      wall = { x: -0.04 * width, y: box.y + box.h * 0.36, w: width * 1.08, h: box.h * 0.68 };
    } else {
      // From under the text's scrim (where it fades) to past the right edge.
      wall = {
        x: 0.34 * width,
        y: box.y + box.h * 0.24,
        w: width * 0.7,
        h: box.h * 0.66,
      };
    }
    const rows = box.phone ? 2 : 3;
    const rowH = wall.h / rows;
    const unit = rowH;
    depth = [unit * 0.36, unit * 0.27];

    // Sites: courses of blocks of uneven length, jittered, then relaxed once.
    const random = mulberry(box.phone ? 31 : 12);
    const rect: Pt[] = [
      [wall.x, wall.y],
      [wall.x + wall.w, wall.y],
      [wall.x + wall.w, wall.y + wall.h],
      [wall.x, wall.y + wall.h],
    ];
    let sites: Pt[] = [];
    for (let r = 0; r < rows; r++) {
      let x = wall.x - rowH * random() * 0.6;
      while (x < wall.x + wall.w + rowH * 0.5) {
        const len = rowH * (0.85 + random() * 0.75);
        sites.push([x + len / 2, wall.y + (r + 0.5 + (random() - 0.5) * 0.42) * rowH]);
        x += len;
      }
    }
    sites = voronoi(sites, rect).map((cell) => centroid(cell));
    const cells = voronoi(sites, rect);

    const gap = Math.max(1.6, unit * 0.014);
    const edgeMin = unit * 0.09;
    const textEdge = box.phone ? -Infinity : 0.6 * width;
    blocks = cells
      .map((raw, i) => {
        let cell = tidy(raw, edgeMin);
        // The top course is broken off at uneven heights, as on a ruin.
        const top = Math.min(...cell.map((p) => p[1]));
        if (top <= wall.y + 0.5) {
          const cut = wall.y + rowH * (0.04 + mulberry(i * 13 + 5)() * 0.3);
          cell = clipHalf(cell, [0, cut], [0, -1]);
        }
        const poly = inset(cell, gap);
        const c = centroid(poly);
        const xs = poly.map((p) => p[0]);
        const ys = poly.map((p) => p[1]);
        const whole =
          Math.min(...xs) > Math.max(0, wall.x) + gap * 2 &&
          Math.max(...xs) < Math.min(width, wall.x + wall.w) - gap * 2 &&
          Math.min(...ys) > wall.y + rowH * 0.36;
        return {
          poly,
          cell,
          centre: c,
          face: null,
          faceAt: [0, 0] as Pt,
          t: 0,
          target: 0,
          out: 0,
          seed: i * 7 + 3,
          movable: whole && Math.min(...xs) > textEdge,
          slide:
            (c[0] > box.x + box.w * (box.phone ? 0.5 : 0.55) ? -1 : 1) *
            (Math.max(...xs) - Math.min(...xs)) *
            0.8,
        };
      })
      .filter((b) => {
        if (b.poly.length < 3) return false;
        const a = Math.abs(area(b.poly));
        let perimeter = 0;
        b.poly.forEach((p, k) => {
          const q = b.poly[(k + 1) % b.poly.length];
          perimeter += Math.hypot(q[0] - p[0], q[1] - p[1]);
        });
        // No slivers: a block is at least so thick.
        return a > unit * unit * 0.06 && (2 * a) / perimeter > unit * 0.13;
      });

    // The order blocks are drawn out in on their own: near the middle first,
    // and never two neighbours in a row.
    const mid: Pt = [box.x + box.w * 0.45, wall.y + wall.h * 0.55];
    const near = blocks
      .filter((b) => b.movable)
      .sort(
        (a, b) =>
          Math.hypot(a.centre[0] - mid[0], a.centre[1] - mid[1]) -
          Math.hypot(b.centre[0] - mid[0], b.centre[1] - mid[1])
      )
      .slice(0, 6);
    order = near.filter((_, i) => i % 2 === 0).concat(near.filter((_, i) => i % 2 === 1));

    blocks.forEach((b) => (b.face = null));
    paintBackdrop();
  };

  const shadeFor = (b: Block, i: number): Rgb => {
    const r = mulberry(b.seed + i)();
    return mix(stone, r > 0.5 ? WHITE : text, Math.abs(r - 0.5) * 0.22);
  };

  /** One block's face: pillowed, lit from the upper left, with a faint grain. */
  const paintFace = (b: Block) => {
    const xs = b.poly.map((p) => p[0]);
    const ys = b.poly.map((p) => p[1]);
    const pad = 4;
    const x0 = Math.min(...xs) - pad;
    const y0 = Math.min(...ys) - pad;
    const w = Math.max(...xs) - x0 + pad;
    const h = Math.max(...ys) - y0 + pad;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr);
    c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
    const size = Math.min(w, h);
    const radius = size * 0.12;
    const path = new Path2D();
    roundPath(path, b.poly, radius);
    const base = shadeFor(b, 0);
    g.fillStyle = css(base);
    g.fill(path);
    g.save();
    g.clip(path);
    // The pillow: light high on the upper left, falling off toward the edges.
    const [cx, cy] = b.centre;
    const glow = g.createRadialGradient(
      cx - w * 0.16,
      cy - h * 0.2,
      size * 0.05,
      cx,
      cy,
      Math.max(w, h) * 0.62
    );
    glow.addColorStop(0, css(mix(base, WHITE, 0.14)));
    glow.addColorStop(0.6, css(base, 0));
    glow.addColorStop(1, css(text, 0.16));
    g.fillStyle = glow;
    g.fill(path);
    // A rim: dark on the lower right, light on the upper left, soft.
    for (let k = 0; k < 4; k++) {
      const lw = (4 - k) * size * 0.022;
      g.lineWidth = lw;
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
    // Grain: a faint, even speckle.
    const random = mulberry(b.seed);
    const dots = Math.round((w * h) / 90);
    for (let k = 0; k < dots; k++) {
      g.fillStyle = css(random() > 0.5 ? WHITE : text, 0.05 + random() * 0.05);
      g.fillRect(x0 + random() * w, y0 + random() * h, 1, 1);
    }
    g.restore();
    b.face = c;
    b.faceAt = [x0, y0];
  };

  /** The street, the plaster above, and the wall as it stands. */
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

    // The sky, and the mountains behind the ruin, pale with distance.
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
        const h = a + (b - a) * (e * e * (3 - 2 * e));
        g.lineTo(wall.x + u * wall.w, base - h * amp);
      }
      g.lineTo(wall.x + wall.w, skyFoot);
      g.closePath();
      g.fillStyle = css(colour);
      g.fill();
    };
    const range = box.phone ? box.h * 0.34 : box.h * 0.2;
    ridge(wall.y + wall.h * 0.14, range, 4, mix(mix(ground, text, 0.1), accent, 0.05));
    ridge(
      wall.y + wall.h * 0.14 + range * 0.3,
      range * 0.6,
      9,
      mix(mix(ground, text, 0.17), accent, 0.06)
    );

    // The ground at the foot of the wall.
    const foot = wall.y + wall.h;
    const street = g.createLinearGradient(0, foot, 0, foot + box.h * 0.2);
    street.addColorStop(0, css(mix(mix(ink2, ground, 0.5), text, 0.12)));
    street.addColorStop(1, css(ground));
    g.fillStyle = street;
    g.fillRect(wall.x, foot, wall.w, box.h * 0.2);

    // The joints: the dark between the stones.
    g.fillStyle = css(deep);
    g.strokeStyle = css(deep);
    g.lineWidth = 3;
    for (const b of blocks) {
      polyPath(g, b.cell);
      g.fill();
      g.stroke();
    }
    for (const b of blocks) {
      if (!b.face) paintFace(b);
      if (b.face)
        g.drawImage(b.face, b.faceAt[0], b.faceAt[1], b.face.width / dpr, b.face.height / dpr);
    }
    // From tablet up, the wall's near end fades into the page under the text.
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
  };

  /* Drawing a block drawn out ------------------------------------------------ */

  const dir = (a: Pt, b: Pt): Pt => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  };
  /** The outward normal of edge i. */
  const normal = (poly: Pt[], i: number): Pt => {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const [dx, dy] = dir(p, q);
    const ccw = area(poly) > 0;
    return ccw ? [dy, -dx] : [-dy, dx];
  };
  // Toward the light, on the screen: the upper left.
  const LIGHT: Pt = [-0.55, -0.83];

  /** One face between two depths: a quad along edge i, shaded by which way it faces. */
  const sideFace = (
    poly: Pt[],
    i: number,
    from: Pt,
    to: Pt,
    lightness: number,
    seed: number,
    scan: number
  ) => {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const quad: Pt[] = [
      [p[0] + from[0], p[1] + from[1]],
      [q[0] + from[0], q[1] + from[1]],
      [q[0] + to[0], q[1] + to[1]],
      [p[0] + to[0], p[1] + to[1]],
    ];
    ctx.save();
    polyPath(ctx, quad);
    ctx.fillStyle = css(mix(stone, lightness > 0 ? WHITE : text, Math.abs(lightness)));
    ctx.fill();
    ctx.clip();
    ctx.lineWidth = 1;
    ctx.strokeStyle = css(text, 0.25);
    ctx.stroke();
    // Fine marks along the face, laid with the same seed on a block's side and
    // on the socket wall it met, so the two carry the same pattern.
    const random = mulberry(seed);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const count = Math.max(3, Math.round(len / 11));
    const scanX = scan;
    for (let k = 0; k < count; k++) {
      const s = random();
      const d0 = 0.15 + random() * 0.6;
      const d1 = d0 + 0.12 + random() * 0.14;
      const at = (d: number): Pt => [
        p[0] + (q[0] - p[0]) * s + from[0] + (to[0] - from[0]) * d,
        p[1] + (q[1] - p[1]) * s + from[1] + (to[1] - from[1]) * d,
      ];
      const a = at(d0);
      const b = at(Math.min(0.95, d1));
      const lit = scan > 0 && a[0] < scanX;
      ctx.strokeStyle = lit ? css(accent, 0.95) : css(text, 0.14);
      ctx.lineWidth = lit ? 1.9 : 1.2;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();
    return quad;
  };

  const drawOut = (b: Block) => {
    const t = b.t;
    const poly = b.poly;
    const n = poly.length;
    const dx = depth[0];
    const dy = depth[1];
    // Forward until clear of the wall, then aside along it.
    const forward = Math.min(t, 1.12);
    const aside = ramp(t, 1.05, OUT_T) * b.slide;
    const front: Pt = [dx * forward + aside, dy * forward];
    const back: Pt = forward > 1 ? [dx * (forward - 1) + aside, dy * (forward - 1)] : [0, 0];
    const xs = poly.map((p) => p[0]);
    // The sweep: across the block and its socket from left to right, once it is aside.
    const span = [
      Math.min(...xs) + Math.min(0, aside) - dx - 4,
      Math.max(...xs) + Math.max(0, aside) + dx * forward + 4,
    ];
    const sweep = b.out > 0 ? span[0] + (span[1] - span[0]) * ramp(b.out, 0.5, 2.6) : 0;

    // The socket, once the block is clear of it: its back, then the walls that face us.
    if (t > 1) {
      ctx.save();
      polyPath(ctx, poly);
      ctx.fillStyle = css(mix(deep, text, 0.4));
      ctx.fill();
      ctx.clip();
      polyPath(ctx, poly, -dx, -dy);
      ctx.fillStyle = css(mix(deep, stone, 0.35));
      ctx.fill();
      for (let i = 0; i < n; i++) {
        const nn = normal(poly, i);
        if (nn[0] * dx + nn[1] * dy <= 0) continue;
        // The wall's own normal points inward: -nn.
        const facing = -(nn[0] * LIGHT[0] + nn[1] * LIGHT[1]);
        sideFace(poly, i, [-dx, -dy], [0, 0], -0.25 + facing * 0.18, b.seed * 31 + i, sweep);
      }
      // Shade deep in the socket.
      ctx.fillStyle = css(text, 0.12);
      polyPath(ctx, poly, -dx * 0.5, -dy * 0.5);
      ctx.fill();
      ctx.restore();
    }

    // The shadow the block casts on the wall below and right of it.
    ctx.save();
    ctx.fillStyle = css(text, 0.22 * clamp01(t));
    ctx.filter = 'blur(6px)';
    polyPath(ctx, poly, front[0] + dx * 0.4 * forward + 3, front[1] + dy * 0.4 * forward + 5);
    ctx.fill();
    ctx.restore();

    // The block's sides that face us, from where its back is to its face.
    for (let i = 0; i < n; i++) {
      const nn = normal(poly, i);
      if (nn[0] * dx + nn[1] * dy >= 0) continue;
      const facing = nn[0] * LIGHT[0] + nn[1] * LIGHT[1];
      sideFace(poly, i, back, front, -0.1 + facing * 0.24, b.seed * 31 + i, sweep);
    }

    // The sweep itself: a thin green line, with a soft glow, across the hidden faces.
    if (b.out > 0.5 && b.out < 2.9) {
      const a = ramp(b.out, 0.5, 0.8) * (1 - ramp(b.out, 2.6, 2.9));
      const top = Math.min(...poly.map((p) => p[1])) - dy;
      const bottom = Math.max(...poly.map((p) => p[1])) + dy * forward;
      const g = ctx.createLinearGradient(sweep - 14, 0, sweep + 2, 0);
      g.addColorStop(0, css(accent, 0));
      g.addColorStop(1, css(accent, 0.35 * a));
      ctx.fillStyle = g;
      ctx.fillRect(sweep - 14, top, 16, bottom - top);
      ctx.fillStyle = css(accent, 0.9 * a);
      ctx.fillRect(sweep, top, 1.6, bottom - top);
    }

    // The face, carried forward.
    if (b.face) {
      ctx.drawImage(
        b.face,
        b.faceAt[0] + front[0],
        b.faceAt[1] + front[1],
        b.face.width / dpr,
        b.face.height / dpr
      );
    }
    // Under the pointer, the face lifts a little more light.
    if (b === hovered) {
      ctx.save();
      const path = new Path2D();
      roundPath(
        path,
        poly.map((p) => [p[0] + front[0], p[1] + front[1]] as Pt),
        18
      );
      ctx.fillStyle = css(WHITE, 0.07);
      ctx.fill(path);
      ctx.restore();
    }
  };

  /* Play ---------------------------------------------------------------------- */

  const pickAuto = () => {
    if (order.length === 0) return;
    auto = order[autoIndex % order.length];
    autoIndex++;
    autoAt = time;
  };

  const scene: Scene = {
    stillAt: 3.6,
    resize(w, h, ratio, visible) {
      const changed = w !== width || h !== height || ratio !== dpr || visible !== screen;
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      if (changed) {
        layout();
        autoIndex = 0;
        pickAuto();
        // Open part-way into the first block's play.
        if (auto) auto.t = 0.7;
      }
    },
    step(dt) {
      time += dt;
      const idle = time - lastPointer > 2.5;
      if (idle) hovered = null;
      if (!hovered && idle && time - autoAt > 8.5) pickAuto();
      for (const b of blocks) {
        const wanted = hovered ? b === hovered : b === auto && time - autoAt < 6;
        b.target = wanted ? OUT_T : 0;
        b.t = approach(b.t, b.target, b.target > b.t ? 0.75 : 0.9, dt);
        if (b.t < 0.002) b.t = 0;
        b.out = b.t > 1.02 && b.target > 0 ? b.out + dt : b.t > 1.02 ? b.out : 0;
      }
    },
    pointer(x, y) {
      lastPointer = time;
      const hit = blocks.find((b) => b.movable && inside(b.poly, x, y)) ?? null;
      if (hit !== hovered) {
        hovered = hit;
        if (hit) hit.out = Math.min(hit.out, 0);
      }
      canvas.style.cursor = hit ? 'pointer' : '';
    },
    pointerOut() {
      hovered = null;
      lastPointer = time - 2.5;
      autoAt = time;
      auto = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      blocks
        .filter((b) => b.t > 0)
        .sort((a, b) => a.t - b.t)
        .forEach(drawOut);
    },
  };

  return play(canvas, scene, options);
};
