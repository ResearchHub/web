import { figureBox } from './place';
import { clamp01, play, type HeroLabel, type HeroStart, type Scene } from './scene';

/**
 * The hero: a laboratory balance weighing BPC-157's benefits against its
 * risks. A steel two-pan balance stands on a bench in daylight, with a vial
 * of the peptide glowing at its foot (the accent, and the only warm thing in
 * the scene). Each pan is a deep steel bowl with its name engraved across
 * the front, Benefits and Risks, in the headline's italic, and holds four
 * laboratory weights, cylinders with knobs, of different sizes. The beam
 * rocks gently from side to side and never settles: nothing has been
 * decided. Nothing is added or taken away.
 *
 * The visitor weighs too: hovering a pan (or tapping it) presses it down a
 * little, at once, and it rises back when the cursor leaves. Hovering the
 * vial makes the peptide glow brighter.
 *
 * `stillAt` is a moment with the beam tipped a little towards Benefits.
 */

type Size = 's' | 'm' | 'l';
type Side = 0 | 1; // 0 = Benefits (left), 1 = Risks (right)
type RGB = [number, number, number];

/** Each size of weight's body: radius and height, in balance units. */
const BODY: Record<Size, { r: number; h: number }> = {
  s: { r: 0.027, h: 0.05 },
  m: { r: 0.033, h: 0.062 },
  l: { r: 0.039, h: 0.076 },
};

/** Where a weight stands in its pan: across from the centre, and back (negative) or forward. */
const SLOTS = [
  { dx: -0.072, dy: 0.004 },
  { dx: 0.07, dy: 0.002 },
  { dx: 0.0, dy: 0.012 },
  { dx: -0.034, dy: -0.012 },
  { dx: 0.038, dy: -0.013 },
];

interface Weight {
  size: Size;
  slot: number;
}

interface Pan {
  weights: Weight[];
  /** 0 to 1: how lit the pan is under the cursor. */
  lit: number;
}

/** The beam's own rocking: radians either side of level, and seconds for one swing there and back. */
const ROCK = 0.06;
const PERIOD = 8;
/** How far a pan goes down under the cursor, in radians of tilt. */
const PRESS = 0.11;
/** How deep a pan's bowl reaches below its rim, in balance units: deep enough to carry its name. */
const BOWL = 0.1;
/** Each pan's name, engraved on its bowl. */
const NAMES: Record<Side, string> = { 0: 'Benefits', 1: 'Risks' };

