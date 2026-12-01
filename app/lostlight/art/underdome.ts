import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option V, "Under the dome": inside an observatory dome at night. The
 * ribbed wall curves up into the dark, the shutter is open on a slit of
 * Milky Way, and the great telescope stands in it as a dark truss against
 * the stars. In front, on a desk, a light box holds two glass plates of one
 * field: 1950 and 1952. On the 1950 plate nine points are ringed in grease
 * pencil; on the 1952 plate the same places are ringed too, and are empty.
 *
 * Nothing to play: the rings draw on one by one, then hold, while the sky in
 * the slit turns very slowly. The pointer leans the room a little (desk,
 * wall and sky at different depths) and the pair of rings nearest it
 * brightens.
 */

const NINE = 9;
const PLATE_STARS = 170;
const RING_START = 0.9;
const RING_GAP = 0.4;
const RING_DRAW = 0.55;
/** How far the 1952 ring trails its 1950 twin. */
const RING_ECHO = 0.22;
/** The sky's turn, in radians a second: slow enough to notice only over minutes. */
const SKY_TURN = 0.0016;
const PAD = 18;

type P = { x: number; y: number };
type PlateDot = { u: number; v: number; r: number };
type SkyStar = { a: number; d: number; size: number; b: number; tw: number; warm: boolean };
type PlateBox = { x: number; y: number; w: number; h: number; rot: number };

const INK = '#1b2230';
const HAND = '"Bradley Hand", "Segoe Print", "Snell Roundhand", "Apple Chancery", cursive';

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

function gauss(random: () => number): number {
  let s = 0;
  for (let i = 0; i < 4; i++) s += random();
  return (s - 2) / 0.58;
}

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

