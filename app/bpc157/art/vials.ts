import { figureBox } from './place';
import { mulberry, play, type HeroLabel, type HeroStart, type Scene } from './scene';

/**
 * Option D, "What is in the vial": BPC-157 as people buy it. Three vials
 * that look alike, each labelled BPC-157 under a different maker's cap,
 * stand on an inspection light box on a bench in daylight. In turn the box's
 * light passes up through each one and shows what is really inside: the
 * first glows clear in the accent (the peptide), the second turns cloudy,
 * with a few flecks settled at the bottom, and the third is pale and thin,
 * little intact peptide left. Then all three are lit together, and then the
 * light goes down and they look alike again.
 *
 * Hovering (or tapping) a vial lifts it a little and lights it at once; it
 * stays lit for a few seconds after the cursor has gone. Lifting the cloudy
 * one stirs its flecks, which settle again slowly. The figure's own play
 * starts again from the first vial a little after that.
 *
 * Seeded and scripted, so it plays the same on every visit. `stillAt` is a
 * moment with all three vials lit side by side.
 */

type RGB = [number, number, number];
type Kind = 'true' | 'cloudy' | 'pale';

/** What is in each vial, left to right. */
const KINDS: Kind[] = ['true', 'cloudy', 'pale'];

/** The inspection's own play: which vials are lit, and when, in a 15-second cycle. */
const CYCLE = 15;
const SPANS: { on: number; off: number; vials: number[] }[] = [
  { on: 0.3, off: 3.7, vials: [0] },
  { on: 2.7, off: 6.3, vials: [1] },
  { on: 5.3, off: 8.7, vials: [2] },
  { on: 9.5, off: 13.1, vials: [0, 1, 2] },
];
/** The play opens this far in, with the first vial already lighting. */
const START = 1.5;
/** How long a vial stays lit after the cursor leaves it. */
const HOLD = 3;

/** A vial's proportions, in S: body width, and height from its foot to the top of its neck. */
const VIAL_W = 0.225;
const VIAL_H = 0.5;
const SPACING = 0.33;
const LIFT = 0.035;
/** The light box's half-width, in S. */
const BOX_HALF = 0.53;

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

