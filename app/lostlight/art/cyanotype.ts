import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Hero option K, "Cyanotype": the sky as a sun print. A sheet of paper lies
 * on the dark ground, brushed with sensitiser in uneven strokes; in the sun
 * the pale yellow-green coat turns Prussian blue everywhere but where the
 * image kept the light off, and those parts stay the paper's white. The
 * image is a night sky and a patent-style line drawing of a 1950s Schmidt
 * telescope, with its corrector, mirror and plate holder drawn in hidden
 * lines and the light's path through it.
 *
 * The verb is "develop": over six seconds the blue deepens and the drawing
 * comes up white; last, nine points in a short row come up in the sky the
 * telescope looks at. It holds, then the sheet is washed back and exposed
 * again.
 *
 * The pointer is the sun: where it passes, the paper exposes at once, so the
 * visitor can bring the print up themselves, and once it is up, goes on to a
 * deeper blue than the rest, as a print left longer in the sun does.
 */

/** Seconds for one print: develop, hold, wash. */
const CYCLE = 12;
/** Where the first print opens, so some of it shows at once. */
const OPEN_AT = 1.6;
/** How long the sun takes to bring the blue up fully. */
const DEVELOP = 6;
/** When the sheet starts to be washed back for the next print. */
const WASH_FROM = 11;
/** When the first of the nine comes up, and the gap to the next. */
const NINE_FROM = 5;
const NINE_STEP = 0.14;
/** The exposure map's scale: a quarter of the canvas, softened when drawn. */
const MAP = 0.25;

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];

/** `a` toward `b` by `t`. */
const lerp = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** A colour as CSS, at an opacity. */
const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A dry-brush tail: a thin streak where the brush ran out past a stroke's end. */
interface Tail {
  y: number;
  length: number;
  thick: number;
  /** How far it wanders off level by its tip. */
  drift: number;
  alpha: number;
}

/** One horizontal stroke of the brush across the print. */
interface Band {
  points: [number, number][];
  left: number;
  right: number;
  tailsLeft: Tail[];
  tailsRight: Tail[];
}

