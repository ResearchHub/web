import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Hero option W, "Held to the sky": the two plates, 1950 and 1952, side by
 * side in a small backlit viewer standing on an observatory catwalk's rail,
 * under the night they were taken of. The sky fills the hero: a deep 1950s
 * night with nothing in orbit, the Milky Way arching over, a ridge with an
 * observatory dome on it, its slit open and its telescope showing.
 *
 * The plates are negatives, dark specks of stars on pale grey-green glass,
 * with their paper labels. On the 1950 plate nine points are ringed in amber
 * grease pencil, one after another; on the 1952 plate the same places are
 * ringed in faint dashes, and nothing is there. The difference reads at a
 * glance, and nothing asks to be played.
 *
 * The pointer leans the scene a little (the viewer moves more than the ridge,
 * the ridge more than the sky), and the ring nearest it brightens.
 */

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const WHITE: RGB = [255, 255, 255];

const lerp = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;

/** Roughly normal, mean 0 and spread about 0.5, from three draws. */
const gauss = (random: () => number) => random() + random() + random() - 1.5;

/** When the first ring starts, how far apart they start, and how long each takes. */
const RING_START = 0.9;
const RING_EVERY = 0.5;
const RING_DRAW = 0.55;
/** How far past each layer is drawn, so leaning and the sky's turn never show an edge. */
const SKY_PAD = 48;
const FRONT_PAD = 24;
/** The sky's slow sway: its largest angle, and how long one sway takes. */
const SWAY = 0.011;
const SWAY_PERIOD = 260;
/** One shooting star every so often, briefly. */
const METEOR_EVERY = 19;
const METEOR_AT = 12;
const METEOR_FOR = 0.8;

const SKY_TOP: RGB = [3, 5, 18];
const SKY_MID: RGB = [9, 13, 40];
const SKY_LOW: RGB = [24, 30, 70];
const AIRGLOW: RGB = [46, 68, 96];
const MILK: RGB = [200, 212, 248];
const MILK_WARM: RGB = [238, 218, 192];
const FAR_RIDGE: RGB = [20, 24, 54];
const NEAR_RIDGE: RGB = [8, 10, 24];
const WOOD: RGB = [70, 42, 25];
const WOOD_LIGHT: RGB = [128, 84, 50];
const WOOD_DARK: RGB = [30, 17, 10];
const STEEL: RGB = [30, 34, 52];
const STEEL_LIGHT: RGB = [118, 128, 160];
const LAMP: RGB = [255, 240, 214];
const GLASS: RGB = [222, 230, 218];
const EMULSION: RGB = [196, 204, 190];
const INK: RGB = [20, 24, 28];
const PAPER: RGB = [236, 226, 200];

const HAND = "'Bradley Hand', 'Segoe Print', 'Noteworthy', 'Snell Roundhand', cursive";

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
  tint: RGB;
  rate: number;
  phase: number;
}

interface Ring {
  /** Where on the plate, in its own pixels. */
  x: number;
  y: number;
  /** The grease-pencil line, around (0, 0). */
  path: [number, number][];
  radius: number;
}

