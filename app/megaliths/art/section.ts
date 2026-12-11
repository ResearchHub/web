import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * The cut. A fitted wall, cut through level like an architect's model, its
 * upper part lifted clear so the cut face shows: there the stones' outlines
 * are not the ones on the wall's face, because every stone runs back into
 * the wall in a shape of its own and fits its neighbours all the way
 * through, not just where we can see. One stone is outlined in green on the
 * face and on the cut, so the eye can follow it inward.
 *
 * The pointer: up and down over the wall it moves the cut; across, it
 * picks the stone to follow.
 */

type Pt = [number, number];
type Seed = { x: number; y: number; z: number; tone: Rgb };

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

/**
 * The cells of `sites` within `rect`, where a site's weight shrinks its
 * reach: the section of solid cells round points set at different depths
 * (a site at depth d weighs -d²).
 */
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

function inside(poly: Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const LOOP = 14;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const stone = mix(mix(text, ground, 0.55), ink2, 0.08);
  const deep = mix(text, stone, 0.3);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let wall = { x: 0, y: 0, w: 1, h: 1, d: 1 };
  let seeds: Seed[] = [];
  /** The wall's face: each stone's outline where it meets the face. */
  let face: Pt[][] = [];
  let backdrop: HTMLCanvasElement | null = null;
  /** The cut's height (0 top of the wall, 1 its foot) and the stone followed. */
  let cut = 0.5;
  let aim: { cut: number; x: number } | null = null;
  let followX = 0;
  let follow = -1;

  const layout = () => {
    box = figureBox(width, height, screen);
    if (box.phone) {
      wall = { x: -0.04 * width, y: box.y + box.h * 0.36, w: width * 1.08, h: box.h * 0.6, d: 0 };
    } else {
      wall = { x: 0.4 * width, y: box.y + box.h * 0.38, w: width * 0.64, h: box.h * 0.5, d: 0 };
    }
    const rows = box.phone ? 3 : 4;
    const unit = wall.h / rows;
    wall.d = unit * 1.6;
    const random = mulberry(box.phone ? 5 : 19);
    seeds = [];
    // Points through the wall's whole thickness, in rough courses.
    for (let r = 0; r < rows; r++) {
      for (let layer = 0; layer < 2; layer++) {
        let x = wall.x - unit * random();
        while (x < wall.x + wall.w + unit) {
          const len = unit * (0.8 + random() * 0.8);
          seeds.push({
            x: x + len / 2,
            y: wall.y + (r + 0.5 + (random() - 0.5) * 0.6) * unit,
            z: wall.d * (layer * 0.55 + random() * 0.45),
            tone: mix(stone, random() > 0.5 ? WHITE : text, random() * 0.16),
          });
          x += len;
        }
      }
    }
    const rect: Pt[] = [
      [wall.x, wall.y],
      [wall.x + wall.w, wall.y],
      [wall.x + wall.w, wall.y + wall.h],
      [wall.x, wall.y + wall.h],
    ];
    face = cells(
      seeds.map((s) => [s.x, s.y] as Pt),
      seeds.map((s) => -(s.z * s.z)),
      rect
    );
    followX = box.x + box.w * 0.5;
    paintBackdrop();
  };

  /** The cut at height `y`: each stone's outline across the wall's thickness (x, z). */
  const plan = (y: number) => {
    const rect: Pt[] = [
      [wall.x, 0],
      [wall.x + wall.w, 0],
      [wall.x + wall.w, wall.d],
      [wall.x, wall.d],
    ];
    return cells(
      seeds.map((s) => [s.x, s.z] as Pt),
      seeds.map((s) => -((s.y - y) * (s.y - y))),
      rect
    );
  };

  /** A point on a level surface at height `y`, `z` deep into the wall, seen from above and to the left. */
  const level = (x: number, z: number, y: number): Pt => [x + z * 0.42, y - z * 0.4];

  const poly = (g: CanvasRenderingContext2D, pts: Pt[]) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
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
    // A plain studio ground: a soft floor and the model's shadow.
    const floorY = wall.y + wall.h;
    const floor = g.createLinearGradient(0, floorY - box.h * 0.4, 0, box.y + box.h);
    floor.addColorStop(0, css(ground));
    floor.addColorStop(0.5, css(mix(ground, ink2, 0.14)));
    floor.addColorStop(1, css(ground));
    g.fillStyle = floor;
    g.fillRect(0, floorY - box.h * 0.4, width, box.y + box.h - floorY + box.h * 0.4);
    g.fillStyle = css(text, 0.1);
    g.beginPath();
    g.ellipse(wall.x + wall.w * 0.55, floorY + 4, wall.w * 0.55, wall.d * 0.18, 0, 0, Math.PI * 2);
    g.fill();
  };

  const autoAt = (s: number) => 0.5 + 0.32 * Math.sin((s / LOOP) * Math.PI * 2);

  const scene: Scene = {
    stillAt: 3.5,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      layout();
      cut = aim?.cut ?? autoAt(time);
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      cut = approach(cut, aim?.cut ?? autoAt(time), aim ? 3 : 1.4, dt);
      const fx =
        aim?.x ?? box.x + box.w * (box.phone ? 0.5 : 0.5) + Math.sin(time * 0.21) * box.w * 0.18;
      followX = approach(followX, fx, 2, dt);
    },
    pointer(x, y) {
      const within =
        x > Math.max(box.x, wall.x) && x < box.x + box.w && y > box.y && y < box.y + box.h;
      canvas.style.cursor = within ? 'ns-resize' : '';
      aim = within
        ? { cut: Math.min(0.9, Math.max(0.1, (y - wall.y) / wall.h)), x: Math.max(wall.x, x) }
        : null;
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const yc = wall.y + cut * wall.h;
      const lift = wall.d * 0.55 + wall.h * 0.12;
      const sections = plan(yc);
      const top = plan(wall.y);

      // The stone to follow: the one on the cut at the followed point, near the front.
      const zHit = wall.d * 0.15;
      follow = sections.findIndex((cell) => cell.length > 2 && inside(cell, followX, zHit));

      const drawFace = (below: boolean, dy: number) => {
        face.forEach((cell, i) => {
          if (cell.length < 3) return;
          const part = clipHalf(cell, [0, yc], [0, below ? -1 : 1]);
          if (part.length < 3) return;
          const shifted = part.map(([x, y]) => [x, y + dy] as Pt);
          poly(ctx, shifted);
          const tone = seeds[i].tone;
          const grad = ctx.createLinearGradient(0, wall.y + dy, 0, wall.y + wall.h + dy);
          grad.addColorStop(0, css(mix(tone, WHITE, 0.1)));
          grad.addColorStop(1, css(mix(tone, text, 0.1)));
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.lineJoin = 'round';
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = css(deep);
          ctx.stroke();
        });
      };

      const drawLevel = (cellsAt: Pt[][], y: number, sawn: boolean) => {
        cellsAt.forEach((cell, i) => {
          if (cell.length < 3) return;
          poly(
            ctx,
            cell.map(([x, z]) => level(x, z, y))
          );
          const tone = seeds[i].tone;
          ctx.fillStyle = css(mix(tone, WHITE, sawn ? 0.3 : 0.18));
          ctx.fill();
          ctx.lineWidth = sawn ? 1.2 : 1;
          ctx.strokeStyle = css(deep, sawn ? 0.9 : 0.6);
          ctx.stroke();
        });
      };

      const outline = (pts: Pt[], alpha: number) => {
        poly(ctx, pts);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = css(accent, alpha);
        ctx.stroke();
      };

      // Below the cut: the face, then the sawn level, with the followed stone in green.
      drawFace(true, 0);
      drawLevel(sections, yc, true);
      if (follow >= 0) {
        const cell = sections[follow];
        outline(
          cell.map(([x, z]) => level(x, z, yc)),
          0.95
        );
        const f = face[follow];
        if (f && f.length > 2) {
          const part = clipHalf(f, [0, yc], [0, -1]);
          if (part.length > 2) outline(part, 0.75);
        }
      }

      // Above it, lifted clear: its own top, and its face.
      drawLevel(
        top.map((cell) => cell.map(([x, z]) => [x, z] as Pt)),
        wall.y - lift,
        false
      );
      drawFace(false, -lift);
      if (follow >= 0) {
        const f = face[follow];
        if (f && f.length > 2) {
          const part = clipHalf(f, [0, yc], [0, 1]);
          if (part.length > 2)
            outline(
              part.map(([x, y]) => [x, y - lift] as Pt),
              0.75
            );
        }
      }

      // The cut's edge, marked on both pieces.
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = css(text, 0.4);
      for (const y of [yc, yc - lift]) {
        ctx.beginPath();
        ctx.moveTo(Math.max(0, wall.x), y);
        ctx.lineTo(wall.x + wall.w, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // From tablet up, the near end fades under the text.
      if (!box.phone) {
        const from = wall.x;
        const to = wall.x + width * 0.14;
        const fade = ctx.createLinearGradient(from, 0, to, 0);
        fade.addColorStop(0, css(ground));
        fade.addColorStop(1, css(ground, 0));
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, to, height);
      }
    },
  };

  return play(canvas, scene, options);
};