/** A fleck of something that should not be there, in the cloudy vial. */
interface Fleck {
  /** Across the vial's inside, 0 to 1. */
  u: number;
  /** Height above the vial's floor, as a share of the vial's height; and where it comes to rest. */
  y: number;
  rest: number;
  /** Where a suspended one starts when the light comes on; null for one that lies on the floor. */
  from: number | null;
  size: number;
  turn: number;
  /** Its outline: a few radii, so no two are the same shape. */
  edge: number[];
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
    caseLight: mix(steel, WHITE, 0.78),
    caseMid: mix(steel, WHITE, 0.55),
    caseDark: mix(steel, ink, 0.1),
    panel: mix(ground2, ink, 0.04),
    panelNear: mix(ground, WHITE, 0.2),
    paper: mix(ground, WHITE, 0.86),
    glass: mix(ground, WHITE, 0.5),
    glassEdge: mix(steel, ink, 0.15),
    /** Every vial in ordinary light: a dull, faintly warm liquid. */
    dull: mix(mix(ground2, accent, 0.22), ink, 0.12),
    accent,
    glow,
    deep: mix(accent, ink, 0.35),
    /** Under the light: the cloudy one's milk, the pale one's water. */
    milk: mix(mix(accent, steel, 0.4), WHITE, 0.76),
    pale: mix(accent, WHITE, 0.82),
    fleck: mix(ink, accent, 0.28),
    band: mix(steel, ink, 0.3),
  };
  /** Each maker's flip-off top: three greys. */
  const CAPS: RGB[] = [mix(steel, ink, 0.18), mix(ink, steel, 0.3), mix(steel, WHITE, 0.5)];

  /* Layout, set by resize. Everything is measured in S, the row's size. */
  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let S = 300;
  let cx = 0;
  let by = 0; // the bench line, where the light box stands
  let baseY = 0; // where the vials stand on the box's top
  let panelBack = 0;
  let panelFront = 0;
  let sized = false;

  /* State. */
  const lit = [0, 0, 0];
  const lift = [0, 0, 0];
  const held = [-10, -10, -10];
  let time = 0;
  /** The script's clock: it runs only while nobody is looking at a vial. */
  let clock = 0;
  let hover: number | null = null;
  let lastBusy = -10;
  let touched = false;

  const random = mulberry(157);
  const shape = () => Array.from({ length: 5 }, () => 0.55 + 0.45 * random());
  const flecks: Fleck[] = [
    // Lying on the floor.
    { u: 0.3, rest: 0.05, from: null, size: 0.015, turn: 0.4 },
    { u: 0.72, rest: 0.048, from: null, size: 0.012, turn: 2.8 },
    // Still settling.
    { u: 0.38, rest: 0.05, from: 0.5, size: 0.012, turn: 1.2 },
    { u: 0.64, rest: 0.048, from: 0.4, size: 0.01, turn: 2.2 },
    { u: 0.2, rest: 0.05, from: 0.6, size: 0.009, turn: 0.2 },
  ].map((f) => ({ ...f, y: f.from ?? f.rest, edge: shape() }));

  const vialAt = (i: number) => {
    const w = VIAL_W * S;
    const h = VIAL_H * S;
    const mid = cx + (i - 1) * SPACING * S;
    const bottom = baseY - lift[i] * LIFT * S;
    return { x: mid - w / 2, w, h, bottom, mid };
  };

  const labelSize = () => Math.max(8.5, Math.min(13, 0.024 * S));
  let labelKey = '';
  const emitLabels = () => {
    if (!sized) return;
    const size = labelSize();
    const list: HeroLabel[] = [0, 1, 2].map((i) => {
      const v = vialAt(i);
      return {
        id: `vial${i}`,
        text: 'BPC-157',
        printed: true,
        x: Math.round(v.mid),
        y: Math.round(v.bottom - 0.21 * v.h),
        size,
      };
    });
    const key = list.map((l) => `${l.x},${l.y}`).join(';') + size;
    if (key === labelKey) return;
    labelKey = key;
    options.onLabels?.(list);
  };

  const scripted = (i: number, c: number) =>
    SPANS.some((s) => s.vials.includes(i) && c >= s.on && c < s.off);

  /** Lifting the cloudy vial stirs what lies on its floor. */
  const stir = () => {
    for (const f of flecks) f.y = Math.max(f.y, f.rest + 0.08 + 0.16 * ((f.u * 7.3) % 1));
  };

  const scene: Scene = {
    stillAt: 9.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      const box = figureBox(width, height, screen);
      S = Math.min((box.r - box.l) / (2 * BOX_HALF), (box.b - box.t) / 0.76, 640);
      cx = (box.l + box.r) / 2;
      by = (box.t + box.b) / 2 + 0.27 * S;
      panelFront = by - 0.062 * S;
      panelBack = panelFront - 0.085 * S;
      baseY = panelFront - 0.04 * S;
      sized = true;
      buildRoom();
      labelKey = '';
      emitLabels();
    },
    step(dt) {
      time += dt;
      if (hover !== null) held[hover] = time + HOLD;
      const busy = hover !== null || held.some((t) => t > time);
      if (busy) lastBusy = time;
      const resting = !busy && time - lastBusy > 0.8;
      if (resting) {
        if (touched) {
          // After the visitor's turn, the inspection starts again from the first vial.
          touched = false;
          clock = 0;
        }
        clock += dt;
      }
      const c = clock % CYCLE;
      for (let i = 0; i < 3; i += 1) {
        const mine = hover === i || held[i] > time;
        const want = mine || (resting && scripted(i, c));
        const rate = want ? (mine ? 9 : 2.6) : 1.5;
        lit[i] += ((want ? 1 : 0) - lit[i]) * Math.min(1, dt * rate);
        lift[i] += ((hover === i ? 1 : 0) - lift[i]) * Math.min(1, dt * 10);
      }

      // The flecks: in the dark, the settling ones go back up; in the light they sink, slowly.
      const cloudy = KINDS.indexOf('cloudy');
      for (const f of flecks) {
        if (lit[cloudy] < 0.03 && f.from !== null) f.y = f.from;
        else if (f.y > f.rest) f.y = Math.max(f.rest, f.y - dt * 0.03);
      }
      emitLabels();
    },
    pointer(x, y) {
      let over: number | null = null;
      for (let i = 0; i < 3; i += 1) {
        const v = vialAt(i);
        if (
          x > v.x - 0.05 * S &&
          x < v.x + v.w + 0.05 * S &&
          y > v.bottom - 1.06 * v.h &&
          y < v.bottom + 0.05 * S
        ) {
          over = i;
        }
      }
      if (over !== null && over !== hover) {
        touched = true;
        if (KINDS[over] === 'cloudy') stir();
      }
      hover = over;
      canvas.style.cursor = over !== null ? 'pointer' : '';
    },
    pointerOut() {
      hover = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (room) ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPanelLight();
      for (let i = 0; i < 3; i += 1) drawHalo(i);
      for (let i = 0; i < 3; i += 1) drawVial(i);
    },
  };

  /* The room, drawn once for each size: daylight through a window behind
     the row, the bench, and the light box standing on it with its panel at
     rest. Soft and still, so the vials stay the sharpest things on the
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

    // The window: a deep recess, four tall panes of daylight.
    const wx0 = cx - 0.56 * S;
    const wx1 = cx + 0.56 * S;
    const wy0 = by - 1.12 * S;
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
    g.fillStyle = rgba(mix(ground, ground2, 0.5));
    const bar = 0.022 * S;
    g.fillRect(cx - bar / 2, wy0, bar, wy1 - wy0);
    g.fillRect(wx0, wy0 + (wy1 - wy0) * 0.4 - bar / 2, wx1 - wx0, bar);
    g.restore();
    const spill = g.createRadialGradient(cx, by - 0.6 * S, 0.2 * S, cx, by - 0.6 * S, 1.2 * S);
    spill.addColorStop(0, rgba(C.wallLight, 0.6));
    spill.addColorStop(1, rgba(C.wallLight, 0));
    g.fillStyle = spill;
    g.fillRect(0, 0, width, by);
    const meet = g.createLinearGradient(0, by - 0.18 * S, 0, by - 0.06 * S);
    meet.addColorStop(0, rgba(C.benchFar, 0));
    meet.addColorStop(1, rgba(C.benchFar, 0.55));
    g.fillStyle = meet;
    g.fillRect(0, by - 0.18 * S, width, 0.12 * S);

    // The bench's top, seen from a little above, then its front edge.
    const top0 = by - 0.06 * S;
    const top1 = by + 0.06 * S;
    const top = g.createLinearGradient(0, top0, 0, top1);
    top.addColorStop(0, rgba(C.benchFar));
    top.addColorStop(1, rgba(C.benchNear));
    g.fillStyle = top;
    g.fillRect(0, top0, width, top1 - top0);
    g.fillStyle = rgba(WHITE, 0.75);
    g.fillRect(0, top1, width, Math.max(1, 0.004 * S));
    const face = g.createLinearGradient(0, top1, 0, top1 + 0.12 * S);
    face.addColorStop(0, rgba(C.benchFace));
    face.addColorStop(1, rgba(ground));
    g.fillStyle = face;
    g.fillRect(0, top1 + 0.004 * S, width, height - top1);

    // The light box: its shadow on the bench, an enamel case, and the opal panel on top.
    const lx0 = cx - BOX_HALF * S;
    const lx1 = cx + BOX_HALF * S;
    const foot = by + 0.022 * S;
    softEllipseOn(g, cx + 0.03 * S, foot, 0.6 * S, 0.035 * S, C.shadow, 0.45);
    const caseFront = g.createLinearGradient(lx0, 0, lx1, 0);
    caseFront.addColorStop(0, rgba(C.caseMid));
    caseFront.addColorStop(0.2, rgba(C.caseLight));
    caseFront.addColorStop(0.7, rgba(C.caseMid));
    caseFront.addColorStop(1, rgba(mix(C.caseMid, C.caseDark, 0.4)));
    g.fillStyle = caseFront;
    g.beginPath();
    g.roundRect(lx0, panelFront, lx1 - lx0, foot - panelFront, 0.012 * S);
    g.fill();
    g.strokeStyle = rgba(C.steelDark, 0.35);
    g.lineWidth = Math.max(0.75, 0.0025 * S);
    g.stroke();
    // Its lip catches the daylight; a seam, and a small switch with its light on.
    g.fillStyle = rgba(WHITE, 0.8);
    g.fillRect(lx0 + 0.01 * S, panelFront + 0.5, lx1 - lx0 - 0.02 * S, Math.max(1, 0.004 * S));
    g.fillStyle = rgba(C.steelMid, 0.45);
    g.fillRect(lx0 + 0.02 * S, panelFront + 0.03 * S, lx1 - lx0 - 0.04 * S, Math.max(1, 0.003 * S));
    const sw = { x: lx1 - 0.09 * S, y: panelFront + 0.045 * S, w: 0.05 * S, h: 0.022 * S };
    g.fillStyle = rgba(C.steelDark);
    g.beginPath();
    g.roundRect(sw.x, sw.y, sw.w, sw.h, sw.h / 2);
    g.fill();
    g.fillStyle = rgba(WHITE, 0.95);
    g.beginPath();
    g.arc(sw.x + sw.w * 0.72, sw.y + sw.h / 2, sw.h * 0.28, 0, Math.PI * 2);
    g.fill();

    // The top: a thin frame round the opal panel, seen from a little above.
    const inset = 0.05 * S;
    g.beginPath();
    g.moveTo(lx0 + inset, panelBack);
    g.lineTo(lx1 - inset, panelBack);
    g.lineTo(lx1, panelFront);
    g.lineTo(lx0, panelFront);
    g.closePath();
    g.fillStyle = rgba(C.caseLight);
    g.fill();
    const f = 0.014 * S;
    panelPath(g, f);
    const opal = g.createLinearGradient(0, panelBack, 0, panelFront);
    opal.addColorStop(0, rgba(C.panel));
    opal.addColorStop(1, rgba(C.panelNear));
    g.fillStyle = opal;
    g.fill();
    g.strokeStyle = rgba(C.steelMid, 0.4);
    g.lineWidth = Math.max(0.75, 0.002 * S);
    g.stroke();
  }

  /** The opal panel's outline, inside a frame `f` wide. */
  function panelPath(g: CanvasRenderingContext2D, f: number) {
    const lx0 = cx - BOX_HALF * S;
    const lx1 = cx + BOX_HALF * S;
    const inset = 0.05 * S;
    g.beginPath();
    g.moveTo(lx0 + inset + f, panelBack + f * 0.4);
    g.lineTo(lx1 - inset - f, panelBack + f * 0.4);
    g.lineTo(lx1 - f * 1.2, panelFront - f * 0.5);
    g.lineTo(lx0 + f * 1.2, panelFront - f * 0.5);
    g.closePath();
  }

  function softEllipseOn(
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
  const softEllipse = (x: number, y: number, rx: number, ry: number, c: RGB, a: number) =>
    softEllipseOn(ctx, x, y, rx, ry, c, a);

  /** What the light shows in each vial, at its fullest. */
  const shown = (kind: Kind): RGB =>
    kind === 'true' ? C.glow : kind === 'cloudy' ? mix(C.milk, WHITE, 0.3) : WHITE;

  /* The panel brightens under a vial being looked at: a pool of white, warmed
     a little where the peptide sends light back. */
  function drawPanelLight() {
    ctx.save();
    panelPath(ctx, 0.014 * S);
    ctx.clip();
    for (let i = 0; i < 3; i += 1) {
      const L = lit[i];
      const mid = cx + (i - 1) * SPACING * S;
      softEllipse(mid, baseY, 0.2 * S, 0.05 * S, WHITE, 0.15 + 0.85 * L);
      softEllipse(mid, baseY + 0.004 * S, 0.16 * S, 0.034 * S, WHITE, L);
      if (KINDS[i] === 'true' && L > 0.01) {
        softEllipse(mid, baseY + 0.008 * S, 0.13 * S, 0.026 * S, C.glow, 0.5 * L);
      }
    }
    ctx.restore();
    // Where the panel is bright, its light rises off it a little.
    for (let i = 0; i < 3; i += 1) {
      const L = lit[i];
      if (L < 0.01) continue;
      const mid = cx + (i - 1) * SPACING * S;
      softEllipse(mid, panelBack + 0.01 * S, 0.24 * S, 0.05 * S, WHITE, 0.55 * L);
    }
  }

  /* Behind a lit vial, its light on the wall: warm for the peptide, a dull
     milk for the cloudy one, a thin white for the pale one. */
  function drawHalo(i: number) {
    const L = lit[i];
    if (L < 0.01) return;
    const v = vialAt(i);
    const kind = KINDS[i];
    const strength = kind === 'true' ? 0.42 : kind === 'cloudy' ? 0.45 : 0.5;
    const reach = kind === 'cloudy' ? 0.2 : 0.27;
    softEllipse(
      v.mid,
      v.bottom - 0.42 * v.h,
      reach * S,
      reach * 1.25 * S,
      shown(kind),
      strength * L
    );
  }

  function bodyPath(x: number, w: number, h: number, bottom: number) {
    const mid = x + w / 2;
    const neckW = w * 0.56;
    const shoulder = bottom - h * 0.72;
    const neckTop = bottom - h * 0.88;
    const r = w * 0.16;
    const p = new Path2D();
    p.moveTo(x, shoulder);
    p.lineTo(x, bottom - r);
    p.quadraticCurveTo(x, bottom, x + r, bottom);
    p.lineTo(x + w - r, bottom);
    p.quadraticCurveTo(x + w, bottom, x + w, bottom - r);
    p.lineTo(x + w, shoulder);
    p.bezierCurveTo(
      x + w,
      shoulder - h * 0.08,
      mid + neckW / 2,
      shoulder - h * 0.06,
      mid + neckW / 2,
      neckTop + h * 0.035
    );
    p.lineTo(mid + neckW / 2, neckTop);
    p.lineTo(mid - neckW / 2, neckTop);
    p.lineTo(mid - neckW / 2, neckTop + h * 0.035);
    p.bezierCurveTo(mid - neckW / 2, shoulder - h * 0.06, x, shoulder - h * 0.08, x, shoulder);
    p.closePath();
    return { body: p, neckTop };
  }

  /** The liquid in ordinary light, then, as the light comes up, what it really is. */
  function drawLiquid(kind: Kind, x: number, w: number, h: number, bottom: number, L: number) {
    const mid = x + w / 2;
    const floor = bottom - 0.035 * h;
    const level = bottom - 0.66 * h;
    // In ordinary light every vial looks the same. The pale one's light shows
    // through it, so its dull look gives way to almost nothing.
    const dull = ctx.createLinearGradient(0, level, 0, floor);
    dull.addColorStop(0, rgba(C.dull));
    dull.addColorStop(1, rgba(mix(C.dull, WHITE, 0.25)));
    ctx.save();
    ctx.globalAlpha = kind === 'pale' ? 1 - L : 1;
    ctx.fillStyle = dull;
    ctx.fillRect(x, level, w, floor - level);
    ctx.restore();

    let surface = mix(C.dull, WHITE, 0.35);
    if (L > 0.004) {
      ctx.save();
      ctx.globalAlpha = L;
      if (kind === 'true') {
        // Clear and glowing all the way up, lit from below like amber glass: deep at the walls, bright through the middle.
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, rgba(mix(C.accent, ink, 0.04)));
        g.addColorStop(0.22, rgba(C.accent));
        g.addColorStop(0.5, rgba(C.glow));
        g.addColorStop(0.78, rgba(C.accent));
        g.addColorStop(1, rgba(mix(C.accent, ink, 0.08)));
        ctx.fillStyle = g;
        ctx.fillRect(x, level, w, floor - level);
        // The light comes in at the foot and rises straight up through it.
        const rise = ctx.createLinearGradient(0, level, 0, floor);
        rise.addColorStop(0, rgba(C.glow, 0));
        rise.addColorStop(0.6, rgba(mix(C.glow, WHITE, 0.3), 0.25));
        rise.addColorStop(1, rgba(mix(C.glow, WHITE, 0.6), 0.85));
        ctx.fillStyle = rise;
        ctx.fillRect(x, level, w, floor - level);
        const shaft = ctx.createLinearGradient(x, 0, x + w, 0);
        shaft.addColorStop(0.25, rgba(WHITE, 0));
        shaft.addColorStop(0.5, rgba(mix(C.glow, WHITE, 0.55), 0.55));
        shaft.addColorStop(0.75, rgba(WHITE, 0));
        ctx.fillStyle = shaft;
        ctx.fillRect(x, level, w, floor - level);
        const swirl = mid + Math.sin(time * 0.8) * w * 0.2;
        softEllipse(swirl, bottom - 0.48 * h, w * 0.24, h * 0.07, mix(C.glow, WHITE, 0.65), 0.35);
        surface = mix(surface, mix(C.glow, WHITE, 0.45), L);
      } else if (kind === 'cloudy') {
        // Milky: the light goes in at the foot and is lost on the way up.
        const g = ctx.createLinearGradient(0, level, 0, floor);
        g.addColorStop(0, rgba(mix(C.milk, ink, 0.13)));
        g.addColorStop(0.5, rgba(C.milk));
        g.addColorStop(1, rgba(mix(C.milk, WHITE, 0.65)));
        ctx.fillStyle = g;
        ctx.fillRect(x, level, w, floor - level);
        // A slow, soft turning of the haze.
        for (let k = 0; k < 3; k += 1) {
          const drift = Math.sin(time * 0.22 + k * 2.1) * w * 0.18;
          softEllipse(
            mid + drift + (k - 1) * w * 0.2,
            level + (0.14 + 0.15 * k) * h,
            w * 0.42,
            h * 0.1,
            mix(C.milk, WHITE, 0.7),
            0.6
          );
        }
        surface = mix(surface, mix(C.milk, WHITE, 0.25), L);
      } else {
        // Pale and thin: little left to colour it, and the room shows through.
        const g = ctx.createLinearGradient(0, level, 0, floor);
        g.addColorStop(0, rgba(C.pale, 0.6));
        g.addColorStop(1, rgba(mix(C.pale, WHITE, 0.6), 0.6));
        ctx.fillStyle = g;
        ctx.fillRect(x, level, w, floor - level);
        const shaft = ctx.createLinearGradient(x, 0, x + w, 0);
        shaft.addColorStop(0.15, rgba(WHITE, 0));
        shaft.addColorStop(0.5, rgba(WHITE, 0.75));
        shaft.addColorStop(0.85, rgba(WHITE, 0));
        ctx.fillStyle = shaft;
        ctx.fillRect(x, level, w, floor - level);
        surface = mix(surface, WHITE, L);
      }
      ctx.restore();
    }
    // The meniscus.
    ctx.beginPath();
    ctx.ellipse(mid, level, w / 2, w * 0.08, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(surface);
    ctx.fill();
  }

  /** The flecks in the cloudy vial, seen only in the light. */
  function drawFlecks(x: number, w: number, h: number, bottom: number, L: number) {
    if (L < 0.02) return;
    const floor = bottom - 0.035 * h;
    // A fine sediment on the floor.
    const silt = ctx.createLinearGradient(0, floor - 0.05 * h, 0, floor);
    silt.addColorStop(0, rgba(C.fleck, 0));
    silt.addColorStop(1, rgba(C.fleck, 0.4 * L));
    ctx.fillStyle = silt;
    ctx.fillRect(x, floor - 0.05 * h, w, 0.05 * h);
    ctx.fillStyle = rgba(C.fleck, 0.85 * L);
    for (const f of flecks) {
      const fx = x + w * (0.1 + 0.8 * f.u);
      const fy = floor - (f.y - 0.035) * h;
      const r = f.size * S;
      // Settling flakes turn a little as they sink.
      const a = f.turn + (f.y - f.rest) * 6;
      ctx.beginPath();
      f.edge.forEach((e, k) => {
        const t = a + (k / f.edge.length) * Math.PI * 2;
        const px = fx + Math.cos(t) * r * e;
        const py = fy + Math.sin(t) * r * e * 0.6;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
    }
  }

  /** A vial: glass, its liquid, its maker's paper label, its crimped cap. */
  function drawVial(i: number) {
    const v = vialAt(i);
    const { x, w, h, bottom, mid } = v;
    const L = lit[i];
    const kind = KINDS[i];
    const { body, neckTop } = bodyPath(x, w, h, bottom);

    // Where it stands on the panel, the glass foot shows dark until it lifts.
    softEllipse(mid, baseY + 0.002 * S, w * 0.58, w * 0.08, C.shadow, 0.35 * (1 - lift[i]));

    ctx.fillStyle = rgba(C.glass, 0.55);
    ctx.fill(body);

    ctx.save();
    ctx.clip(body);
    drawLiquid(kind, x, w, h, bottom, L);
    if (kind === 'cloudy') drawFlecks(x, w, h, bottom, L);
    // The thick glass foot, lit from the panel below.
    const floor = bottom - 0.035 * h;
    const foot = ctx.createLinearGradient(0, floor, 0, bottom);
    foot.addColorStop(0, rgba(WHITE, 0.3 + 0.6 * L));
    foot.addColorStop(1, rgba(mix(C.glass, WHITE, 0.5), 0.7 + 0.3 * L));
    ctx.fillStyle = foot;
    ctx.fillRect(x, floor, w, bottom - floor);

    // The paper label, each maker's own bands; the light glows through it a little.
    const l0 = bottom - 0.31 * h;
    const l1 = bottom - 0.11 * h;
    const paper = ctx.createLinearGradient(x, 0, x + w, 0);
    paper.addColorStop(0, rgba(mix(C.paper, C.steelLight, 0.35)));
    paper.addColorStop(0.3, rgba(C.paper));
    paper.addColorStop(1, rgba(mix(C.paper, C.steelMid, 0.45)));
    ctx.fillStyle = paper;
    ctx.fillRect(x, l0, w, l1 - l0);
    if (L > 0.01) {
      ctx.fillStyle = rgba(mix(WHITE, shown(kind), 0.25), 0.35 * L);
      ctx.fillRect(x, l0, w, l1 - l0);
    }
    const line = Math.max(1, 0.004 * S);
    ctx.fillStyle = rgba(C.band, 0.85);
    if (i === 0) {
      ctx.fillRect(x, l0 + (l1 - l0) * 0.08, w, line);
      ctx.fillRect(x, l1 - (l1 - l0) * 0.08 - line, w, line);
    } else if (i === 1) {
      ctx.fillRect(x, l0, w, (l1 - l0) * 0.16);
    } else {
      ctx.fillRect(x, l1 - (l1 - l0) * 0.14, w, (l1 - l0) * 0.14);
      ctx.fillRect(x, l0 + (l1 - l0) * 0.1, w, line);
    }
    ctx.restore();

    // The glass's rim and highlights, brighter in the light.
    ctx.strokeStyle = rgba(mix(C.glassEdge, WHITE, 0.4 * L), 0.55 + 0.2 * L);
    ctx.lineWidth = Math.max(0.9, 0.0035 * S);
    ctx.stroke(body);
    ctx.save();
    ctx.clip(body);
    const shine = ctx.createLinearGradient(x, 0, x + w, 0);
    shine.addColorStop(0, rgba(WHITE, 0));
    shine.addColorStop(0.14, rgba(WHITE, 0.7 + 0.25 * L));
    shine.addColorStop(0.26, rgba(WHITE, 0));
    shine.addColorStop(0.82, rgba(WHITE, 0));
    shine.addColorStop(0.9, rgba(WHITE, 0.3 + 0.3 * L));
    shine.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = shine;
    ctx.fillRect(x, neckTop, w, bottom - neckTop);
    ctx.restore();

    // The crimped aluminium band, then the maker's flip-off top.
    const capW = w * 0.66;
    const band0 = neckTop - h * 0.09;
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
    ctx.lineWidth = Math.max(0.75, 0.0025 * S);
    ctx.stroke();
    const cap = CAPS[i];
    const flip = ctx.createLinearGradient(mid - capW / 2, 0, mid + capW / 2, 0);
    flip.addColorStop(0, rgba(cap));
    flip.addColorStop(0.3, rgba(mix(cap, WHITE, 0.35)));
    flip.addColorStop(1, rgba(mix(cap, ink, 0.35)));
    ctx.fillStyle = flip;
    ctx.beginPath();
    ctx.roundRect(mid - capW * 0.46, band0 - h * 0.05, capW * 0.92, h * 0.06, w * 0.08);
    ctx.fill();
  }

  // Open part-way into the play, with the first vial already lighting.
  for (let t = 0; t < START; t += 1 / 60) scene.step(1 / 60);
  time = 0;
  lastBusy = -10;

  return play(canvas, scene, options);
};
