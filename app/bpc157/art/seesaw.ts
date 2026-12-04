import { figureBox } from './place';
import { play, type HeroLabel, type HeroStart, type Scene } from './scene';

/**
 * Option G, the see-saw: a heavy brushed-steel lever rests on the knife
 * edge of a slender dark A-frame on a lab bench in front of a window, its
 * ends named Benefits and Risks. On it rolls one large glass bead of
 * BPC-157, glowing, and a vial of it stands on the bench beside the stand.
 * The lever deliberates on its own: it
 * leans one way and the bead rolls that way, leans back to stop it, and now
 * and then comes level with the bead resting in a notch at the centre. The
 * visitor tips it: the cursor along the beam leans it that way, and the
 * bead rolls to where they point.
 *
 * Lengths are in U, the width of the box the layout leaves the figure.
 */

type RGB = [number, number, number];

const WHITE: RGB = [255, 255, 255];

/* The lever's proportions, in U. */
const HALF = 0.47; // half the beam's length
const THICK = 0.046; // the beam's front face, top to bottom: a heavy steel bar
const TOP = 0.015; // its top face, seen from a little above
const STOP_H = 0.05; // the stops at its ends
const STOP_W = 0.028;
const BEAD = 0.078; // the bead's radius
const NOTCH_W = 0.11; // the centre notch's half-width
const NOTCH_D = 0.003; // and its depth, shallow enough that a gentle lean rolls the bead out
/** How far the bead's centre may roll either way before a stop holds it. */
const TRAVEL = HALF - 0.012 - STOP_W / 2 - BEAD;

/* Its motion. */
const GRAVITY = 3.5; // U/s² along a beam tipped a full radian (rolling included): a heavy bead, promptly
const FRICTION = 0.6;
const LEAN = 0.07; // the most the lever leans on its own
const HAND = 0.1; // and under the visitor's hand
const CYCLE = 24;
/** Where the lever, deliberating, means to bring the bead: [second of the cycle, place in U]. */
const PLAN: [number, number][] = [
  [0, 0],
  [0.3, 0],
  [2.6, -0.25],
  [5.6, -0.25],
  [8.4, 0.15],
  [11.2, 0.15],
  [13.6, -0.1],
  [15.6, -0.1],
  [17.4, 0],
  [CYCLE, 0],
];
/** From this second the lever lets the bead come to rest in the notch. */
const SETTLE = 17.4;

function parse(colour: string, fallback: RGB): RGB {
  const c = colour.trim();
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((x) => x + x).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
  }
  const rgb = c.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return fallback;
}
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const rgba = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;
const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Where the plan wants the bead at second `t` of the cycle. */
function planned(t: number): number {
  for (let i = 0; i < PLAN.length - 1; i += 1) {
    const [a, pa] = PLAN[i];
    const [b, pb] = PLAN[i + 1];
    if (t >= a && t <= b) return pa + (pb - pa) * smooth((t - a) / (b - a));
  }
  return 0;
}

/** The notch's slope under the bead, as a rise per unit along the beam (its floor dips at the centre). */
function notchSlope(u: number): number {
  if (Math.abs(u) >= NOTCH_W) return 0;
  const k = u / NOTCH_W;
  return ((4 * NOTCH_D * u) / (NOTCH_W * NOTCH_W)) * (1 - k * k);
}
/** How far below the beam's top the notch lets the bead sit; drawn twice as deep as it rolls, so it shows. */
function notchDip(u: number): number {
  if (Math.abs(u) >= NOTCH_W) return 0;
  const k = u / NOTCH_W;
  return 2 * NOTCH_D * (1 - k * k) * (1 - k * k);
}

