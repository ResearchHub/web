import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Option J, "Star wheel": a worn cardboard planisphere of the 1950s, lying
 * on a desk under a lamp by a window full of stars. Its printed sky turns
 * under a cream holder whose oval window shows the sky for the night the
 * wheel is set to; the holder's edge carries the hours and the disc's rim
 * the dates, with one date ringed in pencil.
 *
 * The verb is "set the wheel to that night". The disc turns slowly, as a
 * night passes; as the pencilled date comes round to the holder's mark it
 * slows, and nine star-like points come up one after another in a short row
 * in the window, then fade as the wheel turns on. They belong to that night's
 * sky, so they turn with it.
 *
 * The pointer turns the disc: moved around the wheel, the disc follows its
 * angle. Turned to the pencilled date, the nine points come up. A warm tint
 * marks only the lamp, the pencil mark and the nine points.
 */

/** Seconds for one turn of the disc, on average. */
const TURN = 16;
/** How much it slows as the pencilled date nears the mark (1 would stop it). */
const LINGER = 0.85;
/** How near the mark, in radians, the date must be for the points to show. */
const NEAR = 0.14;
/** Where on the disc's rim the pencilled date is, in radians. */
const MARK = 2.2;
/** The disc's angle at which that date sits at the holder's mark (the top). */
const SET = -Math.PI / 2 - MARK;
/** Seconds after the date reaches the mark that each point comes up. */
const FIRST = 0.25;
const STEP = 0.17;

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` toward `b` by `t`. */
function blend(a: RGB, b: RGB, t: number): RGB {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
}

const css = (c: RGB, alpha = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;

/** An angle brought into (-π, π]. */
function wrap(a: number): number {
  return a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
}

interface Dot {
  x: number;
  y: number;
  r: number;
  a: number;
}

export const createPlanisphere: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const black: RGB = [0, 0, 0];
  const white: RGB = [255, 255, 255];
  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);

  const wall = blend(blend(ground, black, 0.18), accent, 0.025);
  const night = blend(ground, black, 0.35);
  const nightLow = blend(ground, ink2, 0.16);
  const table = blend(blend(ground, ink2, 0.1), accent, 0.05);
  const tableDeep = blend(ground, black, 0.3);
  const lamp = blend(accent, text, 0.45);
  const cream = blend(blend(text, accent, 0.26), ground, 0.06);
  const creamLit = blend(blend(cream, accent, 0.1), white, 0.12);
  const creamShade = blend(cream, ground, 0.34);
  /** The disc's rim of dates: the same card, more handled and older. */
  const rim = blend(blend(cream, accent, 0.12), ground, 0.16);
  const edge = blend(cream, black, 0.5);
  const ink = blend(ground, ink2, 0.22);
  const sky = blend(ground, ink2, 0.2);
  const skyDeep = blend(ground, black, 0.12);
  const printed = blend(text, accent, 0.08);
  const brass = blend(accent, text, 0.3);
  const halo = blend(accent, white, 0.35);
  const core = blend(accent, white, 0.82);
  const starlight = blend(text, white, 0.3);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  /** The wheel: its centre on screen, the disc's radius, its tilt and how flat it lies. */
  let cx = 0;
  let cy = 0;
  let R = 0;
  let tilt = 0;
  let squash = 0.6;
  let horizon = 0;
  let pane = { x0: 0, y0: 0, x1: 0, y1: 0 };

  // The room and the wheel's shadow; the printed disc; the holder over it.
  const back = document.createElement('canvas');
  const disc = document.createElement('canvas');
  const front = document.createElement('canvas');
  const mask = document.createElement('canvas');

  let angle = SET - 0.13;
  let seen = 0;
  let fade = 1;
  let held = false;
  let target = angle;
  let lastAngle = 0;

  /** The nine points on the disc, placed so they sit in the window on that night. */
  let points: { x: number; y: number }[] = [];

  /** A point on the wheel's face (in disc radii from its centre) to the screen. */
  const toScreen = (fx: number, fy: number) => {
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return {
      x: cx + fx * c - fy * squash * s,
      y: cy + fx * s + fy * squash * c,
    };
  };

  /** A point on screen to the wheel's face. */
  const toFace = (x: number, y: number) => {
    const dx = x - cx;
    const dy = y - cy;
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return { x: dx * c + dy * s, y: (-dx * s + dy * c) / squash };
  };

  const faceTransform = (c: CanvasRenderingContext2D) => {
    c.translate(cx, cy);
    c.rotate(tilt);
    c.scale(1, squash);
  };

  const sizeLayer = (layer: HTMLCanvasElement, w = width, h = height) => {
    layer.width = Math.max(1, Math.round(w * dpr));
    layer.height = Math.max(1, Math.round(h * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    return c;
  };

  /** The holder's outline: a circle just inside the disc's date ring, and a tab below. */
  const holderPath = (c: CanvasRenderingContext2D) => {
    c.beginPath();
    c.arc(0, 0, R * 0.87, 0, Math.PI * 2);
    c.moveTo(-R * 0.66, R * 0.52);
    c.roundRect(-R * 0.66, R * 0.52, R * 1.32, R * 0.64, R * 0.1);
  };

  /** The oval the sky shows through. */
  const windowPath = (c: CanvasRenderingContext2D) => {
    c.beginPath();
    c.ellipse(0, -R * 0.04, R * 0.6, R * 0.5, 0, 0, Math.PI * 2);
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      horizon = screen * 0.155;
      pane = { x0: width * 0.06, y0: -screen * 0.05, x1: width * 0.94, y1: screen * 0.135 };
      R = Math.max(0, Math.min(width * 0.34, screen * 0.16));
      cx = width * 0.5;
      cy = screen * 0.262;
      tilt = -0.08;
      squash = 0.62;
    } else {
      horizon = height * 0.3;
      pane = { x0: width * 0.585, y0: -height * 0.05, x1: width * 0.965, y1: height * 0.255 };
      R = Math.max(0, Math.min(height * 0.3, width * 0.165));
      cx = width * 0.77;
      cy = height * 0.6;
      tilt = -0.16;
      squash = 0.6;
    }

    // The nine, in a short row in the window, carried back onto the disc.
    const random = mulberry(1950);
    const row = { x: -0.2 * R, y: -0.17 * R, heading: -0.3, spacing: 0.062 * R };
    points = Array.from({ length: 9 }, (_, i) => {
      const along = (i - 4) * row.spacing;
      const wx = row.x + Math.cos(row.heading) * along + (random() - 0.5) * R * 0.008;
      const wy = row.y + Math.sin(row.heading) * along + (random() - 0.5) * R * 0.008;
      const c = Math.cos(-SET);
      const s = Math.sin(-SET);
      return { x: wx * c - wy * s, y: wx * s + wy * c };
    });

    drawBack();
    drawDisc();
    drawFront();
  };

  /** The wall and its window of stars, the desk, the lamp's light, the pencil, the wheel's shadow. */
  const drawBack = () => {
    const c = sizeLayer(back);
    if (!c) return;
    const random = mulberry(57);

    // The wall, warmer toward the lamp.
    c.fillStyle = css(wall);
    c.fillRect(0, 0, width, horizon);
    const warm = c.createRadialGradient(width, horizon, 0, width, horizon, width * 0.5);
    warm.addColorStop(0, css(lamp, 0.12));
    warm.addColorStop(1, css(lamp, 0));
    c.fillStyle = warm;
    c.fillRect(0, 0, width, horizon);

    // The window: a clean night, and the band of the Milky Way across it.
    const { x0, y0, x1, y1 } = pane;
    const pw = x1 - x0;
    const ph = y1 - y0;
    if (pw > 2 && ph > 2) {
      const frame = Math.max(3, pw * 0.022);
      c.fillStyle = css(blend(wall, black, 0.35));
      c.fillRect(x0 - frame, y0 - frame, pw + frame * 2, ph + frame * 2);
      c.save();
      c.beginPath();
      c.rect(x0, y0, pw, ph);
      c.clip();
      const glass = c.createLinearGradient(0, y0, 0, y1);
      glass.addColorStop(0, css(night));
      glass.addColorStop(1, css(nightLow));
      c.fillStyle = glass;
      c.fillRect(x0, y0, pw, ph);
      for (let i = 0; i < 60; i++) {
        const u = i / 59;
        const bx = x0 + pw * (0.05 + u * 0.95);
        const by = y1 - ph * (0.15 + u * 0.75) + (random() - 0.5) * ph * 0.2;
        const br = ph * (0.12 + random() * 0.14);
        const g = c.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, css(starlight, 0.035));
        g.addColorStop(1, css(starlight, 0));
        c.fillStyle = g;
        c.fillRect(bx - br, by - br, br * 2, br * 2);
      }
      const count = Math.round((pw * ph) / 700);
      for (let i = 0; i < count; i++) {
        const bright = Math.pow(random(), 7);
        c.fillStyle = css(starlight, 0.3 + bright * 0.7 + random() * 0.15);
        c.beginPath();
        c.arc(x0 + random() * pw, y0 + random() * ph, 0.4 + bright * 1.5, 0, Math.PI * 2);
        c.fill();
      }
      // The bars, their inner edges catching the lamp.
      const bar = Math.max(2, pw * 0.012);
      c.fillStyle = css(blend(wall, black, 0.3));
      c.fillRect(x0 + pw / 2 - bar / 2, y0, bar, ph);
      c.fillRect(x0, y0 + ph * 0.55 - bar / 2, pw, bar);
      c.fillStyle = css(lamp, 0.12);
      c.fillRect(x0 + pw / 2 + bar / 2 - 1, y0, 1, ph);
      c.restore();
      // The sill, lit.
      const sill = c.createLinearGradient(x0, 0, x1, 0);
      sill.addColorStop(0, css(blend(wall, lamp, 0.12)));
      sill.addColorStop(1, css(blend(wall, lamp, 0.3)));
      c.fillStyle = sill;
      c.fillRect(x0 - frame * 1.6, y1 + frame * 0.2, pw + frame * 3.2, Math.max(2, frame * 0.9));
    }

    // The desk, its far edge, and a little grain.
    const top = c.createLinearGradient(0, horizon, 0, height);
    top.addColorStop(0, css(table));
    top.addColorStop(1, css(tableDeep));
    c.fillStyle = top;
    c.fillRect(0, horizon, width, height - horizon);
    c.fillStyle = css(lamp, 0.1);
    c.fillRect(0, horizon, width, 1);
    c.strokeStyle = css(black, 0.08);
    c.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const y = horizon + (height - horizon) * Math.pow((i + random()) / 16, 1.4);
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= width; x += 40) {
        c.lineTo(x, y + Math.sin(x * 0.004 + i * 1.7) * 3 + Math.sin(x * 0.013 + i) * 1.2);
      }
      c.stroke();
    }

    // The lamp's light, falling from the upper right onto the desk and the wall.
    const lx = cx + R * 0.45;
    const ly = cy - R * 0.3;
    const reach = R * (phone ? 2.4 : 2.6);
    const pool = c.createRadialGradient(lx, ly, 0, lx, ly, reach);
    pool.addColorStop(0, css(lamp, 0.3));
    pool.addColorStop(0.5, css(lamp, 0.1));
    pool.addColorStop(1, css(lamp, 0));
    c.fillStyle = pool;
    c.fillRect(0, 0, width, height);

    if (!phone && R > 1) drawPencil(c);

    // The wheel's shadow on the desk, and the card's edge under it.
    if (R > 1) {
      c.save();
      c.shadowColor = css(black, 0.55);
      c.shadowBlur = R * 0.12;
      c.shadowOffsetX = -R * 0.04;
      c.shadowOffsetY = R * 0.06;
      c.save();
      faceTransform(c);
      c.fillStyle = css(edge);
      c.beginPath();
      c.arc(0, 0, R, 0, Math.PI * 2);
      c.fill();
      holderPath(c);
      c.fill();
      c.restore();
      c.restore();
      c.save();
      c.translate(0, Math.max(1.5, R * 0.016));
      faceTransform(c);
      c.fillStyle = css(edge);
      c.beginPath();
      c.arc(0, 0, R, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  };

  /** A pencil lying by the wheel: the one that ringed the date. */
  const drawPencil = (c: CanvasRenderingContext2D) => {
    const length = R * 1.05;
    const thick = R * 0.05;
    const px = cx + R * 0.62;
    const py = cy + R * 0.72;
    const turn = 2.75;
    c.save();
    c.translate(px, py);
    c.rotate(turn);
    c.save();
    c.shadowColor = css(black, 0.5);
    c.shadowBlur = thick * 1.2;
    c.shadowOffsetY = thick * 0.6;
    c.fillStyle = css(blend(accent, text, 0.3));
    c.fillRect(0, -thick / 2, length, thick);
    c.restore();
    // Three faces of the hexagon.
    c.fillStyle = css(blend(accent, text, 0.42));
    c.fillRect(0, -thick / 2, length, thick * 0.3);
    c.fillStyle = css(blend(accent, black, 0.22));
    c.fillRect(0, thick * 0.22, length, thick * 0.28);
    // The ferrule and the rubber.
    c.fillStyle = css(blend(ink2, text, 0.45));
    c.fillRect(length, -thick / 2, thick * 1.3, thick);
    c.fillStyle = css(blend(ink2, black, 0.2));
    for (let i = 1; i < 4; i++) c.fillRect(length + thick * 0.3 * i, -thick / 2, 1, thick);
    c.fillStyle = css(blend(accent, black, 0.35));
    c.beginPath();
    c.roundRect(length + thick * 1.3, -thick / 2, thick * 1.1, thick, [
      0,
      thick * 0.3,
      thick * 0.3,
      0,
    ]);
    c.fill();
    // The sharpened end: bare wood, then graphite.
    c.fillStyle = css(blend(cream, accent, 0.1));
    c.beginPath();
    c.moveTo(0, -thick / 2);
    c.lineTo(-thick * 1.9, 0);
    c.lineTo(0, thick / 2);
    c.closePath();
    c.fill();
    c.fillStyle = css(blend(ground, black, 0.4));
    c.beginPath();
    c.moveTo(-thick * 1.25, -thick * 0.17);
    c.lineTo(-thick * 1.9, 0);
    c.lineTo(-thick * 1.25, thick * 0.17);
    c.closePath();
    c.fill();
    c.restore();
  };

  /** The printed disc, face on: the sky, its lines and stars, and the ring of dates. */
  const drawDisc = () => {
    const size = Math.max(1, R * 2);
    const c = sizeLayer(disc, size, size);
    if (!c || R < 1) return;
    const random = mulberry(1957);
    c.translate(R, R);
    const inner = R * 0.87;

    // The ring of dates: cream card, the months in alternate shades.
    c.fillStyle = css(rim);
    c.beginPath();
    c.arc(0, 0, R, 0, Math.PI * 2);
    c.fill();
    for (let m = 0; m < 12; m += 2) {
      c.fillStyle = css(creamShade, 0.28);
      c.beginPath();
      c.arc(0, 0, R * 0.995, (m / 12) * Math.PI * 2, ((m + 1) / 12) * Math.PI * 2);
      c.arc(0, 0, inner, ((m + 1) / 12) * Math.PI * 2, (m / 12) * Math.PI * 2, true);
      c.closePath();
      c.fill();
    }
    c.strokeStyle = css(ink, 0.75);
    c.lineWidth = Math.max(0.6, R * 0.0035);
    c.beginPath();
    for (let d = 0; d < 73; d++) {
      const a = (d / 73) * Math.PI * 2;
      const long = d % 6 === 0;
      const r0 = R * (long ? 0.9 : 0.945);
      c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      c.lineTo(Math.cos(a) * R * 0.985, Math.sin(a) * R * 0.985);
    }
    for (let m = 0; m < 12; m++) {
      const a = (m / 12) * Math.PI * 2;
      c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      c.lineTo(Math.cos(a) * R * 0.995, Math.sin(a) * R * 0.995);
    }
    c.stroke();
    c.lineWidth = Math.max(0.8, R * 0.005);
    c.beginPath();
    c.arc(0, 0, R * 0.985, 0, Math.PI * 2);
    c.stroke();

    // The date ringed in pencil, twice round, as a hand does it.
    const mx = Math.cos(MARK) * R * 0.94;
    const my = Math.sin(MARK) * R * 0.94;
    c.strokeStyle = css(accent, 0.85);
    c.lineWidth = Math.max(1, R * 0.007);
    c.lineCap = 'round';
    c.beginPath();
    for (let k = 0; k <= 80; k++) {
      const t = (k / 80) * Math.PI * 2 * 1.85;
      const wob = 1 + 0.08 * Math.sin(t * 2.3) + 0.04 * (k / 80);
      const ex = Math.cos(t) * R * 0.055 * wob;
      const ey = Math.sin(t) * R * 0.04 * wob;
      const rot = MARK + Math.PI / 2;
      const x = mx + ex * Math.cos(rot) - ey * Math.sin(rot);
      const y = my + ex * Math.sin(rot) + ey * Math.cos(rot);
      if (k === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

    // The printed sky.
    const field = c.createRadialGradient(0, 0, 0, 0, 0, inner);
    field.addColorStop(0, css(sky));
    field.addColorStop(1, css(skyDeep));
    c.fillStyle = field;
    c.beginPath();
    c.arc(0, 0, inner, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.beginPath();
    c.arc(0, 0, inner, 0, Math.PI * 2);
    c.clip();
    // The Milky Way, printed as a pale band.
    for (let i = 0; i < 70; i++) {
      const u = i / 69 - 0.5;
      const bx = u * inner * 2.1;
      const by = Math.sin(u * 2.2) * inner * 0.35 + inner * 0.15 + (random() - 0.5) * inner * 0.12;
      const br = inner * (0.1 + random() * 0.1);
      const g = c.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, css(printed, 0.05));
      g.addColorStop(1, css(printed, 0));
      c.fillStyle = g;
      c.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    // Circles of declination, the hour lines, and the ecliptic, faintly printed.
    c.strokeStyle = css(printed, 0.12);
    c.lineWidth = Math.max(0.5, R * 0.0025);
    c.setLineDash([R * 0.012, R * 0.012]);
    c.beginPath();
    for (const f of [0.28, 0.55, 0.82]) {
      c.moveTo(inner * f, 0);
      c.arc(0, 0, inner * f, 0, Math.PI * 2);
    }
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      c.moveTo(Math.cos(a) * inner * 0.1, Math.sin(a) * inner * 0.1);
      c.lineTo(Math.cos(a) * inner, Math.sin(a) * inner);
    }
    c.stroke();
    c.strokeStyle = css(accent, 0.22);
    c.setLineDash([R * 0.02, R * 0.014]);
    c.beginPath();
    c.arc(inner * 0.16, -inner * 0.1, inner * 0.72, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);

    // The stars, and a few figures joined.
    const stars: Dot[] = [];
    for (let i = 0; i < 280; i++) {
      const rr = inner * Math.sqrt(random()) * 0.97;
      const a = random() * Math.PI * 2;
      const bright = Math.pow(random(), 4);
      stars.push({
        x: Math.cos(a) * rr,
        y: Math.sin(a) * rr,
        r: R * (0.0035 + bright * 0.0095),
        a: 0.55 + bright * 0.45,
      });
    }
    c.strokeStyle = css(printed, 0.28);
    c.lineWidth = Math.max(0.6, R * 0.003);
    for (let g = 0; g < 5; g++) {
      const a = random() * Math.PI * 2;
      const rr = inner * (0.25 + random() * 0.6);
      let x = Math.cos(a) * rr;
      let y = Math.sin(a) * rr;
      c.beginPath();
      c.moveTo(x, y);
      const figure: Dot[] = [{ x, y, r: R * 0.011, a: 1 }];
      let heading = random() * Math.PI * 2;
      for (let k = 0; k < 4; k++) {
        heading += (random() - 0.5) * 1.6;
        const step = inner * (0.08 + random() * 0.07);
        x += Math.cos(heading) * step;
        y += Math.sin(heading) * step;
        if (Math.hypot(x, y) > inner * 0.95) break;
        c.lineTo(x, y);
        figure.push({ x, y, r: R * (0.008 + random() * 0.006), a: 1 });
      }
      c.stroke();
      stars.push(...figure);
    }
    for (const s of stars) {
      c.fillStyle = css(printed, s.a);
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      c.fill();
    }
    // The pole star, at the rivet.
    c.fillStyle = css(printed);
    c.beginPath();
    c.arc(0, 0, R * 0.014, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // The edge of the printed sky, and the card's grain and wear.
    c.strokeStyle = css(ink, 0.9);
    c.lineWidth = Math.max(0.8, R * 0.005);
    c.beginPath();
    c.arc(0, 0, inner, 0, Math.PI * 2);
    c.stroke();
    grain(c, R, R * 0.87, random);
  };

  /** Speckle and darkened edges, so the card reads as old card. */
  const grain = (
    c: CanvasRenderingContext2D,
    outer: number,
    from: number,
    random: () => number
  ) => {
    const count = Math.round(outer * outer * 0.05);
    for (let i = 0; i < count; i++) {
      const rr = from + (outer - from) * Math.sqrt(random());
      const a = random() * Math.PI * 2;
      c.fillStyle = random() < 0.5 ? css(black, 0.05) : css(white, 0.05);
      c.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 1, 1);
    }
    const wear = c.createRadialGradient(0, 0, outer * 0.9, 0, 0, outer);
    wear.addColorStop(0, css(black, 0));
    wear.addColorStop(1, css(black, 0.18));
    c.fillStyle = wear;
    c.beginPath();
    c.arc(0, 0, outer, 0, Math.PI * 2);
    c.arc(0, 0, from, 0, Math.PI * 2, true);
    c.fill();
  };

  /** The holder, in place over the disc, with the light on it, and the shade the light leaves on the disc. */
  const drawFront = () => {
    const c = sizeLayer(front);
    const m = sizeLayer(mask);
    if (!c || !m || R < 1) return;
    const random = mulberry(1948);

    // The holder's card, lit from the upper right.
    c.save();
    faceTransform(c);
    holderPath(c);
    const lit = c.createLinearGradient(R * 0.7, -R * 0.9, -R * 0.8, R * 1.1);
    lit.addColorStop(0, css(creamLit));
    lit.addColorStop(1, css(creamShade));
    c.fillStyle = lit;
    c.fill();
    c.clip();
    // Speckle.
    for (let i = 0; i < Math.round(R * R * 0.06); i++) {
      c.fillStyle = random() < 0.5 ? css(black, 0.05) : css(white, 0.06);
      c.fillRect((random() - 0.5) * R * 2, (random() - 0.5) * R * 2.4, 1.2, 1.2);
    }
    // The hours along the edge.
    c.strokeStyle = css(ink, 0.8);
    c.lineWidth = Math.max(0.6, R * 0.0035);
    c.beginPath();
    for (let q = 0; q < 96; q++) {
      const a = (q / 96) * Math.PI * 2;
      const hour = q % 4 === 0;
      const r0 = R * (hour ? 0.79 : 0.825);
      c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      c.lineTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86);
    }
    c.stroke();
    c.lineWidth = Math.max(0.8, R * 0.005);
    c.beginPath();
    c.arc(0, 0, R * 0.775, Math.PI * 0.62, Math.PI * 2.38);
    c.stroke();
    // The mark the dates are read against, at the top.
    c.fillStyle = css(ink);
    c.beginPath();
    c.moveTo(-R * 0.022, -R * 0.775);
    c.lineTo(R * 0.022, -R * 0.775);
    c.lineTo(0, -R * 0.872);
    c.closePath();
    c.fill();
    // The tab: two rules and a small printed star.
    c.strokeStyle = css(ink, 0.7);
    c.lineWidth = Math.max(0.6, R * 0.003);
    c.beginPath();
    c.roundRect(-R * 0.6, R * 0.6, R * 1.2, R * 0.5, R * 0.06);
    c.moveTo(-R * 0.4, R * 0.98);
    c.lineTo(R * 0.4, R * 0.98);
    c.moveTo(-R * 0.28, R * 1.02);
    c.lineTo(R * 0.28, R * 1.02);
    c.stroke();
    c.fillStyle = css(ink, 0.8);
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 - Math.PI / 2;
      const rr = R * (k % 2 === 0 ? (k % 4 === 0 ? 0.075 : 0.045) : 0.016);
      const x = Math.cos(a) * rr;
      const y = R * 0.87 + Math.sin(a) * rr;
      if (k === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    // Wear toward its edges.
    const wear = c.createRadialGradient(0, R * 0.1, R * 0.7, 0, R * 0.1, R * 1.25);
    wear.addColorStop(0, css(black, 0));
    wear.addColorStop(1, css(black, 0.22));
    c.fillStyle = wear;
    c.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.6);
    c.restore();

    // The window, cut out, with a double rule round it.
    c.save();
    faceTransform(c);
    c.globalCompositeOperation = 'destination-out';
    windowPath(c);
    c.fill();
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = css(ink, 0.85);
    c.lineWidth = Math.max(0.8, R * 0.005);
    c.beginPath();
    c.ellipse(0, -R * 0.04, R * 0.6 + R * 0.006, R * 0.5 + R * 0.006, 0, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = Math.max(0.5, R * 0.0025);
    c.beginPath();
    c.ellipse(0, -R * 0.04, R * 0.6 + R * 0.026, R * 0.5 + R * 0.026, 0, 0, Math.PI * 2);
    c.stroke();
    // The brass rivet at the pole that holds the two together.
    const rv = R * 0.032;
    const rivet = c.createRadialGradient(-rv * 0.35, -rv * 0.45, 0, 0, 0, rv);
    rivet.addColorStop(0, css(blend(brass, white, 0.45)));
    rivet.addColorStop(0.6, css(brass));
    rivet.addColorStop(1, css(blend(brass, black, 0.45)));
    c.fillStyle = rivet;
    c.beginPath();
    c.arc(0, 0, rv, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = css(blend(brass, black, 0.55));
    c.beginPath();
    c.arc(0, 0, rv * 0.32, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // The holder's cut edges, a card's thickness below it.
    m.save();
    faceTransform(m);
    m.fillStyle = css(edge);
    holderPath(m);
    m.fill();
    m.globalCompositeOperation = 'destination-out';
    windowPath(m);
    m.fill();
    m.restore();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-over';
    c.drawImage(mask, 0, Math.max(1, R * 0.012) * dpr);
    c.restore();

    // The lamp's light across the disc where it shows.
    c.save();
    c.globalCompositeOperation = 'destination-over';
    faceTransform(c);
    c.beginPath();
    c.arc(0, 0, R, 0, Math.PI * 2);
    c.restore();
    c.save();
    c.globalCompositeOperation = 'destination-over';
    c.clip();
    const shade = c.createLinearGradient(cx + R * 0.7, cy - R * 0.6, cx - R * 0.8, cy + R * 0.6);
    shade.addColorStop(0, css(lamp, 0.1));
    shade.addColorStop(0.45, css(black, 0));
    shade.addColorStop(1, css(black, 0.3));
    c.fillStyle = shade;
    c.fillRect(0, 0, width, height);
    c.restore();
  };

  /** The nine points, where the disc has carried them, in the window. */
  const drawPoints = () => {
    if (fade <= 0.001 || seen <= 0) return;
    ctx.save();
    faceTransform(ctx);
    windowPath(ctx);
    ctx.restore();
    ctx.save();
    ctx.clip();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    for (let i = 0; i < 9; i++) {
      const since = seen - (FIRST + i * STEP);
      if (since < 0) continue;
      const pop = Math.exp(-since / 0.12);
      const b = (0.75 + 0.6 * pop) * fade * ramp(since, 0, 0.04);
      if (b < 0.01) continue;
      const p = points[i];
      const { x, y } = toScreen(p.x * c - p.y * s, p.x * s + p.y * c);
      // A star, not a fireball: a crisp point, a small warm halo and a fine cross.
      const size = 1.5 + pop * 0.9 + R * 0.004;
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 4);
      g.addColorStop(0, css(halo, 0.45 * b));
      g.addColorStop(1, css(halo, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, size * 4, 0, Math.PI * 2);
      ctx.fill();
      const spike = size * (3.2 + pop * 2.5);
      ctx.strokeStyle = css(core, 0.55 * Math.min(1, b));
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - spike, y);
      ctx.lineTo(x + spike, y);
      ctx.moveTo(x, y - spike);
      ctx.lineTo(x, y + spike);
      ctx.stroke();
      ctx.fillStyle = css(core, Math.min(1, b));
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  /** A glow on the holder's mark while the pencilled date sits under it. */
  const drawMark = () => {
    const on = fade * ramp(seen, 0, 0.3);
    if (on < 0.01) return;
    const { x, y } = toScreen(0, -R * 0.84);
    const r = R * 0.06;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css(accent, 0.35 * on));
    g.addColorStop(1, css(accent, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const scene: Scene = {
    // The date at the mark and all nine points up.
    stillAt: 2.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      if (held) {
        angle += (target - angle) * Math.min(1, dt * 7);
      } else {
        // A night passing: steady, but lingering as the date nears the mark.
        const off = wrap(angle - SET);
        angle += ((Math.PI * 2) / TURN) * (1 - LINGER * Math.cos(off)) * dt;
        target = angle;
      }
      angle = SET + wrap(angle - SET);
      target = angle + wrap(target - angle);
      if (Math.abs(wrap(angle - SET)) < NEAR) {
        fade = Math.min(1, fade + dt * 6);
        seen += dt;
      } else {
        fade = Math.max(0, fade - dt / 0.9);
        if (fade === 0) seen = 0;
      }
    },
    pointer(x, y) {
      if (R < 1) return;
      const f = toFace(x, y);
      const d = Math.hypot(f.x, f.y);
      if (d > R * 1.35 || d < R * 0.12) {
        held = false;
        return;
      }
      const a = Math.atan2(f.y, f.x);
      if (!held) {
        held = true;
        target = angle;
      } else {
        target += wrap(a - lastAngle);
      }
      lastAngle = a;
    },
    pointerOut() {
      held = false;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(back, 0, 0);
      if (R < 1) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      faceTransform(ctx);
      ctx.rotate(angle);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(disc, -R, -R, R * 2, R * 2);
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(front, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPoints();
      drawMark();
    },
  };

  return play(canvas, scene, options);
};
