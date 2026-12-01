import { mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option S, "Board game": the challenge as a tabletop game, seen from
 * a chair at the table under a warm lamp. A printed board, tilted away in
 * perspective on a thick cardboard edge: a path of sixteen spaces runs round
 * it from START (an old plate) through "Scan it", "Catalogs", "Rule out"
 * (satellites), "Compare" and "Look again" to the PRIZE, with nine amber star
 * spaces on the way. In the middle, the box art: a night sky over an
 * observatory, nine faint rings in a row where the nine points were.
 *
 * In front of the board lie the pieces: a red lacquered pawn on the path,
 * two cream dice, a wooden tray with nine star-shaped wells, and a deck of
 * plate cards. The verb is "play": a click or tap rolls the dice, they
 * tumble and land, the pawn hops space by space, and each star space it
 * crosses flips a punched star token into the tray and lights one of the
 * nine points in the board's sky. On PRIZE the trophy glows, then the game
 * packs up and starts again. Left alone, it plays itself.
 */

type RGB = [number, number, number];

function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];
const lerp = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

function starPath(c: Ctx, x: number, y: number, R: number, r: number, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 ? r : R;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}

// The board: sixteen spaces round a square, in board units (0 to 1).
type Kind = 'start' | 'step' | 'star' | 'prize';
type Icon =
  | 'plate'
  | 'scan'
  | 'catalog'
  | 'satellite'
  | 'compare'
  | 'telescope'
  | 'star'
  | 'trophy';
interface Space {
  u: number;
  v: number;
  kind: Kind;
  icon: Icon;
  label: string[];
}

const TILE = 0.15;
const RING = [0.11, 0.305, 0.5, 0.695, 0.89];
const SPACES: Space[] = (() => {
  const [a, b, c, d, e] = RING;
  const at: [number, number][] = [
    [a, e],
    [b, e],
    [c, e],
    [d, e],
    [e, e],
    [e, d],
    [e, c],
    [e, b],
    [e, a],
    [d, a],
    [c, a],
    [b, a],
    [a, a],
    [a, b],
    [a, c],
    [a, d],
  ];
  const named: Record<number, [Kind, Icon, string[]]> = {
    0: ['start', 'plate', ['START']],
    2: ['step', 'scan', ['SCAN IT']],
    4: ['step', 'catalog', ['CATALOGS']],
    8: ['step', 'satellite', ['RULE OUT']],
    12: ['step', 'compare', ['COMPARE']],
    14: ['step', 'telescope', ['LOOK', 'AGAIN']],
    15: ['prize', 'trophy', ['PRIZE']],
  };
  return at.map(([u, v], i) => {
    const [kind, icon, label] = named[i] ?? ['star', 'star', []];
    return { u, v, kind, icon, label };
  });
})();
const LAST = SPACES.length - 1;

/** The nine faint rings printed in the board's sky, in board units. */
const NINE = Array.from({ length: 9 }, (_, i) => {
  const t = i / 8;
  return { u: 0.335 + t * 0.33, v: 0.535 - t * 0.12 - Math.sin(t * Math.PI) * 0.025 };
});

// The view.
const D = 4.2;
const TILT = 0.66;
const SIN = Math.sin(TILT);
const COS = Math.cos(TILT);
const K_NEAR = D / (D - SIN);
const Y_NEAR = (COS * D) / (D - SIN);
const Y_FAR = -(COS * D) / (D + SIN);
/** The dice's camera: how far above the table it looks down. */
const ELEV = 0.98;
const CAM: V3 = [0, Math.sin(ELEV), Math.cos(ELEV)];

// The game's beats, in seconds.
const ROLL_T = 1.05;
const HOP_T = 0.3;
const FLY_T = 0.8;
const WAIT = 1.7;
const PRIZE_T = 3;
const RESET_T = 1;
/** How long a player's last touch keeps the game from playing itself. */
const USER_FOR = 8;
/** The first rolls when it plays itself, so the still has a game under way. */
const SCRIPT: [number, number][] = [
  [2, 4],
  [5, 3],
  [1, 2],
];

// The dice, as small cubes.
type V3 = [number, number, number];
type M3 = number[];
const ident = (): M3 => [1, 0, 0, 0, 1, 0, 0, 0, 1];
function mul(a: M3, b: M3): M3 {
  const o: M3 = new Array(9).fill(0);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
}
const apply = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
function axisAngle(axis: V3, a: number): M3 {
  const [x, y, z] = axis;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  return [
    t * x * x + c,
    t * x * y - s * z,
    t * x * z + s * y,
    t * x * y + s * z,
    t * y * y + c,
    t * y * z - s * x,
    t * x * z - s * y,
    t * y * z + s * x,
    t * z * z + c,
  ];
}
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const FACES: { n: V3; a: V3; b: V3; value: number }[] = [
  { n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, 1], value: 1 },
  { n: [0, -1, 0], a: [1, 0, 0], b: [0, 0, -1], value: 6 },
  { n: [1, 0, 0], a: [0, 0, -1], b: [0, -1, 0], value: 3 },
  { n: [-1, 0, 0], a: [0, 0, 1], b: [0, -1, 0], value: 4 },
  { n: [0, 0, 1], a: [1, 0, 0], b: [0, -1, 0], value: 2 },
  { n: [0, 0, -1], a: [-1, 0, 0], b: [0, -1, 0], value: 5 },
];
/** The turn that brings face `value` to the top. */
function faceUp(value: number): M3 {
  switch (value) {
    case 6:
      return axisAngle([1, 0, 0], Math.PI);
    case 3:
      return axisAngle([0, 0, 1], Math.PI / 2);
    case 4:
      return axisAngle([0, 0, 1], -Math.PI / 2);
    case 2:
      return axisAngle([1, 0, 0], -Math.PI / 2);
    case 5:
      return axisAngle([1, 0, 0], Math.PI / 2);
    default:
      return ident();
  }
}
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-0.5, -0.5],
    [0.5, 0.5],
  ],
  3: [
    [-0.5, -0.5],
    [0, 0],
    [0.5, 0.5],
  ],
  4: [
    [-0.5, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ],
  5: [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0, 0],
    [-0.5, 0.5],
    [0.5, 0.5],
  ],
  6: [
    [-0.5, -0.55],
    [0.5, -0.55],
    [-0.5, 0],
    [0.5, 0],
    [-0.5, 0.55],
    [0.5, 0.55],
  ],
};

interface Die {
  value: number;
  yaw: number;
  /** Where it lies, in S units from the front zone's origin. */
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  fromYaw: number;
  axis: V3;
  spin: number;
}

interface Flight {
  space: number;
  slot: number;
  t: number;
}