export const createCatwalk: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const accent = rgb(options.accent);
  // Grease pencil on pale glass wants a deeper amber to read; it glows back
  // toward the page's accent when the pointer is near.
  const pencil = lerp(accent, [196, 78, 18], 0.35);
  const cream = lerp(options.text ? rgb(options.text) : WHITE, LAMP, 0.4);
  const mono =
    getComputedStyle(canvas).getPropertyValue('--font-lostlight-label').trim() ||
    'ui-monospace, Menlo, monospace';

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = 0;
  let pointer: { x: number; y: number } | null = null;
  const lean = { x: 0, y: 0 };
  const leanTo = { x: 0, y: 0 };

  // The layout, set on resize.
  let horizon = 0;
  let hill = 0;
  let dome = { x: 0, base: 0, r: 0 };
  let railY = 0;
  let pw = 1;
  let ph = 1;
  /** The scale of the plates' detail: 1 at a plate 240 pixels wide. */
  let s = 1;
  let viewer = { x: 0, y: 0, w: 1, h: 1, b: 1, foot: 1, gap: 1 };
  let plates: { x: number; y: number }[] = [];
  /** The 1952 plate's sky sits a touch off the 1950 one's, as two plates do. */
  let shift = { x: 0, y: 0 };
  let band = { a: [0, 0], b: [0, 0], c: [0, 0], w: 1 };
  let pole = { x: 0, y: 0 };
  let bright: Star[] = [];
  let rings: Ring[] = [];
  const glow = new Array(9).fill(0);

  const sky = document.createElement('canvas');
  const front = document.createElement('canvas');
  const plateCanvas = [document.createElement('canvas'), document.createElement('canvas')];

  const sizeLayer = (layer: HTMLCanvasElement, w: number, h: number, pad: number) => {
    layer.width = Math.max(1, Math.round((w + pad * 2) * dpr));
    layer.height = Math.max(1, Math.round((h + pad * 2) * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
    return c;
  };

  /** The far ridge's top at `x`. */
  const farRidgeAt = (x: number) =>
    horizon -
    hill *
      (0.42 +
        0.22 * Math.sin(x * 0.0051 + 1.3) +
        0.12 * Math.sin(x * 0.013 + 0.4) +
        0.05 * Math.sin(x * 0.043));

  /** The near ridge's top at `x`: lower, with a rise where the dome stands. */
  const nearRidgeAt = (x: number) => {
    const d = (x - dome.x) / (phone ? width * 0.3 : width * 0.16);
    const flat = Math.max(0, Math.abs(d) - (phone ? 0.12 : 0.35));
    const rise =
      Math.exp(-flat * flat * (phone ? 1.4 : 2.2)) * (horizon + hill * 0.25 - dome.base - 1);
    const rough = hill * (0.1 * Math.sin(x * 0.009 + 2.2) + 0.05 * Math.sin(x * 0.031 + 0.8));
    return Math.min(horizon + hill * 0.2 - rough, horizon + hill * 0.25 - rise);
  };

  /** A point on the Milky Way's line, and the way across it. */
  const bandAt = (u: number) => {
    const v = 1 - u;
    const x = v * v * band.a[0] + 2 * v * u * band.b[0] + u * u * band.c[0];
    const y = v * v * band.a[1] + 2 * v * u * band.b[1] + u * u * band.c[1];
    const tx = 2 * v * (band.b[0] - band.a[0]) + 2 * u * (band.c[0] - band.b[0]);
    const ty = 2 * v * (band.b[1] - band.a[1]) + 2 * u * (band.c[1] - band.b[1]);
    const len = Math.hypot(tx, ty) || 1;
    return { x, y, nx: -ty / len, ny: tx / len };
  };

  /** How strongly the sky shows at `x`: quiet behind the text, full over the plates. */
  const presence = (x: number) => {
    if (phone) return 1;
    const t = clamp01((x - width * 0.22) / (width * 0.42));
    return 0.28 + 0.72 * t * t * (3 - 2 * t);
  };

  const drawSky = () => {
    const c = sizeLayer(sky, width, height, SKY_PAD);
    if (!c) return;
    const top = -SKY_PAD;
    const grad = c.createLinearGradient(0, top, 0, horizon + hill);
    grad.addColorStop(0, css(SKY_TOP));
    grad.addColorStop(0.55, css(SKY_MID));
    grad.addColorStop(1, css(SKY_LOW));
    c.fillStyle = grad;
    c.fillRect(-SKY_PAD, top, width + SKY_PAD * 2, height + SKY_PAD * 2);

    // A low band of airglow over the ridges.
    const air = c.createLinearGradient(0, horizon - height * 0.22, 0, horizon + hill * 0.3);
    air.addColorStop(0, css(AIRGLOW, 0));
    air.addColorStop(1, css(AIRGLOW, 0.42));
    c.fillStyle = air;
    c.fillRect(-SKY_PAD, horizon - height * 0.22, width + SKY_PAD * 2, height * 0.22 + hill);

    // The Milky Way: a soft glow, crowds of faint stars along it, a dust lane.
    const random = mulberry(1950);
    for (let i = 0; i < 110; i++) {
      const u = random();
      const p = bandAt(u);
      const off = gauss(random) * band.w * 0.45;
      const x = p.x + p.nx * off;
      const y = p.y + p.ny * off;
      const reach = band.w * (0.45 + random() * 0.7);
      const colour = lerp(MILK, MILK_WARM, u * 0.8);
      const a = (0.07 + random() * 0.07) * presence(x);
      const blob = c.createRadialGradient(x, y, 0, x, y, reach);
      blob.addColorStop(0, css(colour, a));
      blob.addColorStop(1, css(colour, 0));
      c.fillStyle = blob;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    // Dark rifts of dust down the band.
    for (let i = 0; i < 18; i++) {
      const p = bandAt(0.15 + random() * 0.75);
      const off = band.w * (0.08 + random() * 0.18);
      const x = p.x + p.nx * off;
      const y = p.y + p.ny * off;
      const reach = band.w * (0.18 + random() * 0.25);
      const blob = c.createRadialGradient(x, y, 0, x, y, reach);
      blob.addColorStop(0, css(SKY_TOP, 0.2));
      blob.addColorStop(1, css(SKY_TOP, 0));
      c.fillStyle = blob;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    const crowd = Math.round(Math.min(22000, (width * height) / (phone ? 35 : 55)));
    for (let i = 0; i < crowd; i++) {
      const u = random();
      const p = bandAt(u);
      const off = gauss(random) * band.w;
      const inLane = off > band.w * 0.06 && off < band.w * 0.3;
      if (inLane && random() < 0.72) continue;
      const x = p.x + p.nx * off;
      const y = p.y + p.ny * off;
      const a = (0.14 + Math.pow(random(), 3) * 0.7) * presence(x);
      const size = 0.45 + random() * 0.65;
      c.fillStyle = css(lerp(MILK, MILK_WARM, u * 0.7), Math.min(1, a));
      c.fillRect(x - size / 2, y - size / 2, size, size);
    }
    // The rest of the sky's faint stars.
    const field = Math.round((width * height) / (phone ? 260 : 420));
    for (let i = 0; i < field; i++) {
      const x = -SKY_PAD + random() * (width + SKY_PAD * 2);
      const y = -SKY_PAD + random() * (horizon + SKY_PAD);
      const a = (0.18 + Math.pow(random(), 2.5) * 0.75) * presence(x);
      const size = 0.55 + random() * 0.85;
      c.fillStyle = css(lerp(MILK, WHITE, random() * 0.5), a);
      c.fillRect(x - size / 2, y - size / 2, size, size);
    }
  };

  /** The dome on the ridge: drum, shell, the slit open and the telescope in it. */
  const drawDome = (c: CanvasRenderingContext2D) => {
    const { x, base, r } = dome;
    if (r < 1) return;
    const drumH = r * 0.62;
    const drumW = r * 1.86;
    const top = base - drumH;
    // Drum.
    const drum = c.createLinearGradient(x - drumW / 2, 0, x + drumW / 2, 0);
    drum.addColorStop(0, css([58, 64, 96]));
    drum.addColorStop(0.45, css([40, 44, 70]));
    drum.addColorStop(1, css([18, 20, 36]));
    c.fillStyle = drum;
    c.fillRect(x - drumW / 2, top, drumW, drumH + 2);
    // Its door, lit from within.
    c.fillStyle = css(LAMP, 0.75);
    c.fillRect(x - r * 0.42, base - drumH * 0.72, r * 0.16, drumH * 0.72);
    const spill = c.createRadialGradient(x - r * 0.34, base, 0, x - r * 0.34, base, r * 0.9);
    spill.addColorStop(0, css(LAMP, 0.18));
    spill.addColorStop(1, css(LAMP, 0));
    c.fillStyle = spill;
    c.fillRect(x - r * 1.4, base - r, r * 2.2, r * 1.4);

    // Shell, lit softly from the Milky Way above and to the left.
    c.save();
    c.beginPath();
    c.arc(x, top, r, Math.PI, 0);
    c.closePath();
    const shell = c.createRadialGradient(x - r * 0.45, top - r * 0.6, r * 0.05, x, top, r * 1.25);
    shell.addColorStop(0, css([176, 184, 214]));
    shell.addColorStop(0.5, css([96, 104, 140]));
    shell.addColorStop(1, css([30, 34, 58]));
    c.fillStyle = shell;
    c.fill();
    c.clip();
    // Panel seams.
    c.strokeStyle = css([12, 14, 30], 0.35);
    c.lineWidth = Math.max(0.6, r * 0.018);
    for (let i = 1; i < 4; i++) {
      c.beginPath();
      c.ellipse(x, top, r * (i / 4), r, 0, Math.PI, 0);
      c.stroke();
    }
    // The slit, open, leaning a little to the right.
    const tilt = 0.28;
    c.translate(x, top);
    c.rotate(tilt);
    const slitW = r * 0.36;
    c.fillStyle = css([4, 5, 14]);
    c.fillRect(-slitW / 2, -r * 1.6, slitW, r * 1.8);
    // Inside, the telescope: a tube on its mount, lit faintly by the door.
    c.save();
    c.beginPath();
    c.rect(-slitW / 2, -r * 1.6, slitW, r * 1.8);
    c.clip();
    c.rotate(-0.12);
    const tubeW = slitW * 0.58;
    const tube = c.createLinearGradient(-tubeW / 2, 0, tubeW / 2, 0);
    tube.addColorStop(0, css([120, 128, 160]));
    tube.addColorStop(0.5, css([70, 76, 108]));
    tube.addColorStop(1, css([26, 28, 46]));
    c.fillStyle = tube;
    c.fillRect(-tubeW / 2, -r * 0.92, tubeW, r * 0.98);
    c.fillStyle = css([150, 158, 190]);
    c.fillRect(-tubeW * 0.62, -r * 0.94, tubeW * 1.24, r * 0.08);
    c.fillRect(-tubeW * 0.58, -r * 0.42, tubeW * 1.16, r * 0.05);
    c.restore();
    // The shutter's edges catch a little light.
    c.strokeStyle = css([190, 198, 226], 0.45);
    c.lineWidth = Math.max(0.6, r * 0.025);
    c.beginPath();
    c.moveTo(-slitW / 2, 0);
    c.lineTo(-slitW / 2, -r * 1.6);
    c.stroke();
    c.restore();
    // A rim of sky light along the shell's top.
    c.strokeStyle = css([200, 208, 236], 0.35);
    c.lineWidth = Math.max(0.6, r * 0.02);
    c.beginPath();
    c.arc(x, top, r, Math.PI * 1.08, Math.PI * 1.55);
    c.stroke();
  };

  const drawRidges = (c: CanvasRenderingContext2D) => {
    const left = -FRONT_PAD;
    const right = width + FRONT_PAD;
    // The far ridge, hazed by distance.
    c.beginPath();
    c.moveTo(left, height + FRONT_PAD);
    for (let x = left; x <= right; x += 4) c.lineTo(x, farRidgeAt(x));
    c.lineTo(right, height + FRONT_PAD);
    c.closePath();
    const far = c.createLinearGradient(0, horizon - hill, 0, horizon + hill);
    far.addColorStop(0, css(lerp(FAR_RIDGE, SKY_LOW, 0.45)));
    far.addColorStop(1, css(FAR_RIDGE));
    c.fillStyle = far;
    c.fill();

    // The dome stands on the near ridge.
    drawDome(c);

    c.beginPath();
    c.moveTo(left, height + FRONT_PAD);
    for (let x = left; x <= right; x += 3) c.lineTo(x, nearRidgeAt(x));
    c.lineTo(right, height + FRONT_PAD);
    c.closePath();
    c.fillStyle = css(NEAR_RIDGE);
    c.fill();
    c.strokeStyle = css(lerp(SKY_LOW, MILK, 0.25), 0.4);
    c.lineWidth = 1;
    c.beginPath();
    for (let x = left; x <= right; x += 3) {
      if (x === left) c.moveTo(x, nearRidgeAt(x));
      else c.lineTo(x, nearRidgeAt(x));
    }
    c.stroke();
  };

  /** One plate, as it looks lit from behind: glass, emulsion, its sky, its label. */
  const drawPlate = (index: 0 | 1) => {
    const layer = plateCanvas[index];
    layer.width = Math.max(1, Math.round(pw * dpr));
    layer.height = Math.max(1, Math.round(ph * dpr));
    const c = layer.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear glass, bright with the lamp behind it.
    const glassFill = c.createRadialGradient(pw * 0.5, ph * 0.45, 0, pw * 0.5, ph * 0.5, pw * 0.85);
    glassFill.addColorStop(0, css(lerp(GLASS, LAMP, 0.55)));
    glassFill.addColorStop(1, css(lerp(GLASS, INK, 0.1)));
    c.fillStyle = glassFill;
    c.fillRect(0, 0, pw, ph);

    // The emulsion, poured: its edge wanders.
    const random = mulberry(index === 0 ? 31 : 47);
    const m = pw * 0.05;
    const amp = pw * 0.006;
    const p = [random() * 6, random() * 6, random() * 6, random() * 6];
    const wob = (t: number, k: number) =>
      amp * (0.6 * Math.sin(t * 9 + p[k]) + 0.4 * Math.sin(t * 23 + p[(k + 1) % 4]));
    c.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      c.lineTo(m + (pw - 2 * m) * t, m + wob(t, 0));
    }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      c.lineTo(pw - m + wob(t, 1), m + (ph - 2 * m) * t);
    }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      c.lineTo(pw - m - (pw - 2 * m) * t, ph - m + wob(t, 2));
    }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      c.lineTo(m + wob(t, 3), ph - m - (ph - 2 * m) * t);
    }
    c.closePath();
    const em = c.createRadialGradient(pw * 0.48, ph * 0.46, 0, pw * 0.5, ph * 0.5, pw * 0.75);
    em.addColorStop(0, css(lerp(EMULSION, LAMP, 0.32)));
    em.addColorStop(1, css(lerp(EMULSION, INK, 0.1)));
    c.fillStyle = em;
    c.fill();
    c.save();
    c.clip();
    // Grain.
    const grain = mulberry(index === 0 ? 5 : 9);
    for (let i = 0; i < pw * ph * 0.05; i++) {
      c.fillStyle = grain() < 0.6 ? css(INK, 0.05) : css(WHITE, 0.06);
      c.fillRect(grain() * pw, grain() * ph, 0.8, 0.8);
    }

    // The same sky on both, from one seed; the later plate sits a touch off,
    // and its stars differ a little in depth, as two exposures do.
    const sky = mulberry(1086);
    const vary = mulberry(index === 0 ? 3 : 4);
    const off = index === 0 ? { x: 0, y: 0 } : shift;
    const count = Math.round(170 * Math.min(1.2, (pw * ph) / (240 * 283)) + 40);
    for (let i = 0; i < count; i++) {
      const x = m * 1.4 + sky() * (pw - m * 2.8);
      const y = m * 1.4 + sky() * (ph - m * 2.8);
      const size = (0.35 + Math.pow(sky(), 4.5) * 2.8) * s;
      const depth = 0.85 + vary() * 0.25;
      if (rings.some((ring) => Math.hypot(ring.x - x, ring.y - y) < ring.radius * 1.3)) continue;
      drawSpeck(c, x + off.x, y + off.y, size, depth);
    }
    // The nine: on the 1950 plate only.
    if (index === 0) {
      const nine = mulberry(9);
      for (const ring of rings) drawSpeck(c, ring.x, ring.y, (0.95 + nine() * 0.45) * s, 1);
    }
    c.restore();

    // The glass's edges: a green band of thickness along the bottom and right.
    const edge = Math.max(1.2, pw * 0.012);
    c.fillStyle = css([150, 192, 162], 0.55);
    c.fillRect(pw - edge, 0, edge, ph);
    c.fillRect(0, ph - edge, pw, edge);
    c.fillStyle = css(WHITE, 0.55);
    c.fillRect(0, 0, pw, Math.max(0.8, edge * 0.45));
    c.fillRect(0, 0, Math.max(0.8, edge * 0.45), ph);

    // The paper label on its corner, typed and written on.
    c.save();
    const typed = index === 0 ? 'No. 1086  103a-E' : 'No. 2214  103a-E';
    const typeSize = Math.max(6, pw * 0.036);
    c.font = `${typeSize}px ${mono}`;
    const lh = ph * 0.13;
    const lw = Math.max(pw * 0.44, c.measureText(typed).width + typeSize * 1.6);
    c.translate(m * 0.7, m * 0.7);
    c.rotate(index === 0 ? -0.018 : 0.012);
    c.fillStyle = css(lerp(PAPER, LAMP, 0.15));
    c.fillRect(0, 0, lw, lh);
    c.fillStyle = css(INK, 0.08);
    c.fillRect(0, lh - Math.max(1, lh * 0.06), lw, Math.max(1, lh * 0.06));
    c.fillStyle = css(INK, 0.78);
    c.textBaseline = 'alphabetic';
    c.font = `${typeSize}px ${mono}`;
    c.fillText(typed, typeSize * 0.8, lh * 0.38);
    c.fillStyle = css([24, 30, 70], 0.88);
    c.font = `${Math.max(8, pw * 0.062)}px ${HAND}`;
    c.fillText(index === 0 ? 'Apr. 1950' : 'Mar. 1952', lw * 0.08, lh * 0.84);
    c.restore();
  };

  /** A star on a negative: a dark core and a soft halo of developed grain. */
  const drawSpeck = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    depth: number
  ) => {
    const halo = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
    halo.addColorStop(0, css(INK, 0.32 * depth));
    halo.addColorStop(1, css(INK, 0));
    c.fillStyle = halo;
    c.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
    c.fillStyle = css(INK, 0.88 * depth);
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };

  /** The catwalk's rail, and the twin viewer standing on it with the plates in. */
  const drawFront = () => {
    const c = sizeLayer(front, width, height, FRONT_PAD);
    if (!c) return;
    const { x, y, w, h, b, foot, gap } = viewer;
    const cx = x + w / 2;

    // The viewer's light on the night around it.
    const halo = c.createRadialGradient(cx, y + h * 0.45, 0, cx, y + h * 0.45, w * 0.9);
    halo.addColorStop(0, css(LAMP, 0.13));
    halo.addColorStop(0.5, css(LAMP, 0.04));
    halo.addColorStop(1, css(LAMP, 0));
    c.fillStyle = halo;
    c.fillRect(cx - w, y - w * 0.6, w * 2, h + w * 1.2);

    // Rail: posts, then the mid and top rails.
    const left = -FRONT_PAD;
    const right = width + FRONT_PAD;
    const railH = Math.max(6, height * (phone ? 0.011 : 0.012));
    const postW = Math.max(4, width * (phone ? 0.014 : 0.006));
    const midY = railY + (phone ? screen * 0.06 : height * 0.1);
    const postLen = phone ? screen * 0.1 : height * 0.2;
    const span = phone ? width * 0.42 : width * 0.18;
    for (let px = (cx % span) - span; px < right; px += span) {
      const post = c.createLinearGradient(px - postW / 2, 0, px + postW / 2, 0);
      post.addColorStop(0, css(lerp(STEEL, STEEL_LIGHT, 0.3)));
      post.addColorStop(1, css(lerp(STEEL, WOOD_DARK, 0.3)));
      c.fillStyle = post;
      c.fillRect(px - postW / 2, railY, postW, postLen);
      const fade = c.createLinearGradient(0, railY, 0, railY + postLen);
      fade.addColorStop(0, css(NEAR_RIDGE, 0));
      fade.addColorStop(1, css(NEAR_RIDGE, 1));
      c.fillStyle = fade;
      c.fillRect(px - postW, railY, postW * 2, postLen);
    }
    const rail = (ry: number, rh: number) => {
      const g = c.createLinearGradient(0, ry, 0, ry + rh);
      g.addColorStop(0, css(lerp(STEEL, STEEL_LIGHT, 0.65)));
      g.addColorStop(0.35, css(lerp(STEEL, STEEL_LIGHT, 0.25)));
      g.addColorStop(1, css(lerp(STEEL, [0, 0, 0], 0.3)));
      c.fillStyle = g;
      c.fillRect(left, ry, right - left, rh);
    };
    c.globalAlpha = 0.55;
    rail(midY, railH * 0.6);
    c.globalAlpha = 1;
    rail(railY, railH);
    // The viewer's light along the top rail.
    const shine = c.createRadialGradient(cx, railY, 0, cx, railY, w * 0.75);
    shine.addColorStop(0, css(LAMP, 0.42));
    shine.addColorStop(1, css(LAMP, 0));
    c.fillStyle = shine;
    c.fillRect(cx - w, railY - railH, w * 2, railH * 2.2);

    // The viewer's foot, clamped on the rail.
    const footW = w * 0.34;
    const footG = c.createLinearGradient(0, railY - foot, 0, railY);
    footG.addColorStop(0, css(WOOD_LIGHT));
    footG.addColorStop(1, css(WOOD_DARK));
    c.fillStyle = footG;
    c.fillRect(cx - footW / 2, railY - foot, footW, foot);
    c.fillStyle = css(STEEL_LIGHT, 0.7);
    c.fillRect(cx - footW * 0.3, railY, footW * 0.08, railH * 1.4);
    c.fillRect(cx + footW * 0.22, railY, footW * 0.08, railH * 1.4);

    // The frame: walnut, two windows.
    const bottom = b * 2.5;
    const frame = c.createLinearGradient(x, y, x, y + h);
    frame.addColorStop(0, css(WOOD_LIGHT));
    frame.addColorStop(0.08, css(WOOD));
    frame.addColorStop(1, css(WOOD_DARK));
    c.fillStyle = frame;
    roundRect(c, x, y, w, h, b * 0.5);
    c.fill();
    // Grain along the rails and stiles.
    const grain = mulberry(77);
    c.strokeStyle = css(WOOD_DARK, 0.35);
    c.lineWidth = 0.7;
    for (let i = 0; i < 26; i++) {
      const gy = y + grain() * h;
      c.beginPath();
      c.moveTo(x + 2, gy);
      c.bezierCurveTo(
        x + w * 0.3,
        gy + grain() * 2 - 1,
        x + w * 0.7,
        gy + grain() * 2 - 1,
        x + w - 2,
        gy
      );
      c.stroke();
    }
    c.strokeStyle = css(WOOD_LIGHT, 0.5);
    c.lineWidth = 1;
    roundRect(c, x + 0.5, y + 0.5, w - 1, h - 1, b * 0.5);
    c.stroke();

    // Windows, with the plates in them and light leaking round their edges.
    plates.forEach((plate, i) => {
      const inset = Math.max(1.5, b * 0.18);
      c.fillStyle = css(LAMP, 0.9);
      c.fillRect(plate.x - inset, plate.y - inset, pw + inset * 2, ph + inset * 2);
      c.drawImage(plateCanvas[i], plate.x, plate.y, pw, ph);
      c.strokeStyle = css(WOOD_DARK, 0.85);
      c.lineWidth = Math.max(1, b * 0.22);
      c.strokeRect(
        plate.x - inset - c.lineWidth / 2,
        plate.y - inset - c.lineWidth / 2,
        pw + inset * 2 + c.lineWidth,
        ph + inset * 2 + c.lineWidth
      );
    });

    // The years, chalked on the frame's bottom rail.
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${Math.max(11, bottom * 0.52)}px ${HAND}`;
    const ly = y + h - bottom / 2 - b * 0.05;
    c.fillStyle = css(lerp(cream, accent, 0.55), 0.95);
    c.fillText('1950', plates[0].x + pw / 2, ly);
    c.fillStyle = css(cream, 0.8);
    c.fillText('1952', plates[1].x + pw / 2, ly);
    c.textAlign = 'start';
    void gap;
  };

  const roundRect = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };

  /** The nine, scattered loosely over the plate, each with its hand-drawn ring. */
  const placeRings = () => {
    const random = mulberry(19509);
    const radius = pw * 0.052;
    const out: Ring[] = [];
    const x0 = pw * 0.22;
    const y0 = ph * 0.3;
    const cw = pw * 0.24;
    const chh = ph * 0.17;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const x = x0 + col * cw + row * pw * 0.035 + (random() - 0.5) * cw * 0.5;
        const y = y0 + row * chh + col * ph * 0.03 + (random() - 0.5) * chh * 0.45;
        out.push({ x, y, radius, path: ringPath(radius, random) });
      }
    }
    // Drawn in the order a hand would go: along, then down.
    rings = out.sort((a, b) => a.y + a.x * 0.4 - (b.y + b.x * 0.4));
  };

  /** A grease-pencil ring: not quite round, and overshooting where it started. */
  const ringPath = (radius: number, random: () => number): [number, number][] => {
    const start = random() * Math.PI * 2;
    const turn = random() * Math.PI;
    const wobble = random() * 6;
    const sweep = Math.PI * 2 + 0.5;
    const points: [number, number][] = [];
    const n = 60;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = start + sweep * t;
      const r = radius * (1 + 0.06 * Math.sin(2 * a + wobble) + 0.09 * (t - 0.5));
      const px = Math.cos(a) * r * 1.08;
      const py = Math.sin(a) * r * 0.93;
      points.push([
        px * Math.cos(turn) - py * Math.sin(turn),
        px * Math.sin(turn) + py * Math.cos(turn),
      ]);
    }
    return points;
  };

  const ringProgress = (i: number) =>
    ramp(time, RING_START + i * RING_EVERY, RING_START + i * RING_EVERY + RING_DRAW);

  const drawRing = (
    c: CanvasRenderingContext2D,
    ring: Ring,
    ox: number,
    oy: number,
    p: number,
    lit: number
  ) => {
    const n = ring.path.length - 1;
    const upto = p * n;
    const whole = Math.floor(upto);
    c.save();
    c.translate(ox + ring.x, oy + ring.y);
    const trace = () => {
      c.beginPath();
      c.moveTo(ring.path[0][0], ring.path[0][1]);
      for (let i = 1; i <= whole; i++) c.lineTo(ring.path[i][0], ring.path[i][1]);
      if (whole < n) {
        const f = upto - whole;
        const [ax, ay] = ring.path[whole];
        const [bx, by] = ring.path[whole + 1];
        c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f);
      }
    };
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (lit > 0.01) {
      c.shadowColor = css(accent, 0.85 * lit);
      c.shadowBlur = 10 * lit * dpr;
    }
    trace();
    c.strokeStyle = css(lerp(pencil, accent, lit), 0.92);
    c.lineWidth = 2.1 * s * (1 + 0.5 * lit);
    c.stroke();
    c.shadowBlur = 0;
    // The wax's sheen, a thinner lighter line just off the first.
    c.translate(0.35 * s, -0.3 * s);
    trace();
    c.strokeStyle = css(lerp(pencil, WHITE, 0.35), 0.4);
    c.lineWidth = 0.9 * s;
    c.stroke();
    c.restore();
  };

  const drawEmptyRing = (
    c: CanvasRenderingContext2D,
    ring: Ring,
    ox: number,
    oy: number,
    a: number,
    lit: number
  ) => {
    c.save();
    c.setLineDash([2.6 * s, 2.6 * s]);
    c.lineCap = 'round';
    c.strokeStyle = css(lerp(pencil, accent, lit), (0.5 + 0.35 * lit) * a);
    c.lineWidth = 1.4 * s * (1 + 0.4 * lit);
    c.beginPath();
    c.arc(ox + ring.x, oy + ring.y, ring.radius * 1.02, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  };

  const drawMeteor = (c: CanvasRenderingContext2D) => {
    const cycle = Math.floor(time / METEOR_EVERY);
    const local = time - cycle * METEOR_EVERY - METEOR_AT;
    if (local < 0 || local > METEOR_FOR) return;
    const random = mulberry(400 + cycle);
    const p = local / METEOR_FOR;
    const sx = width * (phone ? 0.2 + random() * 0.6 : 0.55 + random() * 0.38);
    const sy = (phone ? screen * 0.04 : height * 0.06) + random() * height * 0.12;
    const heading = Math.PI * (0.78 + random() * 0.1);
    const length = width * (phone ? 0.22 : 0.11);
    const hx = sx + Math.cos(heading) * length * p;
    const hy = sy + Math.sin(heading) * length * p;
    const tail = length * 0.45;
    const tx = hx - Math.cos(heading) * tail;
    const ty = hy - Math.sin(heading) * tail;
    const a = Math.sin(Math.PI * p);
    const g = c.createLinearGradient(tx, ty, hx, hy);
    g.addColorStop(0, css(WHITE, 0));
    g.addColorStop(1, css(WHITE, 0.85 * a));
    c.strokeStyle = g;
    c.lineWidth = 1.3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(tx, ty);
    c.lineTo(hx, hy);
    c.stroke();
  };

  const layout = () => {
    if (phone) {
      const top = Math.max(74, screen * 0.1);
      pw = Math.min(width * 0.31, screen * 0.19);
      ph = pw * 1.18;
      const b = pw * 0.065;
      const bottom = b * 2.5;
      const gap = pw * 0.09;
      const w = pw * 2 + gap + b * 2;
      const h = ph + b + bottom;
      const x = width * 0.965 - w;
      viewer = { x, y: top, w, h, b, foot: screen * 0.022, gap };
      railY = top + h + viewer.foot;
      horizon = screen * 0.3;
      hill = screen * 0.05;
      dome = { x: width * 0.15, base: screen * 0.205, r: width * 0.075 };
      band = {
        a: [-width * 0.15, screen * 0.36],
        b: [width * 0.45, -screen * 0.12],
        c: [width * 1.2, screen * 0.28],
        w: width * 0.17,
      };
      pole = { x: width * 0.7, y: -screen * 0.8 };
    } else {
      pw = Math.min(width * 0.165, height * 0.31);
      ph = pw * 1.18;
      const b = pw * 0.06;
      const bottom = b * 2.5;
      const gap = pw * 0.08;
      const w = pw * 2 + gap + b * 2;
      const h = ph + b + bottom;
      const x = Math.min(width * 0.96 - w, width * 0.775 - w / 2);
      const y = height * 0.28;
      viewer = { x, y, w, h, b, foot: height * 0.03, gap };
      railY = y + h + viewer.foot;
      horizon = height * 0.66;
      hill = height * 0.06;
      dome = { x: width * 0.53, base: height * 0.575, r: Math.min(width * 0.036, height * 0.058) };
      band = {
        a: [-width * 0.05, height * 1.0],
        b: [width * 0.58, -height * 0.32],
        c: [width * 1.12, height * 0.62],
        w: Math.max(width, height) * 0.1,
      };
      pole = { x: width * 0.85, y: -height * 0.9 };
    }
    s = pw / 240;
    const { b } = viewer;
    plates = [
      { x: viewer.x + b, y: viewer.y + b },
      { x: viewer.x + b + pw + viewer.gap, y: viewer.y + b },
    ];
    shift = { x: 1.3 * s, y: -0.9 * s };

    const random = mulberry(52);
    bright = [];
    const count = phone ? 60 : 110;
    for (let i = 0; i < count; i++) {
      // Two in five crowd along the Milky Way; the rest anywhere above the hills.
      let x = random() * width;
      let y = random() * (horizon - hill * 0.5);
      if (random() < 0.4) {
        const p = bandAt(random());
        const off = gauss(random) * band.w * 0.9;
        x = p.x + p.nx * off;
        y = Math.min(p.y + p.ny * off, horizon - hill);
      }
      const size = 0.9 + Math.pow(random(), 2.4) * 2.2;
      const tint: RGB =
        random() < 0.3 ? [255, 226, 196] : random() < 0.5 ? [206, 222, 255] : [244, 246, 255];
      bright.push({
        x,
        y,
        size,
        alpha: (0.55 + random() * 0.45) * presence(x),
        tint,
        rate: 0.6 + random() * 1.6,
        phase: random() * Math.PI * 2,
      });
    }
    placeRings();
  };

  const scene: Scene = {
    stillAt: RING_START + 8 * RING_EVERY + RING_DRAW + 0.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      phone = w < 768;
      layout();
      drawSky();
      drawPlate(0);
      drawPlate(1);
      drawFront();
    },
    step(dt) {
      time += dt;
      const ease = Math.min(1, dt * 2.5);
      lean.x += (leanTo.x - lean.x) * ease;
      lean.y += (leanTo.y - lean.y) * ease;
      // The ring nearest the pointer, among those already drawn, brightens.
      let nearest = -1;
      if (pointer) {
        const fx = -lean.x * (phone ? 5 : 10);
        const fy = -lean.y * (phone ? 3 : 6);
        let best = viewer.w * (phone ? 0.3 : 0.22);
        rings.forEach((ring, i) => {
          if (ringProgress(i) < 0.9) return;
          for (const [k, plate] of plates.entries()) {
            const ox = plate.x + fx + (k === 1 ? shift.x : 0);
            const oy = plate.y + fy + (k === 1 ? shift.y : 0);
            const d = Math.hypot(pointer!.x - (ox + ring.x), pointer!.y - (oy + ring.y));
            if (d < best) {
              best = d;
              nearest = i;
            }
          }
        });
      }
      const k = Math.min(1, dt * 6);
      for (let i = 0; i < glow.length; i++) glow[i] += ((i === nearest ? 1 : 0) - glow[i]) * k;
    },
    draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const lx = lean.x * (phone ? 0.6 : 1);
      const ly = lean.y * (phone ? 0.6 : 1);

      // The sky, swaying very slowly about a pole above the frame.
      const angle = SWAY * Math.sin((time / SWAY_PERIOD) * Math.PI * 2);
      ctx.save();
      ctx.translate(pole.x, pole.y);
      ctx.rotate(angle);
      ctx.translate(-pole.x - lx * 1.5, -pole.y - ly * 1);
      ctx.drawImage(sky, -SKY_PAD, -SKY_PAD, width + SKY_PAD * 2, height + SKY_PAD * 2);
      for (const star of bright) {
        const twinkle = 0.78 + 0.22 * Math.sin(time * star.rate + star.phase);
        const a = star.alpha * twinkle;
        if (star.size > 1.6) {
          const r = star.size * 4;
          const g = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, r);
          g.addColorStop(0, css(star.tint, 0.28 * a));
          g.addColorStop(1, css(star.tint, 0));
          ctx.fillStyle = g;
          ctx.fillRect(star.x - r, star.y - r, r * 2, r * 2);
        }
        ctx.fillStyle = css(star.tint, a);
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawMeteor(ctx);

      ctx.save();
      ctx.translate(-lx * 4, -ly * 2.5);
      drawRidges(ctx);
      ctx.restore();

      const fx = -lx * 10;
      const fy = -ly * 6;
      ctx.drawImage(
        front,
        -FRONT_PAD + fx,
        -FRONT_PAD + fy,
        width + FRONT_PAD * 2,
        height + FRONT_PAD * 2
      );

      // The rings, drawn on one by one: solid on 1950, empty dashes on 1952.
      rings.forEach((ring, i) => {
        const p = ringProgress(i);
        if (p <= 0) return;
        drawRing(ctx, ring, plates[0].x + fx, plates[0].y + fy, p, glow[i]);
        const empty = ramp(
          time,
          RING_START + i * RING_EVERY + RING_DRAW * 0.5,
          RING_START + i * RING_EVERY + RING_DRAW + 0.35
        );
        if (empty > 0)
          drawEmptyRing(
            ctx,
            ring,
            plates[1].x + fx + shift.x,
            plates[1].y + fy + shift.y,
            empty,
            glow[i]
          );
      });
    },
    pointer(x, y) {
      pointer = { x, y };
      leanTo.x = Math.max(-1, Math.min(1, (x / width - 0.5) * 2));
      leanTo.y = Math.max(-1, Math.min(1, (y / height - 0.5) * 2));
    },
    pointerOut() {
      pointer = null;
      leanTo.x = 0;
      leanTo.y = 0;
    },
  };

  return play(canvas, scene, options);
};
