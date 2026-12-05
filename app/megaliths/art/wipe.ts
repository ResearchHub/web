import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Quarry or form. One block, and a line down the picture that splits two
 * worlds it might have come from. On one side it is carved: it stands half
 * cut out of a quarry terrace, a channel round its foot, chips and a
 * pounding stone on the floor, and the rock's layers run across its faces
 * and on into the quarry face behind. On the other it is cast: it stands
 * where its timber form was struck, the front board fallen flat, a jar of
 * binder by it, and the boards' seams are printed on its faces, level with
 * the seams of the board still standing behind. The lines that would decide
 * it, layers or seams, are drawn in green.
 *
 * The pointer: across the figure, it moves the line.
 */

type Pt = [number, number];

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const ink2 = rgb(options.ink2);
  const accent = rgb(options.accent);
  const sand = mix(ground, ink2, 0.28);
  const rock = mix(mix(ground, ink2, 0.46), text, 0.05);
  const rockTop = mix(mix(ground, ink2, 0.24), WHITE, 0.12);
  const floor = mix(mix(ground, ink2, 0.2), WHITE, 0.1);
  const stone = mix(mix(ground, ink2, 0.5), text, 0.05);
  const wood = mix(ink2, text, 0.42);
  const woodDark = mix(wood, text, 0.35);
  const woodLit = mix(wood, WHITE, 0.12);
  const clay = mix(ink2, text, 0.18);
  const binder = mix(mix(ground, ink2, 0.34), text, 0.2);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  let line = 0;
  let aim: number | null = null;

  const geometry = () => {
    const bw = box.w * (box.phone ? 0.42 : 0.34);
    const bh = bw * 0.64;
    const dz: Pt = [bw * 0.28, -bw * 0.19];
    const y1 = box.y + box.h * (box.phone ? 0.84 : 0.74);
    const x0 = box.x + box.w * 0.5 - (bw + dz[0]) / 2;
    return { x0, x1: x0 + bw, y0: y1 - bh, y1, bw, bh, dz, back: y1 + dz[1] };
  };

  /** Where the line rests when no one is pointing: it sways, and lingers at each side. */
  const sway = (t: number) => {
    const s = Math.sin(t * 0.33);
    return box.x + box.w * (0.5 + 0.28 * Math.sign(s) * Math.pow(Math.abs(s), 0.6));
  };

  const path = (pts: Pt[]) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
  };

  const edge = (alpha = 0.55, w = 1.4) => {
    ctx.lineJoin = 'round';
    ctx.lineWidth = w;
    ctx.strokeStyle = css(text, alpha);
    ctx.stroke();
  };

  /** Left of this, a world fades into the page (from tablet up, the text is there). */
  const fadeFrom = () => (box.phone ? 0 : box.x - box.w * 0.08);
  const faded = (colour: Rgb) => {
    const x = fadeFrom();
    const grad = ctx.createLinearGradient(x, 0, x + box.w * 0.22, 0);
    grad.addColorStop(0, css(colour, 0));
    grad.addColorStop(1, css(colour));
    return grad;
  };

  /** The block's three faces, in the given colours. */
  const drawBlock = (front: Rgb, top: Rgb) => {
    const { x0, x1, y0, y1, dz } = geometry();
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, css(mix(front, WHITE, 0.1)));
    grad.addColorStop(1, css(mix(front, text, 0.05)));
    ctx.fillStyle = grad;
    path([
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]);
    ctx.fill();
    edge();
    ctx.fillStyle = css(top);
    path([
      [x0, y0],
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x0 + dz[0], y0 + dz[1]],
    ]);
    ctx.fill();
    edge();
    ctx.fillStyle = css(mix(front, text, 0.24));
    path([
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x1 + dz[0], y1 + dz[1]],
      [x1, y1],
    ]);
    ctx.fill();
    edge();
  };

  /**
   * Level lines at heights `hs` (from the ground) across the block's front
   * and side, running on along the plane behind it for a while and fading:
   * the rock's layers, or the boards' seams.
   */
  const drawLevels = (hs: number[], onward: number) => {
    const { x0, x1, y1, back, dz, bh } = geometry();
    ctx.lineCap = 'round';
    for (const h of hs) {
      if (h < bh) {
        ctx.beginPath();
        ctx.moveTo(x0 + 1, y1 - h);
        ctx.lineTo(x1, y1 - h);
        ctx.lineTo(x1 + dz[0], back - h);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = css(accent, 0.9);
        ctx.stroke();
      }
      const from = x1 + dz[0];
      const grad = ctx.createLinearGradient(from, 0, from + onward, 0);
      grad.addColorStop(0, css(accent, 0.85));
      grad.addColorStop(1, css(accent, 0));
      ctx.beginPath();
      ctx.moveTo(from, back - h);
      ctx.lineTo(from + onward, back - h);
      ctx.lineWidth = 2;
      ctx.strokeStyle = grad;
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  };

  /* Carved: half cut from a quarry terrace. ------------------------------------ */

  const layers = () => {
    const { bh } = geometry();
    return [0.17, 0.39, 0.6, 0.82, 1.04, 1.26].map((k) => k * bh);
  };

  const drawQuarry = () => {
    const { x0, x1, y0, y1, bw, bh, dz, back } = geometry();
    const left = fadeFrom();
    const bottom = box.y + box.h;
    const top = back - bh * 1.5;
    // The quarry floor, worked flat, fading into the page below.
    ctx.fillStyle = faded(floor);
    ctx.fillRect(left, back, width - left, bottom - back);
    const below = ctx.createLinearGradient(0, bottom - bh * 0.5, 0, bottom);
    below.addColorStop(0, css(ground, 0));
    below.addColorStop(1, css(ground));
    ctx.fillStyle = below;
    ctx.fillRect(left, bottom - bh * 0.5, width - left, bh * 0.5 + 1);
    // The terrace behind: its top, and its face with the rock's layers.
    ctx.fillStyle = faded(rockTop);
    ctx.fillRect(left, top - bh * 0.24, width - left, bh * 0.24);
    ctx.fillStyle = faded(rock);
    ctx.fillRect(left, top, width - left, back - top);
    const shade = ctx.createLinearGradient(0, top, 0, back);
    shade.addColorStop(0, css(WHITE, 0.12));
    shade.addColorStop(1, css(text, 0.08));
    ctx.fillStyle = shade;
    ctx.fillRect(left, top, width - left, back - top);
    ctx.lineWidth = 1.2;
    for (const h of layers()) {
      ctx.beginPath();
      ctx.moveTo(left, back - h);
      ctx.lineTo(width, back - h);
      ctx.strokeStyle = faded(mix(rock, text, 0.3));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(width, top);
    ctx.strokeStyle = faded(mix(rock, text, 0.5));
    ctx.stroke();
    // The channel cut round the block's foot.
    const e = bw * 0.06;
    path([
      [x0 - e, y1 + e * 0.6],
      [x1 + e * 0.4, y1 + e * 0.6],
      [x1 + dz[0] + e, back],
      [x0 + dz[0] - e, back],
    ]);
    ctx.fillStyle = css(mix(rock, text, 0.55));
    ctx.fill();
    drawBlock(rock, rockTop);
    drawLevels(layers(), bw * 0.7);
    // The marks of the work on its faces.
    const random = mulberry(12);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = css(text, 0.2);
    for (let k = 0; k < 22; k++) {
      const x = x0 + 6 + random() * (x1 - x0 - 14);
      const y = y0 + 6 + random() * (y1 - y0 - 14);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 6, y + 4);
      ctx.stroke();
    }
    // Chips on the floor, and the hard round stone that pounded them off.
    for (let k = 0; k < 5; k++) {
      const cx = x0 - bw * 0.05 + random() * bw * 0.5;
      const cy = y1 + bh * (0.14 + random() * 0.18);
      const s = bw * (0.018 + random() * 0.02);
      path([
        [cx - s, cy],
        [cx - s * 0.2, cy - s * 0.8],
        [cx + s, cy - s * 0.3],
        [cx + s * 0.5, cy + s * 0.4],
      ]);
      ctx.fillStyle = css(rockTop);
      ctx.fill();
      edge(0.45, 1);
    }
    const r = bw * 0.075;
    const px = x0 - bw * 0.2;
    const py = y1 + bh * 0.2;
    ctx.fillStyle = css(text, 0.15);
    ctx.beginPath();
    ctx.ellipse(px + r * 0.4, py + r * 0.9, r * 1.1, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    const ball = ctx.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r);
    ball.addColorStop(0, css(mix(text, WHITE, 0.45)));
    ball.addColorStop(1, css(mix(text, ink2, 0.15)));
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    edge(0.6, 1.2);
  };

  /* Cast: where its form was struck. --------------------------------------------- */

  const seams = () => {
    const { bh } = geometry();
    return [0.25, 0.5, 0.75].map((k) => k * bh);
  };

  /** A flat board lying on the ground: its corners, near edge first, and its plank seams. */
  const drawLying = (near0: Pt, near1: Pt, depth: Pt, boards: number) => {
    const { bw } = geometry();
    const t = bw * 0.03;
    const far0: Pt = [near0[0] + depth[0], near0[1] + depth[1]];
    const far1: Pt = [near1[0] + depth[0], near1[1] + depth[1]];
    // Its near edge, showing the boards' thickness.
    path([near0, near1, [near1[0], near1[1] + t], [near0[0], near0[1] + t]]);
    ctx.fillStyle = css(woodDark);
    ctx.fill();
    edge(0.55, 1.2);
    path([near0, near1, far1, far0]);
    ctx.fillStyle = css(woodLit);
    ctx.fill();
    edge(0.55, 1.4);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = css(woodDark, 0.8);
    for (let k = 1; k < boards; k++) {
      const f = k / boards;
      ctx.beginPath();
      ctx.moveTo(near0[0] + depth[0] * f, near0[1] + depth[1] * f);
      ctx.lineTo(near1[0] + depth[0] * f, near1[1] + depth[1] * f);
      ctx.stroke();
    }
  };

  const drawForm = () => {
    const { x0, x1, y0, y1, bw, bh, dz, back } = geometry();
    const b = bw * 0.05;
    // The back board, still standing, its seams level with the block's.
    const bx0 = x0 + dz[0] - b;
    const bx1 = x1 + dz[0] + b * 2.5;
    const top = back - bh - b * 1.6;
    ctx.fillStyle = css(wood);
    ctx.fillRect(bx0, top, bx1 - bx0, back - top);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = css(woodDark, 0.85);
    for (const h of seams()) {
      ctx.beginPath();
      ctx.moveTo(bx0, back - h);
      ctx.lineTo(bx1, back - h);
      ctx.stroke();
    }
    ctx.fillStyle = css(woodLit);
    for (const x of [bx0 + b * 1.4, bx1 - b * 1.4]) {
      ctx.fillRect(x - b * 0.6, top - b * 0.4, b * 1.2, back - top + b * 0.4);
      ctx.strokeRect(x - b * 0.6, top - b * 0.4, b * 1.2, back - top + b * 0.4);
    }
    path([
      [bx0, top],
      [bx1, top],
      [bx1, back],
      [bx0, back],
    ]);
    edge(0.6, 1.4);
    // A tamping pole leant on it.
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1 + bw * 0.52, y1 - bh * 0.02);
    ctx.lineTo(bx1 - b * 0.2, top - bh * 0.32);
    ctx.lineWidth = b * 0.9;
    ctx.strokeStyle = css(text, 0.55);
    ctx.stroke();
    ctx.lineWidth = b * 0.6;
    ctx.strokeStyle = css(woodLit);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // The side board, laid down beside it.
    const sideNear: Pt = [x1 + bw * 0.12, y1 + bh * 0.08];
    drawLying(sideNear, [sideNear[0] + bh * 0.95, sideNear[1]], [dz[0] * 0.95, dz[1] * 0.95], 4);

    drawBlock(stone, mix(stone, WHITE, 0.3));
    drawLevels(seams(), bw * 0.5);
    // A few small holes where air was caught against the boards.
    const random = mulberry(6);
    for (let k = 0; k < 7; k++) {
      const x = x0 + 8 + random() * (x1 - x0 - 16);
      const y = y0 + 6 + random() * (y1 - y0 - 12);
      const r = 1.6 + random() * 2.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = css(mix(stone, text, 0.5));
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(accent, 0.85);
      ctx.stroke();
    }
    // The front board, fallen flat toward us.
    const k = 0.9;
    const far0: Pt = [x0 - b, y1 + 3];
    const far1: Pt = [x1 + b, y1 + 3];
    drawLying(
      [far0[0] - dz[0] * k, far0[1] - dz[1] * k],
      [far1[0] - dz[0] * k, far1[1] - dz[1] * k],
      [dz[0] * k, dz[1] * k],
      4
    );
    // The jar of binder, a drip down its side.
    const jx = x0 - bw * 0.28;
    const jy = y1 + bh * 0.06;
    const jh = bh * 0.62;
    const jw = jh * 0.62;
    ctx.fillStyle = css(text, 0.14);
    ctx.beginPath();
    ctx.ellipse(jx + jw * 0.25, jy + 2, jw * 0.6, jw * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(jx - jw * 0.22, jy);
    ctx.bezierCurveTo(
      jx - jw * 0.7,
      jy - jh * 0.3,
      jx - jw * 0.62,
      jy - jh * 0.78,
      jx - jw * 0.22,
      jy - jh * 0.86
    );
    ctx.lineTo(jx - jw * 0.26, jy - jh);
    ctx.lineTo(jx + jw * 0.26, jy - jh);
    ctx.lineTo(jx + jw * 0.22, jy - jh * 0.86);
    ctx.bezierCurveTo(
      jx + jw * 0.62,
      jy - jh * 0.78,
      jx + jw * 0.7,
      jy - jh * 0.3,
      jx + jw * 0.22,
      jy
    );
    ctx.closePath();
    const body = ctx.createLinearGradient(jx - jw * 0.6, 0, jx + jw * 0.6, 0);
    body.addColorStop(0, css(mix(clay, WHITE, 0.18)));
    body.addColorStop(1, css(mix(clay, text, 0.22)));
    ctx.fillStyle = body;
    ctx.fill();
    edge(0.6, 1.4);
    ctx.beginPath();
    ctx.ellipse(jx, jy - jh, jw * 0.26, jw * 0.08, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(binder);
    ctx.fill();
    edge(0.6, 1.2);
    ctx.beginPath();
    ctx.moveTo(jx + jw * 0.12, jy - jh * 0.98);
    ctx.quadraticCurveTo(jx + jw * 0.3, jy - jh * 0.85, jx + jw * 0.34, jy - jh * 0.64);
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(binder);
    ctx.stroke();
    ctx.lineCap = 'butt';
  };

  /* The setting, the line, and play ---------------------------------------------- */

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
    const { y1, bh } = geometry();
    const horizon = y1 - bh * (box.phone ? 1.55 : 1.85);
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
    pyramid(box.x + box.w * 0.86, box.w * 0.2, 0.45);
    pyramid(box.x + box.w * 0.62, box.w * 0.32, 0.3);
    const sandGrad = g.createLinearGradient(0, horizon, 0, box.y + box.h);
    sandGrad.addColorStop(0, css(mix(sand, WHITE, 0.15)));
    sandGrad.addColorStop(0.5, css(sand));
    sandGrad.addColorStop(1, css(ground));
    g.fillStyle = sandGrad;
    g.fillRect(0, horizon, width, box.y + box.h - horizon + 2);
    g.fillStyle = css(ground);
    g.fillRect(0, box.y + box.h, width, height);
  };

  const backdropAgain = () => {
    if (!backdrop) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(backdrop, 0, 0);
    ctx.restore();
  };

  const drawLine = () => {
    const { y1, bh } = geometry();
    const top = box.y + box.h * 0.02;
    const bottom = box.y + box.h * 0.98;
    ctx.beginPath();
    ctx.moveTo(line, top);
    ctx.lineTo(line, bottom);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = css(text, 0.2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = css(WHITE, 0.95);
    ctx.stroke();
    // Its handle, with an arrow each way.
    const hy = y1 + bh * (box.phone ? 0.3 : 0.42);
    const r = box.phone ? 11 : 14;
    ctx.beginPath();
    ctx.arc(line, hy, r, 0, Math.PI * 2);
    ctx.fillStyle = css(WHITE);
    ctx.fill();
    edge(0.35, 1.2);
    ctx.fillStyle = css(text, 0.75);
    for (const s of [-1, 1]) {
      path([
        [line + s * r * 0.62, hy],
        [line + s * r * 0.2, hy - r * 0.36],
        [line + s * r * 0.2, hy + r * 0.36],
      ]);
      ctx.fill();
    }
  };

  const labels = () => {
    const { y1, bh } = geometry();
    const y = y1 + bh * (box.phone ? 0.1 : 0.2);
    options.onLabels?.([
      { id: 'carved', x: box.x + box.w * (box.phone ? 0.13 : 0.1), y },
      { id: 'cast', x: box.x + box.w * (box.phone ? 0.87 : 0.9), y },
    ]);
  };

  const scene: Scene = {
    stillAt: 0.2,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      box = figureBox(width, height, visible);
      line = aim ?? sway(time);
      paintBackdrop();
      labels();
    },
    step(dt) {
      time += dt;
      line = approach(line, aim ?? sway(time), aim == null ? 1.2 : 3, dt);
    },
    pointer(x, y) {
      const inside = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
      aim = inside ? Math.min(box.x + box.w * 0.8, Math.max(box.x + box.w * 0.2, x)) : null;
      canvas.style.cursor = inside ? 'ew-resize' : '';
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, line, height);
      ctx.clip();
      drawQuarry();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(line, 0, width - line, height);
      ctx.clip();
      backdropAgain();
      drawForm();
      ctx.restore();
      drawLine();
    },
  };

  return play(canvas, scene, options);
};