export const createBoard: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('No 2D canvas');

  const accent = rgb(options.accent);
  const amber = accent;
  const amberDeep = lerp(accent, BLACK, 0.38);
  const amberLight = lerp(accent, WHITE, 0.45);
  const paper = rgb('#ece0c3');
  const tileCream = rgb('#f7efdc');
  const ink = rgb('#29252e');
  const teal = rgb('#2d6a66');
  const tealDeep = rgb('#1d4746');
  const brick = rgb('#b4432f');
  const sky = rgb('#232b55');
  const skyDeep = rgb('#121734');
  const lacquer = rgb('#b3342a');
  const wood = rgb('#2a1a11');
  const lamp = rgb('#6e4428');

  const random = mulberry(1950);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let phone = false;
  let S = 1;
  let cx = 0;
  let cy = 0;
  let rot = 0;
  let labels = true;
  let still: HTMLCanvasElement | null = null;
  /** The art's own box, for the pointer. */
  let hit = { x0: 0, y0: 0, x1: 0, y1: 0 };

  // The game.
  let time = 0;
  let phase: 'idle' | 'roll' | 'move' | 'prize' | 'reset' = 'idle';
  let phaseT = 0;
  let idleFor = 0;
  let pawnAt = 0;
  let stepsLeft = 0;
  let filled = 0;
  const collected = new Set<number>();
  const flights: Flight[] = [];
  let rolls = 0;
  let touched = false;
  let lastInput = -Infinity;
  let hover = false;
  const REST: [number, number][] = [
    [0.36, 0.3],
    [0.66, 0.36],
  ];
  const dice: Die[] = REST.map(([x, y], i) => ({
    value: i ? 5 : 1,
    yaw: i ? 0.5 : -0.3,
    x,
    y,
    fromX: x,
    fromY: y,
    fromYaw: 0,
    axis: [1, 0, 0],
    spin: 0,
  }));

  /** A point on the board (board units) on the canvas, and its scale. */
  const pt = (u: number, v: number) => {
    const X = 2 * u - 1;
    const Y = 2 * v - 1;
    const k = D / (D - Y * SIN);
    const px = X * k * S;
    const py = Y * COS * k * S;
    return {
      x: cx + px * Math.cos(rot) - py * Math.sin(rot),
      y: cy + px * Math.sin(rot) + py * Math.cos(rot),
      k,
    };
  };
  /** A point on the table in front of the board, in S units from its near edge's middle. */
  const front = (dx: number, dy: number) => {
    const px = dx * S;
    const py = (Y_NEAR + dy) * S;
    return {
      x: cx + px * Math.cos(rot) - py * Math.sin(rot),
      y: cy + px * Math.sin(rot) + py * Math.cos(rot),
    };
  };

  const TRAY = { x: -0.62, y: 0.33, w: 1.12, h: 0.2 };
  const slot = (i: number) => front(TRAY.x + (i - 4) * (TRAY.w / 9.4), TRAY.y);

  // The printed board, flat, as a square texture.
  function drawIcon(c: Ctx, icon: Icon, fg: string, hi: string) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = fg;
    c.fillStyle = fg;
    c.lineWidth = 0.075;
    switch (icon) {
      case 'plate': {
        c.save();
        c.rotate(-0.14);
        roundRect(c, -0.42, -0.3, 0.84, 0.6, 0.07);
        c.stroke();
        for (const [x, y] of [
          [-0.22, -0.1],
          [0.04, 0.1],
          [0.24, -0.13],
          [-0.06, -0.16],
          [0.26, 0.15],
          [-0.26, 0.13],
        ])
          c.fillRect(x - 0.03, y - 0.03, 0.06, 0.06);
        c.fillStyle = hi;
        c.beginPath();
        c.arc(0.08, -0.03, 0.075, 0, Math.PI * 2);
        c.fill();
        c.restore();
        break;
      }
      case 'scan':
        c.beginPath();
        c.arc(-0.08, -0.08, 0.27, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 0.13;
        c.beginPath();
        c.moveTo(0.13, 0.13);
        c.lineTo(0.38, 0.38);
        c.stroke();
        c.fillStyle = hi;
        c.beginPath();
        c.arc(-0.08, -0.08, 0.08, 0, Math.PI * 2);
        c.fill();
        break;
      case 'catalog':
        roundRect(c, -0.4, 0.04, 0.8, 0.24, 0.03);
        c.stroke();
        roundRect(c, -0.32, -0.26, 0.64, 0.24, 0.03);
        c.stroke();
        c.fillStyle = hi;
        c.fillRect(-0.2, 0.1, 0.07, 0.12);
        c.fillRect(0.12, -0.2, 0.07, 0.12);
        c.lineWidth = 0.04;
        c.beginPath();
        c.moveTo(-0.32, 0.4);
        c.lineTo(0.32, 0.4);
        c.stroke();
        break;
      case 'satellite':
        c.fillRect(-0.09, -0.09, 0.18, 0.18);
        c.lineWidth = 0.05;
        c.strokeRect(-0.4, -0.07, 0.22, 0.14);
        c.strokeRect(0.18, -0.07, 0.22, 0.14);
        c.strokeStyle = hi;
        c.lineWidth = 0.08;
        c.beginPath();
        c.arc(0, 0, 0.45, 0, Math.PI * 2);
        c.moveTo(-0.32, 0.32);
        c.lineTo(0.32, -0.32);
        c.stroke();
        break;
      case 'compare':
        roundRect(c, -0.44, -0.34, 0.52, 0.42, 0.05);
        c.stroke();
        roundRect(c, -0.06, -0.06, 0.52, 0.42, 0.05);
        c.stroke();
        c.fillRect(-0.3, -0.2, 0.06, 0.06);
        c.fillRect(-0.16, -0.08, 0.06, 0.06);
        c.fillRect(0.1, 0.08, 0.06, 0.06);
        c.fillStyle = hi;
        c.beginPath();
        c.arc(0.28, 0.2, 0.065, 0, Math.PI * 2);
        c.fill();
        break;
      case 'telescope':
        c.save();
        c.translate(0, -0.06);
        c.rotate(-0.55);
        roundRect(c, -0.4, -0.1, 0.68, 0.2, 0.04);
        c.fill();
        c.fillStyle = hi;
        c.fillRect(0.26, -0.15, 0.1, 0.3);
        c.restore();
        c.lineWidth = 0.06;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-0.24, 0.42);
        c.moveTo(0, 0);
        c.lineTo(0.22, 0.42);
        c.moveTo(0, 0);
        c.lineTo(0, 0.44);
        c.stroke();
        break;
      case 'star':
        starPath(c, 0, 0.02, 0.46, 0.2);
        c.fill();
        c.strokeStyle = hi;
        c.lineWidth = 0.035;
        c.stroke();
        break;
      case 'trophy':
        c.beginPath();
        c.moveTo(-0.27, -0.38);
        c.lineTo(0.27, -0.38);
        c.quadraticCurveTo(0.26, 0.06, 0, 0.1);
        c.quadraticCurveTo(-0.26, 0.06, -0.27, -0.38);
        c.fill();
        c.lineWidth = 0.06;
        c.beginPath();
        c.arc(-0.3, -0.22, 0.12, Math.PI * 0.5, Math.PI * 1.5);
        c.moveTo(0.3, -0.34);
        c.arc(0.3, -0.22, 0.12, -Math.PI * 0.5, Math.PI * 0.5);
        c.stroke();
        c.fillRect(-0.05, 0.08, 0.1, 0.16);
        roundRect(c, -0.22, 0.24, 0.44, 0.12, 0.03);
        c.fill();
        c.fillStyle = hi;
        starPath(c, 0, -0.17, 0.11, 0.05);
        c.fill();
        break;
    }
  }

  function boardTexture(T: number): HTMLCanvasElement {
    const tex = document.createElement('canvas');
    tex.width = T;
    tex.height = T;
    const c = tex.getContext('2d') as Ctx;
    c.setTransform(T, 0, 0, T, 0, 0);
    const r = mulberry(32931);

    const text = (
      s: string,
      u: number,
      v: number,
      size: number,
      color: string,
      font: string,
      spacing = 0,
      fit = 0
    ) => {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      let px = size * T;
      c.font = font.replace('$', `${px}px`);
      c.letterSpacing = `${spacing * T}px`;
      if (fit) {
        const w = c.measureText(s).width;
        if (w > fit * T) {
          px *= (fit * T) / w;
          c.font = font.replace('$', `${px}px`);
        }
      }
      c.fillStyle = color;
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.fillText(s, u * T, v * T);
      c.restore();
    };

    // Board: a teal band, a cream field with a little tooth.
    c.fillStyle = css(teal);
    c.fillRect(0, 0, 1, 1);
    c.fillStyle = css(paper);
    c.fillRect(0.026, 0.026, 0.948, 0.948);
    for (let i = 0; i < 3500; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(80,60,30,0.05)' : 'rgba(255,255,255,0.08)';
      const s = 0.001 + r() * 0.002;
      c.fillRect(0.026 + r() * 0.948, 0.026 + r() * 0.948, s, s);
    }
    c.strokeStyle = css(paper, 0.7);
    c.lineWidth = 0.0022;
    c.strokeRect(0.014, 0.014, 0.972, 0.972);
    c.fillStyle = css(amber);
    for (const [u, v] of [
      [0.014, 0.014],
      [0.986, 0.014],
      [0.014, 0.986],
      [0.986, 0.986],
    ]) {
      starPath(c, u, v, 0.012, 0.005);
      c.fill();
    }

    // The middle: the box art, a night sky over an observatory.
    const p0 = 0.225;
    const p1 = 0.775;
    c.save();
    roundRect(c, p0, p0, p1 - p0, p1 - p0, 0.02);
    c.clip();
    const g = c.createLinearGradient(0, p0, 0, p1);
    g.addColorStop(0, css(skyDeep));
    g.addColorStop(0.75, css(sky));
    g.addColorStop(1, css(lerp(sky, amber, 0.25)));
    c.fillStyle = g;
    c.fillRect(p0, p0, p1 - p0, p1 - p0);
    // The Milky Way.
    for (let i = 0; i < 90; i++) {
      const t = r();
      const off = (r() + r() + r() - 1.5) * 0.04;
      const x = 0.24 + t * 0.52 + off * 0.6;
      const y = 0.72 - t * 0.42 + off;
      const rad = 0.02 + r() * 0.04;
      const mg = c.createRadialGradient(x, y, 0, x, y, rad);
      mg.addColorStop(0, 'rgba(225,220,255,0.07)');
      mg.addColorStop(1, 'rgba(225,220,255,0)');
      c.fillStyle = mg;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 220; i++) {
      const x = p0 + r() * (p1 - p0);
      const y = p0 + r() * (p1 - p0) * 0.85;
      const s = 0.0012 + r() ** 3 * 0.004;
      c.fillStyle = `rgba(250,244,228,${0.45 + r() * 0.55})`;
      c.beginPath();
      c.arc(x, y, s, 0, Math.PI * 2);
      c.fill();
    }
    // The nine, printed faint.
    c.strokeStyle = css(amber, 0.75);
    c.lineWidth = 0.0024;
    for (const n of NINE) {
      c.beginPath();
      c.arc(n.u, n.v, 0.008, 0, Math.PI * 2);
      c.stroke();
    }
    // Hills and the observatory.
    c.fillStyle = css(lerp(skyDeep, teal, 0.25));
    c.beginPath();
    c.moveTo(p0, 0.69);
    c.bezierCurveTo(0.35, 0.64, 0.45, 0.7, 0.56, 0.665);
    c.bezierCurveTo(0.65, 0.64, 0.72, 0.66, p1, 0.645);
    c.lineTo(p1, p1);
    c.lineTo(p0, p1);
    c.fill();
    c.fillStyle = css(lerp(skyDeep, BLACK, 0.3));
    c.beginPath();
    c.moveTo(p0, 0.73);
    c.bezierCurveTo(0.4, 0.7, 0.6, 0.735, p1, 0.71);
    c.lineTo(p1, p1);
    c.lineTo(p0, p1);
    c.fill();
    const ox = 0.6;
    const oy = 0.652;
    c.fillStyle = css(lerp(paper, ink, 0.25));
    c.fillRect(ox - 0.038, oy - 0.03, 0.076, 0.03);
    c.fillStyle = css(paper);
    c.beginPath();
    c.arc(ox, oy - 0.03, 0.038, Math.PI, 0);
    c.fill();
    c.fillStyle = css(skyDeep);
    c.fillRect(ox - 0.006, oy - 0.067, 0.012, 0.037);
    c.fillStyle = css(amber);
    c.fillRect(ox + 0.014, oy - 0.02, 0.008, 0.01);
    c.restore();
    c.strokeStyle = css(amber, 0.9);
    c.lineWidth = 0.002;
    roundRect(c, p0 + 0.009, p0 + 0.009, p1 - p0 - 0.018, p1 - p0 - 0.018, 0.014);
    c.stroke();
    text(
      'LOST LIGHT',
      0.5,
      0.318,
      0.048,
      css(paper),
      'italic 700 $ Georgia, "Times New Roman", serif',
      0.004
    );
    c.fillStyle = css(amber);
    c.fillRect(0.4, 0.333, 0.07, 0.002);
    c.fillRect(0.53, 0.333, 0.07, 0.002);
    starPath(c, 0.5, 0.334, 0.008, 0.0035);
    c.fill();
    if (labels)
      text(
        'A GAME OF OLD PLATES',
        0.5,
        0.372,
        0.017,
        css(paper, 0.8),
        '600 $ "Helvetica Neue", Arial, sans-serif',
        0.003
      );

    // The path between spaces: printed dots.
    c.fillStyle = css(ink, 0.45);
    for (let i = 0; i < LAST; i++) {
      const a = SPACES[i];
      const b = SPACES[i + 1];
      const len = Math.hypot(b.u - a.u, b.v - a.v);
      const n = 3;
      for (let j = 0; j < n; j++) {
        const t = (TILE / 2 + 0.008 + ((len - TILE - 0.016) * j) / (n - 1)) / len;
        c.beginPath();
        c.arc(a.u + (b.u - a.u) * t, a.v + (b.v - a.v) * t, 0.003, 0, Math.PI * 2);
        c.fill();
      }
    }

    // The spaces.
    for (const s of SPACES) {
      const x = s.u - TILE / 2;
      const y = s.v - TILE / 2;
      const fill =
        s.kind === 'start'
          ? teal
          : s.kind === 'star'
            ? amber
            : s.kind === 'prize'
              ? brick
              : tileCream;
      const fg =
        s.kind === 'step'
          ? css(ink)
          : s.kind === 'star'
            ? css(lerp(WHITE, amber, 0.08))
            : css(paper);
      const hi = s.kind === 'star' ? css(amberDeep) : s.kind === 'prize' ? css(amber) : css(amber);
      c.fillStyle = css(ink, 0.28);
      roundRect(c, x + 0.004, y + 0.006, TILE, TILE, 0.02);
      c.fill();
      c.fillStyle = css(fill);
      roundRect(c, x, y, TILE, TILE, 0.02);
      c.fill();
      c.strokeStyle =
        s.kind === 'step'
          ? css(ink, 0.55)
          : css(lerp(fill, s.kind === 'star' ? WHITE : paper, 0.5), 0.9);
      c.lineWidth = 0.0022;
      roundRect(c, x + 0.008, y + 0.008, TILE - 0.016, TILE - 0.016, 0.013);
      c.stroke();
      if (s.kind === 'star') {
        // A soft print shine.
        const sg = c.createLinearGradient(x, y, x + TILE, y + TILE);
        sg.addColorStop(0, 'rgba(255,255,255,0.22)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0)');
        c.fillStyle = sg;
        roundRect(c, x, y, TILE, TILE, 0.02);
        c.fill();
      }
      const showLabel = labels && s.label.length > 0;
      const iconSize = showLabel ? 0.082 : s.kind === 'star' ? 0.1 : 0.098;
      const iconY = showLabel ? s.v - 0.022 - (s.label.length - 1) * 0.008 : s.v;
      c.save();
      c.translate(s.u, iconY);
      c.scale(iconSize, iconSize);
      drawIcon(c, s.icon, fg, hi);
      c.restore();
      if (showLabel) {
        s.label.forEach((line, i) => {
          const v = s.v + 0.052 - (s.label.length - 1 - i) * 0.024;
          text(
            line,
            s.u,
            v,
            0.021,
            fg,
            '800 $ "Helvetica Neue", Arial, sans-serif',
            0.0012,
            TILE - 0.022
          );
        });
      }
    }
    return tex;
  }

  function buildStill() {
    if (width < 20 || height < 20) {
      still = null;
      return;
    }
    const W = Math.round(width * dpr);
    const H = Math.round(height * dpr);
    const s = document.createElement('canvas');
    s.width = W;
    s.height = H;
    const c = s.getContext('2d') as Ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = mulberry(7);

    // The table: dark wood under a warm lamp.
    c.fillStyle = css(wood);
    c.fillRect(0, 0, width, height);
    const lampX = cx;
    const lampY = cy - S * 0.1;
    const lg = c.createRadialGradient(lampX, lampY, 0, lampX, lampY, S * 2.3);
    lg.addColorStop(0, css(lamp, 0.95));
    lg.addColorStop(0.45, css(lerp(lamp, wood, 0.55), 0.85));
    lg.addColorStop(1, css(wood, 0));
    c.fillStyle = lg;
    c.fillRect(0, 0, width, height);
    // Grain: long soft streaks across the planks.
    for (let i = 0; i < 140; i++) {
      const y = r() * height;
      const a = 0.025 + r() * 0.05;
      c.strokeStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,190,130,${a * 0.5})`;
      c.lineWidth = 0.5 + r() * 2.5;
      c.beginPath();
      c.moveTo(0, y);
      const amp = 4 + r() * 10;
      c.bezierCurveTo(width * 0.3, y + amp, width * 0.6, y - amp, width, y + amp * 0.5);
      c.stroke();
    }
    const plank = Math.max(60, S * 0.62);
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.lineWidth = 1.2;
    for (let y = (cy % plank) - plank * 0.3; y < height; y += plank) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(width, y + 3);
      c.stroke();
    }
    const vg = c.createRadialGradient(lampX, lampY, S * 0.9, lampX, lampY, Math.max(width, height));
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    c.fillStyle = vg;
    c.fillRect(0, 0, width, height);

    // The board, projected into its own canvas.
    const T = Math.min(2600, Math.ceil(2 * K_NEAR * S * dpr * 1.1));
    const tex = boardTexture(T);
    const pad = Math.ceil(S * 0.5 * dpr);
    const thick = S * 0.05;
    const bw = Math.ceil(2 * K_NEAR * S * dpr) + pad * 2;
    const bh = Math.ceil((Y_NEAR - Y_FAR) * S * dpr + thick * dpr) + pad * 2;
    const ox = bw / 2;
    const oy = pad - Y_FAR * S * dpr;
    const top = document.createElement('canvas');
    top.width = bw;
    top.height = bh;
    const tc = top.getContext('2d') as Ctx;
    tc.imageSmoothingQuality = 'high';
    const y0 = Math.floor(Y_FAR * S * dpr);
    const y1 = Math.ceil(Y_NEAR * S * dpr);
    const srcV = (row: number) => {
      const ys = row / (S * dpr);
      const Y = (ys * D) / (D * COS + ys * SIN);
      return { v: (Y + 1) / 2, k: D / (D - Y * SIN) };
    };
    for (let row = y0; row < y1; row++) {
      const a = srcV(row);
      const b = srcV(row + 1);
      if (a.v < 0 || b.v > 1.0001) continue;
      const hw = a.k * S * dpr;
      tc.drawImage(
        tex,
        0,
        clamp(a.v * T, 0, T - 1),
        T,
        Math.max(1, (b.v - a.v) * T),
        ox - hw,
        oy + row,
        hw * 2,
        1.02
      );
    }
    // The lamp's sheen on the print, and its fall-off toward the far edge.
    tc.globalCompositeOperation = 'source-atop';
    const sh = tc.createRadialGradient(
      ox - S * 0.2 * dpr,
      oy - S * 0.15 * dpr,
      0,
      ox,
      oy,
      S * 1.4 * dpr
    );
    sh.addColorStop(0, 'rgba(255,240,210,0.16)');
    sh.addColorStop(0.6, 'rgba(255,240,210,0)');
    sh.addColorStop(1, 'rgba(20,10,0,0.28)');
    tc.fillStyle = sh;
    tc.fillRect(0, 0, bw, bh);
    tc.globalCompositeOperation = 'source-over';

    const corner = (X: number, Y: number) => {
      const k = D / (D - Y * SIN);
      return [ox + X * k * S * dpr, oy + Y * COS * k * S * dpr];
    };
    const [flx, fly] = corner(-1, -1);
    const [frx, fry] = corner(1, -1);
    const [nlx, nly] = corner(-1, 1);
    const [nrx, nry] = corner(1, 1);
    const board = document.createElement('canvas');
    board.width = bw;
    board.height = bh;
    const bc = board.getContext('2d') as Ctx;
    // Its shadow on the table.
    bc.save();
    bc.shadowColor = 'rgba(0,0,0,0.75)';
    bc.shadowBlur = S * 0.16 * dpr;
    bc.shadowOffsetY = S * 0.07 * dpr;
    bc.fillStyle = 'rgba(0,0,0,1)';
    bc.beginPath();
    bc.moveTo(flx, fly);
    bc.lineTo(frx, fry);
    bc.lineTo(nrx, nry + thick * dpr);
    bc.lineTo(nlx, nly + thick * dpr);
    bc.closePath();
    bc.fill();
    bc.restore();
    // The cardboard edge: wrapped in the board's teal, a little worn.
    const eg = bc.createLinearGradient(0, nly, 0, nly + thick * dpr);
    eg.addColorStop(0, css(lerp(tealDeep, WHITE, 0.08)));
    eg.addColorStop(1, css(lerp(tealDeep, BLACK, 0.45)));
    bc.fillStyle = eg;
    bc.beginPath();
    bc.moveTo(nlx, nly - 1);
    bc.lineTo(nrx, nry - 1);
    bc.lineTo(nrx - dpr, nry + thick * dpr);
    bc.lineTo(nlx + dpr, nly + thick * dpr);
    bc.closePath();
    bc.fill();
    bc.drawImage(top, 0, 0);
    bc.strokeStyle = 'rgba(255,245,225,0.35)';
    bc.lineWidth = dpr;
    bc.beginPath();
    bc.moveTo(nlx, nly);
    bc.lineTo(nrx, nry);
    bc.stroke();

    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.drawImage(board, -ox / dpr, -oy / dpr, bw / dpr, bh / dpr);
    c.restore();

    // The tray: wood with nine star-shaped wells.
    const tp = front(TRAY.x, TRAY.y);
    c.save();
    c.translate(tp.x, tp.y);
    c.rotate(rot);
    const tw = TRAY.w * S;
    const th = TRAY.h * S;
    c.shadowColor = 'rgba(0,0,0,0.6)';
    c.shadowBlur = S * 0.06;
    c.shadowOffsetY = S * 0.03;
    c.fillStyle = css(rgb('#4a2a17'));
    roundRect(c, -tw / 2, -th / 2 + th * 0.12, tw, th, th * 0.28);
    c.fill();
    c.shadowColor = 'transparent';
    const tg = c.createLinearGradient(0, -th / 2, 0, th / 2);
    tg.addColorStop(0, css(rgb('#a0673c')));
    tg.addColorStop(1, css(rgb('#7a4826')));
    c.fillStyle = tg;
    roundRect(c, -tw / 2, -th / 2, tw, th, th * 0.28);
    c.fill();
    for (let i = 0; i < 10; i++) {
      c.strokeStyle = `rgba(60,30,10,${0.1 + r() * 0.12})`;
      c.lineWidth = 0.6;
      const y = -th / 2 + th * (0.1 + r() * 0.8);
      c.beginPath();
      c.moveTo(-tw / 2 + 4, y);
      c.quadraticCurveTo(0, y + (r() - 0.5) * 4, tw / 2 - 4, y + (r() - 0.5) * 3);
      c.stroke();
    }
    c.strokeStyle = 'rgba(255,220,170,0.35)';
    c.lineWidth = 1;
    roundRect(c, -tw / 2 + 1, -th / 2 + 1, tw - 2, th - 2, th * 0.26);
    c.stroke();
    c.restore();
    for (let i = 0; i < 9; i++) {
      const p = slot(i);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(rot);
      c.scale(1, 0.82);
      const R = S * 0.052;
      starPath(c, 0, 0, R, R * 0.45);
      c.fillStyle = 'rgba(40,18,6,0.75)';
      c.fill();
      c.strokeStyle = 'rgba(255,215,160,0.3)';
      c.lineWidth = 1;
      starPath(c, 0, R * 0.08, R, R * 0.45);
      c.stroke();
      c.restore();
    }

    // The deck of plate cards.
    const dp = front(0.98, 0.2);
    const cw = S * 0.3;
    const ch = S * 0.4 * 0.82;
    c.save();
    c.translate(dp.x, dp.y);
    c.rotate(rot + 0.16);
    for (let i = 0; i < 7; i++) {
      const lift = i * S * 0.008;
      c.shadowColor = i === 0 ? 'rgba(0,0,0,0.6)' : 'transparent';
      c.shadowBlur = S * 0.05;
      c.shadowOffsetY = S * 0.02;
      c.fillStyle = i === 6 ? css(tealDeep) : css(lerp(paper, ink, 0.1 + (i % 2) * 0.06));
      roundRect(c, -cw / 2 + i * 0.3, -ch / 2 - lift, cw, ch, S * 0.022);
      c.fill();
    }
    c.shadowColor = 'transparent';
    const lift = 6 * S * 0.008;
    c.translate(6 * 0.3, -lift);
    c.strokeStyle = css(paper, 0.85);
    c.lineWidth = Math.max(1, S * 0.006);
    roundRect(
      c,
      -cw / 2 + S * 0.018,
      -ch / 2 + S * 0.018,
      cw - S * 0.036,
      ch - S * 0.036,
      S * 0.012
    );
    c.stroke();
    c.save();
    c.beginPath();
    c.rect(-cw / 2 + S * 0.03, -ch / 2 + S * 0.03, cw - S * 0.06, ch - S * 0.06);
    c.clip();
    c.strokeStyle = css(paper, 0.12);
    c.lineWidth = 1;
    for (let k = -cw; k < cw; k += S * 0.03) {
      c.beginPath();
      c.moveTo(k, -ch / 2);
      c.lineTo(k + ch, ch / 2);
      c.moveTo(k + ch, -ch / 2);
      c.lineTo(k, ch / 2);
      c.stroke();
    }
    c.restore();
    c.fillStyle = css(amber);
    starPath(c, 0, -S * 0.012, S * 0.05, S * 0.022);
    c.fill();
    if (S > 150) {
      c.font = `800 ${Math.round(S * 0.034)}px "Helvetica Neue", Arial, sans-serif`;
      c.letterSpacing = `${S * 0.004}px`;
      c.textAlign = 'center';
      c.fillStyle = css(paper, 0.9);
      c.fillText('PLATE', 0, S * 0.07);
      c.letterSpacing = '0px';
    }
    c.restore();

    still = s;
  }

  // Dynamic pieces.
  function drawPawn(x: number, y: number, k: number, lift: number, squash: number, alpha = 1) {
    const c = ctx!;
    const q = S * 0.068 * k;
    c.save();
    c.globalAlpha = alpha;
    // Shadow on the board.
    const sf = 1 / (1 + lift / (q * 3));
    c.fillStyle = `rgba(10,5,0,${0.38 * sf})`;
    c.beginPath();
    c.ellipse(x + q * 0.25, y + q * 0.12, q * 1.15 * sf, q * 0.5 * sf, 0, 0, Math.PI * 2);
    c.fill();
    c.translate(x, y - lift);
    c.scale(1 + (1 - squash) * 0.6, squash);
    const dark = css(lerp(lacquer, BLACK, 0.55));
    const body = (x0: number, x1: number) => {
      const g = c.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, dark);
      g.addColorStop(0.3, css(lerp(lacquer, WHITE, 0.32)));
      g.addColorStop(0.55, css(lacquer));
      g.addColorStop(1, dark);
      return g;
    };
    // Base.
    const bh = q * 0.32;
    c.fillStyle = body(-q, q);
    c.beginPath();
    c.ellipse(0, 0, q, q * 0.4, 0, 0, Math.PI);
    c.lineTo(-q, -bh);
    c.ellipse(0, -bh, q, q * 0.4, 0, Math.PI, 0, true);
    c.closePath();
    c.fill();
    c.fillStyle = css(lerp(lacquer, WHITE, 0.12));
    c.beginPath();
    c.ellipse(0, -bh, q, q * 0.4, 0, 0, Math.PI * 2);
    c.fill();
    // Body: a tapered column.
    const top = -bh - q * 1.45;
    c.fillStyle = body(-q * 0.62, q * 0.62);
    c.beginPath();
    c.ellipse(0, -bh, q * 0.62, q * 0.25, 0, 0, Math.PI);
    c.lineTo(-q * 0.62, -bh);
    c.quadraticCurveTo(-q * 0.3, -bh - q * 0.6, -q * 0.26, top);
    c.lineTo(q * 0.26, top);
    c.quadraticCurveTo(q * 0.3, -bh - q * 0.6, q * 0.62, -bh);
    c.closePath();
    c.fill();
    // Collar.
    c.fillStyle = body(-q * 0.46, q * 0.46);
    c.beginPath();
    c.ellipse(0, top, q * 0.46, q * 0.17, 0, 0, Math.PI * 2);
    c.fill();
    // Head.
    const hr = q * 0.56;
    const hy = top - hr * 0.82;
    const hg = c.createRadialGradient(-hr * 0.35, hy - hr * 0.4, hr * 0.05, 0, hy, hr * 1.05);
    hg.addColorStop(0, css(lerp(lacquer, WHITE, 0.6)));
    hg.addColorStop(0.35, css(lacquer));
    hg.addColorStop(1, dark);
    c.fillStyle = hg;
    c.beginPath();
    c.arc(0, hy, hr, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawToken(x: number, y: number, R: number, flip: number, alpha = 1, tilt = 0.82) {
    const c = ctx!;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.rotate(rot);
    c.scale(Math.max(0.06, Math.abs(flip)), tilt);
    starPath(c, 0, R * 0.2, R, R * 0.46);
    c.fillStyle = css(amberDeep);
    c.fill();
    starPath(c, 0, 0, R, R * 0.46);
    const g = c.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, css(amberLight));
    g.addColorStop(0.5, css(amber));
    g.addColorStop(1, css(lerp(amber, amberDeep, 0.5)));
    c.fillStyle = flip >= 0 ? g : css(lerp(amber, amberDeep, 0.3));
    c.fill();
    c.strokeStyle = css(WHITE, 0.45);
    c.lineWidth = Math.max(0.6, R * 0.05);
    starPath(c, 0, 0, R * 0.62, R * 0.28);
    c.stroke();
    c.restore();
  }

  function drawDie(d: Die, sx: number, sy: number, sz: number, lift: number, m: M3) {
    const c = ctx!;
    const sf = 1 / (1 + lift / sz);
    c.fillStyle = `rgba(10,5,0,${0.45 * sf})`;
    c.beginPath();
    c.ellipse(sx + sz * 0.12, sy + sz * 0.05, sz * 0.72 * sf, sz * 0.36 * sf, 0, 0, Math.PI * 2);
    c.fill();
    const proj = (p: V3): [number, number] => [
      p[0] * sz,
      (-p[1] * Math.cos(ELEV) + p[2] * Math.sin(ELEV)) * sz,
    ];
    const ox = sx;
    const oy = sy - lift - sz * 0.5 * Math.cos(ELEV) - sz * 0.12;
    const light: V3 = [-0.45, 0.85, 0.35];
    const ll = Math.hypot(...light);
    for (const f of FACES) {
      const n = apply(m, f.n);
      const facing = dot(n, CAM);
      if (facing <= 0.001) continue;
      const a = apply(m, f.a);
      const b = apply(m, f.b);
      const [cxp, cyp] = proj([n[0] * 0.5, n[1] * 0.5, n[2] * 0.5]);
      const [ax, ay] = proj([a[0] * 0.5, a[1] * 0.5, a[2] * 0.5]);
      const [bx, by] = proj([b[0] * 0.5, b[1] * 0.5, b[2] * 0.5]);
      const shade = 0.5 + 0.5 * Math.max(0, dot(n, light) / ll);
      c.save();
      c.transform(ax, ay, bx, by, ox + cxp, oy + cyp);
      c.fillStyle = css(lerp(rgb('#8f826b'), rgb('#cdbf9f'), shade * 0.6));
      roundRect(c, -1, -1, 2, 2, 0.42);
      c.fill();
      c.fillStyle = css(lerp(rgb('#b9aa89'), rgb('#fbf4e3'), shade));
      roundRect(c, -0.9, -0.9, 1.8, 1.8, 0.36);
      c.fill();
      c.fillStyle = f.value === 1 ? css(brick) : css(ink);
      for (const [px, py] of PIPS[f.value]) {
        c.beginPath();
        c.arc(px, py, f.value === 1 ? 0.26 : 0.17, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  function dieMatrix(d: Die, t: number): M3 {
    const final = mul(axisAngle([0, 1, 0], d.yaw), faceUp(d.value));
    if (t >= 1) return final;
    return mul(final, axisAngle(d.axis, d.spin * (1 - easeOut(t))));
  }

  function roll() {
    phase = 'roll';
    phaseT = 0;
    const scripted = !touched && rolls < SCRIPT.length ? SCRIPT[rolls] : null;
    rolls++;
    dice.forEach((d, i) => {
      d.fromX = d.x;
      d.fromY = d.y;
      d.fromYaw = d.yaw;
      d.value = scripted ? scripted[i] : 1 + Math.floor(random() * 6);
      d.yaw = (random() - 0.5) * 1.4;
      d.x = REST[i][0] + (random() - 0.5) * 0.12;
      d.y = REST[i][1] + (random() - 0.5) * 0.08;
      const ax: V3 = [random() - 0.5, random() - 0.2, random() - 0.5];
      const l = Math.hypot(...ax) || 1;
      d.axis = [ax[0] / l, ax[1] / l, ax[2] / l];
      d.spin = Math.PI * (4 + random() * 2);
    });
  }

  function land(i: number) {
    if (SPACES[i].kind === 'star' && !collected.has(i)) {
      collected.add(i);
      flights.push({ space: i, slot: collected.size - 1, t: 0 });
    }
  }

  const scene: Scene = {
    stillAt: 4.6,
    resize(w, h, ratio, scr) {
      width = w;
      height = h;
      dpr = ratio;
      phone = w < 768;
      if (phone) {
        S = Math.max(40, Math.min(w * 0.31, (scr * 0.385 - 60) / 2.2));
        cx = w * 0.5 - S * 0.03;
        cy = 60 - Y_FAR * S + S * 0.02;
        rot = -0.03;
      } else {
        S = Math.max(40, Math.min(w * 0.172, h * 0.29));
        cx = w * 0.742;
        cy = h * 0.455 - S * 0.12;
        rot = -0.045;
      }
      labels = 2 * S * 0.021 * 0.86 >= 8.5;
      const far = pt(0, 0);
      const nr = pt(1, 1);
      const fr = front(0, 0.6);
      hit = {
        x0: Math.min(far.x, pt(0, 1).x) - S * 0.1,
        y0: Math.min(far.y, pt(1, 0).y) - S * 0.1,
        x1: Math.max(nr.x, pt(1, 0).x) + S * 0.15,
        y1: fr.y,
      };
      buildStill();
    },
    step(dt) {
      time += dt;
      phaseT += dt;
      for (let i = flights.length - 1; i >= 0; i--) {
        flights[i].t += dt;
        if (flights[i].t >= FLY_T) {
          flights.splice(i, 1);
          filled++;
        }
      }
      const auto = time - lastInput > USER_FOR;
      switch (phase) {
        case 'idle':
          if (!flights.length) idleFor += dt;
          if (auto && idleFor > (rolls === 0 ? 0.6 : WAIT)) roll();
          break;
        case 'roll':
          if (phaseT >= ROLL_T) {
            stepsLeft = Math.min(dice[0].value + dice[1].value, LAST - pawnAt);
            phase = stepsLeft > 0 ? 'move' : 'idle';
            phaseT = 0;
            idleFor = 0;
          }
          break;
        case 'move':
          if (phaseT >= HOP_T) {
            phaseT -= HOP_T;
            pawnAt++;
            stepsLeft--;
            land(pawnAt);
            if (pawnAt === LAST) {
              phase = 'prize';
              phaseT = 0;
            } else if (stepsLeft <= 0) {
              phase = 'idle';
              phaseT = 0;
              idleFor = 0;
            }
          }
          break;
        case 'prize':
          if (phaseT >= PRIZE_T && !flights.length) {
            phase = 'reset';
            phaseT = 0;
          }
          break;
        case 'reset':
          if (phaseT >= RESET_T) {
            pawnAt = 0;
            filled = 0;
            collected.clear();
            phase = 'idle';
            phaseT = 0;
            idleFor = 0;
          }
          break;
      }
    },
    draw() {
      const c = ctx!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!still) return;
      c.drawImage(still, 0, 0, width, height);

      const prizeGlow =
        phase === 'prize'
          ? Math.min(1, phaseT / 0.4)
          : phase === 'reset'
            ? 1 - phaseT / RESET_T
            : 0;

      // The nine in the board's sky, lit as the tokens come in.
      NINE.forEach((n, i) => {
        const lit = i < filled ? 1 : 0;
        const pulse = prizeGlow * (0.6 + 0.4 * Math.sin(time * 6 - i * 0.7));
        const on = Math.max(lit * (phase === 'reset' ? 1 - phaseT / RESET_T : 1), pulse);
        if (on <= 0.01) return;
        const p = pt(n.u, n.v);
        const R = S * 0.06 * p.k;
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
        g.addColorStop(0, css(amberLight, 0.9 * on));
        g.addColorStop(0.2, css(amber, 0.45 * on));
        g.addColorStop(1, css(amber, 0));
        c.fillStyle = g;
        c.fillRect(p.x - R, p.y - R, R * 2, R * 2);
        c.fillStyle = css(WHITE, on);
        c.beginPath();
        c.arc(p.x, p.y, Math.max(1, S * 0.008 * p.k), 0, Math.PI * 2);
        c.fill();
      });

      // The pawn's space, outlined.
      if (phase === 'idle' || phase === 'roll') {
        const s = SPACES[pawnAt];
        const h = TILE / 2 + 0.006;
        const q = [
          pt(s.u - h, s.v - h),
          pt(s.u + h, s.v - h),
          pt(s.u + h, s.v + h),
          pt(s.u - h, s.v + h),
        ];
        c.strokeStyle = css(amberLight, 0.55 + 0.35 * Math.sin(time * 3.2));
        c.lineWidth = Math.max(1.5, S * 0.012);
        c.beginPath();
        q.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
        c.closePath();
        c.stroke();
      }

      // The prize: the trophy space glows and throws rays.
      if (prizeGlow > 0) {
        const s = SPACES[LAST];
        const p = pt(s.u, s.v);
        c.save();
        c.translate(p.x, p.y);
        c.globalCompositeOperation = 'lighter';
        const L = S * 0.75;
        for (let i = 0; i < 12; i++) {
          const a = time * 0.6 + (i * Math.PI * 2) / 12;
          const g = c.createRadialGradient(0, 0, 0, 0, 0, L);
          g.addColorStop(0, css(amber, 0.35 * prizeGlow));
          g.addColorStop(1, css(amber, 0));
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(0, 0);
          c.arc(0, 0, L, a - 0.09, a + 0.09);
          c.closePath();
          c.fill();
        }
        c.restore();
      }

      // The pawn.
      {
        let x: number;
        let y: number;
        let k: number;
        let lift = 0;
        let squash = 1;
        if (phase === 'move') {
          const a = pt(SPACES[pawnAt].u, SPACES[pawnAt].v);
          const b = pt(SPACES[pawnAt + 1].u, SPACES[pawnAt + 1].v);
          const t = clamp(phaseT / HOP_T);
          const e = easeInOut(t);
          x = a.x + (b.x - a.x) * e;
          y = a.y + (b.y - a.y) * e;
          k = a.k + (b.k - a.k) * e;
          lift = Math.sin(Math.PI * t) * S * 0.13 * k;
          squash = t < 0.12 ? 0.88 + t : t > 0.88 ? 1 - (t - 0.88) : 1;
        } else if (phase === 'reset') {
          const a = pt(SPACES[LAST].u, SPACES[LAST].v);
          const b = pt(SPACES[0].u, SPACES[0].v);
          const t = clamp(phaseT / RESET_T);
          const e = easeInOut(t);
          x = a.x + (b.x - a.x) * e;
          y = a.y + (b.y - a.y) * e;
          k = a.k + (b.k - a.k) * e;
          lift = Math.sin(Math.PI * t) * S * 0.3;
        } else {
          const p = pt(SPACES[pawnAt].u, SPACES[pawnAt].v);
          x = p.x;
          y = p.y;
          k = p.k;
          if (phase === 'prize')
            lift = Math.abs(Math.sin(phaseT * 5)) * S * 0.05 * Math.max(0, 1 - phaseT / 2);
        }
        drawPawn(x, y + S * 0.015, k, lift, squash);
      }

      // Tokens in the tray.
      const tokenR = S * 0.05;
      for (let i = 0; i < filled; i++) {
        const p = slot(i);
        drawToken(p.x, p.y - S * 0.006, tokenR, 1, phase === 'reset' ? 1 - phaseT / RESET_T : 1);
      }

      // The dice.
      const sz = S * 0.18;
      const t = phase === 'roll' ? clamp(phaseT / ROLL_T) : 1;
      const order = [...dice].sort((a, b) => a.y - b.y);
      for (const d of order) {
        const e = easeOut(t);
        const fx = d.fromX + (d.x - d.fromX) * e;
        const fy = d.fromY + (d.y - d.fromY) * e;
        let lift = 0;
        if (phase === 'roll') {
          if (t < 0.42) lift = Math.sin((Math.PI * t) / 0.42) * sz * 1.5;
          else if (t < 0.66) lift = Math.sin((Math.PI * (t - 0.42)) / 0.24) * sz * 0.42;
          else if (t < 0.82) lift = Math.sin((Math.PI * (t - 0.66)) / 0.16) * sz * 0.12;
        } else if (phase === 'idle' && hover) {
          lift = sz * (0.12 + 0.05 * Math.sin(time * 5 + d.x * 9));
        }
        const p = front(fx, fy);
        if (phase === 'idle' && hover) {
          const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz * 1.2);
          g.addColorStop(0, css(amber, 0.35));
          g.addColorStop(1, css(amber, 0));
          c.fillStyle = g;
          c.fillRect(p.x - sz * 1.2, p.y - sz * 1.2, sz * 2.4, sz * 2.4);
        }
        drawDie(d, p.x, p.y, sz, lift, dieMatrix(d, t));
      }

      // Tokens on their way: they flip up off the space and into the tray.
      for (const f of flights) {
        const a = pt(SPACES[f.space].u, SPACES[f.space].v);
        const b = slot(f.slot);
        const t = clamp(f.t / FLY_T);
        const e = easeInOut(t);
        const x = a.x + (b.x - a.x) * e;
        const y = a.y + (b.y - a.y) * e - Math.sin(Math.PI * t) * S * 0.55;
        const R = tokenR * (1 + Math.sin(Math.PI * t) * 0.5);
        drawToken(x, y, R, Math.cos(t * Math.PI * 4), 1, 0.82 + Math.sin(Math.PI * t) * 0.18);
      }

      // The hint.
      if (phase === 'idle' && !flights.length) {
        const p = front(0.51, phone ? 0.6 : 0.58);
        const label = phone ? 'TAP TO ROLL' : 'CLICK TO ROLL';
        const fs = Math.max(10, Math.min(13, S * 0.05));
        c.save();
        c.font = `800 ${fs}px "Helvetica Neue", Arial, sans-serif`;
        c.letterSpacing = `${fs * 0.14}px`;
        const tw = c.measureText(label).width + fs * 1.6;
        const th = fs * 2;
        const on = hover ? 1 : 0.75 + 0.25 * Math.sin(time * 3);
        c.fillStyle = `rgba(20,12,8,${0.78 * on})`;
        roundRect(c, p.x - tw / 2, p.y - th / 2, tw, th, th / 2);
        c.fill();
        c.strokeStyle = css(amber, 0.85 * on);
        c.lineWidth = 1.2;
        c.stroke();
        c.fillStyle = css(hover ? amberLight : amber, on);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(label, p.x + fs * 0.07, p.y + 0.5);
        c.restore();
      }

      // The win.
      if (phase === 'prize' && phaseT > 0.3) {
        const t = clamp((phaseT - 0.3) / 0.35);
        const fade = clamp((PRIZE_T - phaseT) / 0.4);
        const p = pt(0.5, 0.47);
        const label = 'ALL NINE FOUND';
        const fs = Math.max(12, S * 0.07);
        c.save();
        c.globalAlpha = fade;
        c.translate(p.x, p.y);
        const sc = 0.6 + 0.4 * easeOut(t) + Math.sin(t * Math.PI) * 0.12;
        c.scale(sc, sc);
        c.rotate(rot - 0.04);
        c.font = `italic 800 ${fs}px Georgia, "Times New Roman", serif`;
        c.letterSpacing = `${fs * 0.05}px`;
        const tw = c.measureText(label).width + fs * 1.4;
        const th = fs * 1.9;
        c.shadowColor = 'rgba(0,0,0,0.5)';
        c.shadowBlur = fs * 0.6;
        c.shadowOffsetY = fs * 0.2;
        c.fillStyle = css(amber);
        roundRect(c, -tw / 2, -th / 2, tw, th, th * 0.22);
        c.fill();
        c.shadowColor = 'transparent';
        c.strokeStyle = css(WHITE, 0.6);
        c.lineWidth = 1.5;
        roundRect(c, -tw / 2 + 4, -th / 2 + 4, tw - 8, th - 8, th * 0.18);
        c.stroke();
        c.fillStyle = css(rgb('#2a160a'));
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(label, fs * 0.03, fs * 0.05);
        c.restore();
      }
    },
    pointer(x, y) {
      hover = x >= hit.x0 && x <= hit.x1 && y >= hit.y0 && y <= hit.y1;
      if (hover) lastInput = time;
    },
    pointerOut() {
      hover = false;
    },
    tap(x, y) {
      if (x < hit.x0 || x > hit.x1 || y < hit.y0 || y > hit.y1) return;
      lastInput = time;
      touched = true;
      if (phase === 'idle' && !flights.length) roll();
    },
  };

  return play(canvas, scene, options);
};