export const createHero: HeroStart = (canvas, options) => {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D canvas');
  const ctx: CanvasRenderingContext2D = context;

  /* The page's colours, and the few the figure mixes from them. */
  const ground = parse(options.ground, [233, 238, 241]);
  const ground2 = parse(options.ground2, [219, 227, 233]);
  const ink = parse(options.text, [19, 32, 43]);
  const accent = parse(options.accent, [173, 74, 7]);
  const steel = parse(options.ink2, [91, 127, 158]);
  const glow = parse(options.glow ?? '', mix(accent, [255, 190, 110], 0.6));
  const C = {
    wallLight: mix(ground, WHITE, 0.62),
    benchFar: mix(ground2, ink, 0.05),
    benchNear: mix(ground, WHITE, 0.38),
    benchFace: mix(ground2, ink, 0.12),
    shadow: mix(ground2, ink, 0.55),
    steelHi: mix(steel, WHITE, 0.86),
    steelLight: mix(steel, WHITE, 0.6),
    steelMid: mix(steel, WHITE, 0.28),
    steelDark: mix(steel, ink, 0.42),
    steelEdge: mix(ink, steel, 0.25),
    stone: mix(ink, steel, 0.12),
    stoneHi: mix(ink, steel, 0.55),
    paper: mix(ground, WHITE, 0.86),
    glass: mix(ground, WHITE, 0.5),
    glassEdge: mix(steel, ink, 0.15),
    accent,
    glow,
    deep: mix(accent, ink, 0.35),
  };

  /* Layout, set by resize. */
  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let U = 300; // the box's width
  let R = 300; // the room's scale, as the balance's room
  let cx = 0;
  let by = 0; // the bench line
  let pivotY = 0; // the beam's centre line at its middle
  let plinthTop = 0; // the top of the stand's low base
  let footHalf = 0; // how far apart the stand's legs stand, each side of the middle
  let phone = false;

  /* State. */
  let time = 0;
  let clock = 0; // the lever's own deliberation, which pauses under the visitor's hand
  let tilt = 0; // radians, positive when the Risks end (right) is down
  let tiltV = 0;
  let u = 0; // the bead's centre along the beam, in U from the middle
  let v = 0;
  let accel = 0;
  let slosh = 0; // the liquid's lean, radians
  let sloshV = 0;
  let beadLit = 0;
  let vialLit = 0;
  /** The visitor's hand: where the pointer is, and when it was last on the lever. */
  let px = -1;
  let py = -1;
  let pointerIn = false;
  let handLeft = -10;
  let handOn = false;
  let wasHand = false;

  const beadPx = () => BEAD * U;

  /** The bead's centre on screen, for its place along the beam and the beam's tilt. */
  const beadAt = () => {
    const along = u * U;
    // It rests on the middle of the beam's top face, a little lower in the notch.
    const lift = (THICK / 2 - TOP / 2 + BEAD - notchDip(u)) * U;
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return { x: cx + along * c + lift * s, y: pivotY + along * s - lift * c };
  };

  /** The vial stands on the bench beside the stand, on the Benefits side, clear of its label. */
  const vialBox = () => {
    const hv = (phone ? 0.21 : 0.2) * U;
    const wv = phone ? 0.12 * U : Math.max(0.1 * U, 46); // wide enough for its name
    const bottom = by + 0.006 * U;
    const mid = cx - (phone ? 0.2 : 0.25) * U;
    return { x: mid - wv / 2, y: bottom - hv, w: wv, h: hv, bottom };
  };

  const labels = (): HeroLabel[] => {
    // The two ends are named under where they rest, clear of the beam however far it tips.
    const under = pivotY + (phone ? 0.125 : 0.11) * U;
    const v = vialBox();
    return [
      { id: 'benefits', x: cx - (phone ? 0.85 : 0.8) * HALF * U, y: under },
      { id: 'risks', x: cx + (phone ? 0.85 : 0.8) * HALF * U, y: under },
      {
        id: 'vial',
        printed: true,
        x: v.x + v.w / 2,
        y: v.bottom - 0.25 * v.h,
        size: Math.max(8.5, Math.min(12.5, 0.165 * v.w)),
      },
    ];
  };

  /** Is (x, y) on the lever (the beam or the bead)? */
  const onLever = (x: number, y: number) =>
    Math.abs(x - cx) < (HALF + 0.03) * U &&
    y > pivotY - (2 * BEAD + 0.1) * U &&
    y < pivotY + 0.07 * U;
  const onBead = (x: number, y: number) => {
    const b = beadAt();
    return Math.hypot(x - b.x, y - b.y) < beadPx() * 1.3;
  };
  const onVial = (x: number, y: number) => {
    const b = vialBox();
    return (
      x > b.x - 0.03 * U &&
      x < b.x + b.w + 0.03 * U &&
      y > b.y - 0.04 * U &&
      y < b.bottom + 0.01 * U
    );
  };

  /** One small step of the lever and the bead. */
  const physics = (dt: number, hand: boolean) => {
    let want: number;
    if (hand) {
      want = HAND * clamp((px - cx) / (0.85 * HALF * U), -1, 1);
    } else {
      const t = clock % CYCLE;
      if (t > SETTLE && Math.abs(u) < NOTCH_W * 0.8) {
        // A moment of balance: level, and the bead finds the notch.
        want = 0;
      } else {
        // Lean so the bead rolls towards where it is meant to go, and lean back to stop it.
        const toward = clamp(1.0 * (planned(t) - u), -0.18, 0.18);
        want = clamp(0.4 * (toward - v), -LEAN, LEAN);
      }
    }
    // The bead's weight leans the lever a little towards it.
    want += 0.01 * (u / TRAVEL);
    // A heavy beam: it answers the hand quickly, and itself slowly, and never bounces.
    const omega = hand ? 3.4 : 2.2;
    const zeta = 0.95;
    tiltV += (omega * omega * (want - tilt) - 2 * zeta * omega * tiltV) * dt;
    tilt += tiltV * dt;

    // The bead rolls down the slope, the notch holds it near the middle, and it slows on its own.
    const settling = !hand && clock % CYCLE > SETTLE && Math.abs(u) < NOTCH_W;
    const a =
      GRAVITY * (Math.sin(tilt) - notchSlope(u)) - (settling ? 2.2 * FRICTION : FRICTION) * v;
    v += a * dt;
    u += v * dt;
    if (u > TRAVEL) {
      u = TRAVEL;
      if (v > 0) v *= -0.18;
    } else if (u < -TRAVEL) {
      u = -TRAVEL;
      if (v < 0) v *= -0.18;
    }
    accel += (a - accel) * Math.min(1, dt * 10);
    // The liquid inside leans against the bead's acceleration, and settles with a little wobble.
    const lean = Math.atan2(accel * 2.2, 1.8);
    sloshV += (-36 * (slosh - lean) - 4.2 * sloshV) * dt;
    slosh += sloshV * dt;
  };

  const scene: Scene = {
    stillAt: 4.5,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      phone = width < 768;
      const box = figureBox(width, height, screen);
      U = box.r - box.l;
      R = Math.min(U / 1.2, (box.b - box.t) / 0.98, 560);
      cx = (box.l + box.r) / 2;
      by = (box.t + box.b) / 2 + 0.45 * R;
      plinthTop = by - 0.024 * U;
      const rise = (phone ? 0.31 : 0.43) * U; // the stand's height
      pivotY = plinthTop - rise - THICK * 0.5 * U;
      footHalf = (phone ? 0.075 : 0.09) * U;
      buildRoom();
      buildBeam();
      options.onLabels?.(labels());
    },
    step(dt) {
      time += dt;
      const hand = handOn || time - handLeft < 1.0;
      if (wasHand && !hand) {
        // The visitor's turn is over: the lever brings the bead home and comes to rest.
        clock = 15.6;
      }
      wasHand = hand;
      if (!hand) clock += dt;
      const n = Math.max(1, Math.ceil(dt / (1 / 240)));
      for (let i = 0; i < n; i += 1) physics(dt / n, hand);

      const overBead = pointerIn && onBead(px, py);
      beadLit += ((overBead || vialLit > 0.5 ? 1 : 0) - beadLit) * Math.min(1, dt * 6);
      const overVial = pointerIn && onVial(px, py);
      vialLit += ((overVial ? 1 : 0) - vialLit) * Math.min(1, dt * 6);
    },
    pointer(x, y) {
      px = x;
      py = y;
      pointerIn = true;
      const lever = onLever(x, y) || onBead(x, y);
      if (lever) handOn = true;
      else if (handOn) {
        handOn = false;
        handLeft = time;
      }
      canvas.style.cursor = lever || onVial(x, y) ? 'pointer' : '';
    },
    pointerOut() {
      pointerIn = false;
      if (handOn) {
        handOn = false;
        handLeft = time;
      }
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (room) ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawShadows();
      drawBeadGlow();
      drawBeam();
      drawBead();
      drawVial();
    },
  };

  function softEllipse(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    colour: RGB,
    alpha: number
  ) {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, rgba(colour, alpha));
    grad.addColorStop(0.55, rgba(colour, alpha * 0.45));
    grad.addColorStop(1, rgba(colour, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /** A slab seen from a little above: its front face, and a lit strip of its top. */
  function slab(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    depth: number,
    dark: RGB,
    light: RGB
  ) {
    const front = g.createLinearGradient(x, 0, x + w, 0);
    front.addColorStop(0, rgba(mix(dark, light, 0.55)));
    front.addColorStop(0.22, rgba(mix(dark, light, 0.85)));
    front.addColorStop(0.6, rgba(mix(dark, light, 0.35)));
    front.addColorStop(1, rgba(dark));
    g.fillStyle = front;
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(h * 0.3, 0.01 * U));
    g.fill();
    const top = g.createLinearGradient(0, y - depth, 0, y);
    top.addColorStop(0, rgba(mix(light, WHITE, 0.2)));
    top.addColorStop(1, rgba(mix(dark, light, 0.75)));
    g.fillStyle = top;
    g.beginPath();
    const inset = depth * 0.9;
    g.moveTo(x + inset, y - depth);
    g.lineTo(x + w - inset, y - depth);
    g.lineTo(x + w, y);
    g.lineTo(x, y);
    g.closePath();
    g.fill();
    g.strokeStyle = rgba(WHITE, 0.35);
    g.lineWidth = Math.max(0.75, 0.0025 * U);
    g.beginPath();
    g.moveTo(x + 0.004 * U, y + 0.5);
    g.lineTo(x + w - 0.004 * U, y + 0.5);
    g.stroke();
  }

  /* The room, drawn once for each size: daylight through a window behind
     the lever, the bench, and the parts that never move (the stand and its
     base). Soft and still, so the bead stays the sharpest thing on the
     screen. */
  let room: HTMLCanvasElement | null = null;
  function buildRoom() {
    room = room ?? document.createElement('canvas');
    room.width = Math.max(1, Math.round(width * dpr));
    room.height = Math.max(1, Math.round(height * dpr));
    const g = room.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = rgba(ground);
    g.fillRect(0, 0, width, height);

    // The window: a deep recess, tall panes of daylight, glazing bars.
    const wx0 = cx - 0.56 * R;
    const wx1 = cx + 0.56 * R;
    const wy0 = by - 1.3 * R;
    const wy1 = by - 0.2 * R;
    const soft = Math.max(1, 0.01 * R);
    g.save();
    g.filter = `blur(${soft * 2.2}px)`;
    const recess = g.createLinearGradient(wx0, 0, wx1, 0);
    recess.addColorStop(0, rgba(mix(ground2, ink, 0.1)));
    recess.addColorStop(1, rgba(mix(ground2, ink, 0.04)));
    g.fillStyle = recess;
    g.fillRect(wx0 - 0.035 * R, wy0 - 0.035 * R, wx1 - wx0 + 0.07 * R, wy1 - wy0 + 0.05 * R);
    g.restore();
    g.save();
    g.filter = `blur(${soft}px)`;
    const day = g.createLinearGradient(0, wy0, 0, wy1);
    day.addColorStop(0, rgba(mix(WHITE, steel, 0.1)));
    day.addColorStop(0.55, rgba(WHITE));
    day.addColorStop(1, rgba(mix(WHITE, ground, 0.35)));
    g.fillStyle = day;
    g.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
    g.fillStyle = rgba(mix(ground, ground2, 0.5));
    const bar = 0.022 * R;
    g.fillRect(cx - bar / 2, wy0, bar, wy1 - wy0);
    g.fillRect(wx0, wy0 + (wy1 - wy0) * 0.42 - bar / 2, wx1 - wx0, bar);
    g.restore();
    const spill = g.createRadialGradient(cx, by - 0.7 * R, 0.2 * R, cx, by - 0.7 * R, 1.2 * R);
    spill.addColorStop(0, rgba(C.wallLight, 0.6));
    spill.addColorStop(1, rgba(C.wallLight, 0));
    g.fillStyle = spill;
    g.fillRect(0, 0, width, by);
    const meet = g.createLinearGradient(0, by - 0.18 * R, 0, by - 0.06 * R);
    meet.addColorStop(0, rgba(C.benchFar, 0));
    meet.addColorStop(1, rgba(C.benchFar, 0.55));
    g.fillStyle = meet;
    g.fillRect(0, by - 0.18 * R, width, 0.12 * R);

    // The bench's top, seen from a little above, then its front edge.
    const top0 = by - 0.06 * R;
    const top1 = by + 0.05 * R;
    const top = g.createLinearGradient(0, top0, 0, top1);
    top.addColorStop(0, rgba(C.benchFar));
    top.addColorStop(1, rgba(C.benchNear));
    g.fillStyle = top;
    g.fillRect(0, top0, width, top1 - top0);
    const pool = g.createRadialGradient(cx, by - 0.01 * R, 0, cx, by - 0.01 * R, 0.7 * R);
    pool.addColorStop(0, rgba(WHITE, 0.45));
    pool.addColorStop(1, rgba(WHITE, 0));
    g.save();
    g.beginPath();
    g.rect(0, top0, width, top1 - top0);
    g.clip();
    g.translate(0, by);
    g.scale(1, 0.18);
    g.translate(0, -by);
    g.fillStyle = pool;
    g.fillRect(cx - 0.8 * R, by - 0.8 * R, 1.6 * R, 1.6 * R);
    g.restore();
    g.fillStyle = rgba(WHITE, 0.75);
    g.fillRect(0, top1, width, Math.max(1, 0.004 * R));
    const face = g.createLinearGradient(0, top1, 0, top1 + 0.12 * R);
    face.addColorStop(0, rgba(C.benchFace));
    face.addColorStop(1, rgba(ground));
    g.fillStyle = face;
    g.fillRect(0, top1 + 0.004 * R, width, height - top1);

    // The beam's long shadow on the bench, and the stand's.
    softEllipse(g, cx + 0.02 * U, by - 0.004 * U, (HALF + 0.04) * U, 0.03 * U, C.shadow, 0.24);
    softEllipse(g, cx + 0.02 * U, by + 0.002 * U, 0.2 * U, 0.03 * U, C.shadow, 0.4);

    // A low base of dark stone.
    const baseHalf = footHalf + 0.06 * U;
    slab(g, cx - baseHalf, plinthTop, baseHalf * 2, by - plinthTop, 0.012 * U, C.stone, C.stoneHi);

    // The stand: a slender A-frame of dark steel, with a knife edge at its head under the beam's middle.
    const dark = mix(C.steelDark, C.steelEdge, 0.35);
    const darkLit = mix(C.steelDark, C.steelLight, 0.45);
    const apex = pivotY + (THICK / 2) * U;
    const head = apex + 0.052 * U;
    const foot = plinthTop - 0.004 * U;
    /** A tapered bar from (x0, y0) to (x1, y1), dark steel lit along its left edge. */
    const strut = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const path = new Path2D();
      path.moveTo(x0 + (nx * w0) / 2, y0 + (ny * w0) / 2);
      path.lineTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
      path.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
      path.lineTo(x0 - (nx * w0) / 2, y0 - (ny * w0) / 2);
      path.closePath();
      const left = nx < 0 ? 1 : -1;
      const grad = g.createLinearGradient(
        x0 + (left * nx * w0) / 2,
        y0 + (left * ny * w0) / 2,
        x0 - (left * nx * w0) / 2,
        y0 - (left * ny * w0) / 2
      );
      grad.addColorStop(0, rgba(darkLit));
      grad.addColorStop(0.35, rgba(mix(dark, darkLit, 0.45)));
      grad.addColorStop(1, rgba(dark));
      g.fillStyle = grad;
      g.fill(path);
    };
    // The two legs, and a cross-brace between them.
    for (const sign of [-1, 1]) {
      strut(cx + sign * 0.012 * U, head, cx + sign * footHalf, foot, 0.016 * U, 0.02 * U);
    }
    const braceY = head + (foot - head) * 0.58;
    const braceX = 0.012 * U + (footHalf - 0.012 * U) * 0.58;
    strut(cx - braceX, braceY, cx + braceX, braceY, 0.011 * U, 0.011 * U);
    // Feet.
    for (const sign of [-1, 1]) {
      g.fillStyle = rgba(dark);
      g.beginPath();
      g.roundRect(
        cx + sign * footHalf - 0.022 * U,
        foot - 0.008 * U,
        0.044 * U,
        0.012 * U,
        0.004 * U
      );
      g.fill();
    }
    // The head: a small block, and the knife edge on it that the beam rests on.
    g.fillStyle = rgba(dark);
    g.beginPath();
    g.roundRect(cx - 0.03 * U, head - 0.006 * U, 0.06 * U, 0.022 * U, 0.004 * U);
    g.fill();
    const knife = new Path2D();
    knife.moveTo(cx - 0.022 * U, head);
    knife.lineTo(cx - 0.0025 * U, apex + 0.002 * U);
    knife.quadraticCurveTo(cx, apex - 0.001 * U, cx + 0.0025 * U, apex + 0.002 * U);
    knife.lineTo(cx + 0.022 * U, head);
    knife.closePath();
    const edge = g.createLinearGradient(cx - 0.022 * U, 0, cx + 0.022 * U, 0);
    edge.addColorStop(0, rgba(darkLit));
    edge.addColorStop(0.45, rgba(mix(darkLit, WHITE, 0.25)));
    edge.addColorStop(0.55, rgba(dark));
    edge.addColorStop(1, rgba(mix(dark, ink, 0.3)));
    g.fillStyle = edge;
    g.fill(knife);
  }

  /* The beam, drawn once for each size into its own canvas and turned as it tips. */
  let beam: HTMLCanvasElement | null = null;
  let beamPad = 0;
  function buildBeam() {
    beam = beam ?? document.createElement('canvas');
    beamPad = 0.02 * U;
    const bw = (2 * HALF * U + 2 * beamPad) * dpr;
    const bh = ((THICK / 2 + STOP_H + THICK / 2) * U + 2 * beamPad) * dpr;
    beam.width = Math.max(1, Math.round(bw));
    beam.height = Math.max(1, Math.round(bh));
    const g = beam.getContext('2d');
    if (!g) return;
    // Origin at the beam's middle, on its centre line.
    g.setTransform(
      dpr,
      0,
      0,
      dpr,
      (HALF * U + beamPad) * dpr,
      ((THICK / 2 + STOP_H) * U + beamPad) * dpr
    );
    const half = HALF * U;
    const y0 = -(THICK / 2) * U; // the top face's back edge
    const yEdge = y0 + TOP * U; // where the top face meets the front face
    const y1 = (THICK / 2) * U;
    const dip = (x: number) => notchDip(x / U) * U;

    // The top face, lit by the window, with the notch dipped into it.
    const topFace = new Path2D();
    topFace.moveTo(-half, y0);
    topFace.lineTo(half, y0);
    topFace.lineTo(half, yEdge);
    for (let i = 40; i >= -40; i -= 1) {
      const x = (i / 40) * NOTCH_W * U;
      if (i === 40) topFace.lineTo(x, yEdge);
      topFace.lineTo(x, yEdge + dip(x));
    }
    topFace.lineTo(-half, yEdge);
    topFace.closePath();
    const lit = g.createLinearGradient(0, y0, 0, yEdge);
    lit.addColorStop(0, rgba(mix(C.steelLight, WHITE, 0.3)));
    lit.addColorStop(1, rgba(C.steelHi));
    g.fillStyle = lit;
    g.fill(topFace);
    // The notch's hollow, a little shaded.
    softEllipse(
      g,
      0,
      (y0 + yEdge) / 2 + dip(0) * 0.4,
      NOTCH_W * U * 0.6,
      TOP * U * 0.55,
      C.steelMid,
      0.55
    );

    // The front face, brushed steel, its top edge following the notch.
    const front = new Path2D();
    front.moveTo(-half, yEdge);
    for (let i = -40; i <= 40; i += 1) {
      const x = (i / 40) * NOTCH_W * U;
      front.lineTo(x, yEdge + dip(x));
    }
    front.lineTo(half, yEdge);
    front.lineTo(half, y1);
    front.lineTo(-half, y1);
    front.closePath();
    const face = g.createLinearGradient(0, yEdge, 0, y1);
    face.addColorStop(0, rgba(C.steelHi));
    face.addColorStop(0.35, rgba(C.steelLight));
    face.addColorStop(0.78, rgba(C.steelMid));
    face.addColorStop(1, rgba(C.steelDark));
    g.fillStyle = face;
    g.fill(front);
    // Brushing: faint long streaks along it.
    g.save();
    g.clip(front);
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 26; i += 1) {
      const y = yEdge + rnd() * (y1 - yEdge);
      const x = -half + rnd() * half * 1.6;
      g.strokeStyle = rgba(rnd() > 0.5 ? WHITE : C.steelDark, 0.08 + 0.1 * rnd());
      g.lineWidth = Math.max(0.5, 0.0012 * U);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (0.2 + 0.5 * rnd()) * half, y);
      g.stroke();
    }
    g.restore();
    // A ruler's engraved marks along its top edge; the middle one is longest.
    g.strokeStyle = rgba(ink, 0.42);
    const step = 0.025 * U;
    const count = Math.floor((half - 0.04 * U) / step);
    for (let i = -count; i <= count; i += 1) {
      const x = i * step;
      const long = i === 0 ? 0.017 : i % 4 === 0 ? 0.011 : 0.006;
      g.lineWidth = i === 0 ? Math.max(1, 0.003 * U) : Math.max(0.6, 0.0018 * U);
      const top = yEdge + dip(x) + 0.0025 * U;
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x, top + long * U);
      g.stroke();
    }
    // Edges: light along the top, dark along the bottom, rounded ends.
    g.strokeStyle = rgba(WHITE, 0.7);
    g.lineWidth = Math.max(0.75, 0.0025 * U);
    g.beginPath();
    g.moveTo(-half, yEdge + 0.5);
    for (let i = -40; i <= 40; i += 1) {
      const x = (i / 40) * NOTCH_W * U;
      g.lineTo(x, yEdge + dip(x) + 0.5);
    }
    g.lineTo(half, yEdge + 0.5);
    g.stroke();
    g.strokeStyle = rgba(C.steelEdge, 0.6);
    g.beginPath();
    g.moveTo(-half, y1 - 0.5);
    g.lineTo(half, y1 - 0.5);
    g.stroke();
    for (const sign of [-1, 1]) {
      const end = g.createLinearGradient(sign * half - 0.01 * U, 0, sign * half, 0);
      end.addColorStop(0, rgba(C.steelMid, 0));
      end.addColorStop(1, rgba(sign < 0 ? C.steelMid : C.steelDark, 0.8));
      g.fillStyle = end;
      g.fillRect(sign < 0 ? -half : half - 0.01 * U, y0, 0.01 * U, y1 - y0);
    }

    // The stops at each end, which hold the bead on.
    for (const sign of [-1, 1]) {
      const x = sign * (half - 0.012 * U);
      const w = STOP_W * U;
      const top = y0 - STOP_H * U + TOP * U;
      const block = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      block.addColorStop(0, rgba(C.steelMid));
      block.addColorStop(0.25, rgba(C.steelHi));
      block.addColorStop(0.65, rgba(C.steelLight));
      block.addColorStop(1, rgba(C.steelDark));
      g.fillStyle = block;
      g.beginPath();
      g.roundRect(x - w / 2, top, w, y1 - top, [w * 0.35, w * 0.35, 0, 0]);
      g.fill();
      g.strokeStyle = rgba(C.steelEdge, 0.5);
      g.lineWidth = Math.max(0.75, 0.0022 * U);
      g.stroke();
    }

    // The pin it turns on.
    const hub = g.createRadialGradient(-0.004 * U, 0.002 * U, 0, 0, 0.004 * U, 0.013 * U);
    hub.addColorStop(0, rgba(C.steelHi));
    hub.addColorStop(0.6, rgba(C.steelMid));
    hub.addColorStop(1, rgba(C.steelDark));
    g.beginPath();
    g.arc(0, 0.006 * U, 0.014 * U, 0, Math.PI * 2);
    g.fillStyle = hub;
    g.fill();
    g.strokeStyle = rgba(C.steelEdge, 0.6);
    g.lineWidth = Math.max(0.75, 0.0022 * U);
    g.stroke();
  }

  function drawShadows() {
    // The bead's soft shadow on the bench, below wherever it is.
    const b = beadAt();
    softEllipse(ctx, b.x + 0.02 * U, by - 0.006 * U, 0.09 * U, 0.014 * U, C.shadow, 0.2);
    // And its warm light lying on the bench under it.
    softEllipse(ctx, b.x, by - 0.01 * U, 0.16 * U, 0.02 * U, C.glow, 0.12 + 0.12 * beadLit);
  }

  const power = () => 0.9 + 0.1 * Math.sin(time * 1.3) + 0.5 * beadLit;

  function drawBeadGlow() {
    // The bead's warm light on the window and the wall behind it.
    const b = beadAt();
    const r = beadPx();
    softEllipse(
      ctx,
      b.x,
      b.y,
      r * (3.2 + 0.8 * beadLit),
      r * (3.0 + 0.8 * beadLit),
      C.glow,
      0.2 * power()
    );
  }

  function drawBeam() {
    if (!beam) return;
    ctx.save();
    ctx.translate(cx, pivotY);
    ctx.rotate(tilt);
    ctx.drawImage(
      beam,
      -HALF * U - beamPad,
      -(THICK / 2 + STOP_H) * U - beamPad,
      beam.width / dpr,
      beam.height / dpr
    );
    // The bead's light on the beam's top under it, and its bright focus just in front.
    const along = u * U;
    const yTop = (-THICK / 2 + TOP * 0.6 + notchDip(u)) * U;
    softEllipse(ctx, along, yTop, beadPx() * 1.6, TOP * U * 0.9, C.glow, 0.5 * power());
    softEllipse(
      ctx,
      along + 0.004 * U,
      yTop + 0.004 * U,
      beadPx() * 0.55,
      TOP * U * 0.5,
      mix(C.glow, WHITE, 0.5),
      0.55 * power()
    );
    ctx.restore();
  }

  /** The glass bead of BPC-157: clear glass lit by the window, the peptide glowing in its lower part. */
  function drawBead() {
    const b = beadAt();
    const r = beadPx();
    const p = power();
    ctx.save();
    ctx.translate(b.x, b.y);
    const ball = new Path2D();
    ball.arc(0, 0, r, 0, Math.PI * 2);

    // The glass, pale and lit from behind by the window.
    const glass = ctx.createRadialGradient(-0.25 * r, -0.35 * r, 0.1 * r, 0, 0, r);
    glass.addColorStop(0, rgba(mix(C.glass, WHITE, 0.6), 0.55));
    glass.addColorStop(0.75, rgba(C.glass, 0.4));
    glass.addColorStop(1, rgba(mix(C.glass, C.steelLight, 0.5), 0.6));
    ctx.fillStyle = glass;
    ctx.fill(ball);

    // The peptide, which stays at the bottom whatever way the glass turns, and leans as it rolls.
    ctx.save();
    ctx.clip(ball);
    ctx.save();
    ctx.rotate(slosh);
    const level = -0.14 * r;
    const liquid = ctx.createRadialGradient(-0.1 * r, 0.3 * r, 0, 0, 0.25 * r, r * 1.05);
    liquid.addColorStop(0, rgba(mix(C.glow, WHITE, 0.3 * Math.min(1, p - 0.5))));
    liquid.addColorStop(0.5, rgba(C.glow));
    liquid.addColorStop(1, rgba(C.accent));
    ctx.fillStyle = liquid;
    ctx.fillRect(-1.2 * r, level, 2.4 * r, 2.4 * r);
    // Its surface, seen a little from above.
    const half = Math.sqrt(Math.max(0, r * r - level * level));
    ctx.beginPath();
    ctx.ellipse(0, level, half, 0.12 * r, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(mix(C.glow, WHITE, 0.45));
    ctx.fill();
    ctx.restore();
    // A slow turn of light inside it.
    softEllipse(
      ctx,
      Math.sin(time * 0.9) * 0.3 * r,
      0.38 * r,
      0.42 * r,
      0.2 * r,
      mix(C.glow, WHITE, 0.6),
      0.3 + 0.35 * beadLit
    );
    ctx.restore();

    // A seam in the glass, which turns as the bead rolls.
    const turn = (u * U) / r + tilt;
    ctx.save();
    ctx.clip(ball);
    ctx.rotate(turn);
    ctx.strokeStyle = rgba(WHITE, 0.55);
    ctx.lineWidth = Math.max(1, 0.06 * r);
    ctx.beginPath();
    ctx.moveTo(-r, 0.05 * r);
    ctx.bezierCurveTo(-0.45 * r, -0.4 * r, 0.45 * r, 0.4 * r, r, -0.05 * r);
    ctx.stroke();
    ctx.strokeStyle = rgba(C.steelDark, 0.22);
    ctx.lineWidth = Math.max(0.6, 0.03 * r);
    ctx.beginPath();
    ctx.moveTo(-r, 0.05 * r + 0.06 * r);
    ctx.bezierCurveTo(-0.45 * r, -0.34 * r, 0.45 * r, 0.46 * r, r, 0.01 * r);
    ctx.stroke();
    ctx.restore();

    // Rim and highlights: a bright edge, the window's reflection, a small sharp glint.
    ctx.strokeStyle = rgba(C.glassEdge, 0.55);
    ctx.lineWidth = Math.max(1, 0.035 * r);
    ctx.stroke(ball);
    ctx.save();
    ctx.clip(ball);
    const rim = ctx.createRadialGradient(0, 0, 0.78 * r, 0, 0, r);
    rim.addColorStop(0, rgba(WHITE, 0));
    rim.addColorStop(1, rgba(WHITE, 0.55));
    ctx.fillStyle = rim;
    ctx.fill(ball);
    ctx.beginPath();
    ctx.ellipse(-0.34 * r, -0.42 * r, 0.3 * r, 0.17 * r, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = rgba(WHITE, 0.75);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.42 * r, 0.5 * r, 0.06 * r, 0, Math.PI * 2);
    ctx.fillStyle = rgba(WHITE, 0.6);
    ctx.fill();
    ctx.restore();
    if (beadLit > 0.01) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 0.12 * r, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(C.glow, 0.45 * beadLit);
      ctx.lineWidth = Math.max(1.2, 0.07 * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The vial of BPC-157 on the bench: glass, a crimped cap, the peptide glowing inside. */
  function drawVial() {
    const vb = vialBox();
    const { x, w, h, bottom } = vb;
    const mid = x + w / 2;
    const breath = 0.88 + 0.12 * Math.sin(time * 1.3);
    const pw = breath + 0.45 * vialLit;

    softEllipse(ctx, mid, bottom - 0.4 * h, (0.2 + 0.05 * vialLit) * U, 0.2 * U, C.glow, 0.16 * pw);
    softEllipse(ctx, mid + 0.015 * U, bottom + 0.003 * U, 0.07 * U, 0.011 * U, C.shadow, 0.5);

    const neckW = w * 0.56;
    const shoulder = bottom - h * 0.66;
    const neckTop = bottom - h * 0.84;
    const body = new Path2D();
    const r = w * 0.16;
    body.moveTo(x, shoulder);
    body.lineTo(x, bottom - r);
    body.quadraticCurveTo(x, bottom, x + r, bottom);
    body.lineTo(x + w - r, bottom);
    body.quadraticCurveTo(x + w, bottom, x + w, bottom - r);
    body.lineTo(x + w, shoulder);
    body.bezierCurveTo(
      x + w,
      shoulder - h * 0.1,
      mid + neckW / 2,
      shoulder - h * 0.08,
      mid + neckW / 2,
      neckTop + h * 0.04
    );
    body.lineTo(mid + neckW / 2, neckTop);
    body.lineTo(mid - neckW / 2, neckTop);
    body.lineTo(mid - neckW / 2, neckTop + h * 0.04);
    body.bezierCurveTo(mid - neckW / 2, shoulder - h * 0.08, x, shoulder - h * 0.1, x, shoulder);
    body.closePath();

    ctx.fillStyle = rgba(C.glass, 0.55);
    ctx.fill(body);
    const level = bottom - h * 0.6;
    ctx.save();
    ctx.clip(body);
    const liquid = ctx.createRadialGradient(
      mid - w * 0.1,
      bottom - h * 0.36,
      0,
      mid,
      bottom - h * 0.3,
      h * 0.5
    );
    liquid.addColorStop(0, rgba(mix(C.glow, WHITE, 0.35 * Math.min(1, pw - 0.6))));
    liquid.addColorStop(0.45, rgba(C.glow));
    liquid.addColorStop(1, rgba(C.accent));
    ctx.fillStyle = liquid;
    ctx.fillRect(x, level, w, bottom - level);
    ctx.beginPath();
    ctx.ellipse(mid, level, w / 2, w * 0.09, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(mix(C.glow, WHITE, 0.45));
    ctx.fill();
    ctx.restore();

    // The paper label round its middle, for its name.
    const l0 = bottom - h * 0.36;
    const l1 = bottom - h * 0.13;
    ctx.save();
    ctx.clip(body);
    const paper = ctx.createLinearGradient(x, 0, x + w, 0);
    paper.addColorStop(0, rgba(mix(C.paper, C.steelLight, 0.35)));
    paper.addColorStop(0.3, rgba(C.paper));
    paper.addColorStop(1, rgba(mix(C.paper, C.steelMid, 0.45)));
    ctx.fillStyle = paper;
    ctx.fillRect(x, l0, w, l1 - l0);
    ctx.fillStyle = rgba(C.deep, 0.85);
    ctx.fillRect(x, l0 + (l1 - l0) * 0.08, w, Math.max(1, 0.003 * U));
    ctx.fillRect(x, l1 - (l1 - l0) * 0.08 - Math.max(1, 0.003 * U), w, Math.max(1, 0.003 * U));
    ctx.restore();

    ctx.strokeStyle = rgba(C.glassEdge, 0.55);
    ctx.lineWidth = Math.max(0.9, 0.003 * U);
    ctx.stroke(body);
    ctx.save();
    ctx.clip(body);
    const shine = ctx.createLinearGradient(x, 0, x + w, 0);
    shine.addColorStop(0, rgba(WHITE, 0));
    shine.addColorStop(0.14, rgba(WHITE, 0.75));
    shine.addColorStop(0.26, rgba(WHITE, 0));
    shine.addColorStop(0.82, rgba(WHITE, 0));
    shine.addColorStop(0.9, rgba(WHITE, 0.35));
    shine.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = shine;
    ctx.fillRect(x, neckTop, w, bottom - neckTop);
    ctx.restore();

    // The crimped cap: an aluminium band, then the flip-off top.
    const capW = w * 0.66;
    const band0 = neckTop - h * 0.1;
    const band = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    band.addColorStop(0, rgba(C.steelMid));
    band.addColorStop(0.25, rgba(C.steelHi));
    band.addColorStop(0.7, rgba(C.steelLight));
    band.addColorStop(1, rgba(C.steelDark));
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.roundRect(mid - capW / 2, band0, capW, neckTop - band0 + h * 0.02, w * 0.04);
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelEdge, 0.4);
    ctx.lineWidth = Math.max(0.75, 0.0022 * U);
    ctx.stroke();
    const flip = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    flip.addColorStop(0, rgba(mix(C.accent, WHITE, 0.15)));
    flip.addColorStop(0.3, rgba(mix(C.glow, WHITE, 0.25)));
    flip.addColorStop(1, rgba(C.deep));
    ctx.fillStyle = flip;
    ctx.beginPath();
    ctx.roundRect(mid - capW * 0.46, band0 - h * 0.055, capW * 0.92, h * 0.065, w * 0.08);
    ctx.fill();
  }

  return play(canvas, scene, options);
};
