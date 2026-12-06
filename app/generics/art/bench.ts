import { mulberry } from './scene';

/**
 * Where the hero's pills lie: a lab bench. Two pictures are painted here,
 * once, and the hero's shader lays them behind the pills, out of focus:
 *
 * - the wall: the tiled wall at the back of the bench, and the bench's far
 *   edge where it meets the wall;
 * - the glass: four pieces standing on the bench between the pills and the
 *   wall (a beaker with a stirring rod, a conical flask, an amber reagent
 *   bottle with a blank label, a rack of test tubes), each with the shadow
 *   it throws toward the reader and a faint reflection in the bench top.
 *
 * Both are drawn sharp, in the scene's own units, from the height the
 * camera sees them from, and then shrunk: the shrinking is the blur. Light
 * comes low from behind and to the left, as it does on the pills. Nothing
 * here is emerald: on this page emerald means "in trial", and only a picked
 * pill is that. Glass is the grey-green of the page's ink, and the one warm
 * thing is amber, the colour of pharmacy glass.
 */

export type Rgb = [number, number, number];

export interface BenchTones {
  /** The page's ground: the bench top is this colour where the pills lie. */
  ground: Rgb;
  /** The page's text colour, a deep bottle green. */
  ink: Rgb;
  /** The page's second ink: amber glass. */
  amber: Rgb;
}

/** A painted picture, and how it sits in the scene. */
export interface Plate {
  canvas: HTMLCanvasElement;
  /** Its size in the scene's units. */
  width: number;
  height: number;
  /** How far up it the bench line lies, 0 (its bottom) to 1. */
  floor: number;
}

export interface Bench {
  wall: Plate;
  glass: Plate;
}

type Ctx = CanvasRenderingContext2D;
type Mode = 'full' | 'shadow';

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const WHITE: Rgb = [1, 1, 1];

/** A colour as CSS, with an opacity. */
const tone = (c: Rgb, alpha = 1) =>
  `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${alpha})`;

/** The colours the pieces are painted with, all shades of the page's own. */
interface Kit {
  ground: Rgb;
  /** The dark of glass seen edge on, and of what glass shades. */
  ink: Rgb;
  amber: Rgb;
  /** A pale solution: the page's bottle green, thinned. */
  mint: Rgb;
  /** The rack: a pale wood. */
  wood: Rgb;
  /** What a shadow on the bench is filled with. */
  shade: string;
}

function sheet(width: number, height: number): { canvas: HTMLCanvasElement; c: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('No 2D canvas');
  return { canvas, c };
}

/** Halves a picture `times` times over. Each halving averages four pixels into one. */
function shrink(source: HTMLCanvasElement, times: number): HTMLCanvasElement {
  let from = source;
  for (let i = 0; i < times; i += 1) {
    const { canvas, c } = sheet(Math.max(1, from.width >> 1), Math.max(1, from.height >> 1));
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(from, 0, 0, canvas.width, canvas.height);
    from = canvas;
  }
  return from;
}

function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

/**
 * Clear glass with the light behind it: nearly nothing in the middle, and
 * darker toward its outline, where the glass is seen edge on.
 */
function glass(c: Ctx, k: Kit, outline: () => void, weight = 1) {
  outline();
  c.fillStyle = tone(k.ink, 0.04 * weight);
  c.fill();
  c.save();
  outline();
  c.clip();
  // Each stroke is centred on the outline, so the clip keeps its inner half.
  const edges: [number, number][] = [
    [1.0, 0.035],
    [0.5, 0.06],
    [0.24, 0.1],
    [0.1, 0.2],
  ];
  for (const [width, alpha] of edges) {
    outline();
    c.lineWidth = width;
    c.strokeStyle = tone(k.ink, alpha * weight);
    c.stroke();
  }
  c.restore();
}

