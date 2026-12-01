import { mulberry, ramp, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option D, "The archive": a plate archive at night. A long drawer is
 * pulled out of a wall of plate cabinets, its glass plates standing on edge
 * in paper sleeves, one behind another, under a hanging lamp. One plate,
 * from 1950, is lifted out of its sleeve and held up to the light: its glass
 * is a negative of the sky, dark stars on pale glass, and on it nine points
 * in a short row light amber one after another.
 *
 * The verb is "lift a plate to the light and look". The pointer lifts the
 * plate under it out of its sleeve, and the one held before settles back;
 * each plate holds its own sky, and only the 1950 plate has the nine. Left
 * alone (or once the pointer leaves) the 1950 plate comes back up.
 */

/** Seconds in one turn of the nine points lighting, holding and fading. */
const CYCLE = 9;
/** How fast a plate rises and settles (per second, eased). */
const LIFT_RATE = 2.6;
/** How long the pointer must rest on a sleeve before its plate comes up. */
const DWELL = 0.14;

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerp(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** A colour as "r, g, b", for rgba() at an opacity. */
const css = (c: RGB) => c.map((v) => Math.round(v)).join(', ');

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

interface Sleeve {
  /** Centre of its face, its top edge, its width. */
  x: number;
  top: number;
  w: number;
  /** How the lamp falls on its top edge, 0–1. */
  light: number;
  /** How yellowed its paper is, 0–1. */
  age: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const createDrawer: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const black: RGB = [0, 0, 0];
  const white: RGB = [255, 255, 255];

  const wall = lerp(ground, black, 0.3);
  const woodDark = lerp(ground, accent, 0.14);
  const woodLit = lerp(ground, accent, 0.46);
  const paperDark = lerp(ground, text, 0.2);
  const paperLit = lerp(text, accent, 0.16);
  const brass = lerp(accent, text, 0.3);
  const metal = lerp(ground, ink2, 0.3);
  const warm = lerp(text, accent, 0.4);
  const bulb = lerp(text, accent, 0.12);
  const glassHi = lerp(lerp(text, ink2, 0.12), accent, 0.05);
  const glassLo = lerp(text, ink2, 0.34);
  const emulsion = lerp(ground, ink2, 0.15);
  const inkLine = lerp(ground, ink2, 0.35);
  const amber = css(accent);
  const core = css(lerp(accent, white, 0.6));

  let width = 0;
  let height = 0;
  let screen = 0;
  let dpr = 1;
  let phone = false;
  let ok = false;

  // The drawer, in the canvas's CSS pixels.
  let cx = 0;
  /** The drawer's front width, and the unit most sizes follow. */
  let wf = 0;
  /** How much smaller the drawer's back is, and how far right it sits. */
  const sb = 0.86;
  let skew = 0;
  let wallT = 0;
  let rimFront = 0;
  let rimBack = 0;
  let faceH = 0;
  let topBack = 0;
  let topFront = 0;
  let strip = 0;
  let sleeves: Sleeve[] = [];
  let plate1950 = 0;
  let single = 0;
  let galaxy = 0;
  /** Where a plate is held, up in the light. */
  let held: Rect = { x: 0, y: 0, w: 0, h: 0 };
  let lamp = { x: 0, y: 0, w: 0, h: 0 };
  let light = { x: 0, y: 0, rx: 1, ry: 1 };

  const back = document.createElement('canvas');
  const veil = document.createElement('canvas');
  const plates = new Map<number, HTMLCanvasElement>();

  let time = 0;
  let lifts: number[] = [];
  let chosen = 0;
  let candidate = -1;
  let dwell = 0;
  let pointer: { x: number; y: number } | null = null;
  /** Seconds the 1950 plate has been held up, for its nine points. */
  let shown = 0;

  /** How much of the lamp reaches (x, y), 0–1. */
  const lit = (x: number, y: number) => {
    const dx = (x - light.x) / light.rx;
    const dy = (y - light.y) / light.ry;
    return Math.exp(-(dx * dx + dy * dy));
  };

  const layout = () => {
    phone = width < 768;
    ok = width > 40 && height > 40;
    plates.clear();
    if (!ok) return;

    let n: number;
    let plateTop: number;
    let ph: number;
    let shadeBottom: number;
    let shadeH: number;
    if (phone) {
      const s = Math.min(screen, height);
      cx = width * 0.5;
      wf = Math.min(width * 0.64, s * 0.34);
      ph = s * 0.15;
      plateTop = s * 0.088;
      topBack = s * 0.25;
      topFront = s * 0.298;
      rimFront = s * 0.327;
      faceH = s * 0.038;
      shadeBottom = s * 0.074;
      shadeH = s * 0.026;
      n = 9;
    } else {
      cx = width * 0.775;
      wf = Math.min(width * 0.36, height * 0.6);
      ph = wf * 0.64;
      plateTop = height * 0.18;
      rimFront = height * 0.85;
      faceH = wf * 0.16;
      topFront = rimFront - wf * 0.24;
      topBack = topFront - Math.min(height * 0.15, wf * 0.3);
      shadeBottom = plateTop - height * 0.05;
      shadeH = height * 0.06;
      n = 12;
    }
    // The held plate stays clear of the sleeves' tops.
    ph = Math.max(10, Math.min(ph, topBack - plateTop - (phone ? 8 : 24)));
    const pw = ph * 1.25;
    skew = wf * 0.14;
    wallT = wf * 0.028;
    strip = (topFront - topBack) / (n - 1);
    const stick = rimFront - topFront;
    rimBack = topBack + stick * sb;
    held = { x: cx - wf * 0.02 - pw / 2, y: plateTop, w: pw, h: ph };
    lamp = phone
      ? { x: width * 0.55, y: shadeBottom, w: pw * 0.3, h: shadeH }
      : { x: held.x + pw * 0.58, y: shadeBottom, w: pw * 0.4, h: shadeH };
    light = {
      x: lamp.x,
      y: shadeBottom + (rimFront - shadeBottom) * 0.62,
      rx: wf * 0.78,
      ry: wf * 0.95,
    };

    const random = mulberry(1889);
    sleeves = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      const s = sb + (1 - sb) * t;
      const x = cx + skew * (1 - t) + (random() - 0.5) * wf * 0.012;
      const top = topBack + (topFront - topBack) * t + (random() - 0.5) * strip * 0.35;
      return { x, top, w: wf * 0.9 * s, light: lit(x, top), age: random() * random() };
    });
    plate1950 = n - 4;
    single = 2;
    galaxy = 4;
    if (lifts.length !== n) {
      lifts = Array.from({ length: n }, () => 0);
      chosen = plate1950;
    }
    drawBack();
    drawVeil();
  };

  const prepare = (c: HTMLCanvasElement, scale = 1) => {
    c.width = Math.max(1, Math.round(width * dpr * scale));
    c.height = Math.max(1, Math.round(height * dpr * scale));
    const g = c.getContext('2d');
    g?.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    return g;
  };

  /** The room, the cabinets, the lamp and its light: drawn once per size. */
  const drawBack = () => {
    const g = prepare(back);
    if (!g) return;
    const fill = g.createLinearGradient(0, 0, 0, height);
    fill.addColorStop(0, `rgb(${css(lerp(wall, black, 0.2))})`);
    fill.addColorStop(1, `rgb(${css(wall)})`);
    g.fillStyle = fill;
    g.fillRect(0, 0, width, height);

    // The wall of plate cabinets, with the open drawer's slot in it.
    const bcx = cx + skew;
    const pad = wf * 0.012;
    const frame = wf * 0.03;
    const hole: Rect = {
      x: bcx - (wf * sb) / 2 - wallT * sb - pad,
      y: topBack - wf * 0.05,
      w: wf * sb + 2 * wallT * sb + 2 * pad,
      h: rimBack + faceH * sb - (topBack - wf * 0.05),
    };
    const cw = hole.w + 2 * frame;
    const rh = hole.h + 2 * frame;
    g.fillStyle = `rgb(${css(lerp(woodDark, black, 0.45))})`;
    for (let c = -3; c <= 3; c++) {
      for (let r = -6; r <= 4; r++) {
        const x = hole.x - frame + c * cw;
        const y = hole.y - frame + r * rh;
        if (x > width || x + cw < 0 || y > height || y + rh < 0) continue;
        g.fillStyle = `rgb(${css(lerp(woodDark, black, 0.5))})`;
        g.fillRect(x, y, cw, rh);
        if (c === 0 && r === 0) {
          g.fillStyle = `rgb(${css(lerp(ground, black, 0.6))})`;
          g.fillRect(hole.x, hole.y, hole.w, hole.h);
          continue;
        }
        drawCabinetDrawer(
          g,
          x + frame * 0.45,
          y + frame * 0.45,
          cw - frame * 0.9,
          rh - frame * 0.9
        );
      }
    }

    // The light falling from the lamp.
    const spread = wf * 0.62;
    const cone = g.createLinearGradient(0, lamp.y, 0, rimFront);
    cone.addColorStop(0, `rgba(${css(warm)}, 0.13)`);
    cone.addColorStop(0.7, `rgba(${css(warm)}, 0.04)`);
    cone.addColorStop(1, `rgba(${css(warm)}, 0)`);
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(lamp.x - lamp.w * 0.46, lamp.y);
    g.lineTo(lamp.x + lamp.w * 0.46, lamp.y);
    g.lineTo(lamp.x + spread, rimFront);
    g.lineTo(lamp.x - spread, rimFront);
    g.closePath();
    g.fill();

    // The lamp: its cord, its shade, and the bulb's glow under it.
    const shadeTop = lamp.y - lamp.h;
    g.strokeStyle = `rgb(${css(metal)})`;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(lamp.x, -2);
    g.lineTo(lamp.x, shadeTop);
    g.stroke();
    const shade = g.createLinearGradient(lamp.x - lamp.w / 2, 0, lamp.x + lamp.w / 2, 0);
    shade.addColorStop(0, `rgb(${css(lerp(metal, black, 0.4))})`);
    shade.addColorStop(0.38, `rgb(${css(lerp(metal, text, 0.22))})`);
    shade.addColorStop(1, `rgb(${css(lerp(metal, black, 0.55))})`);
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(lamp.x - lamp.w * 0.13, shadeTop);
    g.lineTo(lamp.x + lamp.w * 0.13, shadeTop);
    g.quadraticCurveTo(lamp.x + lamp.w * 0.3, lamp.y - lamp.h * 0.35, lamp.x + lamp.w / 2, lamp.y);
    g.lineTo(lamp.x - lamp.w / 2, lamp.y);
    g.quadraticCurveTo(
      lamp.x - lamp.w * 0.3,
      lamp.y - lamp.h * 0.35,
      lamp.x - lamp.w * 0.13,
      shadeTop
    );
    g.fill();
    const glowR = lamp.w * 1.3;
    const glow = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, glowR);
    glow.addColorStop(0, `rgba(${css(bulb)}, 0.55)`);
    glow.addColorStop(0.3, `rgba(${css(warm)}, 0.16)`);
    glow.addColorStop(1, `rgba(${css(warm)}, 0)`);
    g.fillStyle = glow;
    g.fillRect(lamp.x - glowR, lamp.y - glowR * 0.2, glowR * 2, glowR * 1.2);
    g.fillStyle = `rgb(${css(lerp(bulb, warm, 0.35))})`;
    g.beginPath();
    g.ellipse(lamp.x, lamp.y, lamp.w / 2, Math.max(0.5, lamp.w * 0.07), 0, 0, Math.PI * 2);
    g.fill();
  };

  /** One closed cabinet drawer: a panel, a card holder and a pull. */
  const drawCabinetDrawer = (
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    const l = Math.min(1, lit(x + w / 2, y + h / 2) * 0.62 + 0.04);
    const wood = lerp(woodDark, woodLit, l);
    const face = g.createLinearGradient(0, y, 0, y + h);
    face.addColorStop(0, `rgb(${css(lerp(wood, warm, 0.06 * l))})`);
    face.addColorStop(1, `rgb(${css(lerp(wood, black, 0.25))})`);
    g.fillStyle = face;
    g.fillRect(x, y, w, h);
    g.fillStyle = `rgba(${css(warm)}, ${0.22 * l})`;
    g.fillRect(x, y, w, 1);
    g.fillStyle = `rgba(0, 0, 0, 0.35)`;
    g.fillRect(x, y + h - 1.5, w, 1.5);
    // Card holder, with its card.
    const hw = w * 0.15;
    const hh = h * 0.15;
    const hx = x + w / 2 - hw / 2;
    const hy = y + h * 0.2;
    g.fillStyle = `rgb(${css(lerp(lerp(woodDark, brass, 0.75), black, 0.6 - 0.5 * l))})`;
    g.fillRect(hx, hy, hw, hh);
    g.fillStyle = `rgb(${css(lerp(paperDark, paperLit, l * 0.8))})`;
    g.fillRect(hx + hw * 0.08, hy + hh * 0.15, hw * 0.84, hh * 0.7);
    g.strokeStyle = `rgba(${css(inkLine)}, 0.7)`;
    g.lineWidth = Math.max(0.6, hh * 0.08);
    g.beginPath();
    g.moveTo(hx + hw * 0.2, hy + hh * 0.5);
    g.lineTo(hx + hw * 0.62, hy + hh * 0.5);
    g.stroke();
    // Cup pull.
    const pw = w * 0.11;
    const py = y + h * 0.56;
    g.fillStyle = `rgb(${css(lerp(lerp(woodDark, brass, 0.8), black, 0.55 - 0.45 * l))})`;
    g.beginPath();
    g.ellipse(x + w / 2, py, pw / 2, Math.max(0.5, h * 0.09), 0, 0, Math.PI);
    g.closePath();
    g.fill();
  };

  /** The dark at the room's edges, over everything: drawn once per size. */
  const drawVeil = () => {
    const g = prepare(veil, 0.5);
    if (!g) return;
    g.clearRect(0, 0, width, height);
    g.save();
    const cy = light.y - (rimFront - lamp.y) * 0.22;
    g.translate(light.x, cy);
    g.scale(1, 1.3);
    const r = wf * 1.55;
    const v = g.createRadialGradient(0, 0, wf * 0.3, 0, 0, r);
    v.addColorStop(0, `rgba(${css(ground)}, 0)`);
    v.addColorStop(0.45, `rgba(${css(ground)}, 0.22)`);
    v.addColorStop(1, `rgba(${css(ground)}, 0.9)`);
    g.fillStyle = v;
    g.fillRect(-width * 2, -height * 2, width * 4, height * 4);
    g.restore();
  };

  /** Plate `i` as it looks held up: its negative sky, drawn once. */
  const plateImage = (i: number) => {
    const have = plates.get(i);
    if (have) return have;
    const c = document.createElement('canvas');
    const { w, h } = held;
    const scale = Math.min(dpr, 2);
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const g = c.getContext('2d');
    if (!g) return c;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    const random = mulberry(31 + i * 97);
    const glass = g.createLinearGradient(0, 0, w, h);
    glass.addColorStop(0, `rgb(${css(glassHi)})`);
    glass.addColorStop(1, `rgb(${css(glassLo)})`);
    g.fillStyle = glass;
    g.fillRect(0, 0, w, h);
    // The exposed sky, inside a clear border.
    const b = w * 0.045;
    g.fillStyle = `rgba(${css(emulsion)}, 0.1)`;
    g.fillRect(b, b, w - 2 * b, h - 2 * b);
    for (let k = 0; k < 5; k++) {
      const x = b + random() * (w - 2 * b);
      const y = b + random() * (h - 2 * b);
      const r = w * (0.15 + random() * 0.25);
      const m = g.createRadialGradient(x, y, 0, x, y, r);
      m.addColorStop(0, `rgba(${css(emulsion)}, ${0.04 + random() * 0.04})`);
      m.addColorStop(1, `rgba(${css(emulsion)}, 0)`);
      g.fillStyle = m;
      g.fillRect(b, b, w - 2 * b, h - 2 * b);
    }
    if (i === galaxy) {
      g.save();
      g.translate(b + (w - 2 * b) * 0.3, b + (h - 2 * b) * 0.62);
      g.rotate(-0.5);
      g.scale(1, 0.38);
      const r = w * 0.07;
      const m = g.createRadialGradient(0, 0, 0, 0, 0, r);
      m.addColorStop(0, `rgba(${css(emulsion)}, 0.55)`);
      m.addColorStop(1, `rgba(${css(emulsion)}, 0)`);
      g.fillStyle = m;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
    // Stars are dark on a negative; the bright ones are bigger discs.
    const unit = w / 400;
    const count = Math.round(((w - 2 * b) * (h - 2 * b)) / (440 * unit * unit));
    for (let k = 0; k < count; k++) {
      const x = b + random() * (w - 2 * b);
      const y = b + random() * (h - 2 * b);
      const bright = Math.pow(random(), 7);
      const r = (0.45 + bright * 3.4 + random() * 0.3) * unit;
      g.fillStyle = `rgba(${css(emulsion)}, ${0.45 + bright * 0.5 + random() * 0.15})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      if (bright > 0.35) {
        g.strokeStyle = `rgba(${css(emulsion)}, 0.16)`;
        g.lineWidth = unit * 0.8;
        g.beginPath();
        g.arc(x, y, r * 2.1, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // What was caught once: dark points like the stars, which the figure lights.
    for (const p of pointsOn(i)) {
      g.fillStyle = `rgba(${css(emulsion)}, 0.9)`;
      g.beginPath();
      g.arc(p.x * w, p.y * h, 1.15 * unit, 0, Math.PI * 2);
      g.fill();
    }
    // The plate's paper label, on the clear border.
    const lw = w * 0.2;
    const lh = Math.max(3, w * 0.034);
    const lx = b * 0.9;
    const ly = h - b * 0.25 - lh;
    g.fillStyle = `rgb(${css(lerp(paperLit, white, 0.25))})`;
    g.fillRect(lx, ly, lw, lh);
    g.strokeStyle = `rgba(${css(inkLine)}, 0.85)`;
    g.lineWidth = Math.max(0.6, lh * 0.12);
    g.beginPath();
    g.moveTo(lx + lw * 0.1, ly + lh * 0.55);
    g.bezierCurveTo(
      lx + lw * 0.25,
      ly + lh * 0.2,
      lx + lw * 0.35,
      ly + lh * 0.8,
      lx + lw * 0.5,
      ly + lh * 0.45
    );
    g.lineTo(lx + lw * 0.78, ly + lh * 0.5);
    g.stroke();
    plates.set(i, c);
    return c;
  };

  /** The points on plate `i` seen on no other plate, as fractions of it. */
  const pointsOn = (i: number) => {
    if (i === single) return [{ x: 0.7, y: 0.34 }];
    if (i !== plate1950) return [];
    return Array.from({ length: 9 }, (_, j) => ({
      x: 0.5 + 0.05 * j,
      y: 0.37 - 0.017 * j,
    }));
  };

  /** Plate `i`'s place for a lift of `p`: in its sleeve, rising, held. */
  const plateAt = (i: number, p: number) => {
    const s = sleeves[i];
    const w = s.w * 0.92;
    const h = w / 1.25;
    const slot: Rect = { x: s.x - w / 2, y: s.top + w * 0.03, w, h };
    const out = Math.min(slot.h * 0.8, slot.y - held.y - held.h * 0.2);
    const rise = smooth(p / 0.4);
    const up: Rect = { ...slot, y: slot.y - Math.max(0, out) * rise };
    const r = smooth((p - 0.4) / 0.6);
    const lerpN = (a: number, b: number) => a + (b - a) * r;
    return {
      x: lerpN(up.x + up.w / 2, held.x + held.w / 2),
      y: lerpN(up.y + up.h / 2, held.y + held.h / 2),
      w: lerpN(up.w, held.w),
      h: lerpN(up.h, held.h),
      turn: r,
    };
  };

  const drawPlate = (i: number) => {
    const p = lifts[i];
    const at = plateAt(i, p);
    const s = sleeves[i];
    const sway = at.turn;
    ctx.save();
    // Whatever is still in the sleeve stays hidden by it.
    ctx.beginPath();
    ctx.rect(0, 0, width, s.top);
    ctx.clip();
    ctx.translate(at.x, at.y + sway * Math.sin(time * 0.9) * 1.5);
    ctx.rotate(sway * (-0.035 + 0.006 * Math.sin(time * 0.7)));
    const sc = at.w / held.w;
    // The glass's thickness, under its face.
    ctx.fillStyle = `rgba(${css(lerp(ground, ink2, 0.45))}, 0.95)`;
    ctx.fillRect(-at.w / 2, -at.h / 2 + 2.5 * sc, at.w, at.h);
    ctx.drawImage(plateImage(i), -at.w / 2, -at.h / 2, at.w, at.h);
    // The lamp on its face, brightest at the top.
    const sheen = ctx.createLinearGradient(0, -at.h / 2, 0, at.h / 2);
    sheen.addColorStop(0, `rgba(${css(warm)}, ${0.2 * sway})`);
    sheen.addColorStop(0.6, `rgba(${css(warm)}, 0)`);
    sheen.addColorStop(1, `rgba(0, 0, 0, ${0.1 + 0.25 * (1 - sway)})`);
    ctx.fillStyle = sheen;
    ctx.fillRect(-at.w / 2, -at.h / 2, at.w, at.h);
    ctx.strokeStyle = `rgba(${css(white)}, 0.32)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(-at.w / 2 + 0.5, -at.h / 2 + 0.5, at.w - 1, at.h - 1);
    ctx.fillStyle = `rgba(${css(bulb)}, ${0.35 + 0.4 * sway})`;
    ctx.fillRect(-at.w / 2, -at.h / 2, at.w, 1.2);

    // The points: lit one after another while the plate is held up.
    const points = pointsOn(i);
    if (points.length && sway > 0.9) {
      const ct = i === plate1950 ? shown % CYCLE : 1e3;
      points.forEach((pt, j) => {
        const b =
          i === plate1950
            ? ramp(ct, 0.35 + 0.2 * j, 0.5 + 0.2 * j) * (1 - ramp(ct, 6.9, 8.8))
            : 0.75;
        if (b < 0.01) return;
        const x = (pt.x - 0.5) * at.w;
        const y = (pt.y - 0.5) * at.h;
        const glowR = at.w * 0.028 * (0.6 + 0.4 * b);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowR);
        glow.addColorStop(0, `rgba(${amber}, ${0.7 * b})`);
        glow.addColorStop(1, `rgba(${amber}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${core}, ${Math.min(1, b * 1.3)})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.8, at.w * 0.0055 * (0.7 + 0.4 * b)), 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  };

  const drawSleeve = (i: number) => {
    const s = sleeves[i];
    const x0 = s.x - s.w / 2;
    const x1 = s.x + s.w / 2;
    const bottom = rimFront + faceH;
    const l = s.light;
    const paper = lerp(
      lerp(paperDark, paperLit, Math.min(1, l * 1.05)),
      lerp(accent, ground, 0.4),
      s.age * 0.22
    );

    // The shadow this sleeve casts on the one behind it.
    if (i > 0) {
      const sh = strip * 1.1;
      const shadow = ctx.createLinearGradient(0, s.top - sh, 0, s.top);
      shadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
      shadow.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
      ctx.fillStyle = shadow;
      ctx.fillRect(x0, s.top - sh, s.w, sh);
    }

    const corner = Math.min(s.w * 0.012, 3);
    ctx.beginPath();
    ctx.moveTo(x0, bottom);
    ctx.lineTo(x0, s.top + corner);
    ctx.quadraticCurveTo(x0, s.top, x0 + corner, s.top);
    ctx.lineTo(x1 - corner, s.top);
    ctx.quadraticCurveTo(x1, s.top, x1, s.top + corner);
    ctx.lineTo(x1, bottom);
    ctx.closePath();
    const face = ctx.createLinearGradient(0, s.top, 0, s.top + Math.max(strip * 3, 6));
    face.addColorStop(0, `rgb(${css(paper)})`);
    face.addColorStop(1, `rgb(${css(lerp(paper, black, 0.42))})`);
    ctx.fillStyle = face;
    ctx.fill();

    // A sleeve whose plate is out gapes a little at the top.
    if (lifts[i] > 0.02) {
      ctx.fillStyle = `rgba(0, 0, 0, ${0.5 * Math.min(1, lifts[i] * 4)})`;
      ctx.fillRect(x0 + corner, s.top, s.w - corner * 2, Math.max(1.5, strip * 0.22));
    }

    // The top edge, catching the lamp.
    ctx.fillStyle = `rgba(${css(lerp(paperLit, white, 0.3))}, ${0.25 + 0.55 * l})`;
    ctx.fillRect(x0 + corner, s.top, s.w - corner * 2, 1);

    // The sleeve's label, written by hand.
    const lh = Math.max(2, Math.min(strip * 0.42, s.w * 0.04));
    const lx = x0 + s.w * 0.07;
    const ly = s.top + Math.max(1.5, strip * 0.2);
    const lw = s.w * 0.2;
    ctx.fillStyle = `rgb(${css(lerp(paper, white, 0.35 * l + 0.05))})`;
    ctx.fillRect(lx, ly, lw, lh);
    ctx.strokeStyle = `rgba(${css(inkLine)}, ${0.35 + 0.4 * l})`;
    ctx.lineWidth = Math.max(0.6, lh * 0.22);
    ctx.beginPath();
    ctx.moveTo(lx + lw * 0.1, ly + lh * 0.55);
    ctx.lineTo(lx + lw * (0.45 + 0.35 * ((i * 37) % 10) * 0.1), ly + lh * 0.55);
    ctx.stroke();
  };

  /** The drawer's sides, behind the sleeves that stand nearer than them. */
  const drawDrawerSides = () => {
    const bcx = cx + skew;
    const fl = cx - wf / 2;
    const fr = cx + wf / 2;
    const bl = bcx - (wf * sb) / 2;
    const br = bcx + (wf * sb) / 2;
    const l = lit(cx, rimFront);

    // The right side's outside, in shade.
    ctx.fillStyle = `rgb(${css(lerp(woodDark, black, 0.3))})`;
    ctx.beginPath();
    ctx.moveTo(fr + wallT, rimFront);
    ctx.lineTo(br + wallT * sb, rimBack);
    ctx.lineTo(br + wallT * sb, rimBack + faceH * sb);
    ctx.lineTo(fr + wallT, rimFront + faceH);
    ctx.closePath();
    ctx.fill();

    // The sides' top edges, lit.
    const edge = `rgb(${css(lerp(woodDark, lerp(woodLit, warm, 0.25), Math.min(1, l * 1.1)))})`;
    ctx.fillStyle = edge;
    for (const [f, b, o] of [
      [fl, bl, -1],
      [fr, br, 1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(f, rimFront);
      ctx.lineTo(f + o * wallT, rimFront);
      ctx.lineTo(b + o * wallT * sb, rimBack);
      ctx.lineTo(b, rimBack);
      ctx.closePath();
      ctx.fill();
    }
  };

  /** The drawer's front, over the sleeves' feet. */
  const drawDrawerFront = () => {
    const fl = cx - wf / 2;
    const fr = cx + wf / 2;
    const l = lit(cx, rimFront);

    const x0 = fl - wallT;
    const x1 = fr + wallT;
    const shadow = ctx.createLinearGradient(0, rimFront + faceH, 0, rimFront + faceH * 2.2);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(x0, rimFront + faceH, x1 - x0 + wallT, faceH * 1.2);
    const face = ctx.createLinearGradient(0, rimFront, 0, rimFront + faceH);
    face.addColorStop(0, `rgb(${css(lerp(woodDark, woodLit, Math.min(1, l * 0.95)))})`);
    face.addColorStop(1, `rgb(${css(lerp(woodDark, woodLit, l * 0.45))})`);
    ctx.fillStyle = face;
    ctx.fillRect(x0, rimFront, x1 - x0, faceH);
    ctx.fillStyle = `rgba(${css(lerp(warm, white, 0.2))}, ${0.5 * l})`;
    ctx.fillRect(x0, rimFront, x1 - x0, 1.2);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = 1;
    const inset = faceH * 0.12;
    ctx.strokeRect(x0 + inset, rimFront + inset, x1 - x0 - inset * 2, faceH - inset * 2);

    // Its card holder and pull, in brass.
    const hw = wf * 0.19;
    const hh = faceH * 0.3;
    const hy = rimFront + faceH * 0.2;
    ctx.fillStyle = `rgb(${css(lerp(lerp(woodDark, brass, 0.85), black, 0.35 - 0.3 * l))})`;
    ctx.fillRect(cx - hw / 2, hy, hw, hh);
    ctx.fillStyle = `rgb(${css(lerp(paperDark, paperLit, l))})`;
    ctx.fillRect(cx - hw * 0.43, hy + hh * 0.16, hw * 0.86, hh * 0.68);
    ctx.strokeStyle = `rgba(${css(inkLine)}, 0.8)`;
    ctx.lineWidth = Math.max(0.7, hh * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.3, hy + hh * 0.52);
    ctx.bezierCurveTo(
      cx - hw * 0.15,
      hy + hh * 0.25,
      cx,
      hy + hh * 0.75,
      cx + hw * 0.12,
      hy + hh * 0.48
    );
    ctx.lineTo(cx + hw * 0.3, hy + hh * 0.5);
    ctx.stroke();
    const pull = ctx.createLinearGradient(0, rimFront + faceH * 0.62, 0, rimFront + faceH * 0.86);
    pull.addColorStop(0, `rgb(${css(lerp(brass, white, 0.25 * l))})`);
    pull.addColorStop(1, `rgb(${css(lerp(brass, black, 0.55))})`);
    ctx.fillStyle = pull;
    ctx.beginPath();
    ctx.ellipse(cx, rimFront + faceH * 0.62, wf * 0.075, Math.max(0.5, faceH * 0.2), 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  };

  /** The sleeve under the pointer, if it is over the drawer. */
  const sleeveAt = (x: number, y: number) => {
    if (y < topBack - strip || y > rimFront + faceH) return -1;
    if (Math.abs(x - (cx + skew * 0.5)) > wf * 0.55) return -1;
    for (let i = sleeves.length - 1; i >= 0; i--) {
      if (y >= sleeves[i].top - 1) return i;
    }
    return 0;
  };

  const scene: Scene = {
    // The 1950 plate held up, all nine points lit.
    stillAt: 3.9,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      time += dt;
      if (!ok) return;
      // A sleeve the pointer rests on brings its plate up.
      const over = pointer ? sleeveAt(pointer.x, pointer.y) : -1;
      if (over >= 0 && over !== chosen) {
        dwell = over === candidate ? dwell + dt : 0;
        candidate = over;
        if (dwell >= DWELL) chosen = over;
      } else {
        candidate = -1;
        dwell = 0;
      }
      const k = 1 - Math.exp(-dt * LIFT_RATE);
      lifts = lifts.map((v, i) => {
        const to = i === chosen ? 1 : 0;
        const next = v + (to - v) * k;
        return Math.abs(to - next) < 0.001 ? to : next;
      });
      shown = chosen === plate1950 && lifts[plate1950] > 0.96 ? shown + dt : 0;
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
      chosen = plate1950;
    },
    draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!ok) {
        ctx.fillStyle = `rgb(${css(ground)})`;
        ctx.fillRect(0, 0, width, height);
        return;
      }
      ctx.drawImage(back, 0, 0, width, height);

      // The light round a plate held up to the lamp.
      lifts.forEach((v, i) => {
        if (v < 0.3) return;
        const at = plateAt(i, v);
        const r = Math.max(at.w, at.h) * 0.85;
        const halo = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
        halo.addColorStop(0, `rgba(${css(warm)}, ${0.22 * at.turn})`);
        halo.addColorStop(1, `rgba(${css(warm)}, 0)`);
        ctx.fillStyle = halo;
        ctx.fillRect(at.x - r, at.y - r, r * 2, r * 2);
      });

      // The drawer's inside and its back.
      const bcx = cx + skew;
      ctx.fillStyle = `rgb(${css(lerp(woodDark, black, 0.55))})`;
      ctx.beginPath();
      ctx.moveTo(bcx - (wf * sb) / 2 - wallT * sb, rimBack - wallT * 0.6);
      ctx.lineTo(bcx + (wf * sb) / 2 + wallT * sb, rimBack - wallT * 0.6);
      ctx.lineTo(cx + wf / 2, rimFront);
      ctx.lineTo(cx - wf / 2, rimFront);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgb(${css(lerp(woodDark, woodLit, lit(bcx, rimBack) * 0.8))})`;
      ctx.fillRect(
        bcx - (wf * sb) / 2 - wallT * sb,
        rimBack - wallT * 0.6,
        wf * sb + 2 * wallT * sb,
        wallT * 0.6
      );

      drawDrawerSides();
      sleeves.forEach((_, i) => {
        drawSleeve(i);
        if (lifts[i] > 0.001) drawPlate(i);
      });

      // The held plate's shadow on the sleeves' tops.
      const up = lifts.reduce((m, v) => Math.max(m, v), 0);
      if (up > 0.5) {
        const sy = topBack + (topFront - topBack) * 0.35;
        ctx.save();
        ctx.translate(held.x + held.w / 2 + wf * 0.04, sy);
        ctx.scale(1, 0.22);
        const r = held.w * 0.55;
        const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        shade.addColorStop(0, `rgba(0, 0, 0, ${0.3 * smooth((up - 0.5) * 2)})`);
        shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shade;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }

      drawDrawerFront();
      ctx.drawImage(veil, 0, 0, width, height);
    },
  };

  return play(canvas, scene, options);
};
