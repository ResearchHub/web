import { approach, css, figureBox, mix, rgb, WHITE, type Box } from './paint';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Rewind. One finished block stands on the sand below the pyramids, with a
 * track under it. Running the track one way runs the block's past back as
 * if it was carved: tool marks come up on it, then the rock it was cut from
 * grows back round it until it is an outcrop of layered bedrock, the block
 * a dotted outline inside, its layers level with the outcrop's. The other
 * way runs it back as if it was cast: the boards' seams come up on it, its
 * timber form closes round it, the stone in the form sinks back down, and
 * beside it a heap of crushed stone and a jar of binder fill up again. The
 * lines that would tell, layers or seams, are drawn in green.
 *
 * The pointer: across the figure, it moves the knob on the track.
 */

type Pt = [number, number];

/** The track's resting play: out to each past and back, with pauses. */
const LOOP: [number, number][] = [
  [0, 0],
  [1.4, 0],
  [4.6, -1],
  [6.6, -1],
  [8.4, 0],
  [9.8, 0],
  [13, 1],
  [15, 1],
  [16.8, 0],
];

const resting = (t: number) => {
  const period = LOOP[LOOP.length - 1][0];
  const u = t % period;
  for (let i = 1; i < LOOP.length; i++) {
    const [ta, va] = LOOP[i - 1];
    const [tb, vb] = LOOP[i];
    if (u <= tb) return va + (vb - va) * ramp(u, ta, tb);
  }
  return 0;
};

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const ink2 = rgb(options.ink2);
  const accent = rgb(options.accent);
  const sand = mix(ground, ink2, 0.28);
  const stone = mix(mix(ground, ink2, 0.5), text, 0.05);
  const top = mix(ground, ink2, 0.3);
  const rock = mix(mix(ground, ink2, 0.44), text, 0.08);
  const wood = mix(ink2, text, 0.42);
  const woodDark = mix(wood, text, 0.35);
  const wet = mix(mix(ground, ink2, 0.32), text, 0.34);
  const clay = mix(ink2, text, 0.18);
  const crushed = mix(mix(ground, ink2, 0.36), text, 0.1);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  let s = 0;
  let aim: number | null = null;

  const geometry = () => {
    const bw = box.w * (box.phone ? 0.34 : 0.28);
    const bh = bw * 0.66;
    const dz: Pt = [bw * 0.26, -bw * 0.18];
    const y1 = box.y + box.h * (box.phone ? 0.74 : 0.66);
    const x0 = box.x + box.w * 0.5 - (bw + dz[0]) / 2;
    const track = box.w * (box.phone ? 0.4 : 0.36);
    const ty = y1 + bh * (box.phone ? 0.5 : 0.62);
    return { x0, x1: x0 + bw, y0: y1 - bh, y1, bw, bh, dz, track, ty, cx: box.x + box.w * 0.5 };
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

  const drawBlock = (alpha = 1) => {
    const { x0, x1, y0, y1, dz } = geometry();
    ctx.save();
    ctx.globalAlpha = alpha;
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, css(mix(stone, WHITE, 0.1)));
    grad.addColorStop(1, css(mix(stone, text, 0.06)));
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
    edge();
    ctx.fillStyle = css(mix(stone, text, 0.24));
    path([
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x1 + dz[0], y1 + dz[1]],
      [x1, y1],
    ]);
    ctx.fill();
    edge();
    path([
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]);
    edge();
    ctx.restore();
  };

  /** Level lines across the block's front and side, at heights `hs`. */
  const drawLevels = (hs: number[], alpha: number) => {
    if (alpha <= 0) return;
    const { x0, x1, y1, dz } = geometry();
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = css(accent, 0.9 * alpha);
    for (const h of hs) {
      ctx.beginPath();
      ctx.moveTo(x0 + 1, y1 - h);
      ctx.lineTo(x1, y1 - h);
      ctx.lineTo(x1 + dz[0], y1 + dz[1] - h);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  };

  /* Back as if carved ------------------------------------------------------------- */

  const outcrop = (grow: number): Pt[] => {
    const { x0, x1, y0, y1, bw, bh, dz } = geometry();
    const random = mulberry(9);
    const m = bw * 0.5 * grow;
    const l = x0 - m * 1.1;
    const r = x1 + dz[0] + m * 1.2;
    const t = y0 + dz[1] - m * 0.7;
    // Layered rock weathers in steps: one ledge per layer, narrowing upward,
    // never inside the block it holds.
    const step = bh * 0.22;
    const levels = Math.max(1, Math.ceil((y1 - t) / step));
    const left: Pt[] = [];
    const right: Pt[] = [];
    let wl = 0;
    let wr = 0;
    for (let j = 0; j < levels; j++) {
      const yb = y1 - j * step;
      const yt = Math.max(t, yb - step * (0.7 + random() * 0.6));
      // Each side steps in by its own uneven amount, so no two ledges match.
      wl += (r - l) * (0.02 + random() * 0.1) * (j / levels + 0.2);
      wr += (r - l) * (0.02 + random() * 0.1) * (j / levels + 0.2);
      let xl = l + wl + (random() - 0.5) * m * 0.5;
      let xr = r - wr + (random() - 0.5) * m * 0.5;
      if (yt > y0 + dz[1] - 2) {
        xl = Math.min(xl, x0 - m * 0.3 - 2);
        xr = Math.max(xr, x1 + dz[0] + m * 0.3 + 2);
      }
      const lean = m * (0.05 + random() * 0.2);
      left.push([xl, yb], [xl + lean, yt]);
      right.push([xr, yb], [xr - lean * (0.5 + random()), yt]);
    }
    return [...left, ...right.reverse()];
  };

  const drawCarvedPast = (d: number) => {
    const { x0, x1, y0, y1, bw, bh, dz } = geometry();
    const marks = ramp(d, 0, 0.18);
    const grow = ramp(d, 0.18, 1);
    const layerHs = [0.18, 0.4, 0.62, 0.84].map((k) => k * bh);
    if (grow > 0) {
      const pts = outcrop(grow);
      path(pts);
      const grad = ctx.createLinearGradient(x0 - bw * 0.5, y0 - bh, x1 + bw * 0.5, y1);
      grad.addColorStop(0, css(mix(rock, WHITE, 0.14)));
      grad.addColorStop(1, css(mix(rock, text, 0.12)));
      ctx.fillStyle = grad;
      ctx.fill();
      edge(0.55, 1.4);
      // The rock's layers run right through it, the block's among them.
      ctx.save();
      path(pts);
      ctx.clip();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(text, 0.22 * grow);
      for (let h = bh * 0.18; h < bh * 2.4; h += bh * 0.22) {
        ctx.beginPath();
        ctx.moveTo(x0 - bw, y1 - h);
        ctx.lineTo(x1 + bw * 1.2, y1 - h);
        ctx.stroke();
      }
      ctx.restore();
    }
    // The block: plain, then marked, then only an outline in the rock.
    drawBlock(1 - grow * 0.92);
    if (grow > 0) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.globalAlpha = grow;
      path([
        [x0, y1],
        [x0, y0],
        [x0 + dz[0], y0 + dz[1]],
        [x1 + dz[0], y0 + dz[1]],
        [x1 + dz[0], y1 + dz[1]],
        [x1, y1],
      ]);
      edge(0.5, 1.3);
      ctx.restore();
    }
    if (marks > 0) {
      const random = mulberry(14);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(text, 0.24 * marks * (1 - grow));
      for (let k = 0; k < 18; k++) {
        const x = x0 + 5 + random() * (x1 - x0 - 12);
        const y = y0 + 5 + random() * (y1 - y0 - 12);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 6, y + 4);
        ctx.stroke();
      }
    }
    drawLevels(layerHs, Math.max(marks * 0.4, grow));
  };

  /* Back as if cast ----------------------------------------------------------------- */

  const drawCastPast = (d: number) => {
    const { x0, x1, y0, y1, bw, bh, dz } = geometry();
    const seams = ramp(d, 0, 0.18);
    const rise = ramp(d, 0.12, 0.34);
    const level = 1 - ramp(d, 0.38, 0.84);
    const wetness = ramp(d, 0.34, 0.46);
    const heap = ramp(d, 0.42, 0.92);
    const seamHs = [0.25, 0.5, 0.75].map((k) => k * bh);
    const b = bw * 0.06;

    // The heap and the jar, left of it, filling as the form empties.
    if (heap > 0) {
      const hx = x0 - bw * 0.42;
      const hw = bw * 0.36;
      const hh = bh * 0.55 * heap;
      ctx.fillStyle = css(text, 0.12);
      ctx.beginPath();
      ctx.ellipse(hx + hw * 0.1, y1 + 2, hw * 1.1, hw * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - hw, y1);
      ctx.quadraticCurveTo(hx - hw * 0.3, y1 - hh * 1.3, hx, y1 - hh);
      ctx.quadraticCurveTo(hx + hw * 0.4, y1 - hh * 1.25, hx + hw, y1);
      ctx.closePath();
      ctx.fillStyle = css(crushed);
      ctx.fill();
      edge(0.55, 1.3);
      ctx.save();
      ctx.clip();
      const random = mulberry(3);
      ctx.lineWidth = 1;
      ctx.strokeStyle = css(text, 0.35);
      for (let k = 0; k < 14; k++) {
        const px = hx + (random() - 0.5) * hw * 1.7;
        const py = y1 - random() * bh * 0.55;
        const r = bw * (0.012 + random() * 0.014);
        path([
          [px - r, py],
          [px - r * 0.2, py - r * 0.8],
          [px + r, py - r * 0.2],
          [px + r * 0.3, py + r * 0.6],
        ]);
        ctx.fillStyle = css(mix(crushed, WHITE, random() * 0.25));
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      const jx = x1 + dz[0] + bw * 0.42;
      const jh = bh * 0.7 * (0.6 + 0.4 * heap);
      const jw = jh * 0.6;
      ctx.save();
      ctx.globalAlpha = heap;
      ctx.beginPath();
      ctx.moveTo(jx - jw * 0.22, y1);
      ctx.bezierCurveTo(
        jx - jw * 0.7,
        y1 - jh * 0.3,
        jx - jw * 0.62,
        y1 - jh * 0.78,
        jx - jw * 0.22,
        y1 - jh * 0.86
      );
      ctx.lineTo(jx - jw * 0.26, y1 - jh);
      ctx.lineTo(jx + jw * 0.26, y1 - jh);
      ctx.lineTo(jx + jw * 0.22, y1 - jh * 0.86);
      ctx.bezierCurveTo(
        jx + jw * 0.62,
        y1 - jh * 0.78,
        jx + jw * 0.7,
        y1 - jh * 0.3,
        jx + jw * 0.22,
        y1
      );
      ctx.closePath();
      const body = ctx.createLinearGradient(jx - jw * 0.6, 0, jx + jw * 0.6, 0);
      body.addColorStop(0, css(mix(clay, WHITE, 0.18)));
      body.addColorStop(1, css(mix(clay, text, 0.22)));
      ctx.fillStyle = body;
      ctx.fill();
      edge(0.6, 1.4);
      ctx.beginPath();
      ctx.ellipse(jx, y1 - jh, jw * 0.26, jw * 0.08, 0, 0, Math.PI * 2);
      ctx.fillStyle = css(wet);
      ctx.fill();
      edge(0.6, 1.2);
      ctx.restore();
    }

    if (level >= 1 && rise <= 0) {
      drawBlock();
      drawLevels(seamHs, seams);
      return;
    }

    // Inside the form: its dark back, and the stone at its level.
    const rimY = y0 - b * 0.6;
    const opening: Pt[] = [
      [x0 - b, rimY],
      [x1 + b, rimY],
      [x1 + b + dz[0], rimY + dz[1]],
      [x0 - b + dz[0], rimY + dz[1]],
    ];
    if (rise >= 1) {
      path(opening);
      ctx.fillStyle = css(woodDark);
      ctx.fill();
      if (level > 0) {
        const sy = y1 - level * (y1 - y0);
        ctx.save();
        path(opening);
        ctx.clip();
        ctx.fillStyle = css(mix(top, wet, wetness));
        path([
          [x0 - b, sy],
          [x1 + b, sy],
          [x1 + b + dz[0], sy + dz[1]],
          [x0 - b + dz[0], sy + dz[1]],
        ]);
        ctx.fill();
        if (wetness > 0) {
          ctx.fillStyle = css(WHITE, 0.3 * wetness);
          ctx.beginPath();
          ctx.ellipse(
            (x0 + x1) / 2 + dz[0] * 0.5,
            sy + dz[1] * 0.5,
            bw * 0.22,
            Math.abs(dz[1]) * 0.18,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.restore();
      }
      path(opening);
      edge(0.5, 1.2);
    } else {
      drawBlock();
      drawLevels(seamHs, seams);
    }

    // The boards, rising from the sand to close round it.
    const fh = (y1 - rimY) * rise;
    if (fh > 1) {
      const fy = y1 - fh;
      // Right side, in shade.
      ctx.fillStyle = css(woodDark);
      path([
        [x1 + b, fy],
        [x1 + b + dz[0], fy + dz[1]],
        [x1 + b + dz[0], y1 + dz[1]],
        [x1 + b, y1],
      ]);
      ctx.fill();
      edge(0.6, 1.4);
      // Front: boards across, two battens; the seams match the block's.
      ctx.fillStyle = css(wood);
      ctx.fillRect(x0 - b, fy, x1 - x0 + 2 * b, fh);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(woodDark, 0.85);
      for (const h of seamHs) {
        if (y1 - h < fy) continue;
        ctx.beginPath();
        ctx.moveTo(x0 - b, y1 - h);
        ctx.lineTo(x1 + b, y1 - h);
        ctx.stroke();
      }
      ctx.fillStyle = css(mix(wood, WHITE, 0.08));
      for (const x of [x0 + bw * 0.16, x1 - bw * 0.16]) {
        ctx.fillRect(x - b * 0.6, fy, b * 1.2, fh);
        ctx.strokeRect(x - b * 0.6, fy, b * 1.2, fh);
      }
      ctx.beginPath();
      ctx.rect(x0 - b, fy, x1 - x0 + 2 * b, fh);
      edge(0.6, 1.4);
    }
  };

  /* The track ---------------------------------------------------------------------- */

  const drawTrack = () => {
    const { cx, track, ty } = geometry();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - track, ty);
    ctx.lineTo(cx + track, ty);
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(text, 0.18);
    ctx.stroke();
    // How far into a past it has run.
    ctx.beginPath();
    ctx.moveTo(cx, ty);
    ctx.lineTo(cx + s * track, ty);
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(text, 0.55);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = css(text, 0.35);
    for (const x of [cx - track, cx, cx + track]) {
      ctx.beginPath();
      ctx.moveTo(x, ty - 6);
      ctx.lineTo(x, ty + 6);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    const r = box.phone ? 9 : 11;
    const kx = cx + s * track;
    ctx.fillStyle = css(text, 0.12);
    ctx.beginPath();
    ctx.arc(kx + 1, ty + 2, r + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kx, ty, r, 0, Math.PI * 2);
    ctx.fillStyle = css(WHITE);
    ctx.fill();
    edge(0.45, 1.4);
    // A rewind mark on the knob, pointing the way it runs.
    const dir = s < -0.02 ? -1 : s > 0.02 ? 1 : 0;
    ctx.fillStyle = css(text, 0.7);
    if (dir === 0) {
      ctx.beginPath();
      ctx.arc(kx, ty, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (const off of [-0.18, 0.28]) {
        path([
          [kx + dir * r * (off + 0.3), ty],
          [kx + dir * r * (off - 0.12), ty - r * 0.36],
          [kx + dir * r * (off - 0.12), ty + r * 0.36],
        ]);
        ctx.fill();
      }
    }
  };

  /* The setting and play ---------------------------------------------------------- */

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
    const horizon = y1 - bh * (box.phone ? 1.4 : 1.8);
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
    pyramid(box.x + box.w * 0.84, box.w * 0.22, 0.45);
    pyramid(box.x + box.w * 0.24, box.w * 0.3, 0.32);
    const sandGrad = g.createLinearGradient(0, horizon, 0, box.y + box.h);
    sandGrad.addColorStop(0, css(mix(sand, WHITE, 0.15)));
    sandGrad.addColorStop(0.5, css(sand));
    sandGrad.addColorStop(1, css(ground));
    g.fillStyle = sandGrad;
    g.fillRect(0, horizon, width, box.y + box.h - horizon + 2);
    g.fillStyle = css(ground);
    g.fillRect(0, box.y + box.h, width, height);
    const shadow = g.createRadialGradient(x1, y1, 2, x1, y1, bw * 0.7);
    shadow.addColorStop(0, css(text, 0.2));
    shadow.addColorStop(1, css(text, 0));
    g.fillStyle = shadow;
    g.beginPath();
    g.ellipse((x0 + x1) / 2 + bw * 0.28, y1 + 2, bw * 0.72, bw * 0.08, 0, 0, Math.PI * 2);
    g.fill();
  };

  const labels = () => {
    const { cx, track, ty } = geometry();
    const y = ty + (box.phone ? 12 : 16);
    options.onLabels?.([
      { id: 'carved', x: cx - track, y },
      { id: 'cast', x: cx + track, y },
    ]);
  };

  const scene: Scene = {
    stillAt: 5,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      box = figureBox(width, height, visible);
      paintBackdrop();
      labels();
    },
    step(dt) {
      time += dt;
      s = approach(s, aim ?? resting(time), aim == null ? 4 : 3, dt);
    },
    pointer(x, y) {
      const { cx, track } = geometry();
      const inside = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
      aim = inside ? Math.max(-1, Math.min(1, (x - cx) / track)) : null;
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
      if (s < 0) drawCarvedPast(-s);
      else drawCastPast(s);
      drawTrack();
    },
  };

  return play(canvas, scene, options);
};
