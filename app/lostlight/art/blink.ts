import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Option I, "Blink comparator": the brass and black-enamel instrument
 * astronomers used to compare two glass plates of the same sky, on a wooden
 * desk at night under a lamp, with an open logbook beside it. Above it, a
 * round view shows what its eyepiece shows: one patch of sky, from one plate
 * and then the other.
 *
 * The verb is "compare, and see what is only on one". The instrument blinks
 * softly between plate A (a night in 1950) and plate B (another night): the
 * stars stay where they are, and nine points that are only on plate A come
 * and go with it, a little clearer each time, as an eye catches them. The
 * lit plate glows on its stage and a pilot light marks it.
 *
 * The pointer does the comparing: over the left of the figure plate A is
 * shown, over the right plate B, with the lever following. When it leaves,
 * the steady blink resumes.
 */

/** Seconds for one plate and back. */
const BLINK = 1.6;
/** When each of the nine is first caught, and how long it takes to be sure of. */
const CATCH_FROM = 0.5;
const CATCH_STEP = 0.14;
const CATCH_TAKES = 1.1;

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` toward `b` by `t`, as "r, g, b" for a colour at an opacity. */
function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(', ');
}

/** "r, g, b" back to "#rrggbb", to mix again. */
function hex(channels: string): string {
  return `#${channels
    .split(',')
    .map((v) => Number(v).toString(16).padStart(2, '0'))
    .join('')}`;
}

interface Star {
  /** Place in the view, as a share of its radius from the centre. */
  x: number;
  y: number;
  size: number;
  alpha: number;
  /** How plate B, another night, shows the same star. */
  other: number;
}

type Point = [number, number];

export const createBlink: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = options.ground;
  const black = '#000000';
  const white = '#ffffff';
  const wallTop = mix(ground, black, 0.35);
  const wallLow = mix(ground, options.accent, 0.08);
  const deskFar = mix(hex(mix(ground, options.accent, 0.3)), black, 0.35);
  const deskNear = mix(hex(mix(ground, options.accent, 0.22)), black, 0.55);
  const warm = mix(options.accent, white, 0.45);
  const wood = mix(options.accent, black, 0.68);
  const woodLit = mix(options.accent, black, 0.48);
  const brass = mix(options.accent, options.text, 0.42);
  const brassDark = mix(options.accent, black, 0.42);
  const enamel = mix(ground, black, 0.55);
  const enamelLit = mix(ground, options.text, 0.2);
  const glass = mix(ground, options.text, 0.14);
  const glassLit = mix(options.accent, white, 0.62);
  const page = mix(hex(mix(options.text, options.accent, 0.16)), ground, 0.28);
  const ink = mix(ground, options.ink2, 0.3);
  const star = mix(options.text, white, 0.45);
  const core = mix(options.accent, white, 0.82);
  const halo = mix(options.accent, white, 0.35);
  const skyA = mix(ground, options.ink2, 0.2);
  const skyB = mix(hex(mix(ground, options.ink2, 0.28)), options.accent, 0.05);
  const skyEdge = mix(ground, black, 0.45);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let deskY = 0;
  let view = { x: 0, y: 0, r: 0 };
  let inst = { x: 0, y: 0, s: 0 };
  let lamp: { x: number; y: number } | null = null;
  let pool = { x: 0, y: 0, rx: 0, ry: 0 };
  let book: { x: number; y: number; w: number } | null = null;
  let stars: Star[] = [];
  let row = { x: 0, y: 0, heading: 0, spacing: 0 };

  // Fixed layers, drawn once per size: the room and the instrument, and the
  // view as each plate shows it.
  const back = document.createElement('canvas');
  const viewA = document.createElement('canvas');
  const viewB = document.createElement('canvas');

  let time = 0;
  let clock = 0;
  /** 1 while plate A is shown, 0 for plate B. */
  let shown = 1;
  let pointer: { x: number; y: number } | null = null;

  /** A point on the instrument, in its own units (its width is 1, up is negative). */
  const at = (ux: number, uy: number): Point => [inst.x + ux * inst.s, inst.y + uy * inst.s];

  /** The two plate stages, left (A) and right (B), as their glass's corners. */
  const stage = (side: -1 | 1): Point[] => {
    const c = side * 0.235;
    return [
      at(c - 0.165, -0.245),
      at(c + 0.165, -0.245),
      at((c + 0.145) * 0.95, -0.35),
      at((c - 0.145) * 0.95, -0.35),
    ];
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      deskY = screen * 0.27;
      view = { x: width * 0.72, y: screen * 0.18, r: Math.min(width * 0.22, screen * 0.1) };
      inst = { x: width * 0.29, y: screen * 0.355, s: Math.min(width * 0.5, screen * 0.24) };
      lamp = null;
      pool = { x: width * 0.3, y: screen * 0.33, rx: width * 0.45, ry: screen * 0.07 };
      book = null;
    } else {
      deskY = height * 0.63;
      view = { x: width * 0.775, y: height * 0.295, r: Math.min(height * 0.19, width * 0.12) };
      inst = { x: width * 0.77, y: height * 0.9, s: Math.min(width * 0.25, height * 0.42) };
      lamp = { x: width * 0.955, y: height * 0.885 };
      pool = { x: width * 0.83, y: height * 0.83, rx: width * 0.2, ry: height * 0.13 };
      book = { x: width * 0.582, y: height * 0.885, w: Math.min(width * 0.1, height * 0.19) };
    }

    // The sky in the view: one field, the same stars on both plates.
    const random = mulberry(1950);
    const count = Math.round(70 + view.r * 0.75);
    stars = Array.from({ length: count }, () => {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * 0.97;
      const bright = Math.pow(random(), 7);
      return {
        x: Math.cos(a) * d,
        y: Math.sin(a) * d,
        size: 0.5 + bright * 1.9 + random() * 0.4,
        alpha: 0.3 + bright * 0.7 + random() * 0.2,
        other: 0.75 + random() * 0.4,
      };
    });
    row = {
      x: view.x - view.r * 0.06,
      y: view.y + view.r * 0.1,
      heading: -0.42,
      spacing: view.r * 0.094,
    };

    drawBack();
    drawView(viewA, 'a');
    drawView(viewB, 'b');
  };

  const sizeLayer = (layer: HTMLCanvasElement, w: number, h: number) => {
    layer.width = Math.max(1, Math.round(w * dpr));
    layer.height = Math.max(1, Math.round(h * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    return c;
  };

  const poly = (c: CanvasRenderingContext2D, points: Point[]) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
    c.closePath();
  };

  /** A soft warm light over a patch. */
  const glow = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    colour: string,
    alpha: number
  ) => {
    if (r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${colour}, ${alpha})`);
    g.addColorStop(1, `rgba(${colour}, 0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  /** The wall, the desk, the lamp's light on both. */
  const drawRoom = (c: CanvasRenderingContext2D) => {
    const wall = c.createLinearGradient(0, 0, 0, deskY);
    wall.addColorStop(0, `rgb(${wallTop})`);
    wall.addColorStop(1, `rgb(${wallLow})`);
    c.fillStyle = wall;
    c.fillRect(0, 0, width, deskY);
    // The lamp's light on the wall behind the instrument.
    glow(c, pool.x, deskY, (phone ? width * 0.7 : width * 0.32) * 1, warm, 0.07);

    const desk = c.createLinearGradient(0, deskY, 0, height);
    desk.addColorStop(0, `rgb(${deskFar})`);
    desk.addColorStop(phone ? 0.25 : 0.6, `rgb(${deskNear})`);
    desk.addColorStop(1, `rgb(${deskNear})`);
    c.fillStyle = desk;
    c.fillRect(0, deskY, width, height - deskY);

    // The grain, long and faint, fading out under the text.
    const random = mulberry(1957);
    const fade = c.createLinearGradient(phone ? 0 : width * 0.45, 0, phone ? 0 : width * 0.75, 0);
    fade.addColorStop(0, `rgba(${woodLit}, 0)`);
    fade.addColorStop(1, `rgba(${woodLit}, 0.5)`);
    c.strokeStyle = fade;
    c.lineWidth = 1;
    const depth = (phone ? screen : height) - deskY;
    for (let i = 0; i < 26; i++) {
      const y = deskY + Math.pow(random(), 1.4) * depth;
      const x0 = random() * width * 0.6;
      c.globalAlpha = 0.08 + random() * 0.12;
      c.beginPath();
      c.moveTo(x0, y);
      c.bezierCurveTo(
        x0 + width * 0.2,
        y + (random() - 0.5) * 6,
        x0 + width * 0.4,
        y + (random() - 0.5) * 6,
        x0 + width * (0.5 + random() * 0.3),
        y
      );
      c.stroke();
    }
    c.globalAlpha = 1;

    // The desk's back edge, catching the light; gone under the headline.
    const edge = c.createLinearGradient(phone ? 0 : width * 0.5, 0, phone ? 0 : width * 0.72, 0);
    edge.addColorStop(0, `rgba(${warm}, 0)`);
    edge.addColorStop(1, `rgba(${warm}, 0.16)`);
    c.fillStyle = edge;
    c.fillRect(0, deskY, width, 1.2);

    // The pool of lamplight on the desk.
    c.save();
    c.translate(pool.x, pool.y);
    c.scale(1, pool.ry / pool.rx);
    glow(c, 0, 0, pool.rx, warm, 0.2);
    c.restore();
  };

  /** An open logbook, with a pencil across it. */
  const drawBook = (c: CanvasRenderingContext2D) => {
    if (!book) return;
    const { x, y, w } = book;
    const h = w * 0.42;
    const tilt = -0.06;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    // Its shadow, then the cover just showing under the pages.
    c.fillStyle = 'rgba(0, 0, 0, 0.35)';
    poly(c, [
      [-w * 0.52, -h * 0.4],
      [w * 0.54, -h * 0.4],
      [w * 0.6, h * 0.62],
      [-w * 0.58, h * 0.62],
    ]);
    c.fill();
    c.fillStyle = `rgb(${mix(options.accent, black, 0.62)})`;
    poly(c, [
      [-w * 0.51, -h * 0.47],
      [w * 0.51, -h * 0.47],
      [w * 0.56, h * 0.53],
      [-w * 0.56, h * 0.53],
    ]);
    c.fill();
    for (const side of [-1, 1]) {
      const g = c.createLinearGradient(0, 0, side * w * 0.5, 0);
      g.addColorStop(0, `rgb(${mix(hex(page), black, 0.25)})`);
      g.addColorStop(0.25, `rgb(${page})`);
      g.addColorStop(1, `rgb(${page})`);
      c.fillStyle = g;
      poly(c, [
        [0, -h * 0.44],
        [side * w * 0.48, -h * 0.42],
        [side * w * 0.53, h * 0.48],
        [0, h * 0.5],
      ]);
      c.fill();
    }
    // Lines of figures in a careful hand.
    const random = mulberry(31);
    c.strokeStyle = `rgba(${ink}, 0.55)`;
    c.lineWidth = Math.max(0.8, w * 0.006);
    c.beginPath();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const ly = -h * 0.3 + i * h * 0.11;
        const from = side < 0 ? -w * 0.44 : w * 0.07;
        const len = w * (0.18 + random() * 0.18);
        c.moveTo(from + (side < 0 ? 0 : 0), ly);
        c.lineTo(from + len, ly + (random() - 0.5) * 0.8);
      }
    }
    c.stroke();
    // A pencil.
    c.rotate(0.32);
    c.fillStyle = `rgb(${mix(options.accent, black, 0.25)})`;
    c.fillRect(-w * 0.1, h * 0.5, w * 0.5, Math.max(2, w * 0.022));
    c.fillStyle = `rgb(${page})`;
    poly(c, [
      [w * 0.4, h * 0.5],
      [w * 0.45, h * 0.5 + Math.max(1, w * 0.011)],
      [w * 0.4, h * 0.5 + Math.max(2, w * 0.022)],
    ]);
    c.fill();
    c.restore();
  };

  /** A gooseneck desk lamp at the right, its shade turned down on the instrument. */
  const drawLamp = (c: CanvasRenderingContext2D) => {
    if (!lamp) return;
    const u = inst.s;
    const base = lamp;
    const top: Point = [base.x + u * 0.03, base.y - u * 0.8];
    const shade: Point = [base.x - u * 0.12, base.y - u * 0.86];
    // Base and stem.
    c.fillStyle = 'rgba(0, 0, 0, 0.4)';
    c.beginPath();
    c.ellipse(base.x, base.y + u * 0.01, u * 0.13, u * 0.03, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = `rgb(${enamel})`;
    c.beginPath();
    c.ellipse(base.x, base.y, u * 0.11, u * 0.026, 0, 0, Math.PI * 2);
    c.fill();
    c.fillRect(base.x - u * 0.11, base.y - u * 0.035, u * 0.22, u * 0.035);
    c.fillStyle = `rgb(${enamelLit})`;
    c.beginPath();
    c.ellipse(base.x, base.y - u * 0.035, u * 0.11, u * 0.026, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = `rgb(${brassDark})`;
    c.lineWidth = Math.max(2, u * 0.014);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(base.x, base.y - u * 0.04);
    c.bezierCurveTo(base.x + u * 0.04, base.y - u * 0.5, top[0] + u * 0.05, top[1], top[0], top[1]);
    c.quadraticCurveTo(top[0] - u * 0.04, top[1] - u * 0.06, shade[0] + u * 0.05, shade[1]);
    c.stroke();
    c.strokeStyle = `rgba(${brass}, 0.6)`;
    c.lineWidth = Math.max(0.8, u * 0.004);
    c.stroke();

    // The shade, a cone turned down and to the left, lit from within.
    c.save();
    c.translate(shade[0], shade[1]);
    c.rotate(0.62);
    const len = u * 0.2;
    const mouth = u * 0.13;
    const body = c.createLinearGradient(-mouth, 0, mouth, 0);
    body.addColorStop(0, `rgb(${enamelLit})`);
    body.addColorStop(1, `rgb(${enamel})`);
    c.fillStyle = body;
    poly(c, [
      [-u * 0.035, -u * 0.02],
      [u * 0.035, -u * 0.02],
      [mouth, len],
      [-mouth, len],
    ]);
    c.fill();
    c.fillStyle = `rgba(${brass}, 0.7)`;
    c.fillRect(-mouth, len - Math.max(1, u * 0.006), mouth * 2, Math.max(1, u * 0.006));
    // The bright mouth and the bulb in it.
    c.fillStyle = `rgb(${glassLit})`;
    c.beginPath();
    c.ellipse(0, len, mouth * 0.96, mouth * 0.24, 0, 0, Math.PI * 2);
    c.fill();
    glow(c, 0, len + mouth * 0.1, mouth * 1.8, warm, 0.35);
    c.restore();
  };

  /** The comparator: a wooden case, an enamel deck with two plate stages, the optics over them. */
  const drawInstrument = (c: CanvasRenderingContext2D) => {
    const s = inst.s;
    if (s < 4) return;
    const line = Math.max(0.75, s * 0.003);

    // Its shadow on the desk, longer away from the lamp.
    c.save();
    c.translate(inst.x - s * 0.06, inst.y + s * 0.005);
    c.scale(1, 0.12);
    glow(c, 0, 0, s * 0.68, '0, 0, 0', 0.6);
    c.restore();

    // The case: dark wood, a raised panel, brass along its top.
    const [cx0, cy0] = at(-0.5, -0.22);
    const caseFace = c.createLinearGradient(cx0, 0, cx0 + s, 0);
    caseFace.addColorStop(0, `rgb(${wood})`);
    caseFace.addColorStop(0.7, `rgb(${woodLit})`);
    caseFace.addColorStop(1, `rgb(${mix(hex(woodLit), options.accent, 0.15)})`);
    c.fillStyle = caseFace;
    c.fillRect(cx0, cy0, s, s * 0.22);
    const shadeDown = c.createLinearGradient(0, cy0, 0, cy0 + s * 0.22);
    shadeDown.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shadeDown.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    c.fillStyle = shadeDown;
    c.fillRect(cx0, cy0, s, s * 0.22);
    // Two raised panels, each with a dark lower and a lit upper edge.
    for (const side of [-1, 1]) {
      const [px, py] = at(side < 0 ? -0.46 : 0.04, -0.185);
      const pw = s * 0.42;
      const ph = s * 0.15;
      c.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      c.lineWidth = line * 1.4;
      c.strokeRect(px, py, pw, ph);
      c.strokeStyle = `rgba(${warm}, 0.13)`;
      c.lineWidth = line;
      c.beginPath();
      c.moveTo(px, py + ph);
      c.lineTo(px, py);
      c.lineTo(px + pw, py);
      c.stroke();
    }
    c.fillStyle = `rgb(${brass})`;
    c.fillRect(cx0, cy0 - s * 0.006, s, s * 0.012);
    c.fillStyle = `rgb(${brassDark})`;
    c.fillRect(cx0, cy0 + s * 0.006, s, s * 0.004);

    // The deck: black enamel, seen from a little above.
    const deck = c.createLinearGradient(0, at(0, -0.37)[1], 0, at(0, -0.22)[1]);
    deck.addColorStop(0, `rgb(${enamel})`);
    deck.addColorStop(1, `rgb(${mix(hex(enamel), options.text, 0.1)})`);
    c.fillStyle = deck;
    poly(c, [at(-0.5, -0.224), at(0.5, -0.224), at(0.465, -0.37), at(-0.465, -0.37)]);
    c.fill();
    c.strokeStyle = `rgba(${brass}, 0.55)`;
    c.lineWidth = line;
    c.beginPath();
    c.moveTo(...at(-0.465, -0.37));
    c.lineTo(...at(0.465, -0.37));
    c.stroke();

    // The stages: a brass frame round each plate. The glass is lit live.
    for (const side of [-1, 1] as const) {
      const g = stage(side);
      const [a, b, cc, d] = g;
      const pad = s * 0.016;
      c.fillStyle = `rgb(${brassDark})`;
      poly(c, [
        [a[0] - pad, a[1] + pad * 0.6],
        [b[0] + pad, b[1] + pad * 0.6],
        [cc[0] + pad, cc[1] - pad * 0.5],
        [d[0] - pad, d[1] - pad * 0.5],
      ]);
      c.fill();
      c.strokeStyle = `rgb(${brass})`;
      c.lineWidth = line;
      c.beginPath();
      c.moveTo(a[0] - pad, a[1] + pad * 0.6);
      c.lineTo(b[0] + pad, b[1] + pad * 0.6);
      c.stroke();
      c.fillStyle = `rgb(${glass})`;
      poly(c, g);
      c.fill();
      // A screw at each stage's outer side: the stage's traverse.
      const [kx, ky] = at(side * 0.475, -0.3);
      c.fillStyle = `rgb(${brass})`;
      c.beginPath();
      c.ellipse(kx, ky, s * 0.018, s * 0.012, 0, 0, Math.PI * 2);
      c.fill();
    }

    // The pillar between the stages, with brass collars.
    const [colX, colTop] = at(-0.035, -0.66);
    const colW = s * 0.07;
    const colH = s * 0.31;
    const column = c.createLinearGradient(colX, 0, colX + colW, 0);
    column.addColorStop(0, `rgb(${enamel})`);
    column.addColorStop(0.65, `rgb(${enamelLit})`);
    column.addColorStop(1, `rgb(${enamel})`);
    c.fillStyle = column;
    c.fillRect(colX, colTop, colW, colH);
    for (const y of [-0.43, -0.58]) {
      const [bx, by] = at(-0.045, y);
      c.fillStyle = `rgb(${brass})`;
      c.fillRect(bx, by, s * 0.09, s * 0.018);
      c.fillStyle = `rgba(255, 255, 255, 0.25)`;
      c.fillRect(bx, by, s * 0.09, Math.max(0.6, s * 0.003));
    }

    // The two objective arms, down from the head to over each plate.
    for (const side of [-1, 1]) {
      const from = at(side * 0.1, -0.64);
      const to = at(side * 0.225, -0.425);
      c.lineCap = 'butt';
      c.strokeStyle = `rgb(${enamel})`;
      c.lineWidth = s * 0.05;
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(...to);
      c.stroke();
      c.strokeStyle = `rgb(${enamelLit})`;
      c.lineWidth = s * 0.012;
      c.beginPath();
      c.moveTo(from[0] + s * 0.012, from[1]);
      c.lineTo(to[0] + s * 0.012, to[1]);
      c.stroke();
      // The objective's brass ring, and its lens.
      c.fillStyle = `rgb(${brass})`;
      c.beginPath();
      c.ellipse(to[0], to[1], s * 0.036, s * 0.014, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = `rgb(${brassDark})`;
      c.fillRect(to[0] - s * 0.036, to[1], s * 0.072, s * 0.022);
      c.fillStyle = `rgb(${brass})`;
      c.beginPath();
      c.ellipse(to[0], to[1] + s * 0.022, s * 0.036, s * 0.012, 0, 0, Math.PI * 2);
      c.fill();
    }

    // The head: the prism box that brings both plates to one eyepiece.
    const [hx, hy] = at(-0.15, -0.77);
    const hw = s * 0.3;
    const hh = s * 0.15;
    const head = c.createLinearGradient(hx, 0, hx + hw, 0);
    head.addColorStop(0, `rgb(${enamel})`);
    head.addColorStop(0.7, `rgb(${enamelLit})`);
    head.addColorStop(1, `rgb(${enamel})`);
    c.fillStyle = head;
    const round = s * 0.02;
    c.beginPath();
    c.roundRect(hx, hy, hw, hh, round);
    c.fill();
    c.strokeStyle = `rgba(${brass}, 0.8)`;
    c.lineWidth = line;
    c.beginPath();
    c.moveTo(hx + round, hy + line);
    c.lineTo(hx + hw - round, hy + line);
    c.stroke();
    // The maker's plate.
    const [mx, my] = at(-0.06, -0.71);
    c.fillStyle = `rgb(${brass})`;
    c.fillRect(mx, my, s * 0.12, s * 0.045);
    c.fillStyle = `rgba(${brassDark}, 0.9)`;
    c.fillRect(mx + s * 0.015, my + s * 0.013, s * 0.09, Math.max(0.7, s * 0.004));
    c.fillRect(mx + s * 0.025, my + s * 0.027, s * 0.07, Math.max(0.7, s * 0.004));
    // The head's focusing knob.
    const [fx, fy] = at(0.17, -0.69);
    c.fillStyle = `rgb(${brassDark})`;
    c.beginPath();
    c.arc(fx, fy, s * 0.034, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = `rgb(${brass})`;
    c.beginPath();
    c.arc(fx - s * 0.004, fy - s * 0.004, s * 0.026, 0, Math.PI * 2);
    c.fill();

    // The eyepiece: a pair of tubes angled up toward the observer, with cups.
    for (const dx of [-0.045, 0.045]) {
      const from = at(dx, -0.76);
      const to = at(dx - 0.07, -0.91);
      c.lineCap = 'butt';
      c.strokeStyle = `rgb(${enamel})`;
      c.lineWidth = s * 0.048;
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(...to);
      c.stroke();
      c.strokeStyle = `rgb(${enamelLit})`;
      c.lineWidth = s * 0.01;
      c.beginPath();
      c.moveTo(from[0] + s * 0.012, from[1]);
      c.lineTo(to[0] + s * 0.012, to[1]);
      c.stroke();
      // A brass ring partway, and the rubber cup at the end.
      const mid: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      c.strokeStyle = `rgb(${brass})`;
      c.lineWidth = s * 0.012;
      c.beginPath();
      c.moveTo(mid[0] - s * 0.026, mid[1] - s * 0.012);
      c.lineTo(mid[0] + s * 0.026, mid[1] + s * 0.012);
      c.stroke();
      c.save();
      c.translate(to[0], to[1]);
      c.rotate(-0.43);
      c.fillStyle = `rgb(${mix(ground, black, 0.7)})`;
      c.beginPath();
      c.ellipse(0, -s * 0.008, s * 0.032, s * 0.014, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = `rgba(${star}, 0.18)`;
      c.beginPath();
      c.ellipse(0, -s * 0.012, s * 0.016, s * 0.006, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Brass knobs on the case, knurled at their rims.
    for (const side of [-1, 1]) {
      const [kx, ky] = at(side * 0.455, -0.1);
      const kr = s * 0.032;
      c.fillStyle = `rgb(${brassDark})`;
      c.beginPath();
      c.arc(kx, ky, kr * 1.12, 0, Math.PI * 2);
      c.fill();
      const face = c.createRadialGradient(kx - kr * 0.3, ky - kr * 0.3, 0, kx, ky, kr);
      face.addColorStop(0, `rgb(${mix(hex(brass), white, 0.35)})`);
      face.addColorStop(1, `rgb(${brass})`);
      c.fillStyle = face;
      c.beginPath();
      c.arc(kx, ky, kr, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = `rgba(${brassDark}, 0.7)`;
      c.lineWidth = Math.max(0.5, s * 0.002);
      c.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        c.moveTo(kx + Math.cos(a) * kr * 0.78, ky + Math.sin(a) * kr * 0.78);
        c.lineTo(kx + Math.cos(a) * kr, ky + Math.sin(a) * kr);
      }
      c.stroke();
    }

    // The pilot lights' bezels, under each stage; they are lit live.
    for (const side of [-1, 1]) {
      const [lx, ly] = at(side * 0.235, -0.13);
      c.fillStyle = `rgb(${brass})`;
      c.beginPath();
      c.arc(lx, ly, s * 0.02, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = `rgb(${mix(options.accent, black, 0.7)})`;
      c.beginPath();
      c.arc(lx, ly, s * 0.013, 0, Math.PI * 2);
      c.fill();
    }

    // The lever's bracket, on the case's right end.
    const [bx, by] = at(0.5, -0.17);
    c.fillStyle = `rgb(${brassDark})`;
    c.fillRect(bx - s * 0.004, by - s * 0.03, s * 0.02, s * 0.06);

    // The lamp's light along the instrument's right side.
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, ...at(0.42, -0.5), s * 0.55, mix(options.accent, black, 0.3), 0.22);
    c.restore();
  };

  /**
   * The light between the eyepiece and the view: a faint widening cone, warm
   * at the eyepiece and cool where it meets the field, so the circle reads as
   * what one sees through it.
   */
  const drawCone = (c: CanvasRenderingContext2D) => {
    const { x: vx, y: vy, r } = view;
    if (r < 2 || inst.s < 4) return;
    const [ex, ey] = at(-0.07, -0.93);
    const dx = vx - ex;
    const dy = vy - ey;
    const d = Math.hypot(dx, dy);
    if (d <= r) return;
    // The circle's rim either side of where the cone comes in.
    const toward = Math.atan2(-dy, -dx);
    const spread = 1.05;
    const near = inst.s * 0.05;
    const px = (-dy / d) * near;
    const py = (dx / d) * near;
    const cone = c.createLinearGradient(ex, ey, vx, vy);
    cone.addColorStop(0, `rgba(${warm}, 0.2)`);
    cone.addColorStop(0.55, `rgba(${star}, 0.07)`);
    cone.addColorStop(1, `rgba(${star}, 0.03)`);
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(ex - px, ey - py);
    c.lineTo(vx + Math.cos(toward + spread) * r, vy + Math.sin(toward + spread) * r);
    c.arc(vx, vy, r, toward + spread, toward - spread, true);
    c.lineTo(ex + px, ey + py);
    c.closePath();
    c.fill();
    glow(c, ex, ey, inst.s * 0.08, warm, 0.25);
  };

  /** The view's brass ring, round the eyepiece's field. */
  const drawBezel = (c: CanvasRenderingContext2D) => {
    const { x, y, r } = view;
    if (r < 2) return;
    const w = Math.max(3, r * 0.05);
    const ring = c.createLinearGradient(x - r, y - r, x + r, y + r);
    ring.addColorStop(0, `rgb(${brassDark})`);
    ring.addColorStop(0.45, `rgb(${brass})`);
    ring.addColorStop(0.55, `rgb(${mix(hex(brass), white, 0.3)})`);
    ring.addColorStop(1, `rgb(${brassDark})`);
    c.strokeStyle = ring;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, r + w / 2, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    c.lineWidth = Math.max(1, w * 0.25);
    c.beginPath();
    c.arc(x, y, r + w * 0.1, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = `rgba(255, 255, 255, 0.12)`;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x, y, r + w, Math.PI * 1.1, Math.PI * 1.6);
    c.stroke();
    // A soft shadow the ring casts, outside.
    const shadow = c.createRadialGradient(x, y, r + w, x, y, r + w * 4);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = shadow;
    c.beginPath();
    c.arc(x, y, r + w * 4, 0, Math.PI * 2);
    c.arc(x, y, r + w, 0, Math.PI * 2, true);
    c.fill();
  };

  const drawBack = () => {
    const c = sizeLayer(back, width, height);
    if (!c) return;
    drawRoom(c);
    drawBook(c);
    drawInstrument(c);
    drawLamp(c);
    drawCone(c);
    drawBezel(c);
  };

  /** The field as one plate shows it: the sky, the stars, the reticle, the vignette. */
  const drawView = (layer: HTMLCanvasElement, plate: 'a' | 'b') => {
    const r = view.r;
    const side = Math.max(2, Math.ceil(r * 2 + 4));
    const c = sizeLayer(layer, side, side);
    if (!c || r < 2) return;
    const o = side / 2;
    c.save();
    c.beginPath();
    c.arc(o, o, r, 0, Math.PI * 2);
    c.clip();
    const sky = c.createRadialGradient(o - r * 0.2, o - r * 0.25, 0, o, o, r);
    sky.addColorStop(0, `rgb(${plate === 'a' ? skyA : skyB})`);
    sky.addColorStop(1, `rgb(${skyEdge})`);
    c.fillStyle = sky;
    c.fillRect(0, 0, side, side);
    // The Milky Way, faint, across the field.
    const random = mulberry(1951);
    for (let i = 0; i < 26; i++) {
      const u = random() * 2 - 1;
      const bx = o + u * r * 0.95;
      const by = o - u * r * 0.55 + (random() - 0.5) * r * 0.35;
      glow(c, bx, by, r * (0.16 + random() * 0.2), star, plate === 'a' ? 0.035 : 0.03);
    }
    for (const s of stars) {
      const x = o + s.x * r;
      const y = o + s.y * r;
      const alpha = Math.min(1, s.alpha * (plate === 'a' ? 1 : s.other));
      c.fillStyle = `rgba(${star}, ${alpha})`;
      if (s.size < 1) {
        c.fillRect(x - s.size / 2, y - s.size / 2, s.size, s.size);
      } else {
        c.beginPath();
        c.arc(x, y, s.size * 0.7, 0, Math.PI * 2);
        c.fill();
      }
      if (s.size > 2) {
        glow(c, x, y, s.size * 3.5, star, 0.18 * alpha);
      }
    }
    // The reticle: a fine cross with a scale along it.
    c.strokeStyle = `rgba(${star}, 0.13)`;
    c.lineWidth = 0.75;
    c.beginPath();
    const gap = r * 0.06;
    c.moveTo(o - r, o);
    c.lineTo(o - gap, o);
    c.moveTo(o + gap, o);
    c.lineTo(o + r, o);
    c.moveTo(o, o - r);
    c.lineTo(o, o - gap);
    c.moveTo(o, o + gap);
    c.lineTo(o, o + r);
    for (let i = -9; i <= 9; i++) {
      if (i === 0) continue;
      const tick = i % 5 === 0 ? r * 0.035 : r * 0.018;
      c.moveTo(o + i * r * 0.1, o - tick);
      c.lineTo(o + i * r * 0.1, o + tick);
    }
    c.stroke();
    // The eyepiece's dark edge.
    const vignette = c.createRadialGradient(o, o, r * 0.62, o, o, r);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
    c.fillStyle = vignette;
    c.fillRect(0, 0, side, side);
    c.restore();
  };

  /** How sure the eye is of each of the nine by now, 0 to 1. */
  const caught = (i: number) =>
    ramp(time, CATCH_FROM + i * CATCH_STEP, CATCH_FROM + i * CATCH_STEP + CATCH_TAKES);

  /** The nine: star-like points, only on plate A. */
  const drawNine = () => {
    if (shown < 0.01) return;
    const r = view.r;
    for (let i = 0; i < 9; i++) {
      const b = caught(i) * shown;
      if (b < 0.01) continue;
      const along = (i - 4) * row.spacing;
      const x = row.x + Math.cos(row.heading) * along;
      const y = row.y + Math.sin(row.heading) * along;
      const size = Math.max(1.2, r * 0.0085);
      glow(ctx, x, y, size * 3.6, halo, 0.45 * b);
      const spike = size * 2.2;
      ctx.strokeStyle = `rgba(${core}, ${0.5 * b})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - spike, y);
      ctx.lineTo(x + spike, y);
      ctx.moveTo(x, y - spike);
      ctx.lineTo(x, y + spike);
      ctx.stroke();
      ctx.fillStyle = `rgba(${core}, ${b})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /** The plates' glass, lit from beneath; the lit one bright, with the specks of its stars. */
  const drawPlates = () => {
    const s = inst.s;
    if (s < 4) return;
    const random = mulberry(7);
    for (const side of [-1, 1] as const) {
      const lit = side < 0 ? shown : 1 - shown;
      const g = stage(side);
      const [a, b, , d] = g;
      ctx.fillStyle = `rgba(${glassLit}, ${0.12 + 0.78 * lit})`;
      poly(ctx, g);
      ctx.fill();
      // The plate's stars, as dark specks on the glass (a negative).
      ctx.fillStyle = `rgba(${mix(ground, black, 0.4)}, ${0.25 + 0.5 * lit})`;
      for (let i = 0; i < 22; i++) {
        const u = random();
        const v = random();
        const x = a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v * (1 - u * 0.1);
        const y = a[1] + (d[1] - a[1]) * v;
        const size = random() < 0.2 ? 1.3 : 0.8;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
      if (side < 0) {
        // The nine, small and warm, on plate A only.
        ctx.fillStyle = `rgba(${mix(options.accent, black, 0.2)}, ${0.85 * lit})`;
        for (let i = 0; i < 9; i++) {
          const u = 0.3 + i * 0.05;
          const v = 0.62 - i * 0.04;
          const x = a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v;
          const y = a[1] + (d[1] - a[1]) * v;
          ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
        }
      }
      // Light up off the lit plate, into the objective above it.
      if (lit > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const [mx, my] = at(side * 0.235, -0.31);
        ctx.translate(mx, my);
        ctx.scale(1, 0.45);
        glow(ctx, 0, 0, s * 0.22, warm, 0.22 * lit);
        ctx.restore();
      }
      // The pilot light under the stage.
      const [lx, ly] = at(side * 0.235, -0.13);
      if (lit > 0.02) {
        glow(ctx, lx, ly, s * 0.05, mix(options.accent, white, 0.2), 0.7 * lit);
      }
      ctx.fillStyle = `rgba(${mix(options.accent, white, 0.35)}, ${lit})`;
      ctx.beginPath();
      ctx.arc(lx, ly, s * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }
    // The blink lever: up for A, down for B.
    const [px, py] = at(0.5, -0.17);
    const angle = -0.55 + (1 - shown) * 1.1;
    const len = s * 0.1;
    ctx.strokeStyle = `rgb(${brass})`;
    ctx.lineWidth = Math.max(1.5, s * 0.012);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + s * 0.006, py);
    ctx.lineTo(px + s * 0.006 + Math.cos(angle) * len, py + Math.sin(angle) * len);
    ctx.stroke();
    ctx.fillStyle = `rgb(${mix(ground, black, 0.6)})`;
    ctx.beginPath();
    ctx.arc(
      px + s * 0.006 + Math.cos(angle) * len,
      py + Math.sin(angle) * len,
      s * 0.017,
      0,
      Math.PI * 2
    );
    ctx.fill();
  };

  /** Plate A or B as the steady blink has it: each held, with a soft change between. */
  const blinkAt = (t: number) => ramp(Math.cos((t / BLINK) * Math.PI * 2), -0.5, 0.5);

  /** Whether the pointer is over the figure, and which plate it asks for. */
  const asked = (x: number, y: number): number | null => {
    if (phone) {
      if (y > screen * 0.42) return null;
    } else if (x < width * 0.56) {
      return null;
    }
    const mid = phone ? inst.x + (view.x - inst.x) * 0.5 : inst.x;
    const soft = width * (phone ? 0.06 : 0.025);
    return 1 - ramp(x, mid - soft, mid + soft);
  };

  const scene: Scene = {
    // Plate A held, all nine caught.
    stillAt: BLINK * 2,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      time += dt;
      const wanted = pointer ? asked(pointer.x, pointer.y) : null;
      if (wanted == null) {
        clock += dt;
        shown = blinkAt(clock);
      } else {
        shown += (wanted - shown) * Math.min(1, dt * 7);
      }
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
      // Pick the blink up from the plate now shown.
      clock = shown > 0.5 ? 0 : BLINK / 2;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(back, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPlates();
      if (view.r >= 2) {
        const side = Math.max(2, Math.ceil(view.r * 2 + 4));
        const x = view.x - side / 2;
        const y = view.y - side / 2;
        ctx.drawImage(viewB, x, y, side, side);
        ctx.globalAlpha = shown;
        ctx.drawImage(viewA, x, y, side, side);
        ctx.globalAlpha = 1;
        drawNine();
      }
    },
  };

  return play(canvas, scene, options);
};