export const createUnderdome: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D context');
  const accent = options.accent || '#f2954a';

  let w = 1;
  let h = 1;
  let dpr = 1;
  let screen = 1;
  let phone = false;
  let t = 0;

  // Layout, set on resize.
  let horizon = 0;
  let slit = { bx: 0, bw: 0, tx: 0, tw: 0, bottom: 0 };
  let pole: P = { x: 0, y: 0 };
  let band = { r: 0, w: 0 };
  let panel = { x: 0, y: 0, w: 0, h: 0, bez: 0 };
  let desk = { y: 0, depth: 0, edge: 0, left: 0 };
  let boxes: PlateBox[] = [];
  let emulsion = { x: 0, y: 0, w: 0, h: 0 };
  let tel = { x: 0, y: 0, angle: 0, len: 0, width: 0 };
  let lamp: P | null = null;
  let skyBox = { x0: 0, y0: 0, x1: 0, y1: 0 };

  // The plates' contents, fixed for every visit.
  const plateRandom = mulberry(1950);
  const plateStars: PlateDot[] = [];
  for (let i = 0; i < PLATE_STARS; i++) {
    const big = plateRandom();
    plateStars.push({
      u: 0.04 + plateRandom() * 0.92,
      v: 0.04 + plateRandom() * 0.92,
      r: 0.0035 + Math.pow(big, 3.4) * 0.014,
    });
  }
  const nine: PlateDot[] = [];
  for (let tries = 0; nine.length < NINE && tries < 5000; tries++) {
    const p = { u: 0.12 + plateRandom() * 0.76, v: 0.12 + plateRandom() * 0.76, r: 0.0085 };
    if (nine.some((q) => Math.hypot(q.u - p.u, (q.v - p.v) * 1.2) < 0.2)) continue;
    if (plateStars.some((s) => Math.hypot(s.u - p.u, s.v - p.v) < 0.045)) continue;
    nine.push(p);
  }
  // Ringed left to right, as a reader would.
  nine.sort((a, b) => a.u - b.u);
  const plateFlaws = Array.from({ length: 7 }, () => ({
    u: plateRandom(),
    v: plateRandom(),
    len: 0.04 + plateRandom() * 0.12,
    a: plateRandom() * Math.PI,
  }));

  let skyStars: SkyStar[] = [];

  const milky = document.createElement('canvas');
  const dome = document.createElement('canvas');
  const fore = document.createElement('canvas');
  const plates = [document.createElement('canvas'), document.createElement('canvas')];
  const sprite = document.createElement('canvas');
  let milkyScale = 0.4;

  // Pointer: a lean, eased, and the ring pair nearest it.
  const lean = { x: 0, y: 0 };
  const leanTo = { x: 0, y: 0 };
  let near: P | null = null;
  const emph = new Array(NINE).fill(0);

  const layout = () => {
    phone = w < 768;
    if (!phone) {
      const pw = Math.min(w * 0.152, h * 0.3);
      const ph = pw * 1.2;
      const gap = pw * 0.13;
      const bez = Math.max(8, pw * 0.05);
      const pad = pw * 0.07;
      const pnW = pw * 2 + gap + pad * 2 + bez * 2;
      const pnH = ph + pad * 2 + bez * 2;
      let px = w * 0.75 - pnW / 2;
      px = Math.max(w * 0.565, Math.min(px, w * 0.965 - pnW));
      const py = h * 0.5 - pnH / 2;
      panel = { x: px, y: py, w: pnW, h: pnH, bez };
      const depth = h * 0.075;
      desk = { y: py + pnH - depth * 0.38, depth, edge: h * 0.022, left: -PAD };
      boxes = [
        { x: px + bez + pad, y: py + bez + pad, w: pw, h: ph, rot: -0.014 },
        { x: px + bez + pad + pw + gap, y: py + bez + pad, w: pw, h: ph, rot: 0.011 },
      ];
      horizon = py + pnH * 0.58;
      const bx = px + pnW * 0.64;
      slit = { bx, bw: w * 0.05, tx: bx + w * 0.025, tw: w * 0.088, bottom: horizon - h * 0.05 };
      tel = { x: bx - w * 0.01, y: py + pnH * 0.28, angle: 0.1, len: 0, width: w * 0.062 };
      tel.len = (tel.y - h * 0.11) / 0.95;
      pole = { x: bx + w * 0.34, y: -h * 0.32 };
      lamp = { x: Math.min(w - 26, px + pnW + w * 0.03), y: desk.y + depth * 0.55 };
    } else {
      const pw = w * 0.355;
      const ph = pw * 1.2;
      const gap = w * 0.035;
      const bez = 6;
      const pad = pw * 0.055;
      const pnW = pw * 2 + gap + pad * 2 + bez * 2;
      const pnH = ph + pad * 2 + bez * 2;
      const px = (w - pnW) / 2;
      const py = Math.max(96, screen * 0.138);
      panel = { x: px, y: py, w: pnW, h: pnH, bez };
      const depth = screen * 0.04;
      desk = { y: py + pnH - depth * 0.38, depth, edge: screen * 0.014, left: -PAD };
      boxes = [
        { x: px + bez + pad, y: py + bez + pad, w: pw, h: ph, rot: -0.014 },
        { x: px + bez + pad + pw + gap, y: py + bez + pad, w: pw, h: ph, rot: 0.011 },
      ];
      horizon = py + pnH * 0.5;
      const bx = w * 0.6;
      slit = { bx, bw: w * 0.1, tx: w * 0.64, tw: w * 0.21, bottom: horizon - screen * 0.03 };
      tel = { x: bx + w * 0.02, y: py + pnH * 0.3, angle: 0.14, len: 0, width: w * 0.1 };
      tel.len = (tel.y - screen * 0.045) / 0.95;
      pole = { x: w * 1.35, y: -screen * 0.22 };
      lamp = null;
    }
    const b = boxes[0];
    emulsion = { x: b.w * 0.055, y: b.w * 0.15, w: b.w * 0.89, h: b.h - b.w * 0.15 - b.w * 0.06 };
    // The sky shows through the slit only; bound it for the stars.
    skyBox = {
      x0: Math.min(slit.bx - slit.bw, slit.tx - slit.tw) - PAD,
      x1: Math.max(slit.bx + slit.bw, slit.tx + slit.tw) + PAD,
      y0: -PAD * 2,
      y1: slit.bottom + PAD,
    };
    const mid: P = { x: (slit.bx + slit.tx) / 2, y: slit.bottom * 0.45 };
    band = {
      r: Math.hypot(mid.x - pole.x, mid.y - pole.y) * 1.02,
      w: phone ? screen * 0.04 : h * 0.055,
    };
  };

  /** The slit's edges, at the base and top of the canvas. */
  const slitPath = (g: CanvasRenderingContext2D, grow = 0) => {
    const top = -PAD * 2;
    g.beginPath();
    g.moveTo(slit.bx - slit.bw - grow, slit.bottom);
    g.quadraticCurveTo(
      slit.bx - slit.bw - grow - (slit.tw - slit.bw) * 0.15,
      (slit.bottom + top) / 2,
      slit.tx - slit.tw - grow,
      top
    );
    g.lineTo(slit.tx + slit.tw + grow, top);
    g.quadraticCurveTo(
      slit.bx + slit.bw + grow + (slit.tw - slit.bw) * 0.55,
      (slit.bottom + top) / 2,
      slit.bx + slit.bw + grow,
      slit.bottom
    );
    g.closePath();
  };

  /** Stars that the slit can show, placed in a ring about the pole so they can turn. */
  const makeSky = () => {
    const random = mulberry(1952);
    const corners: P[] = [
      { x: skyBox.x0, y: skyBox.y0 },
      { x: skyBox.x1, y: skyBox.y0 },
      { x: skyBox.x0, y: skyBox.y1 },
      { x: skyBox.x1, y: skyBox.y1 },
    ];
    const ds = corners.map((c) => Math.hypot(c.x - pole.x, c.y - pole.y));
    const dMin = Math.max(10, Math.min(...ds) - 60);
    const dMax = Math.max(...ds) + 60;
    const area = Math.PI * (dMax * dMax - dMin * dMin);
    const boxArea = (skyBox.x1 - skyBox.x0) * (skyBox.y1 - skyBox.y0);
    // As many stars as a dark site shows, scaled to the whole ring.
    const perBox = phone ? 340 : 700;
    const count = Math.min(9000, Math.round((perBox * area) / Math.max(1, boxArea)));
    skyStars = [];
    for (let i = 0; i < count; i++) {
      const d = Math.sqrt(dMin * dMin + random() * (dMax * dMax - dMin * dMin));
      const b = Math.pow(random(), 2.6);
      skyStars.push({
        a: random() * Math.PI * 2,
        d,
        size: 0.55 + b * 1.6,
        b: 0.4 + b * 0.6,
        tw: random() * Math.PI * 2,
        warm: random() < 0.22,
      });
    }
    // More, fainter, crowded into the Milky Way.
    const inBand = Math.round(count * 0.55);
    for (let i = 0; i < inBand; i++) {
      skyStars.push({
        a: random() * Math.PI * 2,
        d: band.r + gauss(random) * band.w * 0.42,
        size: 0.4 + random() * 0.5,
        b: 0.2 + random() * 0.4,
        tw: random() * Math.PI * 2,
        warm: random() < 0.4,
      });
    }
  };

  /** The Milky Way's glow: a ring about the pole, so that turning keeps it in the slit. */
  const renderMilky = () => {
    milkyScale = 0.4;
    const outer = band.r + band.w * 2.4;
    const size = Math.max(2, Math.ceil(outer * 2 * milkyScale));
    milky.width = size;
    milky.height = size;
    const g = milky.getContext('2d');
    if (!g) return;
    g.setTransform(milkyScale, 0, 0, milkyScale, size / 2, size / 2);
    const random = mulberry(47);
    const blob = (a: number, d: number, r: number, color: string) => {
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    const steps = Math.round((Math.PI * 2 * band.r) / (band.w * 0.18));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2 + random() * 0.01;
      // Brighter in places along its length: star clouds.
      const cloud = 0.55 + 0.45 * Math.sin(a * 7 + 1.3) * Math.sin(a * 3.1);
      const d = band.r + gauss(random) * band.w * 0.32;
      blob(a, d, band.w * (0.5 + random() * 0.6), `rgba(196, 206, 240, ${0.14 + cloud * 0.12})`);
      if (random() < 0.55)
        blob(a, d, band.w * (0.25 + random() * 0.3), `rgba(244, 224, 194, ${0.14 + cloud * 0.16})`);
    }
    // Unresolved stars: a fine grain that, scaled up, reads as the band's texture.
    for (let i = 0; i < 26000; i++) {
      const a = random() * Math.PI * 2;
      const d = band.r + gauss(random) * band.w * 0.4;
      g.fillStyle = `rgba(240, 240, 250, ${0.12 + random() * 0.3})`;
      g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.6, 1.6);
    }
    // The dark lane down its middle, broken in places.
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < steps * 1.4; i++) {
      const a = (i / (steps * 1.4)) * Math.PI * 2;
      const gap = Math.sin(a * 11) * Math.sin(a * 4.3);
      if (gap > 0.55) continue;
      const d = band.r + band.w * 0.08 * Math.sin(a * 5) + gauss(random) * band.w * 0.06;
      blob(a, d, band.w * (0.12 + random() * 0.12), `rgba(0,0,0,${0.35 + random() * 0.25})`);
    }
    g.globalCompositeOperation = 'source-over';
  };

  const renderSprite = () => {
    const s = 64;
    sprite.width = s;
    sprite.height = s;
    const g = sprite.getContext('2d');
    if (!g) return;
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.18, 'rgba(220,228,255,0.35)');
    grad.addColorStop(1, 'rgba(200,210,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  };

  /** Ribs fan up and out from below, as a dome's do seen from inside. */
  const ribAt = (bx: number) => {
    const o: P = { x: slit.bx, y: horizon + h * 1.25 };
    const dx = bx - o.x;
    const dy = horizon - o.y;
    const k = (horizon - -PAD * 3) / -dy;
    const end: P = { x: bx + dx * k, y: -PAD * 3 };
    const bend = dx * 0.06;
    return {
      start: { x: bx, y: horizon },
      end,
      ctrl: { x: (bx + end.x) / 2 + bend, y: (horizon + end.y) / 2 },
    };
  };

  const renderDome = () => {
    dome.width = Math.ceil((w + PAD * 2) * dpr);
    dome.height = Math.ceil((h + PAD * 2) * dpr);
    const g = dome.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
    const X0 = -PAD;
    const Y0 = -PAD;
    const X1 = w + PAD;
    const Y1 = h + PAD;

    // The wall: dark, a touch lighter low down where the room's light reaches.
    const wall = g.createLinearGradient(0, Y0, 0, horizon);
    wall.addColorStop(0, '#05070e');
    wall.addColorStop(0.6, '#090d19');
    wall.addColorStop(1, '#0f1524');
    g.fillStyle = wall;
    g.fillRect(X0, Y0, X1 - X0, horizon - Y0 + 1);

    // Panels between the ribs, alternately a shade apart.
    const step = phone ? w * 0.16 : w * 0.075;
    const ribs: ReturnType<typeof ribAt>[] = [];
    for (let bx = slit.bx - step * 14; bx <= slit.bx + step * 14; bx += step) ribs.push(ribAt(bx));
    for (let i = 0; i < ribs.length - 1; i++) {
      const a = ribs[i];
      const b = ribs[i + 1];
      g.beginPath();
      g.moveTo(a.start.x, a.start.y);
      g.quadraticCurveTo(a.ctrl.x, a.ctrl.y, a.end.x, a.end.y);
      g.lineTo(b.end.x, b.end.y);
      g.quadraticCurveTo(b.ctrl.x, b.ctrl.y, b.start.x, b.start.y);
      g.closePath();
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.16)';
      g.fill();
    }
    // Rings of the dome's frame: curves that rise toward the sides.
    const rise = phone ? [0.05, 0.11, 0.19, 0.3, 0.45] : [0.07, 0.15, 0.25, 0.38, 0.54, 0.74];
    rise.forEach((r, i) => {
      const yk = horizon - (phone ? screen : h) * r;
      const curve = (horizon - yk) * 0.55;
      g.beginPath();
      for (let x = X0; x <= X1; x += 12) {
        const n = (x - slit.bx) / w;
        const y = yk - curve * n * n * (phone ? 2.2 : 1);
        if (x === X0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = '#121a2b';
      g.lineWidth = 1.4 + i * 0.5;
      g.stroke();
      g.strokeStyle = 'rgba(150, 170, 210, 0.035)';
      g.lineWidth = 1;
      g.translate(0, -1.5);
      g.stroke();
      g.translate(0, 1.5);
    });
    ribs.forEach((rib, i) => {
      g.beginPath();
      g.moveTo(rib.start.x, rib.start.y);
      g.quadraticCurveTo(rib.ctrl.x, rib.ctrl.y, rib.end.x, rib.end.y);
      g.strokeStyle = '#131b2d';
      g.lineWidth = phone ? 2.4 : 3.2;
      g.stroke();
      g.strokeStyle = 'rgba(150, 172, 215, 0.045)';
      g.lineWidth = 1;
      g.translate(i % 2 ? 1.6 : -1.6, 0);
      g.stroke();
      g.translate(i % 2 ? -1.6 : 1.6, 0);
    });

    // Sky light spilling onto the wall around the slit.
    const sx = (slit.bx + slit.tx) / 2;
    const spill = g.createRadialGradient(
      sx,
      slit.bottom * 0.4,
      0,
      sx,
      slit.bottom * 0.4,
      slit.tw * 4.5
    );
    spill.addColorStop(0, 'rgba(120, 140, 205, 0.1)');
    spill.addColorStop(1, 'rgba(120, 140, 205, 0)');
    g.fillStyle = spill;
    g.fillRect(X0, Y0, X1 - X0, horizon - Y0);

    // The shutter, slid aside: a band of plate steel down each side of the slit.
    const lip = (side: -1 | 1) => {
      const base = slit.bx + side * slit.bw;
      const top = slit.tx + side * slit.tw;
      const wb = phone ? 7 : 10;
      const wt = phone ? 16 : 26;
      g.beginPath();
      g.moveTo(base, slit.bottom + 6);
      g.lineTo(top, -PAD * 2);
      g.lineTo(top + side * wt, -PAD * 2);
      g.lineTo(base + side * wb, slit.bottom + 6);
      g.closePath();
      const steel = g.createLinearGradient(base, 0, base + side * wb, 0);
      steel.addColorStop(0, '#222c42');
      steel.addColorStop(1, '#141b2b');
      g.fillStyle = steel;
      g.fill();
      // Rivets.
      for (let k = 0.08; k < 1; k += 0.09) {
        const x = base + (top - base) * k + side * (wb + (wt - wb) * k) * 0.55;
        const y = slit.bottom + (-PAD * 2 - slit.bottom) * k;
        g.fillStyle = 'rgba(160, 180, 220, 0.18)';
        g.beginPath();
        g.arc(x, y, 1 + k * 1.2, 0, Math.PI * 2);
        g.fill();
      }
    };
    lip(-1);
    lip(1);

    // The drum below the dome, and the rail it turns on.
    const drum = g.createLinearGradient(0, horizon, 0, Y1);
    drum.addColorStop(0, '#10162a');
    drum.addColorStop(1, '#070a13');
    g.fillStyle = drum;
    g.fillRect(X0, horizon, X1 - X0, Y1 - horizon);
    g.fillStyle = '#1a2236';
    g.fillRect(X0, horizon - 3, X1 - X0, 7);
    g.fillStyle = 'rgba(170, 190, 225, 0.2)';
    g.fillRect(X0, horizon - 3, X1 - X0, 1);
    for (let x = X0 + 8; x < X1; x += phone ? 22 : 34) {
      g.fillStyle = 'rgba(150, 170, 210, 0.16)';
      g.fillRect(x, horizon + 1, 2, 2);
    }

    // The light box glows on the wall behind it.
    const pcx = panel.x + panel.w / 2;
    const pcy = panel.y + panel.h / 2;
    const glow = g.createRadialGradient(pcx, pcy, panel.w * 0.2, pcx, pcy, panel.w * 1.15);
    glow.addColorStop(0, 'rgba(200, 220, 225, 0.12)');
    glow.addColorStop(1, 'rgba(200, 220, 225, 0)');
    g.fillStyle = glow;
    g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    if (lamp) {
      const red = g.createRadialGradient(
        lamp.x,
        lamp.y - h * 0.15,
        0,
        lamp.x,
        lamp.y - h * 0.15,
        h * 0.4
      );
      red.addColorStop(0, 'rgba(255, 70, 50, 0.13)');
      red.addColorStop(1, 'rgba(255, 70, 50, 0)');
      g.fillStyle = red;
      g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    }

    // Quiet behind the words: the left side falls away into the dark.
    if (!phone) {
      const left = g.createLinearGradient(0, 0, w * 0.62, 0);
      left.addColorStop(0, 'rgba(5, 7, 14, 0.72)');
      left.addColorStop(0.7, 'rgba(5, 7, 14, 0.3)');
      left.addColorStop(1, 'rgba(5, 7, 14, 0)');
      g.fillStyle = left;
      g.fillRect(X0, Y0, w * 0.62 + PAD, Y1 - Y0);
    }
    const top = g.createLinearGradient(0, Y0, 0, phone ? screen * 0.12 : h * 0.22);
    top.addColorStop(0, 'rgba(4, 6, 12, 0.5)');
    top.addColorStop(1, 'rgba(4, 6, 12, 0)');
    g.fillStyle = top;
    g.fillRect(X0, Y0, X1 - X0, (phone ? screen * 0.12 : h * 0.22) - Y0);

    // Open the slit.
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    slitPath(g);
    g.fill();
    g.globalCompositeOperation = 'source-over';
    // Its edge, lit by the sky.
    slitPath(g);
    g.strokeStyle = 'rgba(175, 195, 245, 0.5)';
    g.lineWidth = 1.4;
    g.stroke();
    // The windscreen across the bottom of the slit.
    g.fillStyle = '#121828';
    g.fillRect(slit.bx - slit.bw - 2, slit.bottom - 3, slit.bw * 2 + 4, horizon - slit.bottom + 4);
    g.fillStyle = 'rgba(165, 185, 235, 0.22)';
    g.fillRect(slit.bx - slit.bw - 2, slit.bottom - 3, slit.bw * 2 + 4, 1);

    drawTelescope(g);
  };

  /**
   * The great telescope: a closed tube, like the Schmidt cameras that took
   * the sky surveys of the 1950s, on a fork, pointing up through the slit.
   * Dark against the sky, its edges rimmed by it.
   */
  const drawTelescope = (g: CanvasRenderingContext2D) => {
    const { x, y, angle, len, width } = tel;
    const W = width;
    const rim = 'rgba(170, 192, 240, 0.5)';

    // Pier and fork, upright.
    g.save();
    g.translate(x, y);
    g.fillStyle = '#090c14';
    g.fillRect(-W * 0.3, W * 0.5, W * 0.6, h);
    g.beginPath();
    g.moveTo(-W * 0.78, -W * 0.1);
    g.lineTo(-W * 0.62, W * 0.62);
    g.lineTo(W * 0.62, W * 0.62);
    g.lineTo(W * 0.78, -W * 0.1);
    g.lineTo(W * 0.6, -W * 0.1);
    g.lineTo(W * 0.46, W * 0.42);
    g.lineTo(-W * 0.46, W * 0.42);
    g.lineTo(-W * 0.6, -W * 0.1);
    g.closePath();
    g.fill();
    g.restore();

    g.save();
    g.translate(x, y);
    g.rotate(angle);
    const bottom = W * 0.9;
    const top = -len;
    // The tube: round, so darker at its edges, with the sky's light on both rims.
    const body = g.createLinearGradient(-W / 2, 0, W / 2, 0);
    body.addColorStop(0, '#0b0f18');
    body.addColorStop(0.3, '#1a2233');
    body.addColorStop(0.62, '#121827');
    body.addColorStop(1, '#080b12');
    g.fillStyle = body;
    g.fillRect(-W / 2, top, W, bottom - top);
    g.strokeStyle = rim;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-W / 2, top + W * 0.1);
    g.lineTo(-W / 2, bottom);
    g.moveTo(W / 2, top + W * 0.1);
    g.lineTo(W / 2, bottom);
    g.stroke();
    // Bands round the tube, with rivets.
    const band = (yy: number, grow: number, depth: number) => {
      const bw = W * (1 + grow);
      const grad = g.createLinearGradient(-bw / 2, 0, bw / 2, 0);
      grad.addColorStop(0, '#0d121c');
      grad.addColorStop(0.3, '#27304a');
      grad.addColorStop(1, '#0a0e16');
      g.fillStyle = grad;
      g.fillRect(-bw / 2, yy, bw, depth);
      g.fillStyle = 'rgba(190, 205, 240, 0.35)';
      g.fillRect(-bw / 2, yy, bw, 1);
      for (let k = 1; k < 8; k++) {
        const rx = -bw / 2 + (bw * k) / 8;
        g.fillStyle = 'rgba(190, 205, 240, 0.22)';
        g.beginPath();
        g.arc(rx, yy + depth / 2, Math.max(0.8, W * 0.012), 0, Math.PI * 2);
        g.fill();
      }
    };
    band(top + len * 0.3, 0.04, W * 0.12);
    band(top + len * 0.62, 0.04, W * 0.12);
    // The finder, alongside.
    g.fillStyle = '#0e131e';
    g.fillRect(W * 0.52, top + len * 0.18, W * 0.14, len * 0.28);
    g.fillRect(W * 0.48, top + len * 0.24, W * 0.06, W * 0.05);
    g.fillRect(W * 0.48, top + len * 0.4, W * 0.06, W * 0.05);
    g.strokeStyle = rim;
    g.lineWidth = 0.8;
    g.strokeRect(W * 0.52, top + len * 0.18, W * 0.14, len * 0.28);
    // The open end, a little wider, seen from below: its mouth an ellipse.
    const cw = W * 1.1;
    const ch = W * 0.16;
    g.fillStyle = '#141b2a';
    g.fillRect(-cw / 2, top, cw, W * 0.2);
    g.fillStyle = 'rgba(190, 205, 240, 0.3)';
    g.fillRect(-cw / 2, top + W * 0.2, cw, 1);
    g.fillStyle = '#04060b';
    g.beginPath();
    g.ellipse(0, top, cw / 2, ch, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = rim;
    g.lineWidth = 1.3;
    g.stroke();
    // The plate holder inside, on its spider.
    g.strokeStyle = 'rgba(120, 140, 180, 0.35)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-cw * 0.46, top);
    g.lineTo(cw * 0.46, top);
    g.moveTo(0, top - ch * 0.9);
    g.lineTo(0, top + ch * 0.9);
    g.stroke();
    g.fillStyle = '#1a2233';
    g.beginPath();
    g.ellipse(0, top, cw * 0.16, ch * 0.32, 0, 0, Math.PI * 2);
    g.fill();
    // The declination axle's hub, on the fork.
    g.restore();
    g.save();
    g.translate(x, y);
    [-1, 1].forEach((side) => {
      g.fillStyle = '#121828';
      g.beginPath();
      g.arc(side * W * 0.62, 0, W * 0.13, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = rim;
      g.lineWidth = 1;
      g.stroke();
    });
    g.restore();
  };

  /** One glass plate as it looks backlit: clear margins, a negative of the sky, ink on the glass. */
  const renderPlate = (index: number) => {
    const box = boxes[index];
    const c = plates[index];
    c.width = Math.max(1, Math.round(box.w * dpr));
    c.height = Math.max(1, Math.round(box.h * dpr));
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = box.w;
    const H = box.h;
    // Clear glass, lit from behind.
    g.fillStyle = index === 0 ? '#eef3ef' : '#edf2ef';
    g.fillRect(0, 0, W, H);
    // The emulsion: a little ragged at its edges, poured by hand.
    const e = emulsion;
    const random = mulberry(300 + index * 17);
    g.beginPath();
    const jag = Math.max(0.6, W * 0.003);
    const n = 40;
    for (let i = 0; i <= n; i++) g.lineTo(e.x + (e.w * i) / n, e.y + (random() - 0.5) * jag);
    for (let i = 0; i <= n; i++) g.lineTo(e.x + e.w + (random() - 0.5) * jag, e.y + (e.h * i) / n);
    for (let i = n; i >= 0; i--) g.lineTo(e.x + (e.w * i) / n, e.y + e.h + (random() - 0.5) * jag);
    for (let i = n; i >= 0; i--) g.lineTo(e.x + (random() - 0.5) * jag, e.y + (e.h * i) / n);
    g.closePath();
    const tone = g.createRadialGradient(
      e.x + e.w * 0.45,
      e.y + e.h * 0.42,
      e.w * 0.1,
      e.x + e.w / 2,
      e.y + e.h / 2,
      e.w * 0.8
    );
    tone.addColorStop(0, index === 0 ? '#d9ded1' : '#d6dbcf');
    tone.addColorStop(1, index === 0 ? '#c2c9ba' : '#bfc6b8');
    g.fillStyle = tone;
    g.fill();
    g.save();
    g.clip();
    // Grain.
    const grain = mulberry(91 + index);
    const grains = Math.min(16000, Math.round((e.w * e.h) / 6));
    for (let i = 0; i < grains; i++) {
      g.fillStyle = grain() < 0.55 ? 'rgba(20, 28, 40, 0.08)' : 'rgba(255, 255, 255, 0.28)';
      g.fillRect(e.x + grain() * e.w, e.y + grain() * e.h, 0.7, 0.7);
    }
    const dot = (pt: PlateDot) => {
      const x = e.x + pt.u * e.w;
      const y = e.y + pt.v * e.h;
      const r = Math.max(0.65, pt.r * e.w);
      if (pt.r > 0.008) {
        const halo = g.createRadialGradient(x, y, 0, x, y, r * 2.8);
        halo.addColorStop(0, 'rgba(27, 34, 49, 0.32)');
        halo.addColorStop(1, 'rgba(27, 34, 49, 0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(x, y, r * 2.8, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = INK;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    plateStars.forEach(dot);
    if (index === 0) nine.forEach(dot);
    // Scratches and specks from seventy years in a drawer.
    plateFlaws.forEach((f, i) => {
      if ((i + index) % 2) return;
      const x = e.x + f.u * e.w;
      const y = e.y + f.v * e.h;
      g.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(f.a) * f.len * e.w, y + Math.sin(f.a) * f.len * e.w);
      g.stroke();
    });
    g.restore();

    // Ink on the glass: the year large, the field small.
    g.fillStyle = '#262c38';
    g.textBaseline = 'alphabetic';
    g.font = `${Math.round(W * 0.095)}px ${HAND}`;
    g.fillText(index === 0 ? '1950' : '1952', W * 0.06, W * 0.115);
    g.font = `${Math.round(W * 0.05)}px ${HAND}`;
    g.textAlign = 'right';
    g.fillText(index === 0 ? 'Field 47 · 45m' : 'Field 47 · 45m', W * 0.94, W * 0.105);
    g.textAlign = 'left';
    g.font = `${Math.round(W * 0.038)}px ${HAND}`;
    g.globalAlpha = 0.75;
    g.fillText(index === 0 ? 'No. 1734' : 'No. 2281', W * 0.06, H - W * 0.018);
    g.globalAlpha = 1;

    // The glass's ground edge, faintly green, and a bright bevel just inside it.
    g.strokeStyle = 'rgba(96, 140, 124, 0.75)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, W - 2, H - 2);
    g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    g.lineWidth = 1;
    g.strokeRect(2.5, 2.5, W - 5, H - 5);
  };

  const renderFore = () => {
    fore.width = Math.ceil((w + PAD * 2) * dpr);
    fore.height = Math.ceil((h + PAD * 2) * dpr);
    const g = fore.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
    const X1 = w + PAD;
    const { x: px, y: py, w: pw, h: ph, bez } = panel;

    // The desk: a dark top lit by the box, its front edge, and the floor's dark below.
    const top = desk.y;
    const front = desk.y + desk.depth;
    const left = desk.left;
    const floor = g.createLinearGradient(0, front, 0, front + (phone ? screen * 0.08 : h * 0.18));
    floor.addColorStop(0, '#06080f');
    floor.addColorStop(1, options.ground || '#0a1222');
    g.fillStyle = floor;
    g.fillRect(left, front, X1 - left, h + PAD - front);
    const wood = g.createLinearGradient(0, top, 0, front);
    wood.addColorStop(0, '#20170f');
    wood.addColorStop(1, '#2c2016');
    g.fillStyle = wood;
    g.fillRect(left, top, X1 - left, desk.depth);
    const grainRandom = mulberry(8);
    for (let i = 0; i < 16; i++) {
      const y = top + grainRandom() * desk.depth;
      g.strokeStyle = `rgba(0, 0, 0, ${0.12 + grainRandom() * 0.12})`;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(left, y);
      g.bezierCurveTo(left + (X1 - left) * 0.3, y + 2, left + (X1 - left) * 0.6, y - 2, X1, y + 1);
      g.stroke();
    }
    g.fillStyle = '#140d08';
    g.fillRect(left, front, X1 - left, desk.edge);
    g.fillStyle = 'rgba(255, 220, 190, 0.12)';
    g.fillRect(left, front, X1 - left, 1);
    // The box's light on the desk.
    const pool = g.createRadialGradient(px + pw / 2, top, 0, px + pw / 2, top, pw * 0.85);
    pool.addColorStop(0, 'rgba(215, 232, 232, 0.3)');
    pool.addColorStop(1, 'rgba(215, 232, 232, 0)');
    g.fillStyle = pool;
    g.fillRect(left, top, X1 - left, desk.depth + desk.edge);
    if (lamp) {
      const s = Math.max(1, h / 900);
      const cxr = lamp.x - 60 * s;
      const red = g.createRadialGradient(
        cxr,
        top + desk.depth * 0.5,
        0,
        cxr,
        top + desk.depth * 0.5,
        170 * s
      );
      red.addColorStop(0, 'rgba(255, 70, 45, 0.32)');
      red.addColorStop(1, 'rgba(255, 70, 45, 0)');
      g.fillStyle = red;
      g.fillRect(left, top, X1 - left, desk.depth + desk.edge);
    }

    // The light box's glow around it.
    const halo = g.createRadialGradient(
      px + pw / 2,
      py + ph / 2,
      pw * 0.35,
      px + pw / 2,
      py + ph / 2,
      pw * 0.78
    );
    halo.addColorStop(0, 'rgba(225, 238, 240, 0.16)');
    halo.addColorStop(1, 'rgba(225, 238, 240, 0)');
    g.fillStyle = halo;
    g.fillRect(px - pw, py - ph, pw * 3, ph * 3);
    // Feet.
    g.fillStyle = '#0d1118';
    g.fillRect(px + pw * 0.1, py + ph - 2, pw * 0.05, desk.depth * 0.3 + 2);
    g.fillRect(px + pw * 0.85, py + ph - 2, pw * 0.05, desk.depth * 0.3 + 2);
    // Bezel.
    roundRect(g, px, py, pw, ph, Math.max(4, bez * 0.7));
    const metal = g.createLinearGradient(0, py, 0, py + ph);
    metal.addColorStop(0, '#2a313d');
    metal.addColorStop(1, '#161b23');
    g.fillStyle = metal;
    g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    g.lineWidth = 1;
    g.stroke();
    // The lit diffuser.
    const ix = px + bez;
    const iy = py + bez;
    const iw = pw - bez * 2;
    const ih = ph - bez * 2;
    const light = g.createRadialGradient(
      ix + iw / 2,
      iy + ih / 2,
      0,
      ix + iw / 2,
      iy + ih / 2,
      iw * 0.7
    );
    light.addColorStop(0, '#f6f9f5');
    light.addColorStop(1, '#d3dcd9');
    g.fillStyle = light;
    g.fillRect(ix, iy, iw, ih);

    // The plates, with a clip at each top corner.
    boxes.forEach((b, i) => {
      g.save();
      g.translate(b.x + b.w / 2, b.y + b.h / 2);
      g.rotate(b.rot);
      g.shadowColor = 'rgba(40, 60, 60, 0.25)';
      g.shadowBlur = 3;
      g.drawImage(plates[i], -b.w / 2, -b.h / 2, b.w, b.h);
      g.shadowColor = 'transparent';
      const cw = Math.max(6, b.w * 0.07);
      [-1, 1].forEach((s) => {
        g.fillStyle = '#20262f';
        g.fillRect(s * (b.w / 2 - cw * 0.9) - cw / 2, -b.h / 2 - cw * 0.35, cw, cw * 0.8);
        g.fillStyle = 'rgba(255, 255, 255, 0.25)';
        g.fillRect(s * (b.w / 2 - cw * 0.9) - cw / 2, -b.h / 2 - cw * 0.35, cw, 1);
      });
      g.restore();
    });

    // A grease pencil and a loupe on the desk.
    const pencil = (x: number, y: number, len: number, angle: number) => {
      const r = Math.max(2.4, len * 0.05);
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.fillStyle = 'rgba(0, 0, 0, 0.4)';
      g.fillRect(-len / 2 + 2, r * 0.5, len, r * 1.4);
      g.fillStyle = accent;
      roundRect(g, -len / 2, -r, len * 0.86, r * 2, r);
      g.fill();
      g.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      g.lineWidth = 0.8;
      for (let k = 0.08; k < 0.8; k += 0.07) {
        g.beginPath();
        g.moveTo(-len / 2 + len * k, -r);
        g.lineTo(-len / 2 + len * k + r * 1.2, r);
        g.stroke();
      }
      g.fillStyle = '#c4672a';
      g.beginPath();
      g.moveTo(len * 0.36, -r * 0.8);
      g.lineTo(len / 2, 0);
      g.lineTo(len * 0.36, r * 0.8);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.25)';
      g.fillRect(-len / 2 + r, -r * 0.6, len * 0.8, 1);
      g.restore();
    };
    const loupe = (x: number, y: number, r: number) => {
      g.save();
      g.translate(x, y);
      g.fillStyle = 'rgba(0, 0, 0, 0.45)';
      g.beginPath();
      g.ellipse(3, r * 0.5, r * 1.1, r * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      // Body: a short black cylinder, its top a brass ring round the lens.
      g.fillStyle = '#111419';
      g.fillRect(-r, -r * 0.55, r * 2, r * 0.55);
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.38, 0, 0, Math.PI);
      g.fill();
      g.fillStyle = '#8a6a3c';
      g.beginPath();
      g.ellipse(0, -r * 0.55, r, r * 0.38, 0, 0, Math.PI * 2);
      g.fill();
      const glass = g.createLinearGradient(-r, -r * 0.9, r, -r * 0.2);
      glass.addColorStop(0, 'rgba(230, 245, 245, 0.85)');
      glass.addColorStop(1, 'rgba(90, 120, 130, 0.6)');
      g.fillStyle = glass;
      g.beginPath();
      g.ellipse(0, -r * 0.55, r * 0.78, r * 0.29, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    const mid = top + desk.depth * 0.6;
    if (!phone) {
      pencil(px + pw * 0.34, mid + desk.depth * 0.1, Math.max(60, w * 0.07), -0.07);
      loupe(px + pw * 0.68, mid, Math.max(12, w * 0.012));
    } else {
      pencil(px + pw * 0.36, top + desk.depth * 0.66, w * 0.16, -0.06);
      loupe(px + pw * 0.68, top + desk.depth * 0.62, 9);
    }

    // A red work lamp at the desk's end.
    if (lamp) {
      const L = lamp;
      const s = Math.max(1, h / 900);
      const head: P = { x: L.x - 34 * s, y: L.y - 120 * s };
      g.fillStyle = '#0c0f14';
      g.beginPath();
      g.ellipse(L.x, L.y, 22 * s, 6 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#151a22';
      g.lineWidth = 4 * s;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(L.x, L.y - 3 * s);
      g.lineTo(L.x + 10 * s, L.y - 70 * s);
      g.lineTo(head.x + 8 * s, head.y + 4 * s);
      g.stroke();
      g.strokeStyle = 'rgba(255, 120, 100, 0.35)';
      g.lineWidth = 1;
      g.stroke();
      // Shade, pointing down and in, its mouth glowing red.
      g.save();
      g.translate(head.x, head.y);
      g.rotate(-0.55);
      g.fillStyle = '#161b24';
      g.beginPath();
      g.moveTo(-9 * s, -14 * s);
      g.lineTo(9 * s, -14 * s);
      g.lineTo(20 * s, 14 * s);
      g.lineTo(-20 * s, 14 * s);
      g.closePath();
      g.fill();
      const mouth = g.createRadialGradient(0, 16 * s, 0, 0, 16 * s, 40 * s);
      mouth.addColorStop(0, 'rgba(255, 110, 80, 0.95)');
      mouth.addColorStop(0.25, 'rgba(255, 70, 45, 0.45)');
      mouth.addColorStop(1, 'rgba(255, 70, 45, 0)');
      g.fillStyle = mouth;
      g.beginPath();
      g.arc(0, 16 * s, 40 * s, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ff8a6a';
      g.beginPath();
      g.ellipse(0, 14 * s, 19 * s, 3 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // The desk's far left end melts into the dark.
    if (!phone) {
      const fade = g.createLinearGradient(w * 0.3, 0, px - w * 0.02, 0);
      fade.addColorStop(0, 'rgba(6, 8, 15, 1)');
      fade.addColorStop(1, 'rgba(6, 8, 15, 0)');
      g.fillStyle = fade;
      g.fillRect(left - 1, top - 2, px - w * 0.02 - left + 1, desk.depth + desk.edge + 3);
    }
  };

  /** Where a point of a plate's emulsion lands on screen (before the lean). */
  const onScreen = (index: number, u: number, v: number): P => {
    const b = boxes[index];
    const lx = emulsion.x + u * emulsion.w - b.w / 2;
    const ly = emulsion.y + v * emulsion.h - b.h / 2;
    const c = Math.cos(b.rot);
    const s = Math.sin(b.rot);
    return { x: b.x + b.w / 2 + lx * c - ly * s, y: b.y + b.h / 2 + lx * s + ly * c };
  };

  /** A grease-pencil ring: a little more than once round, uneven, waxy. */
  const ring = (
    x: number,
    y: number,
    r: number,
    progress: number,
    seed: number,
    dashed: boolean,
    boost: number
  ) => {
    if (progress <= 0) return;
    const turns = dashed ? 1 : 1.12;
    const start = -1.9 + seed * 1.3;
    const n = 54;
    const until = Math.max(2, Math.round(n * progress));
    const path = () => {
      ctx.beginPath();
      for (let i = 0; i <= until; i++) {
        const a = start + (i / n) * Math.PI * 2 * turns;
        const wobble = 1 + 0.07 * Math.sin(a * 2 + seed * 3) + 0.05 * (i / n);
        const px = x + Math.cos(a) * r * wobble * 1.08;
        const py = y + Math.sin(a) * r * wobble * 0.94;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    };
    const lw = Math.max(1.6, r * 0.2) * (1 + boost * 0.5);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) {
      ctx.setLineDash([lw * 1.6, lw * 1.9]);
      ctx.globalAlpha = 0.55 + boost * 0.35;
      ctx.strokeStyle = accent;
      ctx.lineWidth = lw * 0.8;
      path();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      return;
    }
    if (boost > 0.02) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 10 * boost;
    }
    ctx.strokeStyle = accent;
    ctx.lineWidth = lw;
    path();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    // Wax drags: a lighter, thinner pass just off the first.
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = '#ffd2a8';
    ctx.lineWidth = lw * 0.35;
    ctx.save();
    ctx.translate(-lw * 0.18, -lw * 0.18);
    path();
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  const resize = (width: number, height: number, ratio: number, scr: number) => {
    w = width;
    h = height;
    dpr = ratio;
    screen = scr;
    layout();
    makeSky();
    renderMilky();
    renderSprite();
    renderDome();
    renderPlate(0);
    renderPlate(1);
    renderFore();
  };

  const step = (dt: number) => {
    t += dt;
    const k = 1 - Math.exp(-dt * 3);
    lean.x += (leanTo.x - lean.x) * k;
    lean.y += (leanTo.y - lean.y) * k;
    const ek = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < NINE; i++) {
      let target = 0;
      if (near) {
        const a = onScreen(0, nine[i].u, nine[i].v);
        const b = onScreen(1, nine[i].u, nine[i].v);
        const fx = lean.x * depthOf('fore');
        const fy = lean.y * depthOf('fore');
        const d = Math.min(
          Math.hypot(near.x - (a.x + fx), near.y - (a.y + fy)),
          Math.hypot(near.x - (b.x + fx), near.y - (b.y + fy))
        );
        const reach = boxes[0].w * 0.16;
        target = d < reach ? 1 - d / reach : 0;
      }
      emph[i] += (target - emph[i]) * ek;
    }
  };

  /** How far each layer moves for a full lean, in CSS pixels. */
  const depthOf = (layer: 'sky' | 'dome' | 'fore') => {
    const unit = phone ? 4 : 9;
    return layer === 'sky' ? unit * 0.3 : layer === 'dome' ? unit * 0.55 : unit;
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The sky behind everything.
    const sx = lean.x * depthOf('sky');
    const sy = lean.y * depthOf('sky');
    const skyGrad = ctx.createLinearGradient(0, 0, 0, slit.bottom);
    skyGrad.addColorStop(0, '#121d4a');
    skyGrad.addColorStop(1, '#26387a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);
    const rot = t * SKY_TURN;
    ctx.save();
    ctx.translate(pole.x + sx, pole.y + sy);
    ctx.rotate(rot);
    const size = milky.width / milkyScale;
    ctx.drawImage(milky, -size / 2, -size / 2, size, size);
    ctx.restore();
    const spr = 64;
    for (const s of skyStars) {
      const a = s.a + rot;
      const x = pole.x + sx + Math.cos(a) * s.d;
      const y = pole.y + sy + Math.sin(a) * s.d;
      if (x < skyBox.x0 || x > skyBox.x1 || y < skyBox.y0 || y > skyBox.y1) continue;
      const twinkle = s.b > 0.7 ? 0.78 + 0.22 * Math.sin(t * (1.3 + s.tw * 0.4) + s.tw * 5) : 1;
      const alpha = s.b * twinkle;
      if (s.size > 1.3) {
        const r = s.size * 2.8;
        ctx.globalAlpha = alpha * 0.7;
        ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
        ctx.fillStyle = s.warm ? '#fff1dc' : '#f3f6ff';
        ctx.beginPath();
        ctx.arc(x, y, s.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = s.warm
          ? `rgba(255, 238, 218, ${Math.min(1, alpha * 1.3)})`
          : `rgba(232, 238, 255, ${Math.min(1, alpha * 1.3)})`;
        ctx.fillRect(x - s.size / 2, y - s.size / 2, s.size, s.size);
      }
    }
    ctx.globalAlpha = 1;

    // The dome, then the desk and plates.
    const dx = lean.x * depthOf('dome');
    const dy = lean.y * depthOf('dome');
    ctx.drawImage(dome, -PAD + dx, -PAD + dy, w + PAD * 2, h + PAD * 2);
    const fx = lean.x * depthOf('fore');
    const fy = lean.y * depthOf('fore');
    ctx.drawImage(fore, -PAD + fx, -PAD + fy, w + PAD * 2, h + PAD * 2);

    // The rings.
    const r = Math.max(6.5, boxes[0].w * 0.052);
    ctx.save();
    ctx.translate(fx, fy);
    for (let i = 0; i < NINE; i++) {
      const at = RING_START + i * RING_GAP;
      const p1 = easeOut(clamp01((t - at) / RING_DRAW));
      const p2 = easeOut(clamp01((t - at - RING_ECHO) / RING_DRAW));
      const a = onScreen(0, nine[i].u, nine[i].v);
      const b = onScreen(1, nine[i].u, nine[i].v);
      ring(b.x, b.y, r, p2, i * 0.37 + 0.5, true, emph[i]);
      ring(a.x, a.y, r, p1, i * 0.37, false, emph[i]);
    }
    ctx.restore();
  };

  const scene: Scene = {
    resize,
    step,
    draw,
    pointer: (x, y) => {
      leanTo.x = Math.max(-1, Math.min(1, (x / w - 0.5) * 2));
      leanTo.y = Math.max(-1, Math.min(1, (y / h - 0.5) * 2));
      near = { x, y };
    },
    pointerOut: () => {
      leanTo.x = 0;
      leanTo.y = 0;
      near = null;
    },
    stillAt: RING_START + (NINE - 1) * RING_GAP + RING_ECHO + RING_DRAW + 0.3,
  };

  return play(canvas, scene, options);
};
