import { css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Two pasts. Two dressed blocks stand side by side on the sand below the
 * pyramids, the same size, the same stone. Each in turn shows how it might
 * have come to be: the left one is poured, a timber form filled from a
 * chute until the stone sets and the boards fall away; the right one is
 * carved, split out of a mass of bedrock a piece at a time. Both end as the
 * same block, which is the question the page asks. A word under each names
 * its past.
 *
 * The pointer: hovering a block plays its past again, at once.
 */

type Pt = [number, number];

/** How long one past takes to play, in seconds. */
const PLAY = 6;
/** Seconds between a block's plays when no one is pointing. */
const EVERY = 12;

interface Past {
  id: 'cast' | 'carved';
  /** 0 to 1 through its play; 1 at rest. */
  p: number;
  /** When it next plays on its own. */
  next: number;
}

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const ink2 = rgb(options.ink2);
  const sand = mix(ground, ink2, 0.28);
  const front = mix(mix(ground, ink2, 0.52), text, 0.06);
  const top = mix(ground, ink2, 0.3);
  const side = mix(front, text, 0.24);
  const wood = mix(ink2, text, 0.42);
  const woodDark = mix(wood, text, 0.35);
  const wet = mix(mix(ground, ink2, 0.32), text, 0.34);
  const rock = mix(front, text, 0.12);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  let hovered: Past['id'] | null = null;

  // Open part-way into both plays: the pour under way, the first piece off.
  const pasts: Past[] = [
    { id: 'cast', p: 0.2, next: EVERY - PLAY * 0.8 },
    { id: 'carved', p: 0.08, next: EVERY * 1.5 },
  ];

  /** A block's place: the front face's corners, and the depth as a shift up and right. */
  const geometry = (id: Past['id']) => {
    const bw = box.w * 0.25;
    const bh = bw * 0.68;
    const dz: Pt = [bw * 0.24, -bw * 0.17];
    const base = box.y + box.h * (box.phone ? 0.86 : 0.72);
    const cx = box.x + box.w * (id === 'cast' ? 0.24 : box.phone ? 0.72 : 0.7);
    const x0 = cx - bw / 2 - dz[0] / 2;
    return { x0, x1: x0 + bw, y0: base - bh, y1: base, bw, bh, dz };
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

  /** The dressed block, as both pasts leave it. `marks` lays faint tool marks over it. */
  const drawBlock = (id: Past['id'], marks = 0, tint: Rgb | null = null, tintAmount = 0) => {
    const { x0, x1, y0, y1, dz } = geometry(id);
    const f = tint ? mix(front, tint, tintAmount) : front;
    const t = tint ? mix(top, tint, tintAmount) : top;
    const s = tint ? mix(side, tint, tintAmount) : side;
    // Front.
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, css(mix(f, WHITE, 0.1)));
    grad.addColorStop(1, css(mix(f, text, 0.06)));
    ctx.fillStyle = grad;
    path([
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]);
    ctx.fill();
    edge();
    // Top.
    ctx.fillStyle = css(t);
    path([
      [x0, y0],
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x0 + dz[0], y0 + dz[1]],
    ]);
    ctx.fill();
    edge();
    // Right side, in shade.
    ctx.fillStyle = css(s);
    path([
      [x1, y0],
      [x1 + dz[0], y0 + dz[1]],
      [x1 + dz[0], y1 + dz[1]],
      [x1, y1],
    ]);
    ctx.fill();
    edge();
    if (marks > 0) {
      ctx.save();
      path([
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
      ctx.clip();
      ctx.strokeStyle = css(text, 0.22 * marks);
      ctx.lineWidth = 1.2;
      const random = mulberry(id === 'cast' ? 3 : 8);
      if (id === 'cast') {
        // The boards' grain, printed on the face.
        for (let k = 1; k < 4; k++) {
          const y = y0 + ((y1 - y0) * k) / 4 + (random() - 0.5) * 2;
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x1, y);
          ctx.stroke();
        }
      } else {
        // Chisel strokes, slanting.
        for (let k = 0; k < 16; k++) {
          const x = x0 + random() * (x1 - x0);
          const y = y0 + random() * (y1 - y0);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 7, y + 5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  };

  /* Cast: a timber form, filled from a chute, then struck. ------------------ */

  const drawCast = (p: number) => {
    const { x0, x1, y0, y1, bh, dz } = geometry('cast');
    const b = Math.max(4, (x1 - x0) * 0.06);
    const fallAt = 0.66;
    const level = ramp(p, 0.14, 0.56);
    const set = ramp(p, 0.56, 0.66);
    // Where the form's boards are: they drop into place at the start.
    const drop = (1 - ramp(p, 0, 0.1)) * -bh * 0.5;
    const formAlpha = ramp(p, 0, 0.08);

    if (p >= fallAt) {
      // The stone has set: the block stands, with the boards' grain on it at first.
      drawBlock('cast', 1 - ramp(p, 0.8, 1), wet, 1 - set);
      // The boards fall away: the front one flat onto the sand, the side one outward.
      const fall = ramp(p, fallAt, 0.84);
      const gone = 1 - ramp(p, 0.8, 0.92);
      if (gone > 0) {
        ctx.save();
        ctx.globalAlpha = gone;
        const h = (y1 - y0 + b) * (1 - fall * 0.9);
        const shift = fall * bh * 0.18;
        drawFront(x0 - b, y1 + shift - h, x1 + b, y1 + shift, b);
        ctx.translate(fall * b * 5, fall * b * 1.5);
        drawRight(x1 + b, y0 - b * 0.5, dz, y1 - y0 + b * 0.5);
        ctx.restore();
      }
      return;
    }

    ctx.save();
    ctx.globalAlpha = formAlpha;
    ctx.translate(0, drop);
    // The open top of the form: its dark inside, and the stone rising in it.
    const rimY = y0 - b * 0.5;
    const opening: Pt[] = [
      [x0 - b, rimY],
      [x1 + b, rimY],
      [x1 + b + dz[0], rimY + dz[1]],
      [x0 - b + dz[0], rimY + dz[1]],
    ];
    path(opening);
    ctx.fillStyle = css(woodDark);
    ctx.fill();
    if (level > 0) {
      ctx.save();
      path(opening);
      ctx.clip();
      const sy = y1 - level * (y1 - y0);
      const colour = mix(wet, top, set);
      ctx.fillStyle = css(colour);
      path([
        [x0 - b, sy],
        [x1 + b, sy],
        [x1 + b + dz[0], sy + dz[1]],
        [x0 - b + dz[0], sy + dz[1]],
      ]);
      ctx.fill();
      // A wet sheen while it is liquid.
      if (set < 1) {
        ctx.fillStyle = css(WHITE, 0.28 * (1 - set));
        ctx.beginPath();
        ctx.ellipse(
          (x0 + x1) / 2 + dz[0] * 0.5,
          sy + dz[1] * 0.5,
          (x1 - x0) * 0.22,
          Math.abs(dz[1]) * 0.18,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }
    // The inside's edge, and the form's front and side.
    path(opening);
    edge(0.5, 1.2);
    drawFront(x0 - b, rimY, x1 + b, y1, b);
    drawRight(x1 + b, rimY, dz, y1 - rimY);
    ctx.restore();

    // The chute, and the stream from it while it pours.
    const chute = ramp(p, 0.06, 0.14) * (1 - ramp(p, 0.56, 0.64));
    if (chute > 0) {
      const lip: Pt = [(x0 + x1) / 2 + dz[0] * 0.4, rimY - bh * 0.95];
      ctx.save();
      ctx.globalAlpha = chute;
      // The stream: from the lip down to the surface, a little unsteady.
      if (p > 0.12 && p < 0.58) {
        const sy = y1 - level * (y1 - y0) + dz[1] * 0.5;
        const wob = Math.sin(time * 9) * 1.2;
        ctx.fillStyle = css(wet);
        ctx.beginPath();
        ctx.moveTo(lip[0] - 4, lip[1]);
        ctx.quadraticCurveTo(lip[0] + 2 + wob, (lip[1] + sy) / 2, lip[0] - 1 + wob, sy);
        ctx.lineTo(lip[0] + 7 + wob, sy);
        ctx.quadraticCurveTo(lip[0] + 8 + wob, (lip[1] + sy) / 2, lip[0] + 5, lip[1]);
        ctx.closePath();
        ctx.fill();
      }
      // The trough, tilted down to its lip.
      ctx.translate(lip[0], lip[1]);
      ctx.rotate(-0.42);
      const len = (x1 - x0) * 0.9;
      ctx.fillStyle = css(wood);
      ctx.beginPath();
      ctx.roundRect(-len, -b * 1.6, len + b, b * 1.6, 3);
      ctx.fill();
      edge(0.6, 1.3);
      ctx.fillStyle = css(wet);
      ctx.fillRect(-len + 4, -b * 1.6 - 2, len - 2, 3);
      ctx.restore();
    }
  };

  /** The form's front: boards across, with two battens. */
  const drawFront = (x0: number, y0: number, x1: number, y1: number, b: number) => {
    if (y1 - y0 < 1) return;
    ctx.fillStyle = css(wood);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.strokeStyle = css(woodDark, 0.8);
    ctx.lineWidth = 1.2;
    const boards = 4;
    for (let k = 1; k < boards; k++) {
      const y = y0 + ((y1 - y0) * k) / boards;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }
    ctx.fillStyle = css(mix(wood, WHITE, 0.08));
    for (const x of [x0 + (x1 - x0) * 0.18, x0 + (x1 - x0) * 0.82]) {
      ctx.fillRect(x - b * 0.6, y0, b * 1.2, y1 - y0);
      ctx.strokeRect(x - b * 0.6, y0, b * 1.2, y1 - y0);
    }
    path([
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]);
    edge(0.6, 1.4);
  };

  /** The form's right side, in shade. */
  const drawRight = (x: number, y: number, dz: Pt, h: number) => {
    ctx.fillStyle = css(woodDark);
    path([
      [x, y],
      [x + dz[0], y + dz[1]],
      [x + dz[0], y + h + dz[1]],
      [x, y + h],
    ]);
    ctx.fill();
    edge(0.6, 1.4);
  };

  /* Carved: a mass of bedrock, split off a piece at a time. ------------------ */

  /** Four pieces of rock around the block, each an outer edge and the block's own. */
  const chunks = (): Pt[][] => {
    const { x0, x1, y0, y1, bw, dz } = geometry('carved');
    const cx = (x0 + x1 + dz[0]) / 2;
    const cy = (y0 + dz[1] + y1) / 2;
    const silhouette: Pt[] = [
      [x0, y1],
      [x0, y0],
      [x0 + dz[0], y0 + dz[1]],
      [x1 + dz[0], y0 + dz[1]],
      [x1 + dz[0], y1 + dz[1]],
      [x1, y1],
    ];
    // How far from the centre the block's outline is, along a ray.
    const reach = (a: number) => {
      const d: Pt = [Math.cos(a), Math.sin(a)];
      let best = Infinity;
      for (let i = 0; i < silhouette.length; i++) {
        const p = silhouette[i];
        const q = silhouette[(i + 1) % silhouette.length];
        const e: Pt = [q[0] - p[0], q[1] - p[1]];
        const den = d[0] * e[1] - d[1] * e[0];
        if (Math.abs(den) < 1e-9) continue;
        const t = ((p[0] - cx) * e[1] - (p[1] - cy) * e[0]) / den;
        const u = ((p[0] - cx) * d[1] - (p[1] - cy) * d[0]) / den;
        if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
      }
      return Number.isFinite(best) ? best : 0;
    };
    const random = mulberry(21);
    const margin = bw * 0.26;
    const cuts = [
      Math.PI - 0.75,
      Math.PI + 0.55,
      Math.PI * 1.5 + 0.1,
      Math.PI * 1.85,
      Math.PI * 2 + 0.75,
    ];
    const bumps = Array.from({ length: 40 }, () => 0.55 + random() * 0.6);
    const outer = (a: number) => {
      const k = ((a - cuts[0]) / (cuts[4] - cuts[0])) * (bumps.length - 1);
      const i = Math.max(0, Math.min(bumps.length - 2, Math.floor(k)));
      const e = k - i;
      return reach(a) + margin * (bumps[i] * (1 - e) + bumps[i + 1] * e);
    };
    const pieces: Pt[][] = [];
    for (let c = 0; c < 4; c++) {
      const a0 = cuts[c];
      const a1 = cuts[c + 1];
      const steps = 10;
      const out: Pt[] = [];
      const inn: Pt[] = [];
      for (let k = 0; k <= steps; k++) {
        const a = a0 + ((a1 - a0) * k) / steps;
        const ro = outer(a);
        const ri = reach(a);
        out.push([cx + Math.cos(a) * ro, Math.min(y1, cy + Math.sin(a) * ro)]);
        inn.push([cx + Math.cos(a) * ri, Math.min(y1, cy + Math.sin(a) * ri)]);
      }
      pieces.push(out.concat(inn.reverse()));
    }
    // Split off in this order: the top, then the far side, the near side, the back.
    return [pieces[1], pieces[3], pieces[0], pieces[2]];
  };
  let rockPieces: Pt[][] = [];

  const drawCarved = (p: number) => {
    drawBlock('carved', ramp(p, 0.15, 0.4) * (1 - ramp(p, 0.82, 1)));
    const { bw } = geometry('carved');
    rockPieces.forEach((piece, k) => {
      const at = 0.1 + k * 0.17;
      const crack = ramp(p, at - 0.05, at);
      const go = ramp(p, at, at + 0.16);
      if (go >= 1) return;
      const c = piece.reduce<Pt>(
        (s, q) => [s[0] + q[0] / piece.length, s[1] + q[1] / piece.length],
        [0, 0]
      );
      const g = geometry('carved');
      const mid: Pt = [(g.x0 + g.x1 + g.dz[0]) / 2, (g.y0 + g.y1) / 2];
      const away: Pt = [c[0] - mid[0], c[1] - mid[1]];
      const len = Math.hypot(away[0], away[1]) || 1;
      ctx.save();
      ctx.globalAlpha = 1 - ramp(go, 0.55, 1);
      ctx.translate(
        (away[0] / len) * go * bw * 0.45,
        (away[1] / len) * go * bw * 0.2 + go * go * bw * 0.5
      );
      ctx.translate(c[0], c[1]);
      ctx.rotate((away[0] > 0 ? 1 : -1) * go * 0.35);
      ctx.translate(-c[0], -c[1]);
      path(piece);
      const grad = ctx.createLinearGradient(
        c[0] - bw * 0.4,
        c[1] - bw * 0.4,
        c[0] + bw * 0.4,
        c[1] + bw * 0.4
      );
      grad.addColorStop(0, css(mix(rock, WHITE, 0.12)));
      grad.addColorStop(1, css(mix(rock, text, 0.12)));
      ctx.fillStyle = grad;
      ctx.fill();
      edge(0.55, 1.4);
      // The crack along its inner edge, just before it goes.
      if (crack > 0 && go === 0) {
        ctx.beginPath();
        const half = Math.floor(piece.length / 2);
        for (let i = half; i < piece.length; i++) {
          const q = piece[i];
          if (i === half) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        }
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = css(text, 0.7 * crack);
        ctx.stroke();
      }
      ctx.restore();
    });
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
    const cast = geometry('cast');
    const horizon = cast.y1 - cast.bh * (box.phone ? 1.05 : 1.25);
    // Sky, paler toward the horizon.
    const sky = g.createLinearGradient(0, box.y, 0, horizon);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.35)));
    g.fillStyle = sky;
    g.fillRect(0, 0, width, horizon);
    // The pyramids, far off: lit on the left, in shade on the right.
    const pyramid = (cx: number, w: number, fade: number) => {
      const h = w * 0.62;
      const lit = mix(mix(ground, ink2, 0.3), WHITE, fade);
      const shade = mix(mix(ground, text, 0.16), WHITE, fade);
      g.fillStyle = css(lit);
      g.beginPath();
      g.moveTo(cx - w / 2, horizon);
      g.lineTo(cx, horizon - h);
      g.lineTo(cx + w * 0.08, horizon);
      g.closePath();
      g.fill();
      g.fillStyle = css(shade);
      g.beginPath();
      g.moveTo(cx + w * 0.08, horizon);
      g.lineTo(cx, horizon - h);
      g.lineTo(cx + w / 2, horizon);
      g.closePath();
      g.fill();
    };
    pyramid(box.x + box.w * (box.phone ? 0.82 : 0.86), box.w * 0.26, 0.42);
    pyramid(box.x + box.w * (box.phone ? 0.5 : 0.52), box.w * 0.46, 0.25);
    // Sand, with a few long ripples.
    const sandGrad = g.createLinearGradient(0, horizon, 0, box.y + box.h);
    sandGrad.addColorStop(0, css(mix(sand, WHITE, 0.15)));
    sandGrad.addColorStop(0.5, css(sand));
    sandGrad.addColorStop(1, css(ground));
    g.fillStyle = sandGrad;
    g.fillRect(0, horizon, width, box.y + box.h - horizon + 2);
    g.fillStyle = css(ground);
    g.fillRect(0, box.y + box.h, width, height);
    g.strokeStyle = css(text, 0.06);
    g.lineWidth = 1.2;
    const random = mulberry(5);
    for (let k = 0; k < 6; k++) {
      const y = horizon + (cast.y1 - horizon) * (0.2 + k * 0.17) + random() * 6;
      const x = box.x + random() * box.w * 0.5;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + box.w * 0.2, y - 3, x + box.w * (0.3 + random() * 0.3), y + 1);
      g.stroke();
    }
    // Each block's shadow on the sand, to the lower right.
    for (const id of ['cast', 'carved'] as const) {
      const { x0, x1, y1, bw, dz } = geometry(id);
      const shadow = g.createRadialGradient(
        x1 + dz[0] * 0.5,
        y1,
        2,
        x1 + dz[0] * 0.5,
        y1,
        bw * 0.7
      );
      shadow.addColorStop(0, css(text, 0.2));
      shadow.addColorStop(1, css(text, 0));
      g.fillStyle = shadow;
      g.beginPath();
      g.ellipse((x0 + x1) / 2 + bw * 0.28, y1 + 2, bw * 0.72, bw * 0.1, 0, 0, Math.PI * 2);
      g.fill();
    }
  };

  /* Play ---------------------------------------------------------------------- */

  const labels = () => {
    options.onLabels?.(
      (['cast', 'carved'] as const).map((id) => {
        const { x0, x1, y1, dz } = geometry(id);
        return { id, x: (x0 + x1 + dz[0]) / 2, y: y1 + (box.phone ? 10 : 18) };
      })
    );
  };

  const hit = (x: number, y: number): Past['id'] | null => {
    for (const id of ['cast', 'carved'] as const) {
      const { x0, x1, y0, y1, bw, dz } = geometry(id);
      const m = bw * 0.25;
      if (x > x0 - m && x < x1 + dz[0] + m && y > y0 + dz[1] - m * 2 && y < y1 + m) return id;
    }
    return null;
  };

  const scene: Scene = {
    stillAt: 1.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      box = figureBox(width, height, screen);
      rockPieces = chunks();
      paintBackdrop();
      labels();
    },
    step(dt) {
      time += dt;
      for (const past of pasts) {
        if (past.p < 1) past.p = Math.min(1, past.p + dt / PLAY);
        else if (time >= past.next && hovered === null) {
          past.p = 0;
          past.next = time + EVERY;
        }
      }
    },
    pointer(x, y) {
      const id = hit(x, y);
      canvas.style.cursor = id ? 'pointer' : '';
      if (id && id !== hovered) {
        const past = pasts.find((q) => q.id === id);
        if (past && (past.p >= 1 || past.p > 0.85)) {
          past.p = 0;
          past.next = time + EVERY;
        }
      }
      hovered = id;
    },
    pointerOut() {
      hovered = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const past of pasts) {
        // Under the pointer, a block stands in a little more light.
        if (past.id === hovered) {
          const { x0, x1, y0, y1, bw } = geometry(past.id);
          const glow = ctx.createRadialGradient(
            (x0 + x1) / 2,
            (y0 + y1) / 2,
            4,
            (x0 + x1) / 2,
            (y0 + y1) / 2,
            bw
          );
          glow.addColorStop(0, css(WHITE, 0.45));
          glow.addColorStop(1, css(WHITE, 0));
          ctx.fillStyle = glow;
          ctx.fillRect(x0 - bw, y0 - bw, bw * 3, bw * 3);
        }
        const p = clamp01(past.p);
        if (past.id === 'cast') {
          if (p >= 1) drawBlock('cast');
          else drawCast(p);
        } else if (p >= 1) drawBlock('carved');
        else drawCarved(p);
      }
    },
  };

  return play(canvas, scene, options);
};