export const createCyanotype: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);

  // The paper, a little warm; the sensitiser before the sun, a pale
  // yellow-green; Prussian blue after it, drawn toward the page's navy.
  const paper = lerp(text, accent, 0.08);
  const paperShade = lerp(paper, ink2, 0.35);
  const sensitiser = lerp(paper, [204, 198, 112], 0.5);
  // Left longer in the sun, the blue goes deeper still.
  const printBlue = lerp(ground, [24, 72, 150], 0.72);
  const deepBlue = lerp(lerp(printBlue, ground, 0.45), [16, 52, 130], 0.25);
  // The print being drawn: its blue, and that blue lighter and darker.
  let blue = printBlue;
  let blueLight = printBlue;
  let blueDark = printBlue;
  const white = lerp(paper, WHITE, 0.25);
  const sun = lerp(WHITE, accent, 0.4);

  const labelFont =
    getComputedStyle(canvas).getPropertyValue('--font-lostlight-label').trim() ||
    'ui-monospace, Menlo, monospace';

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = OPEN_AT;
  let pointer: { x: number; y: number } | null = null;

  // The layout, set on resize. The sheet is drawn about its centre, turned
  // a little; the print area and all the drawing are in the sheet's own frame.
  let sheet = { cx: 0, cy: 0, w: 1, h: 1, rot: 0 };
  let print: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let unit = 1;
  /** The sheet's box on the canvas, for the pointer and the exposure. */
  let box: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let bands: Band[] = [];
  let coat = new Path2D();
  /** The nine, in the sheet's frame. */
  let row = { x: 0, y: 0, heading: 0, spacing: 1 };
  /** The telescope: its trunnions, its length, its tilt, and where the ground is. */
  let scope = { x: 0, y: 0, len: 1, angle: 0, groundY: 0 };

  // Fixed layers: the ground, sheet and unexposed coat; the print as it
  // stands fully exposed, and exposed for longer; and where the pointer's
  // sun has fallen.
  const base = document.createElement('canvas');
  const full = document.createElement('canvas');
  const deep = document.createElement('canvas');
  const map = document.createElement('canvas');
  const mix = document.createElement('canvas');
  let exposed = false;

  const sizeLayer = (layer: HTMLCanvasElement) => {
    layer.width = Math.max(1, Math.round(width * dpr));
    layer.height = Math.max(1, Math.round(height * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return c;
  };

  /** Into the sheet's own frame. */
  const onSheet = (c: CanvasRenderingContext2D) => {
    c.translate(sheet.cx, sheet.cy);
    c.rotate(sheet.rot);
  };

  /** The brushed coat: its strokes, and the dry-brush streaks off their ends. */
  const brush = (c: CanvasRenderingContext2D, colour: RGB) => {
    c.save();
    c.beginPath();
    c.rect(-sheet.w / 2, -sheet.h / 2, sheet.w, sheet.h);
    c.clip();
    c.fillStyle = css(colour);
    c.fill(coat);
    for (const band of bands) {
      for (const [tails, end, dir] of [
        [band.tailsLeft, band.left, -1],
        [band.tailsRight, band.right, 1],
      ] as const) {
        for (const tail of tails) {
          // A sliver, full where it leaves the stroke and thinning to nothing.
          const tip = end + dir * tail.length;
          const g = c.createLinearGradient(end, 0, tip, 0);
          g.addColorStop(0, css(colour, tail.alpha));
          g.addColorStop(0.6, css(colour, tail.alpha * 0.5));
          g.addColorStop(1, css(colour, 0));
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(end - dir * 2, tail.y - tail.thick / 2);
          c.quadraticCurveTo(
            end + dir * tail.length * 0.5,
            tail.y - tail.thick * 0.3 + tail.drift * 0.5,
            tip,
            tail.y + tail.drift
          );
          c.quadraticCurveTo(
            end + dir * tail.length * 0.5,
            tail.y + tail.thick * 0.3 + tail.drift * 0.5,
            end - dir * 2,
            tail.y + tail.thick / 2
          );
          c.closePath();
          c.fill();
        }
      }
    }
    c.restore();
  };

  const makeBands = () => {
    const random = mulberry(1842);
    const stroke = unit * 0.075;
    const n = Math.max(5, Math.round(print.h / stroke));
    const step = print.h / n;
    const ragged = unit * 0.028;
    bands = [];
    coat = new Path2D();
    // Each stroke's end, rounded where the brush came down or lifted, and
    // frayed a little along it.
    const end = (x: number, top: number, bottom: number, dir: number, out: [number, number][]) => {
      const bulge = unit * (0.006 + random() * 0.014);
      const steps = 9;
      for (let i = 1; i < steps; i++) {
        const f = dir > 0 ? i / steps : 1 - i / steps;
        const fray = (random() - 0.5) * unit * 0.007;
        out.push([x + dir * (Math.sin(Math.PI * f) * bulge + fray), top + (bottom - top) * f]);
      }
    };
    for (let j = 0; j < n; j++) {
      const top = print.y + j * step - (j === 0 ? 0 : step * 0.25);
      const bottom = print.y + (j + 1) * step + (j === n - 1 ? 0 : step * 0.25);
      const left = print.x + (random() - 0.5) * ragged;
      const right = print.x + print.w + (random() - 0.5) * ragged;
      const points: [number, number][] = [];
      // The top and bottom edges: a wobble on the outer strokes, straight inside.
      const across = j === 0 || j === n - 1 ? 16 : 2;
      for (let i = 0; i <= across; i++) {
        const x = left + ((right - left) * i) / across;
        const y = top + (j === 0 && i > 0 && i < across ? (random() - 0.5) * unit * 0.01 : 0);
        points.push([x, y]);
      }
      end(right, top, bottom, 1, points);
      for (let i = across; i >= 0; i--) {
        const x = left + ((right - left) * i) / across;
        const y =
          bottom + (j === n - 1 && i > 0 && i < across ? (random() - 0.5) * unit * 0.01 : 0);
        points.push([x, y]);
      }
      end(left, top, bottom, -1, points);
      coat.moveTo(points[0][0], points[0][1]);
      for (const [x, y] of points.slice(1)) coat.lineTo(x, y);
      coat.closePath();

      // Only some strokes ran dry past their ends, and then in a few streaks.
      const tails = () =>
        random() < 0.45
          ? []
          : Array.from({ length: 1 + Math.floor(random() * 3) }, () => ({
              y: top + (0.15 + random() * 0.7) * (bottom - top),
              length: unit * (0.01 + Math.pow(random(), 2) * 0.07),
              thick: 0.8 + random() * 2.2,
              drift: (random() - 0.5) * unit * 0.008,
              alpha: 0.3 + random() * 0.45,
            }));
      bands.push({ points, left, right, tailsLeft: tails(), tailsRight: tails() });
    }
  };

  /** The ground, the sheet with its shadow, and the coat as yet unexposed. */
  const drawBase = () => {
    const c = sizeLayer(base);
    if (!c) return;
    c.fillStyle = css(ground);
    c.fillRect(0, 0, width, height);
    const pool = c.createRadialGradient(
      sheet.cx,
      sheet.cy,
      0,
      sheet.cx,
      sheet.cy,
      Math.max(sheet.w, sheet.h) * 1.1
    );
    pool.addColorStop(0, css(lerp(ground, ink2, 0.16)));
    pool.addColorStop(1, css(ground, 0));
    c.fillStyle = pool;
    c.fillRect(0, 0, width, height);

    c.save();
    onSheet(c);
    // The sheet, lifted a little off the ground.
    c.save();
    c.shadowColor = css(BLACK, 0.6);
    c.shadowBlur = unit * 0.07 * dpr;
    c.shadowOffsetY = unit * 0.025 * dpr;
    c.fillStyle = css(paper);
    c.fillRect(-sheet.w / 2, -sheet.h / 2, sheet.w, sheet.h);
    c.restore();
    // Light falling across it, and its fibres.
    const light = c.createLinearGradient(-sheet.w / 2, -sheet.h / 2, sheet.w / 2, sheet.h / 2);
    light.addColorStop(0, css(WHITE, 0.08));
    light.addColorStop(1, css(paperShade, 0.18));
    c.fillStyle = light;
    c.fillRect(-sheet.w / 2, -sheet.h / 2, sheet.w, sheet.h);
    fibres(c, { x: -sheet.w / 2, y: -sheet.h / 2, w: sheet.w, h: sheet.h }, paperShade, 0.1, 7);

    brush(c, sensitiser);
    c.restore();
  };

  /** Short faint curves: the paper's fibres, in `colour`. */
  const fibres = (
    c: CanvasRenderingContext2D,
    area: Rect,
    colour: RGB,
    alpha: number,
    seed: number
  ) => {
    const random = mulberry(seed);
    const count = Math.round((area.w * area.h) / 900);
    c.lineWidth = 0.6;
    for (let i = 0; i < count; i++) {
      const x = area.x + random() * area.w;
      const y = area.y + random() * area.h;
      const a = random() * Math.PI * 2;
      const l = 3 + random() * 9;
      c.strokeStyle = css(colour, alpha * (0.3 + random() * 0.7));
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + Math.cos(a + 0.6) * l * 0.5,
        y + Math.sin(a + 0.6) * l * 0.5,
        x + Math.cos(a) * l,
        y + Math.sin(a) * l
      );
      c.stroke();
    }
  };

  /** The print fully exposed in `tone`: the blue coat, and the white image in it. */
  const drawPrint = (layer: HTMLCanvasElement, tone: RGB) => {
    blue = tone;
    blueLight = lerp(tone, text, 0.14);
    blueDark = lerp(tone, BLACK, 0.28);
    const c = sizeLayer(layer);
    if (!c) return;
    c.save();
    onSheet(c);
    brush(c, blue);

    c.save();
    c.clip(coat);
    // The coat's own texture: where the brush went over twice, where it
    // thinned, and its fine lines along the strokes.
    const random = mulberry(77);
    for (let i = 0; i < 46; i++) {
      const x = print.x + random() * print.w;
      const y = print.y + random() * print.h;
      const reach = unit * (0.06 + random() * 0.2);
      const dark = random() < 0.55;
      const g = c.createRadialGradient(x, y, 0, x, y, reach);
      g.addColorStop(0, css(dark ? blueDark : blueLight, 0.16 + random() * 0.14));
      g.addColorStop(1, css(dark ? blueDark : blueLight, 0));
      c.fillStyle = g;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    for (let y = print.y - 4; y < print.y + print.h + 4; y += 1.6 + random() * 1.8) {
      const dark = random() < 0.5;
      c.strokeStyle = css(dark ? blueDark : blueLight, 0.03 + random() * 0.07);
      c.lineWidth = 0.5 + random();
      c.beginPath();
      c.moveTo(print.x - unit * 0.1, y);
      c.quadraticCurveTo(
        print.x + print.w / 2,
        y + (random() - 0.5) * 3,
        print.x + print.w + unit * 0.1,
        y + (random() - 0.5) * 2
      );
      c.stroke();
    }
    fibres(c, print, blueLight, 0.16, 13);

    drawImage(c);
    c.restore();
    c.restore();
  };

  /** Where the drawing's lines go: thin, white, a hair soft as a print's are. */
  const line = (c: CanvasRenderingContext2D, alpha = 0.92, widthScale = 1) => {
    c.strokeStyle = css(white, alpha);
    c.lineWidth = Math.max(0.9, unit * 0.0026) * widthScale;
    c.lineCap = 'round';
    c.lineJoin = 'round';
  };

  /** The image: a ruled border, the stars, the telescope, its callouts. */
  const drawImage = (c: CanvasRenderingContext2D) => {
    const s = unit / 450;
    const inset = unit * 0.045;
    const frame = {
      x: print.x + inset,
      y: print.y + inset,
      w: print.w - inset * 2,
      h: print.h - inset * 2,
    };

    // The border, ruled, with ticks along it.
    line(c, 0.55, 0.8);
    c.strokeRect(frame.x, frame.y, frame.w, frame.h);
    c.beginPath();
    const tick = unit * 0.012;
    for (let x = frame.x; x <= frame.x + frame.w + 0.1; x += frame.w / 12) {
      c.moveTo(x, frame.y);
      c.lineTo(x, frame.y + tick);
      c.moveTo(x, frame.y + frame.h);
      c.lineTo(x, frame.y + frame.h - tick);
    }
    for (let y = frame.y; y <= frame.y + frame.h + 0.1; y += frame.h / 14) {
      c.moveTo(frame.x, y);
      c.lineTo(frame.x + tick, y);
      c.moveTo(frame.x + frame.w, y);
      c.lineTo(frame.x + frame.w - tick, y);
    }
    c.stroke();

    // The stars, each a little spread where the light crept under.
    c.save();
    c.beginPath();
    c.rect(frame.x, frame.y, frame.w, scope.groundY - frame.y);
    c.clip();
    const random = mulberry(1950);
    const count = Math.round((frame.w * frame.h) / (phone ? 380 : 560));
    for (let i = 0; i < count; i++) {
      const x = frame.x + random() * frame.w;
      const y = frame.y + random() * frame.h;
      const bright = Math.pow(random(), 7);
      const r = (0.5 + bright * 2.4 + random() * 0.4) * s;
      const a = 0.35 + bright * 0.6 + random() * 0.2;
      // A clear lane along the nine, so they read as a row of their own.
      const dx = x - row.x;
      const dy = y - row.y;
      const along = dx * Math.cos(row.heading) + dy * Math.sin(row.heading);
      const across = -dx * Math.sin(row.heading) + dy * Math.cos(row.heading);
      if (Math.abs(along) < row.spacing * 5.2 && Math.abs(across) < row.spacing * 1.3) continue;
      if (r > 1.1) {
        const g = c.createRadialGradient(x, y, 0, x, y, r * 3);
        g.addColorStop(0, css(white, 0.3 * a));
        g.addColorStop(1, css(white, 0));
        c.fillStyle = g;
        c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      }
      c.fillStyle = css(white, Math.min(1, a));
      c.beginPath();
      c.arc(x, y, Math.max(0.45, r * 0.7), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    drawTelescope(c);

    // The figure's number, as on a patent sheet.
    c.fillStyle = css(white, 0.85);
    c.font = `700 ${Math.max(9, unit * 0.026)}px ${labelFont}`;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    if ('letterSpacing' in c) c.letterSpacing = `${(unit * 0.004).toFixed(1)}px`;
    c.fillText('FIG. 1', frame.x + unit * 0.03, frame.y + frame.h - unit * 0.03);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
  };

  /**
   * A Schmidt telescope on a fork mount, drawn as a patent drawing: the tube
   * in section, with its corrector plate at the top, the mirror at the foot
   * and the plate holder between them in hidden lines, and two rays of light
   * through it; the fork, the polar axis and the pier; the ground.
   */
  const drawTelescope = (c: CanvasRenderingContext2D) => {
    const { x, y, len, angle, groundY } = scope;
    const W = len * 0.36;
    const top = -len * 0.66;
    const bottom = len * 0.34;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const world = (px: number, py: number): [number, number] => [
      x + px * cos - py * sin,
      y + px * sin + py * cos,
    ];
    // Where the fork's base sits on the polar axis, below the trunnion, and
    // the pier's head, down and away from the pole.
    const lean = angle < 0 ? 1 : -1;
    const fork = { x: x + lean * W * 0.05, y: y + len * 0.44 };
    const head = { x: fork.x + lean * W * 0.5, y: fork.y + W * 0.34 };

    // The pier, broadening to its foot, with a bolted flange.
    line(c);
    c.fillStyle = css(blue);
    c.beginPath();
    c.moveTo(head.x - W * 0.2, head.y);
    c.lineTo(head.x - W * 0.3, groundY - W * 0.08);
    c.lineTo(head.x + W * 0.3, groundY - W * 0.08);
    c.lineTo(head.x + W * 0.2, head.y);
    c.stroke();
    c.strokeRect(head.x - W * 0.5, groundY - W * 0.08, W * 1.0, W * 0.08);
    for (const k of [-0.36, -0.12, 0.12, 0.36]) {
      c.beginPath();
      c.arc(head.x + W * k, groundY - W * 0.04, Math.max(0.8, W * 0.016), 0, Math.PI * 2);
      c.stroke();
    }

    // The ground, with its hatching underneath.
    line(c, 0.75);
    c.beginPath();
    c.moveTo(x - W * 1.4, groundY);
    c.lineTo(x + W * 1.5, groundY);
    const hatch = Math.max(4, W * 0.07);
    for (let hx = x - W * 1.35; hx < x + W * 1.5; hx += hatch) {
      c.moveTo(hx, groundY);
      c.lineTo(hx - hatch * 0.8, groundY + hatch * 0.9);
    }
    c.stroke();

    // The polar axis housing, from the pier's head up to the fork, pointed
    // at the pole; a drum at each end.
    const axis = Math.atan2(fork.y - head.y, fork.x - head.x);
    const reach = Math.hypot(fork.x - head.x, fork.y - head.y);
    c.save();
    c.translate(head.x, head.y);
    c.rotate(axis);
    line(c);
    c.fillStyle = css(blue);
    c.beginPath();
    c.rect(-W * 0.12, -W * 0.15, reach + W * 0.12, W * 0.3);
    c.fill();
    c.stroke();
    c.beginPath();
    c.rect(-W * 0.2, -W * 0.2, W * 0.12, W * 0.4);
    c.rect(reach - W * 0.04, -W * 0.24, W * 0.1, W * 0.48);
    c.fill();
    c.stroke();
    line(c, 0.42, 0.7);
    c.beginPath();
    for (let k = 0.12; k < 0.98; k += 0.09) {
      c.moveTo(k * reach, W * 0.05);
      c.lineTo(k * reach, W * 0.15);
    }
    c.stroke();
    c.restore();

    c.save();
    c.translate(x, y);
    c.rotate(angle);

    // The tube, solid over what is behind it.
    c.fillStyle = css(blue);
    c.fillRect(-W / 2, top, W, bottom - top);
    // Shading down its far side.
    line(c, 0.42, 0.7);
    c.beginPath();
    for (let hx = W * 0.26; hx < W * 0.5; hx += W * 0.045) {
      c.moveTo(hx, top + len * 0.02);
      c.lineTo(hx, bottom - len * 0.02);
    }
    c.stroke();
    line(c);
    c.strokeRect(-W / 2, top, W, bottom - top);
    // Its dew cap, a little wider, and its rings.
    c.strokeRect(-W * 0.53, top - len * 0.05, W * 1.06, len * 0.05);
    c.beginPath();
    for (const k of [0.5, 0.86]) {
      const ry = top + (bottom - top) * k;
      c.moveTo(-W / 2, ry);
      c.lineTo(W / 2, ry);
      c.moveTo(-W / 2, ry + len * 0.014);
      c.lineTo(W / 2, ry + len * 0.014);
    }
    c.stroke();
    // The corrector plate, thin and slightly figured.
    const corrector = top + len * 0.05;
    c.beginPath();
    c.moveTo(-W / 2, corrector);
    c.quadraticCurveTo(0, corrector - len * 0.014, W / 2, corrector);
    c.moveTo(-W / 2, corrector + len * 0.012);
    c.quadraticCurveTo(0, corrector + len * 0.02, W / 2, corrector + len * 0.012);
    c.stroke();

    // Inside, in hidden lines: the mirror, the curved field and its plate.
    const mirror = bottom - len * 0.06;
    const focus = top + (bottom - top) * 0.4;
    c.setLineDash([Math.max(3, len * 0.02), Math.max(2, len * 0.014)]);
    line(c, 0.85);
    c.beginPath();
    c.moveTo(-W * 0.45, mirror - len * 0.035);
    c.quadraticCurveTo(0, mirror + len * 0.035, W * 0.45, mirror - len * 0.035);
    c.moveTo(-W * 0.18, focus - len * 0.012);
    c.quadraticCurveTo(0, focus + len * 0.014, W * 0.18, focus - len * 0.012);
    // The spider that holds the plate.
    c.moveTo(-W * 0.5, focus - len * 0.02);
    c.lineTo(-W * 0.11, focus - len * 0.02);
    c.moveTo(W * 0.11, focus - len * 0.02);
    c.lineTo(W * 0.5, focus - len * 0.02);
    c.stroke();
    // Two rays: down through the corrector, off the mirror, to the plate.
    line(c, 0.5, 0.8);
    c.setLineDash([Math.max(1.5, len * 0.008), Math.max(2, len * 0.012)]);
    c.beginPath();
    for (const side of [-1, 1]) {
      c.moveTo(side * W * 0.34, top - len * 0.12);
      c.lineTo(side * W * 0.34, mirror - len * 0.022);
      c.lineTo(side * W * 0.04, focus);
    }
    c.stroke();
    c.setLineDash([]);
    line(c);
    c.strokeRect(-W * 0.11, focus - len * 0.035, W * 0.22, len * 0.03);

    c.restore();

    // The fork's near tine, in front of the tube, from its base up to the
    // trunnion the tube turns on.
    const tine = Math.atan2(y - fork.y, x - fork.x);
    const tall = Math.hypot(x - fork.x, y - fork.y);
    c.save();
    c.translate(fork.x, fork.y);
    c.rotate(tine);
    line(c);
    c.fillStyle = css(blue);
    c.beginPath();
    c.moveTo(-W * 0.02, -W * 0.17);
    c.lineTo(tall, -W * 0.11);
    c.lineTo(tall, W * 0.11);
    c.lineTo(-W * 0.02, W * 0.17);
    c.closePath();
    c.fill();
    c.stroke();
    line(c, 0.42, 0.7);
    c.beginPath();
    c.moveTo(W * 0.04, W * 0.08);
    c.lineTo(tall - W * 0.1, W * 0.06);
    c.stroke();
    c.restore();

    c.save();
    c.translate(x, y);
    c.rotate(angle);
    line(c);
    c.fillStyle = css(blue);
    c.beginPath();
    c.arc(0, 0, W * 0.15, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, 0, W * 0.06, 0, Math.PI * 2);
    c.stroke();

    // The aperture, dimensioned across the top.
    const dim = top - len * 0.13;
    line(c, 0.75, 0.8);
    c.beginPath();
    c.moveTo(-W / 2, top - len * 0.06);
    c.lineTo(-W / 2, dim - len * 0.03);
    c.moveTo(W / 2, top - len * 0.06);
    c.lineTo(W / 2, dim - len * 0.03);
    c.moveTo(-W / 2, dim);
    c.lineTo(W / 2, dim);
    c.stroke();
    const arrow = Math.max(3, len * 0.025);
    c.fillStyle = css(white, 0.75);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(side * (W / 2), dim);
      c.lineTo(side * (W / 2 - arrow), dim - arrow * 0.35);
      c.lineTo(side * (W / 2 - arrow), dim + arrow * 0.35);
      c.closePath();
      c.fill();
    }
    c.font = `700 ${Math.max(8, unit * 0.022)}px ${labelFont}`;
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.fillStyle = css(white, 0.85);
    c.fillText('48 IN.', 0, dim - len * 0.012);
    c.restore();

    // Reference numerals, with their leaders, off to the clear side.
    const side = angle < 0 ? 1 : -1;
    const callouts: [string, number, number][] = [
      ['12', W * 0.3 * side, corrector],
      ['16', W * 0.08 * side, focus - len * 0.02],
      ['14', W * 0.3 * side, mirror],
    ];
    c.font = `700 ${Math.max(8, unit * 0.022)}px ${labelFont}`;
    c.textBaseline = 'middle';
    c.textAlign = side > 0 ? 'left' : 'right';
    callouts.forEach(([label, px, py], i) => {
      const [tx, ty] = world(px, py);
      const lx = x + side * (W * 0.95 + len * 0.1);
      const ly = ty + (i - 1) * len * 0.04;
      line(c, 0.7, 0.75);
      c.beginPath();
      c.moveTo(tx, ty);
      c.quadraticCurveTo((tx + lx) / 2, ty - len * 0.03, lx - side * len * 0.02, ly);
      c.stroke();
      c.fillStyle = css(white, 0.88);
      c.fillText(label, lx, ly);
    });
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      const w = Math.min(width * 0.84, 520);
      const h = Math.min(screen * 0.27, w * 0.68);
      sheet = { cx: width * 0.5, cy: Math.max(screen * 0.225, h / 2 + 76), w, h, rot: -0.03 };
    } else {
      const h = Math.min(height * 0.74, width * 0.36 * 1.28);
      const w = h / 1.28;
      sheet = { cx: width * 0.765, cy: height * 0.52, w, h, rot: -0.045 };
    }
    const margin = Math.min(sheet.w, sheet.h) * 0.075;
    print = {
      x: -sheet.w / 2 + margin,
      y: -sheet.h / 2 + margin,
      w: sheet.w - margin * 2,
      h: sheet.h - margin * 2,
    };
    unit = Math.min(print.w, print.h);
    if (phone) {
      row = {
        x: print.x + print.w * 0.3,
        y: print.y + print.h * 0.3,
        heading: -0.18,
        spacing: unit * 0.06,
      };
      scope = {
        x: print.x + print.w * 0.73,
        y: print.y + print.h * 0.57,
        len: print.h * 0.46,
        angle: 0,
        groundY: print.y + print.h * 0.9,
      };
    } else {
      row = {
        x: print.x + print.w * 0.34,
        y: print.y + print.h * 0.19,
        heading: -0.24,
        spacing: unit * 0.045,
      };
      scope = {
        x: print.x + print.w * 0.6,
        y: print.y + print.h * 0.6,
        len: print.h * 0.36,
        angle: 0,
        groundY: print.y + print.h * 0.9,
      };
    }
    scope.angle = Math.max(-0.75, Math.min(0.75, Math.atan2(row.x - scope.x, scope.y - row.y)));

    // The sheet's box on the canvas, from its turned corners.
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([sx, sy]) => {
      const px = (sx * sheet.w) / 2;
      const py = (sy * sheet.h) / 2;
      return [
        sheet.cx + px * Math.cos(sheet.rot) - py * Math.sin(sheet.rot),
        sheet.cy + px * Math.sin(sheet.rot) + py * Math.cos(sheet.rot),
      ];
    });
    const pad = unit * 0.12;
    const x0 = Math.max(0, Math.min(...corners.map((p) => p[0])) - pad);
    const y0 = Math.max(0, Math.min(...corners.map((p) => p[1])) - pad);
    const x1 = Math.min(width, Math.max(...corners.map((p) => p[0])) + pad);
    const y1 = Math.min(height, Math.max(...corners.map((p) => p[1])) + pad);
    box = { x: Math.floor(x0), y: Math.floor(y0), w: Math.ceil(x1 - x0), h: Math.ceil(y1 - y0) };

    makeBands();
    drawBase();
    drawPrint(full, printBlue);
    drawPrint(deep, deepBlue);

    map.width = Math.max(1, Math.ceil(width * MAP));
    map.height = Math.max(1, Math.ceil(height * MAP));
    mix.width = Math.max(1, Math.round(box.w * dpr));
    mix.height = Math.max(1, Math.round(box.h * dpr));
    exposed = false;
  };

  /** Where the cycle is: its exposure, the map's strength, and the nine's. */
  const moment = () => {
    const t = time % CYCLE;
    const wash = ramp(t, WASH_FROM, CYCLE);
    const exposure = t < WASH_FROM ? 0.06 + 0.94 * ramp(t, 0, DEVELOP) : 1 - 0.94 * wash;
    return { t, exposure, keep: 1 - wash };
  };

  /** Is the point on the canvas over the sheet? */
  const overSheet = (px: number, py: number) => {
    const dx = px - sheet.cx;
    const dy = py - sheet.cy;
    const lx = dx * Math.cos(-sheet.rot) - dy * Math.sin(-sheet.rot);
    const ly = dx * Math.sin(-sheet.rot) + dy * Math.cos(-sheet.rot);
    return Math.abs(lx) < sheet.w / 2 + unit * 0.05 && Math.abs(ly) < sheet.h / 2 + unit * 0.05;
  };

  /** The nine, crisp white points, each glowing a little. */
  const drawNine = (t: number, keep: number) => {
    ctx.save();
    onSheet(ctx);
    ctx.clip(coat);
    const s = unit / 450;
    for (let i = 0; i < 9; i++) {
      const b = ramp(t - (NINE_FROM + i * NINE_STEP), 0, 0.3) * keep;
      if (b < 0.01) continue;
      const along = (i - 4) * row.spacing;
      const x = row.x + Math.cos(row.heading) * along;
      const y = row.y + Math.sin(row.heading) * along;
      const size = (1.5 + 0.6 * b) * Math.max(0.8, s);
      const reach = size * 5;
      const g = ctx.createRadialGradient(x, y, 0, x, y, reach);
      g.addColorStop(0, css(WHITE, 0.45 * b));
      g.addColorStop(1, css(WHITE, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      const spike = size * 3;
      ctx.strokeStyle = css(WHITE, 0.5 * b);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(x - spike, y);
      ctx.lineTo(x + spike, y);
      ctx.moveTo(x, y - spike);
      ctx.lineTo(x, y + spike);
      ctx.stroke();
      ctx.fillStyle = css(WHITE, b);
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const scene: Scene = {
    // Seconds into its play (which opens at OPEN_AT): developed, all nine up.
    stillAt: 5.9,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      const before = Math.floor(time / CYCLE);
      time += dt;
      if (Math.floor(time / CYCLE) !== before) {
        // A fresh sheet: nothing of the last sun on it.
        map.getContext('2d')?.clearRect(0, 0, map.width, map.height);
        exposed = false;
      }
      // The sun where the pointer is exposes the paper under it.
      if (pointer && overSheet(pointer.x, pointer.y)) {
        const m = map.getContext('2d');
        if (m) {
          const x = pointer.x * MAP;
          const y = pointer.y * MAP;
          const reach = unit * 0.17 * MAP;
          const g = m.createRadialGradient(x, y, 0, x, y, reach);
          g.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, dt * 2.6)})`);
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
          m.fillStyle = g;
          m.fillRect(x - reach, y - reach, reach * 2, reach * 2);
          exposed = true;
        }
      }
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      if (width < 2 || height < 2) return;
      const { t, exposure, keep } = moment();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.drawImage(base, 0, 0);
      ctx.globalAlpha = exposure;
      ctx.drawImage(full, 0, 0);
      ctx.globalAlpha = 1;

      // Where the pointer's sun has fallen, the print is up already, and
      // deeper than the rest.
      if (exposed && keep > 0.01) {
        const m = mix.getContext('2d');
        if (m) {
          m.setTransform(1, 0, 0, 1, 0, 0);
          m.globalCompositeOperation = 'copy';
          m.drawImage(
            map,
            box.x * MAP,
            box.y * MAP,
            box.w * MAP,
            box.h * MAP,
            0,
            0,
            mix.width,
            mix.height
          );
          m.globalCompositeOperation = 'source-in';
          m.drawImage(
            deep,
            Math.round(box.x * dpr),
            Math.round(box.y * dpr),
            mix.width,
            mix.height,
            0,
            0,
            mix.width,
            mix.height
          );
          m.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = keep;
          ctx.drawImage(mix, Math.round(box.x * dpr), Math.round(box.y * dpr));
          ctx.globalAlpha = 1;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawNine(t, keep);

      // The sun itself, a warm soft light on the paper under the pointer.
      if (pointer && overSheet(pointer.x, pointer.y)) {
        const reach = unit * 0.22;
        const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, reach);
        g.addColorStop(0, css(sun, 0.26));
        g.addColorStop(1, css(sun, 0));
        ctx.fillStyle = g;
        ctx.fillRect(pointer.x - reach, pointer.y - reach, reach * 2, reach * 2);
      }
    },
  };

  const handle = play(canvas, scene, options);
  // The callouts are set in the page's label face; draw again once it has loaded.
  document.fonts?.ready
    .then(() => {
      if (width < 2) return;
      layout();
      scene.draw();
    })
    .catch(() => undefined);
  return handle;
};
