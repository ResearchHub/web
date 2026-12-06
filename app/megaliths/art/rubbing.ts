import { css, figureBox, mix, rgb, WHITE, type Box } from './paint';
import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * The rubbing. A sheet of paper is taped over a fitted wall and rubbed with
 * graphite, as epigraphers record carved stone. Where the stick passes, the
 * stones' grain comes up grey, and every joint stays a clean line, because
 * the paper cannot be pressed into a gap that is not there; the joints come
 * up in green. A record of the fit, taken by hand.
 *
 * The pointer: over the paper it is the graphite, and rubs where it goes.
 * Left alone, the stick works across the sheet in rows, and a fresh sheet
 * follows a finished one.
 */

type Pt = [number, number];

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

function voronoi(sites: Pt[], rect: Pt[]): Pt[][] {
  return sites.map((s, i) => {
    let cell = rect;
    sites.forEach((o, j) => {
      if (i === j || cell.length === 0) return;
      cell = clipHalf(cell, [(s[0] + o[0]) / 2, (s[1] + o[1]) / 2], [o[0] - s[0], o[1] - s[1]]);
    });
    return cell;
  });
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

/** One sheet on its own: rubbed row by row, held, then a fresh one. */
const RUB = 10;
const HOLD = 2.6;
const FRESH = 1;
const TILT = -0.04;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const stone = mix(mix(text, ground, 0.5), accent, 0.06);
  const paper = mix(ground, WHITE, 0.72);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  /** What a full rubbing would show, and how much of it has been rubbed. */
  let rubbing: HTMLCanvasElement | null = null;
  let mask: HTMLCanvasElement | null = null;
  let scratch: HTMLCanvasElement | null = null;
  let cellsAt: Pt[][] = [];
  let sheet = { cx: 0, cy: 0, w: 1, h: 1 };
  let stick: Pt | null = null;
  let last: Pt | null = null;
  let pointing = false;
  /** Seconds into the sheet's own play. */
  let clock = 0;
  let sized = '';

  const corners = (): Pt[] => {
    const { cx, cy, w, h } = sheet;
    const c = Math.cos(TILT);
    const s = Math.sin(TILT);
    return (
      [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ] as Pt[]
    ).map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c] as Pt);
  };

  const onSheet = (x: number, y: number) => {
    const { cx, cy, w, h } = sheet;
    const c = Math.cos(-TILT);
    const s = Math.sin(-TILT);
    const dx = x - cx;
    const dy = y - cy;
    const u = dx * c - dy * s;
    const v = dx * s + dy * c;
    return Math.abs(u) < w / 2 && Math.abs(v) < h / 2;
  };

  const sheetPath = (g: CanvasRenderingContext2D) => {
    g.beginPath();
    corners().forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
  };

  const canvasFor = (c: HTMLCanvasElement | null) => {
    const out = c ?? document.createElement('canvas');
    out.width = Math.round(width * dpr);
    out.height = Math.round(height * dpr);
    const g = out.getContext('2d');
    g?.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { out, g };
  };

  const layout = () => {
    box = figureBox(width, height, screen);
    const w = box.w * (box.phone ? 0.78 : 0.7);
    sheet = {
      cx: box.x + box.w * (box.phone ? 0.5 : 0.52),
      cy: box.y + box.h * (box.phone ? 0.56 : 0.5),
      w,
      h: Math.min(box.h * 0.82, w * 0.74),
    };
    // The wall's stones, over the whole figure.
    const unit = sheet.h / (box.phone ? 2.2 : 2.6);
    const random = mulberry(box.phone ? 3 : 8);
    const rect: Pt[] = [
      [box.x - unit, box.y - unit],
      [box.x + box.w + unit, box.y - unit],
      [box.x + box.w + unit, box.y + box.h + unit],
      [box.x - unit, box.y + box.h + unit],
    ];
    let sites: Pt[] = [];
    for (let y = box.y - unit * 0.5; y < box.y + box.h + unit; y += unit) {
      let x = box.x - unit * random();
      while (x < box.x + box.w + unit) {
        const len = unit * (0.8 + random() * 0.8);
        sites.push([x + len / 2, y + (random() - 0.5) * unit * 0.6]);
        x += len;
      }
    }
    sites = voronoi(sites, rect).map(centroid);
    cellsAt = voronoi(sites, rect);
    paintBackdrop(unit);
    paintRubbing(unit);
    mask = canvasFor(mask).out;
    scratch = canvasFor(scratch).out;
    clock = 0;
    last = null;
  };

  const cellPath = (g: CanvasRenderingContext2D, cell: Pt[]) => {
    g.beginPath();
    cell.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
  };

  const paintBackdrop = (unit: number) => {
    const { out, g } = canvasFor(backdrop);
    backdrop = out;
    if (!g) return;
    g.fillStyle = options.ground;
    g.fillRect(0, 0, width, height);
    // The wall round the sheet.
    const random = mulberry(21);
    g.save();
    g.beginPath();
    g.rect(box.x, box.y, box.w, box.h);
    g.clip();
    g.fillStyle = css(mix(text, stone, 0.3));
    g.fillRect(box.x, box.y, box.w, box.h);
    for (const cell of cellsAt) {
      if (cell.length < 3) continue;
      const [cx, cy] = centroid(cell);
      const tone = mix(stone, random() > 0.5 ? WHITE : text, random() * 0.12);
      g.save();
      g.translate(cx, cy);
      g.scale(0.96, 0.96);
      g.translate(-cx, -cy);
      cellPath(g, cell);
      const glow = g.createRadialGradient(cx - unit * 0.2, cy - unit * 0.25, 0, cx, cy, unit);
      glow.addColorStop(0, css(mix(tone, WHITE, 0.14)));
      glow.addColorStop(1, css(mix(tone, text, 0.14)));
      g.fillStyle = glow;
      g.fill();
      g.restore();
    }
    g.restore();
    // The sheet's shadow, the sheet, and tape at its top corners.
    g.save();
    g.translate(4, 7);
    sheetPath(g);
    g.fillStyle = css(text, 0.18);
    g.filter = 'blur(6px)';
    g.fill();
    g.restore();
    g.filter = 'none';
    sheetPath(g);
    g.fillStyle = css(paper);
    g.fill();
    // A faint tooth to the paper.
    g.save();
    sheetPath(g);
    g.clip();
    const tooth = mulberry(4);
    const n = Math.round((sheet.w * sheet.h) / 60);
    for (let k = 0; k < n; k++) {
      g.fillStyle = css(tooth() > 0.5 ? text : WHITE, 0.03);
      g.fillRect(
        sheet.cx - sheet.w / 2 + tooth() * sheet.w * 1.1,
        sheet.cy - sheet.h / 2 + tooth() * sheet.h * 1.1,
        1,
        1
      );
    }
    g.restore();
    const [tl, tr] = corners();
    for (const [p, a] of [
      [tl, -0.7],
      [tr, 0.6],
    ] as [Pt, number][]) {
      g.save();
      g.translate(p[0], p[1]);
      g.rotate(a);
      g.fillStyle = css(mix(ground, ink2, 0.25), 0.75);
      g.fillRect(-unit * 0.3, -unit * 0.08, unit * 0.6, unit * 0.16);
      g.restore();
    }
    // From tablet up, the wall's near side fades under the text.
    if (!box.phone) {
      const to = box.x + box.w * 0.12;
      const fade = g.createLinearGradient(box.x - box.w * 0.02, 0, to, 0);
      fade.addColorStop(0, css(ground));
      fade.addColorStop(1, css(ground, 0));
      g.fillStyle = fade;
      g.fillRect(0, 0, to, height);
    }
  };

  /** The graphite a full rubbing leaves: grain on the faces, nothing in the joints, which show green. */
  const paintRubbing = (unit: number) => {
    const { out, g } = canvasFor(rubbing);
    rubbing = out;
    if (!g) return;
    g.clearRect(0, 0, width, height);
    const random = mulberry(33);
    for (const cell of cellsAt) {
      if (cell.length < 3) continue;
      const [cx, cy] = centroid(cell);
      g.save();
      g.translate(cx, cy);
      g.scale(0.97, 0.97);
      g.translate(-cx, -cy);
      cellPath(g, cell);
      // Darkest where the paper sits hardest: the middle of each pillowed face.
      const fill = g.createRadialGradient(cx, cy, 0, cx, cy, unit * 0.75);
      const a = 0.5 + random() * 0.15;
      fill.addColorStop(0, css(text, a));
      fill.addColorStop(0.7, css(text, a * 0.85));
      fill.addColorStop(1, css(text, a * 0.45));
      g.fillStyle = fill;
      g.fill();
      g.restore();
    }
    // The graphite's grain: hatching from the strokes and the stone's own speckle.
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = 1;
    for (let k = -height; k < width; k += 3) {
      g.strokeStyle = `rgb(0 0 0 / ${0.08 + random() * 0.14})`;
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + height * 0.6, height);
      g.stroke();
    }
    const n = Math.round((box.w * box.h) / 70);
    for (let k = 0; k < n; k++) {
      g.fillStyle = `rgb(0 0 0 / ${0.15 + random() * 0.35})`;
      g.fillRect(box.x + random() * box.w, box.y + random() * box.h, 1, 1);
    }
    g.restore();
    // The joints: a clean line, in green.
    g.lineJoin = 'round';
    g.lineWidth = 1.6;
    g.strokeStyle = css(accent, 0.85);
    for (const cell of cellsAt) {
      if (cell.length < 3) continue;
      cellPath(g, cell);
      g.stroke();
    }
  };

  /** Lays graphite along a stroke from `a` to `b`. */
  const rub = (a: Pt, b: Pt) => {
    const g = mask?.getContext('2d');
    if (!g) return;
    const r = sheet.h * 0.12;
    g.save();
    sheetPath(g);
    g.clip();
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(len / (r * 0.25)));
    for (let i = 1; i <= steps; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / steps;
      const y = a[1] + ((b[1] - a[1]) * i) / steps;
      const brush = g.createRadialGradient(x, y, 0, x, y, r);
      brush.addColorStop(0, 'rgb(0 0 0 / 0.22)');
      brush.addColorStop(1, 'rgb(0 0 0 / 0)');
      g.fillStyle = brush;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();
  };

  /** Where the stick is, on its own, `s` seconds into the sheet: row by row, to and fro. */
  const autoAt = (s: number): Pt => {
    const rows = 5;
    const u = Math.min(1, s / RUB) * rows;
    const row = Math.min(rows - 1, Math.floor(u));
    const f = u - row;
    const across = row % 2 === 0 ? f : 1 - f;
    const wobble = Math.sin(s * 9) * 0.035;
    const x = -0.42 + 0.84 * across;
    const y = -0.38 + (0.76 * (row + 0.5 + wobble)) / rows;
    const c = Math.cos(TILT);
    const sn = Math.sin(TILT);
    const dx = x * sheet.w;
    const dy = y * sheet.h;
    return [sheet.cx + dx * c - dy * sn, sheet.cy + dx * sn + dy * c];
  };

  const scene: Scene = {
    stillAt: 7,
    resize(w, h, ratio, visible) {
      // The same size again (the first observed resize): keep what has been rubbed.
      const key = `${w}x${h}@${ratio}/${visible}`;
      if (key === sized) return;
      sized = key;
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      layout();
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      if (pointing) return;
      clock += dt;
      if (clock < RUB) {
        const p = autoAt(clock);
        if (last) rub(last, p);
        last = p;
        stick = p;
      } else {
        stick = null;
        last = null;
      }
      // A fresh sheet: the rubbing fades, and the stick starts again.
      if (clock > RUB + HOLD) {
        const g = mask?.getContext('2d');
        if (g) {
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalCompositeOperation = 'destination-out';
          g.fillStyle = `rgb(0 0 0 / ${Math.min(1, dt * 4)})`;
          g.fillRect(0, 0, g.canvas.width, g.canvas.height);
          g.restore();
        }
      }
      if (clock > RUB + HOLD + FRESH) {
        const g = mask?.getContext('2d');
        g?.clearRect(0, 0, width, height);
        clock = 0;
      }
    },
    pointer(x, y) {
      const on = onSheet(x, y);
      canvas.style.cursor = on ? 'crosshair' : '';
      if (!on) {
        if (pointing) last = null;
        pointing = false;
        return;
      }
      if (!pointing) last = null;
      pointing = true;
      const p: Pt = [x, y];
      if (last) rub(last, p);
      last = p;
      stick = p;
    },
    pointerOut() {
      pointing = false;
      last = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      // The rubbing, as far as it has been rubbed.
      const sg = scratch?.getContext('2d');
      if (scratch && sg && mask && rubbing) {
        sg.setTransform(1, 0, 0, 1, 0, 0);
        sg.globalCompositeOperation = 'source-over';
        sg.clearRect(0, 0, scratch.width, scratch.height);
        sg.drawImage(mask, 0, 0);
        sg.globalCompositeOperation = 'source-in';
        sg.drawImage(rubbing, 0, 0);
        sg.globalCompositeOperation = 'source-over';
        ctx.drawImage(scratch, 0, 0);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The graphite stick.
      if (stick) {
        const [x, y] = stick;
        const r = sheet.h * 0.035;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.5);
        ctx.fillStyle = css(text, 0.12);
        ctx.fillRect(-r * 0.9 + 3, -r * 0.45 + 4, r * 4, r * 0.9);
        ctx.fillStyle = css(mix(text, ink2, 0.15));
        ctx.beginPath();
        ctx.roundRect(-r * 0.9, -r * 0.45, r * 4, r * 0.9, r * 0.2);
        ctx.fill();
        ctx.fillStyle = css(WHITE, 0.25);
        ctx.fillRect(-r * 0.6, -r * 0.4, r * 3.4, r * 0.18);
        ctx.restore();
      }
    },
  };

  return play(canvas, scene, options);
};