const WHITE: RGB = [255, 255, 255];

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
    weightDark: mix(ink, steel, 0.2),
    weightMid: mix(ink, steel, 0.62),
    weightHi: mix(steel, WHITE, 0.72),
    plate: mix(ground, WHITE, 0.7),
    paper: mix(ground, WHITE, 0.86),
    glass: mix(ground, WHITE, 0.5),
    glassEdge: mix(steel, ink, 0.15),
    accent,
    glow,
    deep: mix(accent, ink, 0.35),
  };

  /* Layout, set by resize. Everything is measured in S, the balance's size. */
  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let S = 300;
  let cx = 0;
  let by = 0; // the bench line, where the base stands
  let pivotY = 0;
  let L = 0;
  let hang = 0;
  let panRx = 0;
  let panRy = 0;

  /* State. */
  const pans: [Pan, Pan] = [
    {
      weights: [
        { size: 'm', slot: 3 },
        { size: 's', slot: 4 },
        { size: 'l', slot: 0 },
        { size: 'm', slot: 1 },
      ],
      lit: 0,
    },
    {
      weights: [
        { size: 's', slot: 3 },
        { size: 'm', slot: 4 },
        { size: 'm', slot: 0 },
        { size: 'l', slot: 1 },
      ],
      lit: 0,
    },
  ];
  /** The engraving's type: the page's display face, read on resize. */
  let face = 'Georgia, serif';
  let gone = false;
  let tilt = 0;
  let tiltV = 0;
  let time = 0;
  let vialLit = 0;
  /** What the cursor is over. */
  let hover: 'pan0' | 'pan1' | 'vial' | null = null;
  /** How far the cursor's pan is held down (0 to 1), and which way the press leans. */
  let hold = 0;
  let press = 0;

  /** Where a hook (the end of the beam) is, for a tilt. */
  const hook = (side: Side, t = tilt) => {
    const sign = side === 0 ? -1 : 1;
    return {
      x: cx + sign * L * Math.cos(t),
      y: pivotY + sign * L * Math.sin(t),
    };
  };
  /** Where a pan's rim centre is. */
  const panAt = (side: Side) => {
    const h = hook(side);
    return { x: h.x, y: h.y + hang };
  };

  const vialBox = () => {
    const hv = 0.3 * S;
    const wv = 0.135 * S;
    const bottom = by - 0.088 * S;
    return { x: cx - wv / 2, y: bottom - hv, w: wv, h: hv, bottom };
  };

  const labels = (): HeroLabel[] => {
    // The pans carry their names engraved (drawn in drawPan); the vial's
    // name sits on its paper label.
    const v = vialBox();
    return [
      {
        id: 'vial',
        printed: true,
        x: cx,
        y: v.bottom - 0.25 * v.h,
        size: Math.max(8.5, Math.min(12.5, 0.0235 * S)),
      },
    ];
  };

  const scene: Scene = {
    stillAt: 6.3,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      const box = figureBox(width, height, screen);
      S = Math.min((box.r - box.l) / 1.2, (box.b - box.t) / 0.98, 560);
      cx = (box.l + box.r) / 2;
      by = (box.t + box.b) / 2 + 0.45 * S;
      pivotY = by - 0.8 * S;
      L = 0.47 * S;
      hang = 0.5 * S;
      panRx = 0.135 * S;
      panRy = 0.032 * S;
      face = getComputedStyle(canvas).getPropertyValue('--bp-display').trim() || face;
      buildRoom();
      options.onLabels?.(labels());
    },
    step(dt) {
      time += dt;
      // Its own play: the beam rocks gently from side to side, a little
      // unevenly, and never settles.
      const rock =
        ROCK *
        (0.85 * Math.sin((2 * Math.PI * time) / PERIOD) +
          0.15 * Math.sin((2 * Math.PI * time) / (0.43 * PERIOD) + 1.1));
      // The visitor's turn: the pan under the cursor goes down a little, and
      // comes back up when it leaves.
      const pressing = hover === 'pan0' ? -1 : hover === 'pan1' ? 1 : 0;
      if (pressing) press = pressing * PRESS;
      hold += ((pressing ? 1 : 0) - hold) * Math.min(1, dt * 5);
      const want = rock * (1 - hold) + press * hold;

      for (const side of [0, 1] as Side[]) {
        const lit = hover === (side === 0 ? 'pan0' : 'pan1') ? 1 : 0;
        pans[side].lit += (lit - pans[side].lit) * Math.min(1, dt * 8);
      }
      vialLit += ((hover === 'vial' ? 1 : 0) - vialLit) * Math.min(1, dt * 6);

      // The beam follows like a heavy thing: a well-damped spring, no bounce.
      const omega = 2.4;
      const zeta = 0.8;
      const acc = -omega * omega * (tilt - want) - 2 * zeta * omega * tiltV;
      tiltV += acc * dt;
      tilt += tiltV * dt;
    },
    pointer(x, y) {
      const v = vialBox();
      let over: typeof hover = null;
      if (
        x > v.x - 0.04 * S &&
        x < v.x + v.w + 0.04 * S &&
        y > v.y - 0.03 * S &&
        y < v.bottom + 0.02 * S
      ) {
        over = 'vial';
      } else {
        for (const side of [0, 1] as Side[]) {
          const p = panAt(side);
          if (Math.abs(x - p.x) < 0.19 * S && y > p.y - 0.34 * S && y < p.y + 0.24 * S) {
            over = side === 0 ? 'pan0' : 'pan1';
          }
        }
      }
      hover = over;
      canvas.style.cursor = over ? 'pointer' : '';
    },
    pointerOut() {
      hover = null;
      canvas.style.cursor = '';
    },
    dispose() {
      gone = true;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (room) ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawShadows();
      drawBase();
      drawPillar();
      for (const side of [0, 1] as Side[]) drawPan(side);
      drawScale();
      drawBeam();
      drawVial();
    },
  };

  /* The room, drawn once for each size: daylight through a window behind
     the balance, and the bench it stands on. Soft and still, so the balance
     stays the sharpest thing on the screen. */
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

    // The window: a deep recess, four tall panes of daylight, a sill.
    const wx0 = cx - 0.52 * S;
    const wx1 = cx + 0.52 * S;
    const wy0 = by - 1.3 * S;
    const wy1 = by - 0.2 * S;
    const soft = Math.max(1, 0.01 * S);
    g.save();
    g.filter = `blur(${soft * 2.2}px)`;
    const recess = g.createLinearGradient(wx0, 0, wx1, 0);
    recess.addColorStop(0, rgba(mix(ground2, ink, 0.1)));
    recess.addColorStop(1, rgba(mix(ground2, ink, 0.04)));
    g.fillStyle = recess;
    g.fillRect(wx0 - 0.035 * S, wy0 - 0.035 * S, wx1 - wx0 + 0.07 * S, wy1 - wy0 + 0.05 * S);
    g.restore();
    g.save();
    g.filter = `blur(${soft}px)`;
    const day = g.createLinearGradient(0, wy0, 0, wy1);
    day.addColorStop(0, rgba(mix(WHITE, steel, 0.1)));
    day.addColorStop(0.55, rgba(WHITE));
    day.addColorStop(1, rgba(mix(WHITE, ground, 0.35)));
    g.fillStyle = day;
    g.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
    // Glazing bars.
    g.fillStyle = rgba(mix(ground, ground2, 0.5));
    const bar = 0.022 * S;
    g.fillRect(cx - bar / 2, wy0, bar, wy1 - wy0);
    g.fillRect(wx0, wy0 + (wy1 - wy0) * 0.42 - bar / 2, wx1 - wx0, bar);
    g.restore();
    // Daylight spills onto the wall round it.
    const spill = g.createRadialGradient(cx, by - 0.7 * S, 0.2 * S, cx, by - 0.7 * S, 1.2 * S);
    spill.addColorStop(0, rgba(C.wallLight, 0.6));
    spill.addColorStop(1, rgba(C.wallLight, 0));
    g.fillStyle = spill;
    g.fillRect(0, 0, width, by);
    // Where the wall meets the bench, a little darker.
    const meet = g.createLinearGradient(0, by - 0.18 * S, 0, by - 0.06 * S);
    meet.addColorStop(0, rgba(C.benchFar, 0));
    meet.addColorStop(1, rgba(C.benchFar, 0.55));
    g.fillStyle = meet;
    g.fillRect(0, by - 0.18 * S, width, 0.12 * S);

    // The bench's top, seen from a little above, then its front edge.
    const top0 = by - 0.06 * S;
    const top1 = by + 0.05 * S;
    const top = g.createLinearGradient(0, top0, 0, top1);
    top.addColorStop(0, rgba(C.benchFar));
    top.addColorStop(1, rgba(C.benchNear));
    g.fillStyle = top;
    g.fillRect(0, top0, width, top1 - top0);
    // The window's light lies on the bench too.
    const pool = g.createRadialGradient(cx, by - 0.01 * S, 0, cx, by - 0.01 * S, 0.7 * S);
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
    g.fillRect(cx - 0.8 * S, by - 0.8 * S, 1.6 * S, 1.6 * S);
    g.restore();
    g.fillStyle = rgba(WHITE, 0.75);
    g.fillRect(0, top1, width, Math.max(1, 0.004 * S));
    const face = g.createLinearGradient(0, top1, 0, top1 + 0.12 * S);
    face.addColorStop(0, rgba(C.benchFace));
    face.addColorStop(1, rgba(ground));
    g.fillStyle = face;
    g.fillRect(0, top1 + 0.004 * S, width, height - top1);
  }

  function softEllipse(x: number, y: number, rx: number, ry: number, colour: RGB, alpha: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(colour, alpha));
    g.addColorStop(0.55, rgba(colour, alpha * 0.45));
    g.addColorStop(1, rgba(colour, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* Shadows on the bench: the base, each pan (darker the lower it hangs), the vial's warm light. */
  function drawShadows() {
    softEllipse(cx + 0.04 * S, by + 0.004 * S, 0.5 * S, 0.045 * S, C.shadow, 0.42);
    for (const side of [0, 1] as Side[]) {
      const p = panAt(side);
      const lift = clamp01((by - p.y) / (0.5 * S));
      softEllipse(
        p.x + 0.05 * S,
        by - 0.012 * S,
        (0.13 + 0.08 * lift) * S,
        0.024 * S,
        C.shadow,
        0.34 * (1 - 0.55 * lift)
      );
      if (pans[side].lit > 0.01) {
        softEllipse(p.x, by - 0.015 * S, 0.17 * S, 0.03 * S, C.steelLight, 0.5 * pans[side].lit);
      }
    }
  }

  function roundRect(x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  /** A slab seen from a little above: its front face, and a lit strip of its top. */
  function slab(x: number, y: number, w: number, h: number, depth: number, dark: RGB, light: RGB) {
    const front = ctx.createLinearGradient(x, 0, x + w, 0);
    front.addColorStop(0, rgba(mix(dark, light, 0.55)));
    front.addColorStop(0.22, rgba(mix(dark, light, 0.85)));
    front.addColorStop(0.6, rgba(mix(dark, light, 0.35)));
    front.addColorStop(1, rgba(dark));
    ctx.fillStyle = front;
    roundRect(x, y, w, h, Math.min(h * 0.3, 0.01 * S));
    ctx.fill();
    const top = ctx.createLinearGradient(0, y - depth, 0, y);
    top.addColorStop(0, rgba(mix(light, WHITE, 0.2)));
    top.addColorStop(1, rgba(mix(dark, light, 0.75)));
    ctx.fillStyle = top;
    ctx.beginPath();
    const inset = depth * 0.9;
    ctx.moveTo(x + inset, y - depth);
    ctx.lineTo(x + w - inset, y - depth);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(WHITE, 0.35);
    ctx.lineWidth = Math.max(0.75, 0.0025 * S);
    ctx.beginPath();
    ctx.moveTo(x + 0.004 * S, y + 0.5);
    ctx.lineTo(x + w - 0.004 * S, y + 0.5);
    ctx.stroke();
  }

  function drawBase() {
    // A dark stone plinth in two steps.
    slab(cx - 0.37 * S, by - 0.05 * S, 0.74 * S, 0.05 * S, 0.022 * S, C.stone, C.stoneHi);
    slab(cx - 0.2 * S, by - 0.084 * S, 0.4 * S, 0.032 * S, 0.014 * S, C.stone, C.stoneHi);
  }

  /** A steel cylinder standing upright, lit from the left. */
  function rod(x0: number, x1: number, y0: number, y1: number) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, rgba(C.steelMid));
    g.addColorStop(0.2, rgba(C.steelHi));
    g.addColorStop(0.45, rgba(C.steelLight));
    g.addColorStop(0.8, rgba(C.steelDark));
    g.addColorStop(1, rgba(C.steelEdge));
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  function drawPillar() {
    const top = pivotY + 0.02 * S;
    const foot = by - 0.096 * S;
    rod(cx - 0.021 * S, cx + 0.021 * S, top, foot);
    // A foot collar where it meets the plinth, a ring halfway, and the fulcrum's block at the top.
    rod(cx - 0.042 * S, cx + 0.042 * S, foot - 0.026 * S, foot + 0.004 * S);
    rod(cx - 0.032 * S, cx + 0.032 * S, by - 0.5 * S, by - 0.478 * S);
    rod(cx - 0.036 * S, cx + 0.036 * S, pivotY - 0.004 * S, pivotY + 0.05 * S);
  }

  /** The pointer's scale, a small plate on the pillar, read by the needle's tip. */
  function drawScale() {
    const r = 0.33 * S;
    const span = 0.26;
    ctx.save();
    ctx.translate(cx, pivotY);
    ctx.beginPath();
    ctx.arc(0, 0, r + 0.03 * S, Math.PI / 2 - span, Math.PI / 2 + span);
    ctx.arc(0, 0, r - 0.02 * S, Math.PI / 2 + span, Math.PI / 2 - span, true);
    ctx.closePath();
    ctx.fillStyle = rgba(C.plate, 0.94);
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelDark, 0.5);
    ctx.lineWidth = Math.max(0.75, 0.0025 * S);
    ctx.stroke();
    ctx.strokeStyle = rgba(ink, 0.7);
    for (let i = -5; i <= 5; i += 1) {
      const a = Math.PI / 2 + i * 0.04;
      const long = i === 0 ? 0.03 : i % 5 === 0 ? 0.022 : 0.013;
      ctx.lineWidth = i === 0 ? Math.max(1.2, 0.005 * S) : Math.max(0.75, 0.0028 * S);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r + 0.022 * S), Math.sin(a) * (r + 0.022 * S));
      ctx.lineTo(Math.cos(a) * (r + (0.022 - long) * S), Math.sin(a) * (r + (0.022 - long) * S));
      ctx.stroke();
    }
    // The needle hangs from the pivot and turns with the beam.
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.moveTo(-0.008 * S, 0.03 * S);
    ctx.lineTo(0.008 * S, 0.03 * S);
    ctx.lineTo(0.0015 * S, r + 0.024 * S);
    ctx.lineTo(-0.0015 * S, r + 0.024 * S);
    ctx.closePath();
    ctx.fillStyle = rgba(ink, 0.9);
    ctx.fill();
    ctx.restore();
  }

  function drawBeam() {
    ctx.save();
    ctx.translate(cx, pivotY);
    ctx.rotate(tilt);
    // A long tapered bar, deeper at the middle.
    ctx.beginPath();
    ctx.moveTo(-L, -0.011 * S);
    ctx.quadraticCurveTo(0, -0.03 * S, L, -0.011 * S);
    ctx.lineTo(L, 0.009 * S);
    ctx.quadraticCurveTo(0, 0.05 * S, -L, 0.009 * S);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -0.03 * S, 0, 0.04 * S);
    g.addColorStop(0, rgba(C.steelHi));
    g.addColorStop(0.35, rgba(C.steelLight));
    g.addColorStop(0.75, rgba(C.steelMid));
    g.addColorStop(1, rgba(C.steelDark));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelEdge, 0.55);
    ctx.lineWidth = Math.max(0.75, 0.0025 * S);
    ctx.stroke();
    // The ends, where the stirrups hang.
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sign * L, 0, 0.014 * S, 0, Math.PI * 2);
      ctx.fillStyle = rgba(C.steelMid);
      ctx.fill();
      ctx.strokeStyle = rgba(C.steelEdge, 0.6);
      ctx.stroke();
    }
    // The hub over the fulcrum.
    const hub = ctx.createRadialGradient(-0.012 * S, -0.014 * S, 0, 0, 0, 0.036 * S);
    hub.addColorStop(0, rgba(C.steelHi));
    hub.addColorStop(0.6, rgba(C.steelMid));
    hub.addColorStop(1, rgba(C.steelDark));
    ctx.beginPath();
    ctx.arc(0, 0.004 * S, 0.034 * S, 0, Math.PI * 2);
    ctx.fillStyle = hub;
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelEdge, 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0.004 * S, 0.009 * S, 0, Math.PI * 2);
    ctx.fillStyle = rgba(C.steelEdge);
    ctx.fill();
    ctx.restore();

    // A finial above it, which does not turn.
    const fy = pivotY - 0.06 * S;
    rod(cx - 0.006 * S, cx + 0.006 * S, fy, pivotY - 0.03 * S);
    const ball = ctx.createRadialGradient(cx - 0.006 * S, fy - 0.006 * S, 0, cx, fy, 0.018 * S);
    ball.addColorStop(0, rgba(C.steelHi));
    ball.addColorStop(1, rgba(C.steelDark));
    ctx.beginPath();
    ctx.arc(cx, fy, 0.017 * S, 0, Math.PI * 2);
    ctx.fillStyle = ball;
    ctx.fill();
  }

  /** A laboratory weight: a cylinder with a knob, standing with its foot at (x, y). */
  function drawWeight(x: number, y: number, size: Size) {
    const { r: rr, h: hh } = BODY[size];
    const r = rr * S;
    const h = hh * S;
    const ry = r * 0.3;
    const body = ctx.createLinearGradient(x - r, 0, x + r, 0);
    body.addColorStop(0, rgba(C.weightMid));
    body.addColorStop(0.22, rgba(C.weightHi));
    body.addColorStop(0.5, rgba(C.weightMid));
    body.addColorStop(1, rgba(C.weightDark));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - r, y - h);
    ctx.lineTo(x - r, y);
    ctx.ellipse(x, y, r, ry, 0, Math.PI, 0, true);
    ctx.lineTo(x + r, y - h);
    ctx.closePath();
    ctx.fill();
    // Its top face.
    ctx.beginPath();
    ctx.ellipse(x, y - h, r, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(mix(C.weightMid, WHITE, 0.25));
    ctx.fill();
    // The neck and the knob.
    const nr = r * 0.38;
    const nh = h * 0.2;
    ctx.fillStyle = body;
    ctx.fillRect(x - nr, y - h - nh, nr * 2, nh);
    const kr = r * 0.5;
    const ky = y - h - nh - kr * 0.75;
    const knob = ctx.createRadialGradient(x - kr * 0.35, ky - kr * 0.35, 0, x, ky, kr);
    knob.addColorStop(0, rgba(C.weightHi));
    knob.addColorStop(1, rgba(C.weightDark));
    ctx.beginPath();
    ctx.arc(x, ky, kr, 0, Math.PI * 2);
    ctx.fillStyle = knob;
    ctx.fill();
  }

  function drawPan(side: Side) {
    const pan = pans[side];
    const h = hook(side);
    const p = panAt(side);
    const rx = panRx;
    const ry = panRy;
    const lit = pan.lit;

    // The stirrup: two rods from the hook to the rim's ends, and a ring at the hook.
    ctx.strokeStyle = rgba(mix(C.steelDark, C.steelEdge, 0.3));
    ctx.lineWidth = Math.max(1, 0.005 * S);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(h.x, h.y + 0.012 * S);
    ctx.quadraticCurveTo(p.x - rx * 0.92, h.y + hang * 0.55, p.x - rx * 0.96, p.y);
    ctx.moveTo(h.x, h.y + 0.012 * S);
    ctx.quadraticCurveTo(p.x + rx * 0.92, h.y + hang * 0.55, p.x + rx * 0.96, p.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y + 0.012 * S, 0.009 * S, 0, Math.PI * 2);
    ctx.stroke();

    if (lit > 0.01) {
      softEllipse(p.x, p.y - 0.06 * S, 0.26 * S, 0.18 * S, mix(steel, WHITE, 0.55), 0.5 * lit);
    }

    // The dish's inside.
    const inside = ctx.createLinearGradient(0, p.y - ry, 0, p.y + ry);
    inside.addColorStop(0, rgba(C.steelDark));
    inside.addColorStop(1, rgba(C.steelLight));
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = inside;
    ctx.fill();

    // The weights, back ones first.
    const order = [...pan.weights].sort((a, b) => SLOTS[a.slot].dy - SLOTS[b.slot].dy);
    for (const w of order) {
      const slot = SLOTS[w.slot];
      drawWeight(p.x + slot.dx * S, p.y + (0.012 + slot.dy) * S, w.size);
    }

    // The front of the dish, over the weights' feet.
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI);
    ctx.bezierCurveTo(
      p.x - rx * 0.7,
      p.y + ry + BOWL * S,
      p.x + rx * 0.7,
      p.y + ry + BOWL * S,
      p.x + rx,
      p.y
    );
    ctx.closePath();
    const bowl = ctx.createLinearGradient(p.x - rx, 0, p.x + rx, 0);
    bowl.addColorStop(0, rgba(C.steelMid));
    bowl.addColorStop(0.25, rgba(C.steelHi));
    bowl.addColorStop(0.6, rgba(C.steelLight));
    bowl.addColorStop(1, rgba(C.steelDark));
    ctx.fillStyle = bowl;
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelEdge, 0.45);
    ctx.lineWidth = Math.max(0.75, 0.0025 * S);
    ctx.stroke();
    // The lip catches the light, more when the cursor is on it.
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = rgba(WHITE, 0.55 + 0.45 * lit);
    ctx.lineWidth = Math.max(1, (0.004 + 0.003 * lit) * S);
    ctx.stroke();
    if (lit > 0.01) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 0.008 * S, rx + 0.018 * S, ry + 0.022 * S, 0, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(steel, 0.7 * lit);
      ctx.lineWidth = Math.max(1.2, 0.006 * S);
      ctx.stroke();
    }

    // Its name, engraved across the bowl: cut dark, with a thin light edge under it.
    const size = Math.max(12, Math.min(21, 0.042 * S));
    const ty = p.y + 0.062 * S;
    ctx.font = `italic 700 ${size}px ${face}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(WHITE, 0.6);
    ctx.fillText(NAMES[side], p.x, ty + Math.max(0.7, 0.06 * size));
    ctx.fillStyle = rgba(ink, 0.9);
    ctx.fillText(NAMES[side], p.x, ty);
  }

  /** The vial of BPC-157: glass, a crimped cap, and the peptide glowing inside. */
  function drawVial() {
    const v = vialBox();
    const { x, w, h, bottom } = v;
    const mid = x + w / 2;
    const breath = 0.88 + 0.12 * Math.sin(time * 1.3);
    const power = breath + 0.45 * vialLit;

    // Its warm light on the plinth and the pillar.
    softEllipse(
      mid,
      bottom - 0.4 * h,
      (0.32 + 0.08 * vialLit) * S,
      (0.3 + 0.06 * vialLit) * S,
      C.glow,
      0.2 * power
    );
    softEllipse(mid + 0.02 * S, bottom + 0.004 * S, 0.09 * S, 0.014 * S, C.shadow, 0.5);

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

    // The glass, lit faintly from inside.
    ctx.fillStyle = rgba(C.glass, 0.5);
    ctx.fill(body);

    // The liquid, glowing, up to its meniscus.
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
    liquid.addColorStop(0, rgba(mix(C.glow, WHITE, 0.35 * Math.min(1, power - 0.6))));
    liquid.addColorStop(0.45, rgba(C.glow));
    liquid.addColorStop(1, rgba(C.accent));
    ctx.fillStyle = liquid;
    ctx.fillRect(x, level, w, bottom - level);
    ctx.beginPath();
    ctx.ellipse(mid, level, w / 2, w * 0.09, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(mix(C.glow, WHITE, 0.45));
    ctx.fill();
    // A slow turn of light in the liquid.
    const swirl = mid + Math.sin(time * 0.8) * w * 0.22;
    softEllipse(
      swirl,
      bottom - h * 0.46,
      w * 0.28,
      h * 0.1,
      mix(C.glow, WHITE, 0.6),
      0.35 + 0.35 * vialLit
    );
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
    ctx.fillRect(x, l0 + (l1 - l0) * 0.08, w, Math.max(1, 0.004 * S));
    ctx.fillRect(x, l1 - (l1 - l0) * 0.08 - Math.max(1, 0.004 * S), w, Math.max(1, 0.004 * S));
    ctx.restore();

    // The glass's rim and highlights.
    ctx.strokeStyle = rgba(C.glassEdge, 0.55);
    ctx.lineWidth = Math.max(0.9, 0.0035 * S);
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

    // The crimped cap: an aluminium band, then the flip-off top in the accent.
    const capW = w * 0.66;
    const band0 = neckTop - h * 0.1;
    const band = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    band.addColorStop(0, rgba(C.steelMid));
    band.addColorStop(0.25, rgba(C.steelHi));
    band.addColorStop(0.7, rgba(C.steelLight));
    band.addColorStop(1, rgba(C.steelDark));
    ctx.fillStyle = band;
    roundRect(mid - capW / 2, band0, capW, neckTop - band0 + h * 0.02, w * 0.04);
    ctx.fill();
    ctx.strokeStyle = rgba(C.steelEdge, 0.4);
    ctx.lineWidth = Math.max(0.75, 0.0025 * S);
    ctx.stroke();
    const flip = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    flip.addColorStop(0, rgba(mix(C.accent, WHITE, 0.15)));
    flip.addColorStop(0.3, rgba(mix(C.glow, WHITE, 0.25)));
    flip.addColorStop(1, rgba(C.deep));
    ctx.fillStyle = flip;
    roundRect(mid - capW * 0.46, band0 - h * 0.055, capW * 0.92, h * 0.065, w * 0.08);
    ctx.fill();
  }

  // The engraving's type may arrive after the first frame: draw again once
  // it has (a still frame is drawn only once).
  void document.fonts.ready.then(() => {
    if (!gone) scene.draw();
  });

  return play(canvas, scene, options);
};