/** What a vessel holds, up to `level`: a tint inside its outline, and the surface. */
function liquid(
  c: Ctx,
  outline: () => void,
  level: number,
  half: number,
  fill: string,
  open = 0.24
) {
  c.save();
  outline();
  c.clip();
  c.fillStyle = fill;
  c.fillRect(-4, level, 8, 6);
  c.restore();
  c.beginPath();
  c.ellipse(0, level, half, half * open, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.fillStyle = tone(WHITE, 0.3);
  c.fill();
}

/** A line of light on glass. */
function glint(c: Ctx, x0: number, y0: number, x1: number, y1: number, width: number, alpha = 0.8) {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.lineCap = 'round';
  c.lineWidth = width;
  c.strokeStyle = tone(WHITE, alpha);
  c.stroke();
}

/** A round opening, seen from above it: the rim, and the light in its mouth. */
function mouth(c: Ctx, k: Kit, y: number, rx: number, ry: number) {
  c.beginPath();
  c.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = tone(WHITE, 0.4);
  c.fill();
  c.lineWidth = 0.07;
  c.strokeStyle = tone(k.ink, 0.34);
  c.stroke();
}

/* Each piece is drawn about the middle of its foot: x across, y down, so
   its height is negative. In 'shadow' it only fills its own shape. */

const flaskOutline = (c: Ctx) => {
  c.beginPath();
  c.moveTo(-0.46, -3.4);
  c.lineTo(-0.4, -3.3);
  c.lineTo(-0.4, -2.62);
  c.quadraticCurveTo(-0.4, -2.34, -0.6, -2.0);
  c.lineTo(-1.38, -0.5);
  c.quadraticCurveTo(-1.6, -0.08, -1.27, 0.035);
  c.ellipse(0, -0.14, 1.45, 0.36, 0, Math.PI - 0.5, 0.5, true);
  c.quadraticCurveTo(1.6, -0.08, 1.38, -0.5);
  c.lineTo(0.6, -2.0);
  c.quadraticCurveTo(0.4, -2.34, 0.4, -2.62);
  c.lineTo(0.4, -3.3);
  c.lineTo(0.46, -3.4);
  c.ellipse(0, -3.4, 0.46, 0.11, 0, 0, Math.PI, true);
  c.closePath();
};

function flask(c: Ctx, k: Kit, mode: Mode) {
  const outline = () => flaskOutline(c);
  if (mode === 'shadow') {
    outline();
    c.fillStyle = k.shade;
    c.globalAlpha *= 0.6;
    c.fill();
    return;
  }
  glass(c, k, outline);
  liquid(c, outline, -1.12, 1.05, tone(k.mint, 0.3));
  glint(c, -1.02, -0.62, -0.5, -1.62, 0.15);
  glint(c, -0.27, -2.55, -0.27, -3.2, 0.1, 0.7);
  glint(c, 0.98, -0.5, 0.74, -0.98, 0.07, 0.45);
  mouth(c, k, -3.4, 0.46, 0.11);
}

const beakerOutline = (c: Ctx) => {
  c.beginPath();
  c.moveTo(-1.21, -2.45);
  c.lineTo(-1.15, -2.3);
  c.lineTo(-1.15, -0.42);
  c.quadraticCurveTo(-1.15, -0.02, -0.963, 0.037);
  c.ellipse(0, -0.12, 1.13, 0.3, 0, Math.PI - 0.55, 0.55, true);
  c.quadraticCurveTo(1.15, -0.02, 1.15, -0.42);
  c.lineTo(1.15, -2.3);
  c.lineTo(1.21, -2.45);
  c.ellipse(0, -2.45, 1.21, 0.3, 0, 0, Math.PI, true);
  c.closePath();
};

function beaker(c: Ctx, k: Kit, mode: Mode) {
  const outline = () => beakerOutline(c);
  if (mode === 'shadow') {
    outline();
    c.fillStyle = k.shade;
    c.globalAlpha *= 0.6;
    c.fill();
    return;
  }
  // The stirring rod stands in it and leans out over the rim.
  c.beginPath();
  c.moveTo(0.2, -0.3);
  c.lineTo(1.02, -3.42);
  c.lineCap = 'round';
  c.lineWidth = 0.17;
  c.strokeStyle = tone(k.ink, 0.3);
  c.stroke();
  glint(c, 0.2, -0.3, 1.02, -3.42, 0.08, 0.85);
  glass(c, k, outline);
  liquid(c, outline, -1.05, 1.14, tone(k.mint, 0.16), 0.26);
  // The printed scale down its side.
  c.lineCap = 'butt';
  c.lineWidth = 0.055;
  c.strokeStyle = tone(k.ink, 0.36);
  for (let i = 0; i < 5; i += 1) {
    c.beginPath();
    c.moveTo(i % 2 ? 0.52 : 0.36, -0.55 - i * 0.36);
    c.lineTo(0.84, -0.55 - i * 0.36);
    c.stroke();
  }
  glint(c, -0.86, -0.5, -0.86, -2.0, 0.15);
  glint(c, 0.99, -0.6, 0.99, -1.5, 0.06, 0.45);
  mouth(c, k, -2.45, 1.21, 0.3);
}

const bottleOutline = (c: Ctx) => {
  c.beginPath();
  c.moveTo(-0.36, -2.95);
  c.lineTo(-0.36, -2.75);
  c.bezierCurveTo(-0.36, -2.5, -1.0, -2.55, -1.0, -2.0);
  c.lineTo(-1.0, -0.4);
  c.quadraticCurveTo(-1.0, -0.02, -0.835, 0.016);
  c.ellipse(0, -0.12, 0.98, 0.26, 0, Math.PI - 0.55, 0.55, true);
  c.quadraticCurveTo(1.0, -0.02, 1.0, -0.4);
  c.lineTo(1.0, -2.0);
  c.bezierCurveTo(1.0, -2.55, 0.36, -2.5, 0.36, -2.75);
  c.lineTo(0.36, -2.95);
  c.closePath();
};

function bottle(c: Ctx, k: Kit, mode: Mode) {
  const outline = () => bottleOutline(c);
  const cap = () => roundRect(c, -0.5, -3.52, 1.0, 0.64, 0.1);
  if (mode === 'shadow') {
    // Amber glass lets warm light through; its cap does not.
    outline();
    c.fillStyle = tone(mix(k.amber, k.ink, 0.25), 0.5);
    c.fill();
    cap();
    c.fillStyle = k.shade;
    c.fill();
    return;
  }
  // Amber glass, lit from behind: it glows left of its middle and deepens at the sides.
  const across = c.createLinearGradient(-1, 0, 1, 0);
  across.addColorStop(0, tone(mix(k.amber, k.ink, 0.5)));
  across.addColorStop(0.16, tone(mix(k.amber, k.ink, 0.14)));
  across.addColorStop(0.4, tone(mix(k.amber, [1, 0.86, 0.5], 0.5)));
  across.addColorStop(0.72, tone(k.amber));
  across.addColorStop(1, tone(mix(k.amber, k.ink, 0.55)));
  outline();
  c.fillStyle = across;
  c.fill();
  const down = c.createLinearGradient(0, -2.9, 0, 0.1);
  down.addColorStop(0, tone(k.ink, 0.16));
  down.addColorStop(0.3, tone(k.ink, 0));
  down.addColorStop(0.8, tone(k.ink, 0));
  down.addColorStop(1, tone(k.ink, 0.3));
  outline();
  c.fillStyle = down;
  c.fill();
  // The label, with nothing written on it.
  const paper = c.createLinearGradient(-0.8, 0, 0.8, 0);
  const cream = mix(k.ground, [1, 0.97, 0.86], 0.6);
  paper.addColorStop(0, tone(mix(cream, k.ink, 0.22)));
  paper.addColorStop(0.3, tone(cream));
  paper.addColorStop(0.75, tone(cream));
  paper.addColorStop(1, tone(mix(cream, k.ink, 0.26)));
  roundRect(c, -0.8, -1.72, 1.6, 1.14, 0.06);
  c.fillStyle = paper;
  c.fill();
  glint(c, -0.66, -2.0, -0.66, -1.86, 0.1, 0.65);
  glint(c, -0.66, -0.46, -0.66, -0.3, 0.1, 0.5);
  glint(c, -0.5, -2.36, -0.3, -2.62, 0.08, 0.55);
  cap();
  c.fillStyle = tone(mix(k.ink, k.ground, 0.1));
  c.fill();
  glint(c, -0.3, -3.36, -0.3, -3.04, 0.07, 0.3);
}

const TUBES = [-1.2, -0.4, 0.4, 1.2];
const tubeOutline = (c: Ctx, x: number) => {
  c.beginPath();
  c.moveTo(x - 0.27, -2.95);
  c.lineTo(x - 0.27, -0.72);
  c.arc(x, -0.72, 0.27, Math.PI, 0, true);
  c.lineTo(x + 0.27, -2.95);
  c.ellipse(x, -2.95, 0.27, 0.07, 0, 0, Math.PI, true);
  c.closePath();
};

function rack(c: Ctx, k: Kit, mode: Mode) {
  if (mode === 'shadow') {
    c.fillStyle = k.shade;
    roundRect(c, -1.95, -0.6, 3.9, 0.64, 0.06);
    c.fill();
    roundRect(c, -1.95, -2.08, 3.9, 0.46, 0.06);
    c.fill();
    c.fillRect(-1.95, -2.0, 0.16, 1.7);
    c.fillRect(1.79, -2.0, 0.16, 1.7);
    c.globalAlpha *= 0.55;
    for (const x of TUBES) {
      tubeOutline(c, x);
      c.fill();
    }
    return;
  }
  const top = tone(mix(k.wood, WHITE, 0.25));
  const front = tone(mix(k.wood, k.ink, 0.2));
  // The foot: its top face, then the face toward the reader.
  roundRect(c, -1.95, -0.6, 3.9, 0.36, 0.05);
  c.fillStyle = top;
  c.fill();
  roundRect(c, -1.95, -0.28, 3.9, 0.32, 0.05);
  c.fillStyle = front;
  c.fill();
  // The upper shelf's top face, behind the tubes that stand through it.
  roundRect(c, -1.95, -2.08, 3.9, 0.32, 0.05);
  c.fillStyle = top;
  c.fill();
  const fills = [tone(k.amber, 0.72), tone(k.mint, 0.34), '', tone(mix(k.amber, WHITE, 0.3), 0.5)];
  const levels = [-1.5, -1.16, 0, -1.92];
  TUBES.forEach((x, i) => {
    const outline = () => tubeOutline(c, x);
    glass(c, k, outline, 1.25);
    if (fills[i]) {
      c.save();
      outline();
      c.clip();
      c.fillStyle = fills[i];
      c.fillRect(x - 0.4, levels[i], 0.8, 3);
      c.restore();
    }
    glint(c, x - 0.12, -2.7, x - 0.12, -0.95, 0.07, 0.75);
  });
  // The shelf's near face and the two ends, in front of the tubes.
  roundRect(c, -1.95, -1.78, 3.9, 0.17, 0.04);
  c.fillStyle = front;
  c.fill();
  c.fillRect(-1.95, -1.7, 0.16, 1.45);
  c.fillRect(1.79, -1.7, 0.16, 1.45);
}

/**
 * The pieces, left to right: where each stands across the plate, how far
 * back (further back is higher up the picture), and its size.
 */
const PIECES: {
  draw: (c: Ctx, k: Kit, mode: Mode) => void;
  x: number;
  back: number;
  size: number;
}[] = [
  { draw: beaker, x: -4.4, back: 0.04, size: 1 },
  { draw: flask, x: -1.7, back: 0.34, size: 1.04 },
  { draw: bottle, x: 1.05, back: 0.16, size: 1 },
  { draw: rack, x: 3.85, back: -0.14, size: 0.96 },
];

/** How far a shadow runs along the bench for each unit of height: right, and toward the reader. */
const SHADOW = { across: 0.82, toward: 0.3 };

function paintGlass(k: Kit): Plate {
  const width = 16;
  const height = 7;
  const floor = 1.75;
  const px = 64;
  const { canvas, c } = sheet(width * px, height * px);
  c.setTransform(px, 0, 0, px, (width / 2) * px, (height - floor) * px);
  c.lineJoin = 'round';

  // The shadows, laid along the bench away from the light.
  for (const piece of PIECES) {
    c.save();
    c.translate(piece.x, -piece.back);
    c.transform(1, 0, -SHADOW.across, -SHADOW.toward, 0, 0);
    c.scale(piece.size, piece.size);
    piece.draw(c, k, 'shadow');
    c.restore();
  }
  // Light that came through the flask and the beaker pools inside their shadows.
  for (const piece of PIECES.slice(0, 2)) {
    c.save();
    c.translate(piece.x + 0.62, -piece.back + 0.2);
    c.rotate(0.35);
    c.beginPath();
    c.ellipse(0, 0, 0.75 * piece.size, 0.15, 0, 0, Math.PI * 2);
    c.fillStyle = tone(WHITE, 0.6);
    c.fill();
    c.restore();
  }
  // A faint reflection of each in the bench top.
  for (const piece of PIECES) {
    c.save();
    c.translate(piece.x, -piece.back);
    c.scale(piece.size, -0.3 * piece.size);
    c.globalAlpha = 0.16;
    piece.draw(c, k, 'full');
    c.restore();
  }
  // The pieces themselves, the furthest first.
  for (const piece of [...PIECES].sort((a, b) => b.back - a.back)) {
    c.save();
    c.translate(piece.x, -piece.back);
    c.scale(piece.size, piece.size);
    piece.draw(c, k, 'full');
    c.restore();
  }
  return { canvas: shrink(canvas, 3), width, height, floor: floor / height };
}

function paintWall(k: Kit): Plate {
  // Tall enough to reach the top of a tall, narrow screen from the bench.
  const width = 30;
  const height = 27;
  const floor = 3;
  const px = 32;
  const { canvas, c } = sheet(width * px, height * px);
  c.setTransform(px, 0, 0, px, (width / 2) * px, (height - floor) * px);
  const left = -width / 2;
  const top = -(height - floor);

  // The wall behind the bench: square tiles, each a hair lighter or darker than the next.
  const wall = mix(k.ground, k.ink, 0.05);
  c.fillStyle = tone(wall);
  c.fillRect(left, top, width, height - floor);
  const tile = 1.5;
  const random = mulberry(19);
  for (let y = 0; y > top; y -= tile) {
    for (let x = left - 0.4; x < -left; x += tile) {
      c.fillStyle = tone(WHITE, 0.1 + 0.12 * random());
      c.fillRect(x, y - tile, tile, tile);
    }
  }
  c.lineWidth = 0.14;
  c.strokeStyle = tone(k.ink, 0.13);
  c.beginPath();
  for (let y = 0; y > top; y -= tile) {
    c.moveTo(left, y);
    c.lineTo(-left, y);
  }
  for (let x = left - 0.4; x < -left; x += tile) {
    c.moveTo(x, 0);
    c.lineTo(x, top);
  }
  c.stroke();
  // The tiles are the splashback: above it the wall is plain, so nothing
  // busy stands behind the page's header or fills a tall screen.
  const plain = c.createLinearGradient(0, -2.4, 0, -5.6);
  plain.addColorStop(0, tone(mix(wall, WHITE, 0.16), 0));
  plain.addColorStop(1, tone(mix(wall, WHITE, 0.16), 1));
  c.fillStyle = plain;
  c.fillRect(left, top, width, height - floor - 2.4);
  // Daylight from the left washes the wall there, and it dims to the right.
  const day = c.createRadialGradient(-5.5, -5, 0.5, -5.5, -5, 14);
  day.addColorStop(0, tone(WHITE, 0.55));
  day.addColorStop(1, tone(WHITE, 0));
  c.fillStyle = day;
  c.fillRect(left, top, width, height - floor);
  const dim = c.createLinearGradient(2, 0, -left, 0);
  dim.addColorStop(0, tone(k.ink, 0));
  dim.addColorStop(1, tone(k.ink, 0.035));
  c.fillStyle = dim;
  c.fillRect(left, top, width, height - floor);
  // The wall darkens down to where the bench meets it.
  const foot = c.createLinearGradient(0, -1.3, 0, 0);
  foot.addColorStop(0, tone(k.ink, 0));
  foot.addColorStop(1, tone(k.ink, 0.17));
  c.fillStyle = foot;
  c.fillRect(left, -1.3, width, 1.3);

  // The bench top: a shade deeper at the back, the page's own colour toward the reader.
  const bench = c.createLinearGradient(0, 0, 0, floor);
  bench.addColorStop(0, tone(mix(k.ground, k.ink, 0.075)));
  bench.addColorStop(0.3, tone(mix(k.ground, k.ink, 0.035)));
  bench.addColorStop(0.7, tone(k.ground));
  bench.addColorStop(1, tone(k.ground));
  c.fillStyle = bench;
  c.fillRect(left, 0, width, floor);
  // Its far edge: a dark seam under the wall, and the light on the lip.
  c.fillStyle = tone(k.ink, 0.3);
  c.fillRect(left, -0.07, width, 0.14);
  c.fillStyle = tone(WHITE, 0.5);
  c.fillRect(left, 0.1, width, 0.12);
  return { canvas: shrink(canvas, 3), width, height, floor: floor / height };
}

/** Paints the bench's two pictures in the page's colours. */
export function paintBench(tones: BenchTones): Bench {
  const k: Kit = {
    ground: tones.ground,
    ink: tones.ink,
    amber: tones.amber,
    mint: mix(tones.ink, tones.ground, 0.35),
    wood: mix(tones.ground, tones.amber, 0.34),
    shade: tone(mix(tones.ink, tones.ground, 0.1), 0.34),
  };
  return { wall: paintWall(k), glass: paintGlass(k) };
}
