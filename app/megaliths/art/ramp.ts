import { approach, css, figureBox, mix, rgb, WHITE, type Box } from './paint';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Up the ramp. A pyramid on the Giza plateau, half built: its courses stop
 * at a flat working level, and a long ramp of mud brick climbs to it from
 * the right, banked against its face. One block on a wooden sledge comes up
 * the ramp, crosses the working level and slides into the next place in the
 * top course, beside the last block laid; its joints light green. Someone
 * stands on the working level for the scale.
 *
 * The pointer: across the figure it moves the block, up the ramp and along
 * the top course, into its place at the far left of its path.
 */

type Pt = [number, number];

const LOOP = 12;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const ink2 = rgb(options.ink2);
  const accent = rgb(options.accent);
  const sand = mix(ground, ink2, 0.28);
  const core = mix(mix(ground, ink2, 0.44), text, 0.06);
  const brick = mix(mix(ink2, text, 0.28), ground, 0.25);
  const wood = mix(ink2, text, 0.5);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  /** Where the block is along its path: 0 home in the course, 1 at the foot of what shows of the ramp. */
  let along = 1;
  let aim: number | null = null;
  let seated = 0;
  let shown = 1;

  const geometry = () => {
    const H = box.h * (box.phone ? 0.5 : 0.46);
    const n = 9;
    const c = H / n;
    const y1 = box.y + box.h * (box.phone ? 0.96 : 0.9);
    const yt = y1 - H;
    const half = box.w * (box.phone ? 0.2 : 0.17);
    const cx = box.x + box.w * (box.phone ? 0.36 : 0.4);
    const run = 0.787 * c;
    const bw = c * 1.7;
    /** The top course: laid from the left as far as `gx`, the block's place. */
    const gx = cx + half * 0.35;
    const right = cx + half;
    // The ramp: from the working level's right edge, down to the right.
    const slope = 0.36;
    const back = c * 0.7;
    return { H, n, c, y1, yt, half, cx, run, bw, gx, right, slope, back };
  };

  const fillPath = (g: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };

  const stroke = (g: CanvasRenderingContext2D, alpha = 0.35, w = 1) => {
    g.lineJoin = 'round';
    g.lineWidth = w;
    g.strokeStyle = css(text, alpha);
    g.stroke();
  };

  /** Where the block's front foot is, and the ramp's tilt there, for a place along its path. */
  const place = (s: number) => {
    const { gx, right, yt, slope, c } = geometry();
    const flat = right - c * 0.3 - gx;
    const rampLen = Math.hypot(1, slope) * (width - right);
    const total = flat + rampLen;
    const d = s * total;
    if (d <= flat) return { x: gx + d, y: yt, tilt: 0 };
    const r = (d - flat) / Math.hypot(1, slope);
    const x = right - c * 0.3 + r;
    return {
      x,
      y: yt + Math.max(0, x - right) * slope,
      tilt: Math.atan(slope) * Math.min(1, (x - right) / (c * 1.2)),
    };
  };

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
    const { n, c, y1, yt, half, cx, run, bw, gx, right, slope, back } = geometry();

    // Sky and desert, with a finished pyramid far off.
    const horizon = yt - c * (box.phone ? 1.2 : 2.4);
    const sky = g.createLinearGradient(0, box.phone ? 0 : box.y - box.h * 0.1, 0, horizon);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.4)));
    g.fillStyle = sky;
    g.fillRect(0, 0, width, horizon);
    const desert = g.createLinearGradient(0, horizon, 0, box.y + box.h);
    desert.addColorStop(0, css(mix(sand, WHITE, 0.3)));
    desert.addColorStop(1, css(sand));
    g.fillStyle = desert;
    g.fillRect(0, horizon, width, box.y + box.h - horizon);
    const fx = box.x + box.w * 0.92;
    const fw = box.w * 0.16;
    fillPath(
      g,
      [
        [fx - fw / 2, horizon + 1],
        [fx, horizon - fw * 0.62],
        [fx + fw * 0.06, horizon + 1],
      ],
      css(mix(mix(ground, ink2, 0.26), WHITE, 0.35))
    );
    fillPath(
      g,
      [
        [fx + fw * 0.06, horizon + 1],
        [fx, horizon - fw * 0.62],
        [fx + fw / 2, horizon + 1],
      ],
      css(mix(mix(ground, text, 0.14), WHITE, 0.35))
    );

    // The pyramid: its courses, each stepping in.
    const random = mulberry(7);
    for (let k = 0; k < n; k++) {
      const yb = y1 - k * c;
      const ytop = yb - c;
      const hb = half + (n - k) * run;
      const ht = hb - run;
      // The step's tread, then its face.
      fillPath(
        g,
        [
          [cx - hb, yb - c * 0.02],
          [cx + hb, yb - c * 0.02],
          [cx + hb - run * 0.5, yb - c * 0.3],
          [cx - hb + run * 0.5, yb - c * 0.3],
        ],
        css(mix(core, WHITE, 0.26))
      );
      let x = cx - ht - random() * c;
      while (x < cx + ht) {
        const len = c * (1.3 + random() * 1.1);
        const a = Math.max(cx - ht, x);
        const b = Math.min(cx + ht, x + len);
        const shade = mix(core, random() > 0.5 ? WHITE : text, 0.04 + random() * 0.08);
        fillPath(
          g,
          [
            [a, ytop],
            [b, ytop],
            [b, yb - c * 0.02],
            [a, yb - c * 0.02],
          ],
          css(mix(shade, WHITE, 0.08))
        );
        g.beginPath();
        g.moveTo(b, ytop);
        g.lineTo(b, yb);
        stroke(g, 0.2);
        x += len;
      }
      g.beginPath();
      g.moveTo(cx - ht, ytop);
      g.lineTo(cx + ht, ytop);
      stroke(g, 0.18);
    }
    // The working level: its flat top, seen a little from above.
    fillPath(
      g,
      [
        [cx - half, yt],
        [cx + half, yt],
        [cx + half - back * 0.4, yt - back],
        [cx - half + back * 0.4, yt - back],
      ],
      css(mix(core, WHITE, 0.3))
    );
    // The top course, laid from the left as far as the block's place.
    let x = cx - half + back * 0.2;
    while (x < gx - 1) {
      const len = Math.min(gx - x, bw * (0.8 + random() * 0.5));
      const shade = mix(core, random() > 0.5 ? WHITE : text, random() * 0.08);
      fillPath(
        g,
        [
          [x + back * 0.3, yt - c - back * 0.5],
          [x + len + back * 0.3, yt - c - back * 0.5],
          [x + len, yt - c],
          [x, yt - c],
        ],
        css(mix(shade, WHITE, 0.28))
      );
      stroke(g, 0.25);
      fillPath(
        g,
        [
          [x, yt - c],
          [x + len, yt - c],
          [x + len, yt],
          [x, yt],
        ],
        css(mix(shade, WHITE, 0.1))
      );
      stroke(g, 0.3);
      x += len;
    }
    // The last block's end, where the new one meets it.
    fillPath(
      g,
      [
        [gx, yt - c],
        [gx + back * 0.3, yt - c - back * 0.5],
        [gx + back * 0.3, yt - back * 0.5],
        [gx, yt],
      ],
      css(mix(core, text, 0.2))
    );
    stroke(g, 0.3);

    // The ramp, banked against the face, running off to the right.
    const foot = right + (y1 - yt) / slope;
    fillPath(
      g,
      [
        [right - c * 0.3, yt],
        [foot, y1],
        [cx + half + n * run, y1],
      ],
      css(mix(brick, WHITE, 0.06))
    );
    fillPath(
      g,
      [
        [right - c * 0.3, yt],
        [foot, y1],
        [foot + back * 0.5, y1 - back * 0.6],
        [right - c * 0.3 + back * 0.5, yt - back * 0.6],
      ],
      css(mix(brick, WHITE, 0.24))
    );
    // Its bricks, in courses.
    g.save();
    g.beginPath();
    g.moveTo(right - c * 0.3, yt);
    g.lineTo(foot, y1);
    g.lineTo(cx + half + n * run, y1);
    g.closePath();
    g.clip();
    g.strokeStyle = css(text, 0.08);
    g.lineWidth = 1;
    for (let y = yt + c * 0.35; y < y1; y += c * 0.35) {
      g.beginPath();
      g.moveTo(cx, y);
      g.lineTo(width, y);
      g.stroke();
    }
    g.restore();

    person(g, cx - half * 0.45, yt - back * 0.35, c * 1.55);

    // The ground fades into the page below; from tablet up, the near side under the text.
    const bottom = box.y + box.h;
    const below = g.createLinearGradient(0, bottom - box.h * 0.12, 0, bottom);
    below.addColorStop(0, css(ground, 0));
    below.addColorStop(1, css(ground));
    g.fillStyle = below;
    g.fillRect(0, bottom - box.h * 0.12, width, height);
    if (!box.phone) {
      const from = box.x - box.w * 0.3;
      const to = box.x + box.w * 0.1;
      const fade = g.createLinearGradient(from, 0, to, 0);
      fade.addColorStop(0, 'rgb(0 0 0 / 1)');
      fade.addColorStop(1, 'rgb(0 0 0 / 0)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = fade;
      g.fillRect(0, 0, to, height);
      g.globalCompositeOperation = 'source-over';
    }
  };

  /** The block on its sledge, its front foot at `at`, tilted by the ramp. */
  const drawBlock = (at: { x: number; y: number; tilt: number }, alpha: number) => {
    const { c, bw, back } = geometry();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(at.x, at.y);
    ctx.rotate(at.tilt);
    const lift = c * 0.16 * Math.min(1, Math.max(0, (at.x - geometry().gx) / (bw * 0.3)));
    // The sledge's runners.
    if (lift > 0.5) {
      ctx.fillStyle = css(wood);
      ctx.beginPath();
      ctx.moveTo(-c * 0.15, -lift);
      ctx.lineTo(bw + c * 0.1, -lift);
      ctx.quadraticCurveTo(bw + c * 0.3, -lift * 0.5, bw + c * 0.2, 0);
      ctx.lineTo(-c * 0.15, 0);
      ctx.closePath();
      ctx.fill();
    }
    const y = -lift;
    fillPath(
      ctx,
      [
        [back * 0.3, y - c - back * 0.5],
        [bw + back * 0.3, y - c - back * 0.5],
        [bw, y - c],
        [0, y - c],
      ],
      css(mix(core, WHITE, 0.36))
    );
    stroke(ctx, 0.35);
    fillPath(
      ctx,
      [
        [bw, y - c],
        [bw + back * 0.3, y - c - back * 0.5],
        [bw + back * 0.3, y - back * 0.5],
        [bw, y],
      ],
      css(mix(core, text, 0.2))
    );
    stroke(ctx, 0.35);
    const front = ctx.createLinearGradient(0, y - c, bw, y);
    front.addColorStop(0, css(mix(core, WHITE, 0.22)));
    front.addColorStop(1, css(mix(core, WHITE, 0.08)));
    fillPath(
      ctx,
      [
        [0, y - c],
        [bw, y - c],
        [bw, y],
        [0, y],
      ],
      front
    );
    stroke(ctx, 0.45, 1.2);
    ctx.restore();
  };

  const autoAt = (s: number) => {
    const u = s % LOOP;
    return 1 - 0.7 * ramp(u, 0.6, 6) - 0.3 * ramp(u, 6, 8);
  };
  const autoShown = (s: number) => {
    const u = s % LOOP;
    return ramp(u, 0, 0.6) * (1 - ramp(u, 10.8, 11.8));
  };

  const scene: Scene = {
    stillAt: 7.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      box = figureBox(width, height, screen);
      along = aim ?? autoAt(time);
      paintBackdrop();
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      if (aim != null) {
        along = approach(along, aim, 2.4, dt);
        shown = approach(shown, 1, 3, dt);
      } else {
        const u = time % LOOP;
        // A fresh block appears at the ramp's foot each time round.
        if (u < dt * 1.5) along = 1;
        along = approach(along, autoAt(time), 2.4, dt);
        shown = autoShown(time);
      }
      seated = along < 0.004 ? seated + dt : 0;
    },
    pointer(x, y) {
      const within = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
      canvas.style.cursor = within ? 'ew-resize' : '';
      if (!within) {
        aim = null;
        return;
      }
      const { gx } = geometry();
      aim = Math.max(0, Math.min(1, (x - gx) / (box.x + box.w - gx)));
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { c, gx, yt, bw } = geometry();
      const near = 1 - Math.min(1, along / 0.35);

      // Its place, outlined in green until it is filled.
      if (seated === 0) {
        ctx.beginPath();
        ctx.moveTo(gx, yt - c);
        ctx.lineTo(gx, yt);
        ctx.lineTo(gx + bw, yt);
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = css(accent, 0.4 + 0.55 * near);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawBlock(place(along), shown);
      if (seated > 0) {
        const glow = shown * ramp(seated, 0, 0.35) * (1 - 0.4 * ramp(seated, 1.4, 2.6));
        ctx.beginPath();
        ctx.moveTo(gx, yt - c);
        ctx.lineTo(gx, yt);
        ctx.lineTo(gx + bw, yt);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = css(accent, 0.95 * glow);
        ctx.stroke();
      }
    },
  };

  return play(canvas, scene, options);
};
