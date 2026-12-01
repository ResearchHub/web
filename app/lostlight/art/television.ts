import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option O, "On the set": a television of the early 1950s in a dark
 * room, its screen the only strong light. A wooden cabinet on short splayed
 * legs, a round-cornered screen beside a grille of cloth and two big knobs,
 * rabbit-ear aerials on top; the screen's cold glow falls on the wall and
 * the floor, and a lamp out of sight warms the room's far side a little.
 *
 * On the screen, in black and white, a broadcast of the night sky over an
 * observatory: scan lines, a little curvature and darkening toward the
 * corners, a hum bar rolling slowly down, faint snow. The verb is "tune in
 * to it": every nine seconds nine bright points come up one after another
 * and flicker as the phosphor holds them, then fade; now and then the
 * picture slips its sync for a moment.
 *
 * The pointer's place across the set turns the tuning knob. Off tune the
 * picture rolls and tears under snow and the points are lost; in the window
 * at the middle it locks clear. Left alone, the set is tuned.
 */

const CYCLE = 9;
/** Where in its cycle the figure opens, so the first points come at once. */
const OPEN_AT = 0.2;
/** Seconds between the moments the picture slips its sync. */
const SLIP_EVERY = 15;
const SLIP_FOR = 0.35;
/** Snow tiles, cycled frame to frame. */
const SNOW_TILES = 4;
/** Horizontal strips the picture is drawn in, so it can tear. */
const STRIPS = 48;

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

/** Roughly normal, about -1.5 to 1.5. */
const gaussish = (random: () => number) => random() + random() + random() - 1.5;

/** A rounded rectangle's path. */
function roundRect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + k, y);
  c.lineTo(x + w - k, y);
  c.quadraticCurveTo(x + w, y, x + w, y + k);
  c.lineTo(x + w, y + h - k);
  c.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  c.lineTo(x + k, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - k);
  c.lineTo(x, y + k);
  c.quadraticCurveTo(x, y, x + k, y);
  c.closePath();
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Run {
  x: number;
  y: number;
  heading: number;
}

export const createTelevision: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);

  // The room: dark, cool, with a warm lamp somewhere off to the side.
  const wallTop = lerp(ground, BLACK, 0.35);
  const wallLow = lerp(ground, ink2, 0.1);
  const floorTop = lerp(ground, BLACK, 0.15);
  const floorLow = lerp(ground, BLACK, 0.45);
  const skirting = lerp(ground, ink2, 0.18);
  const lamp = lerp(accent, text, 0.25);
  // The cabinet: walnut, a brass trim, cream knobs.
  const woodLight = lerp(accent, BLACK, 0.5);
  const woodDark = lerp(accent, BLACK, 0.8);
  const brass = lerp(accent, text, 0.35);
  const bakelite = lerp(lerp(text, accent, 0.22), BLACK, 0.08);
  const bezel = lerp(BLACK, ground, 0.45);
  const cloth = lerp(lerp(accent, BLACK, 0.84), text, 0.04);
  // The picture: grey phosphor, cool, never pure black.
  const phosphor = lerp(text, ink2, 0.18);
  const picBlack = lerp(BLACK, ground, 0.55);
  const glowTint = lerp(ink2, text, 0.6);
  const pointCore = lerp(WHITE, accent, 0.14);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = OPEN_AT;
  let pointer: { x: number; y: number } | null = null;

  // The layout, set on resize.
  /** The cabinet's box, the floor's line, and the legs' height. */
  let cab: Box = { x: 0, y: 0, w: 1, h: 1 };
  let floorY = 0;
  let legH = 0;
  /** The screen's glass, in page pixels, and its corners' radius. */
  let glass: Box = { x: 0, y: 0, w: 1, h: 1 };
  let glassR = 0;
  /** The tuning knob, the volume knob. */
  let tuneKnob = { x: 0, y: 0, r: 1 };
  /** Where the pointer turns the dial: across this span of x. */
  let dialSpan = { min: 0, max: 1 };

  // The tuning: 0 to 1, tuned at the middle. The picture's roll, in screens.
  let tune = 0.5;
  let roll = 0;

  // Fixed layers, drawn once per size.
  const room = document.createElement('canvas');
  const set = document.createElement('canvas');
  /** The broadcast's picture, without the points or anything the set does to it. */
  const picture = document.createElement('canvas');
  /** The screen as shown this frame, before the glass. */
  const frame = document.createElement('canvas');
  /** Scan lines and the tube's darkened corners. */
  const raster = document.createElement('canvas');
  const glassLayer = document.createElement('canvas');
  const snow: HTMLCanvasElement[] = [];
  let snowPatterns: (CanvasPattern | null)[] = [];
  let frameCtx: CanvasRenderingContext2D | null = null;

  const sizeLayer = (layer: HTMLCanvasElement, w: number, h: number) => {
    layer.width = Math.max(1, Math.round(w * dpr));
    layer.height = Math.max(1, Math.round(h * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    return c;
  };

  /** The wall, the floor, the lamp's warmth and the set's shadow. */
  const drawRoom = () => {
    const c = sizeLayer(room, width, height);
    if (!c) return;
    const meet = floorY - legH * 0.85;
    const wall = c.createLinearGradient(0, 0, 0, meet);
    wall.addColorStop(0, css(wallTop));
    wall.addColorStop(1, css(wallLow));
    c.fillStyle = wall;
    c.fillRect(0, 0, width, meet);
    const floor = c.createLinearGradient(0, meet, 0, height);
    floor.addColorStop(0, css(floorTop));
    floor.addColorStop(1, css(floorLow));
    c.fillStyle = floor;
    c.fillRect(0, meet, width, height - meet);
    // The skirting board, and the boards of the floor running away.
    c.fillStyle = css(skirting);
    c.fillRect(0, meet - legH * 0.28, width, legH * 0.28);
    c.fillStyle = css(BLACK, 0.35);
    c.fillRect(0, meet, width, 1);
    c.strokeStyle = css(BLACK, 0.18);
    c.lineWidth = 1;
    const vanish = { x: cab.x + cab.w / 2, y: meet - (phone ? screen : height) * 0.6 };
    for (let i = -14; i <= 14; i++) {
      const fx = vanish.x + i * cab.w * 0.28;
      const t = (meet - vanish.y) / (height - vanish.y);
      c.beginPath();
      c.moveTo(vanish.x + (fx - vanish.x) * t, meet);
      c.lineTo(fx, height);
      c.stroke();
    }

    // On desktop the join of wall and floor melts away before the text column.
    if (!phone) {
      const soft = document.createElement('canvas');
      soft.width = room.width;
      soft.height = room.height;
      const s = soft.getContext('2d');
      if (s) {
        s.setTransform(dpr, 0, 0, dpr, 0, 0);
        const blend = s.createLinearGradient(0, 0, 0, height);
        blend.addColorStop(0, css(wallTop));
        blend.addColorStop(meet / height, css(lerp(wallLow, floorTop, 0.5)));
        blend.addColorStop(1, css(floorLow));
        s.fillStyle = blend;
        s.fillRect(0, 0, width, height);
        s.globalCompositeOperation = 'destination-in';
        const mask = s.createLinearGradient(width * 0.52, 0, width * 0.64, 0);
        mask.addColorStop(0, css(BLACK, 1));
        mask.addColorStop(1, css(BLACK, 0));
        s.fillStyle = mask;
        s.fillRect(0, 0, width, height);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(soft, 0, 0);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    // A lamp somewhere to the side warms the far wall.
    const lx = phone ? width * 1.02 : width * 1.0;
    const ly = phone ? screen * 0.08 : height * 0.22;
    const reach = (phone ? screen * 0.45 : height * 0.75) * 1;
    const warm = c.createRadialGradient(lx, ly, 0, lx, ly, reach);
    warm.addColorStop(0, css(lamp, 0.16));
    warm.addColorStop(0.5, css(lamp, 0.05));
    warm.addColorStop(1, css(lamp, 0));
    c.fillStyle = warm;
    c.fillRect(0, 0, width, height);

    // The set's shadow on the floor.
    const sx = cab.x + cab.w / 2;
    c.save();
    c.translate(sx, floorY);
    c.scale(1, 0.16);
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, cab.w * 0.62);
    shade.addColorStop(0, css(BLACK, 0.6));
    shade.addColorStop(1, css(BLACK, 0));
    c.fillStyle = shade;
    c.beginPath();
    c.arc(0, 0, cab.w * 0.62, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };

  /** A knob: a knurled skirt, a domed cream cap, a line that shows its turn. */
  const drawKnob = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    angle: number
  ) => {
    // Its shadow on the cabinet.
    const drop = c.createRadialGradient(
      x + r * 0.15,
      y + r * 0.3,
      r * 0.6,
      x,
      y + r * 0.2,
      r * 1.35
    );
    drop.addColorStop(0, css(BLACK, 0.55));
    drop.addColorStop(1, css(BLACK, 0));
    c.fillStyle = drop;
    c.beginPath();
    c.arc(x, y + r * 0.2, r * 1.35, 0, Math.PI * 2);
    c.fill();
    // The skirt, knurled.
    c.fillStyle = css(lerp(bakelite, BLACK, 0.45));
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = css(lerp(bakelite, BLACK, 0.7), 0.9);
    c.lineWidth = Math.max(0.75, r * 0.035);
    c.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = angle + (i / 32) * Math.PI * 2;
      c.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.stroke();
    // The cap, lit from the upper left.
    const cap = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r * 0.8);
    cap.addColorStop(0, css(lerp(bakelite, WHITE, 0.35)));
    cap.addColorStop(0.6, css(bakelite));
    cap.addColorStop(1, css(lerp(bakelite, BLACK, 0.35)));
    c.fillStyle = cap;
    c.beginPath();
    c.arc(x, y, r * 0.76, 0, Math.PI * 2);
    c.fill();
    // The line that shows where it points.
    c.strokeStyle = css(lerp(bakelite, BLACK, 0.65));
    c.lineWidth = Math.max(1, r * 0.09);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x + Math.sin(angle) * r * 0.2, y - Math.cos(angle) * r * 0.2);
    c.lineTo(x + Math.sin(angle) * r * 0.66, y - Math.cos(angle) * r * 0.66);
    c.stroke();
  };

  /** The set: legs, cabinet, bezel and trim, grille, the volume knob, the aerials. */
  const drawSet = () => {
    const c = sizeLayer(set, width, height);
    if (!c || cab.w < 4) return;
    const { x, y, w, h } = cab;
    const random = mulberry(1953);

    // The aerials, behind the cabinet's top edge.
    const base = { x: x + w * 0.62, y: y + h * 0.015 };
    for (const [angle, length] of [
      [-0.5, w * (phone ? 0.25 : 0.46)],
      [0.62, w * (phone ? 0.22 : 0.4)],
    ]) {
      const tx = base.x + Math.sin(angle) * length;
      const ty = base.y - Math.cos(angle) * length;
      c.strokeStyle = css(lerp(text, ink2, 0.5), 0.85);
      c.lineWidth = Math.max(1, w * 0.0045);
      c.beginPath();
      c.moveTo(base.x, base.y);
      c.lineTo(tx, ty);
      c.stroke();
      // Their sections, thinner toward the tip, catch a little light.
      c.strokeStyle = css(text, 0.35);
      c.lineWidth = 0.75;
      c.beginPath();
      c.moveTo(base.x + Math.sin(angle) * length * 0.35, base.y - Math.cos(angle) * length * 0.35);
      c.lineTo(tx, ty);
      c.stroke();
      c.fillStyle = css(lerp(text, ink2, 0.3));
      c.beginPath();
      c.arc(tx, ty, Math.max(1.3, w * 0.007), 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = css(lerp(BLACK, ground, 0.4));
    c.beginPath();
    c.ellipse(base.x, base.y, w * 0.06, w * 0.03, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = css(brass, 0.8);
    c.fillRect(base.x - w * 0.012, base.y - w * 0.034, w * 0.024, w * 0.012);

    // The legs: two at the back, darker, two at the front, splayed, with brass feet.
    const legs: [number, number, number][] = [
      [0.2, -0.025, 0.55],
      [0.8, 0.025, 0.55],
      [0.1, -0.05, 1],
      [0.9, 0.05, 1],
    ];
    for (const [at, splay, lit] of legs) {
      const top = y + h - 2;
      const lx = x + w * at;
      const fx = lx + w * splay;
      const back = lit < 1;
      const bottom = back ? floorY - legH * 0.12 : floorY;
      const w0 = w * 0.022;
      const w1 = w * 0.011;
      const leg = c.createLinearGradient(lx - w0, 0, lx + w0, 0);
      leg.addColorStop(0, css(lerp(woodLight, BLACK, back ? 0.5 : 0)));
      leg.addColorStop(1, css(lerp(woodDark, BLACK, back ? 0.5 : 0.1)));
      c.fillStyle = leg;
      c.beginPath();
      c.moveTo(lx - w0, top);
      c.lineTo(lx + w0, top);
      c.lineTo(fx + w1, bottom);
      c.lineTo(fx - w1, bottom);
      c.closePath();
      c.fill();
      const ferrule = bottom - (bottom - top) * 0.16;
      const fw = w1 + (w0 - w1) * 0.16;
      c.fillStyle = css(lerp(brass, BLACK, back ? 0.5 : 0.05));
      c.beginPath();
      c.moveTo(fx + (lx - fx) * 0.16 - fw, ferrule);
      c.lineTo(fx + (lx - fx) * 0.16 + fw, ferrule);
      c.lineTo(fx + w1, bottom);
      c.lineTo(fx - w1, bottom);
      c.closePath();
      c.fill();
    }

    // The cabinet, its walnut lit from the upper right by the lamp.
    const radius = w * 0.055;
    roundRect(c, x, y, w, h, radius);
    const body = c.createLinearGradient(x, y, x + w * 0.4, y + h);
    body.addColorStop(0, css(woodLight));
    body.addColorStop(1, css(woodDark));
    c.fillStyle = body;
    c.fill();
    c.save();
    roundRect(c, x, y, w, h, radius);
    c.clip();
    // The grain, long and slightly wavy.
    for (let i = 0; i < 70; i++) {
      const gy = y + (i / 70) * h + (random() - 0.5) * 3;
      const wave = (random() - 0.5) * h * 0.04;
      c.strokeStyle = css(
        random() < 0.5 ? BLACK : lerp(woodLight, text, 0.25),
        0.05 + random() * 0.06
      );
      c.lineWidth = 0.6 + random() * 1.4;
      c.beginPath();
      c.moveTo(x, gy);
      c.bezierCurveTo(x + w * 0.3, gy + wave, x + w * 0.7, gy - wave, x + w, gy + wave * 0.5);
      c.stroke();
    }
    // The lamp's warmth on the right, and shade along the bottom.
    const side = c.createLinearGradient(x + w * 0.55, 0, x + w, 0);
    side.addColorStop(0, css(lamp, 0));
    side.addColorStop(1, css(lamp, 0.1));
    c.fillStyle = side;
    c.fillRect(x, y, w, h);
    const under = c.createLinearGradient(0, y + h * 0.75, 0, y + h);
    under.addColorStop(0, css(BLACK, 0));
    under.addColorStop(1, css(BLACK, 0.35));
    c.fillStyle = under;
    c.fillRect(x, y, w, h);
    c.restore();
    // The top edge catches the light; the rim is rounded.
    c.strokeStyle = css(lerp(woodLight, text, 0.45), 0.55);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x + radius, y + 0.75);
    c.lineTo(x + w - radius, y + 0.75);
    c.stroke();
    roundRect(c, x + 0.5, y + 0.5, w - 1, h - 1, radius);
    c.strokeStyle = css(BLACK, 0.4);
    c.lineWidth = 1;
    c.stroke();

    // The bezel round the screen, its brass trim, and the dark mask.
    const pad = w * 0.028;
    roundRect(c, glass.x - pad, glass.y - pad, glass.w + pad * 2, glass.h + pad * 2, glassR + pad);
    const frameFill = c.createLinearGradient(0, glass.y - pad, 0, glass.y + glass.h + pad);
    frameFill.addColorStop(0, css(lerp(bezel, text, 0.08)));
    frameFill.addColorStop(1, css(bezel));
    c.fillStyle = frameFill;
    c.fill();
    c.strokeStyle = css(brass, 0.75);
    c.lineWidth = Math.max(1, w * 0.004);
    c.stroke();
    roundRect(c, glass.x - 2, glass.y - 2, glass.w + 4, glass.h + 4, glassR + 2);
    c.fillStyle = css(BLACK);
    c.fill();

    // The right-hand panel: a grille of cloth behind three wooden slats.
    const panel: Box = {
      x: x + w * 0.735,
      y: glass.y - pad,
      w: w * 0.205,
      h: (glass.h + pad * 2) * 0.44,
    };
    roundRect(c, panel.x, panel.y, panel.w, panel.h, w * 0.02);
    c.fillStyle = css(cloth);
    c.fill();
    c.save();
    roundRect(c, panel.x, panel.y, panel.w, panel.h, w * 0.02);
    c.clip();
    c.strokeStyle = css(lerp(cloth, text, 0.35), 0.14);
    c.lineWidth = 0.6;
    c.beginPath();
    const weave = Math.max(2, w * 0.007);
    for (let k = -panel.h; k < panel.w + panel.h; k += weave) {
      c.moveTo(panel.x + k, panel.y);
      c.lineTo(panel.x + k - panel.h, panel.y + panel.h);
      c.moveTo(panel.x + k - panel.h, panel.y);
      c.lineTo(panel.x + k, panel.y + panel.h);
    }
    c.stroke();
    const inset = c.createLinearGradient(0, panel.y, 0, panel.y + panel.h);
    inset.addColorStop(0, css(BLACK, 0.35));
    inset.addColorStop(0.25, css(BLACK, 0));
    c.fillStyle = inset;
    c.fillRect(panel.x, panel.y, panel.w, panel.h);
    c.restore();
    for (let k = 1; k <= 3; k++) {
      const sx = panel.x + (panel.w * k) / 4 - w * 0.008;
      const slat = c.createLinearGradient(sx, 0, sx + w * 0.016, 0);
      slat.addColorStop(0, css(lerp(woodLight, text, 0.15)));
      slat.addColorStop(1, css(woodDark));
      c.fillStyle = slat;
      c.fillRect(sx, panel.y, w * 0.016, panel.h);
    }
    roundRect(c, panel.x, panel.y, panel.w, panel.h, w * 0.02);
    c.strokeStyle = css(brass, 0.55);
    c.lineWidth = 1;
    c.stroke();

    // The tuning scale round the tuning knob: ticks, a longer one at the middle.
    const r = tuneKnob.r;
    c.strokeStyle = css(lerp(brass, text, 0.2), 0.7);
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = -1.25 + (i / 12) * 2.5;
      const inner = r * (i === 6 ? 1.18 : 1.25);
      c.moveTo(tuneKnob.x + Math.sin(a) * inner, tuneKnob.y - Math.cos(a) * inner);
      c.lineTo(tuneKnob.x + Math.sin(a) * r * 1.42, tuneKnob.y - Math.cos(a) * r * 1.42);
    }
    c.stroke();

    // The volume knob, below the tuning knob, set where someone left it.
    drawKnob(c, tuneKnob.x, tuneKnob.y + r * 2.75, r * 0.78, 0.9);
  };

  /** The broadcast: a night sky over an observatory, in grey. */
  const drawPicture = () => {
    const sw = glass.w;
    const sh = glass.h;
    const c = sizeLayer(picture, sw, sh);
    if (!c) return;
    const sky = c.createLinearGradient(0, 0, 0, sh);
    sky.addColorStop(0, css(lerp(picBlack, phosphor, 0.2)));
    sky.addColorStop(0.75, css(lerp(picBlack, phosphor, 0.36)));
    sky.addColorStop(1, css(lerp(picBlack, phosphor, 0.5)));
    c.fillStyle = sky;
    c.fillRect(0, 0, sw, sh);

    const random = mulberry(1950);
    // The Milky Way, across the frame.
    for (let i = 0; i < 90; i++) {
      const u = random();
      const bx = sw * (-0.05 + u * 1.1);
      const by = sh * (0.85 - u * 0.8) + (random() - 0.5) * sh * 0.12;
      const reach = sh * (0.05 + random() * 0.1);
      const blob = c.createRadialGradient(bx, by, 0, bx, by, reach);
      blob.addColorStop(0, css(phosphor, 0.08 + random() * 0.08));
      blob.addColorStop(1, css(phosphor, 0));
      c.fillStyle = blob;
      c.fillRect(bx - reach, by - reach, reach * 2, reach * 2);
    }
    // The band's dark lanes of dust, and its grain of faint stars.
    for (let i = 0; i < 18; i++) {
      const u = 0.1 + random() * 0.8;
      const bx = sw * (-0.05 + u * 1.1);
      const by = sh * (0.85 - u * 0.8) + (random() - 0.5) * sh * 0.04;
      const reach = sh * (0.02 + random() * 0.035);
      const lane = c.createRadialGradient(bx, by, 0, bx, by, reach);
      lane.addColorStop(0, css(picBlack, 0.18));
      lane.addColorStop(1, css(picBlack, 0));
      c.fillStyle = lane;
      c.fillRect(bx - reach, by - reach, reach * 2, reach * 2);
    }
    for (let i = 0; i < 500; i++) {
      const u = random();
      const bx = sw * (-0.05 + u * 1.1);
      const by = sh * (0.85 - u * 0.8) + gaussish(random) * sh * 0.06;
      c.fillStyle = css(lerp(phosphor, WHITE, 0.2), 0.15 + random() * 0.3);
      c.fillRect(bx, by, 0.7, 0.7);
    }
    // Stars, a few bright enough to bloom.
    const count = Math.round((sw * sh) / 220);
    for (let i = 0; i < count; i++) {
      const sx = random() * sw;
      const sy = random() * sh * 0.82;
      const bright = Math.pow(random(), 9);
      const s = 0.45 + bright * 1.6;
      if (bright > 0.25) {
        const reach = s * 3.5;
        const halo = c.createRadialGradient(sx, sy, 0, sx, sy, reach);
        halo.addColorStop(0, css(phosphor, 0.35));
        halo.addColorStop(1, css(phosphor, 0));
        c.fillStyle = halo;
        c.fillRect(sx - reach, sy - reach, reach * 2, reach * 2);
      }
      c.fillStyle = css(lerp(phosphor, WHITE, 0.3), 0.35 + bright * 0.65 + random() * 0.2);
      c.beginPath();
      c.arc(sx, sy, s * 0.6, 0, Math.PI * 2);
      c.fill();
    }

    // The ridge, and the observatory on it.
    const ridgeAt = (px: number) =>
      sh * (0.82 - 0.04 * Math.sin((px / sw) * 5 + 0.6) - 0.02 * Math.sin((px / sw) * 13 + 1.7));
    const dx = sw * 0.68;
    const dr = sw * 0.085;
    const dbase = Math.min(ridgeAt(dx - dr), ridgeAt(dx + dr)) + 1;
    const dcy = dbase - dr * 0.45;
    c.fillStyle = css(lerp(picBlack, phosphor, 0.22));
    c.fillRect(dx - dr * 0.96, dcy, dr * 1.92, dbase - dcy + sh * 0.05);
    const shell = c.createRadialGradient(
      dx - dr * 0.4,
      dcy - dr * 0.7,
      dr * 0.05,
      dx,
      dcy - dr * 0.3,
      dr * 1.2
    );
    shell.addColorStop(0, css(lerp(picBlack, phosphor, 0.75)));
    shell.addColorStop(1, css(lerp(picBlack, phosphor, 0.25)));
    c.fillStyle = shell;
    c.beginPath();
    c.arc(dx, dcy, dr, Math.PI, 0);
    c.closePath();
    c.fill();
    c.fillStyle = css(lerp(picBlack, phosphor, 0.1));
    c.save();
    c.beginPath();
    c.arc(dx, dcy, dr, Math.PI, 0);
    c.closePath();
    c.clip();
    c.fillRect(dx - dr * 0.12, dcy - dr, dr * 0.24, dr);
    c.restore();
    c.beginPath();
    c.moveTo(-2, sh + 2);
    for (let px = -2; px <= sw + 2; px += 2) c.lineTo(px, ridgeAt(px));
    c.lineTo(sw + 2, sh + 2);
    c.closePath();
    c.fillStyle = css(lerp(picBlack, BLACK, 0.4));
    c.fill();
  };

  /** Scan lines bowed a little by the tube, and its corners going dark. */
  const drawRaster = () => {
    const sw = glass.w;
    const sh = glass.h;
    const c = sizeLayer(raster, sw, sh);
    if (!c) return;
    const pitch = Math.max(2, sh / 160);
    c.strokeStyle = css(BLACK, 0.3);
    c.lineWidth = pitch * 0.42;
    c.beginPath();
    for (let y = pitch / 2; y < sh + pitch; y += pitch) {
      // The middle of each line bows away from the centre, as on a curved tube.
      const bow = ((y - sh / 2) / sh) * sh * 0.035;
      c.moveTo(-2, y);
      c.quadraticCurveTo(sw / 2, y + bow, sw + 2, y);
    }
    c.stroke();
    const edge = c.createRadialGradient(
      sw / 2,
      sh / 2,
      Math.min(sw, sh) * 0.3,
      sw / 2,
      sh / 2,
      Math.hypot(sw, sh) * 0.56
    );
    edge.addColorStop(0, css(BLACK, 0));
    edge.addColorStop(1, css(BLACK, 0.6));
    c.fillStyle = edge;
    c.fillRect(0, 0, sw, sh);
  };

  /** The glass: a soft reflection across the upper left, and the bulge's edge. */
  const drawGlass = () => {
    const sw = glass.w;
    const sh = glass.h;
    const c = sizeLayer(glassLayer, sw, sh);
    if (!c) return;
    roundRect(c, 0, 0, sw, sh, glassR);
    c.clip();
    // The phosphor's own glow, brightest at the middle of the tube.
    const glow = c.createRadialGradient(
      sw / 2,
      sh * 0.45,
      0,
      sw / 2,
      sh * 0.45,
      Math.max(sw, sh) * 0.6
    );
    glow.addColorStop(0, css(phosphor, 0.13));
    glow.addColorStop(0.6, css(phosphor, 0.05));
    glow.addColorStop(1, css(phosphor, 0));
    c.fillStyle = glow;
    c.fillRect(0, 0, sw, sh);
    const sheen = c.createLinearGradient(0, 0, sw * 0.55, sh * 0.7);
    sheen.addColorStop(0, css(WHITE, 0.1));
    sheen.addColorStop(0.45, css(WHITE, 0.035));
    sheen.addColorStop(0.46, css(WHITE, 0));
    c.fillStyle = sheen;
    c.fillRect(0, 0, sw, sh);
    // A curved highlight near the top, where the glass bulges toward the room.
    c.strokeStyle = css(WHITE, 0.12);
    c.lineWidth = Math.max(1, sh * 0.012);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(sw * 0.12, sh * 0.1);
    c.quadraticCurveTo(sw * 0.35, sh * 0.03, sw * 0.6, sh * 0.06);
    c.stroke();
    // The glass's inner edge, in shadow.
    c.strokeStyle = css(BLACK, 0.55);
    c.lineWidth = Math.max(2, sw * 0.02);
    roundRect(c, 0, 0, sw, sh, glassR);
    c.stroke();
  };

  /** A few tiles of snow at the screen's own pixels. */
  const makeSnow = () => {
    snow.length = 0;
    const size = 192;
    const random = mulberry(1951);
    for (let k = 0; k < SNOW_TILES; k++) {
      const tile = document.createElement('canvas');
      tile.width = size;
      tile.height = size;
      const c = tile.getContext('2d');
      if (!c) continue;
      const image = c.createImageData(size, size);
      for (let i = 0; i < size * size; i++) {
        const v = random();
        const lum = lerp(picBlack, lerp(phosphor, WHITE, 0.3), v);
        image.data[i * 4] = lum[0];
        image.data[i * 4 + 1] = lum[1];
        image.data[i * 4 + 2] = lum[2];
        image.data[i * 4 + 3] = Math.round(Math.pow(v, 1.6) * 255);
      }
      c.putImageData(image, 0, 0);
      snow.push(tile);
    }
    snowPatterns = snow.map((tile) => ctx.createPattern(tile, 'repeat'));
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      floorY = screen * 0.37;
      const w = Math.min(width * 0.6, screen * 0.27);
      legH = w * 0.13;
      const h = w * 0.74;
      cab = { x: width * 0.5 - w / 2, y: floorY - legH - h, w, h };
    } else {
      floorY = height * 0.84;
      const w = Math.min(width * 0.32, height * 0.6);
      legH = w * 0.13;
      const h = w * 0.74;
      cab = { x: width * 0.775 - w / 2, y: floorY - legH - h, w, h };
    }
    const { x, y, w, h } = cab;
    glass = { x: x + w * 0.085, y: y + h * 0.12, w: w * 0.6, h: h * 0.76 };
    glassR = glass.w * 0.1;
    tuneKnob = { x: x + w * 0.8375, y: y + h * 0.63, r: w * 0.05 };
    dialSpan = phone
      ? { min: width * 0.08, max: width * 0.92 }
      : { min: x - w * 0.15, max: x + w * 1.15 };

    runs.clear();
    drawRoom();
    drawSet();
    drawPicture();
    drawRaster();
    drawGlass();
    sizeLayer(frame, glass.w, glass.h);
    frameCtx = frame.getContext('2d');
    if (snow.length === 0) makeSnow();
  };

  /** The run of points for cycle `k`, seeded, in the picture's own pixels. */
  const runs = new Map<number, Run>();
  const runFor = (k: number): Run => {
    const cached = runs.get(k);
    if (cached) return cached;
    const random = mulberry(300 + k * 41);
    const run = {
      x: glass.w * (0.33 + random() * 0.22),
      y: glass.h * (0.22 + random() * 0.2),
      heading: -0.5 + random() * 0.6,
    };
    runs.set(k, run);
    if (runs.size > 4) runs.delete(Math.min(...runs.keys()));
    return run;
  };

  /** How far off tune the set is: 0 in the window at the middle, 1 far off. */
  const detune = () => clamp01((Math.abs(tune - 0.5) - 0.07) / 0.25);

  /** The nine points, as phosphor holds them: a hot core, a bloom, a short cross. */
  const drawPoints = (c: CanvasRenderingContext2D, offset: number, show: number) => {
    if (show <= 0.01) return;
    const k = Math.floor(time / CYCLE);
    const t = time - k * CYCLE;
    const run = runFor(k);
    const spacing = glass.w * 0.064;
    for (let i = 0; i < 9; i++) {
      const since = t - (0.6 + i * 0.18);
      if (since < 0) continue;
      let b = Math.min(1, since / 0.05) * Math.exp(-since / 2.6);
      // The phosphor flickers as the beam passes.
      b *= 0.86 + 0.14 * Math.sin(time * 47 + i * 1.7);
      b *= show;
      if (b < 0.02) continue;
      const along = (i - 4) * spacing;
      const px = run.x + Math.cos(run.heading) * along;
      const py = run.y + Math.sin(run.heading) * along + offset;
      const size = Math.max(1.6, glass.w * 0.0085) * (0.75 + 0.45 * b);
      const reach = size * 6.5;
      const halo = c.createRadialGradient(px, py, 0, px, py, reach);
      halo.addColorStop(0, css(pointCore, 0.7 * b));
      halo.addColorStop(0.35, css(pointCore, 0.18 * b));
      halo.addColorStop(1, css(pointCore, 0));
      c.fillStyle = halo;
      c.fillRect(px - reach, py - reach, reach * 2, reach * 2);
      const spike = size * (2 + b * 1.3);
      c.strokeStyle = css(pointCore, 0.75 * b);
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(px - spike, py);
      c.lineTo(px + spike, py);
      c.moveTo(px, py - spike);
      c.lineTo(px, py + spike);
      c.stroke();
      c.fillStyle = css(pointCore, Math.min(1, b * 1.3));
      c.beginPath();
      c.arc(px, py, size, 0, Math.PI * 2);
      c.fill();
    }
  };

  /** This frame of the screen: the picture rolled and torn, the points, the hum, the snow. */
  const drawScreen = (): number => {
    const c = frameCtx;
    const sw = glass.w;
    const sh = glass.h;
    if (!c || sw < 2 || sh < 2) return 0;
    const off = detune();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = css(picBlack);
    c.fillRect(0, 0, sw, sh);

    // The moment the picture slips its sync.
    const into = (time % SLIP_EVERY) - (SLIP_EVERY - SLIP_FOR);
    const slip = into > 0 ? Math.sin((Math.PI * into) / SLIP_FOR) : 0;

    // Rolled: the frame drifts down through a black band, wrapping.
    const gap = sh * 0.07;
    const cycle = sh + gap;
    const offset = (((roll % 1) + 1) % 1) * cycle + slip * sh * 0.05;
    const tear = sw * 0.12 * Math.pow(off, 1.4);
    const strip = sh / STRIPS;
    const picAlpha = 1 - 0.7 * off;
    c.globalAlpha = picAlpha;
    for (let k = 0; k < STRIPS; k++) {
      const dy = k * strip;
      const mid = dy + strip / 2;
      const wave =
        tear *
          Math.sin((mid / sh) * 7 + time * 6.5) *
          (0.6 + 0.4 * Math.sin(time * 2.3 + mid * 0.08)) +
        (mid < sh * 0.45 ? slip * sw * 0.06 * (1 - mid / (sh * 0.45)) : 0);
      let src = (((dy - offset) % cycle) + cycle) % cycle;
      if (src >= sh) continue;
      const h = Math.min(strip, sh - src);
      src = Math.max(0, src);
      c.drawImage(
        picture,
        0,
        Math.round(src * dpr),
        picture.width,
        Math.max(1, Math.round(h * dpr)),
        wave,
        dy,
        sw,
        h
      );
    }
    c.globalAlpha = 1;
    // The points move with the picture; off tune they are lost.
    drawPoints(c, offset > sh ? offset - cycle : offset, 1 - off * 2.2);

    // The hum bar: a broad, faint band of light rolling slowly down.
    const hum = ((time * 0.075) % 1.5) - 0.25;
    const band = c.createLinearGradient(0, (hum - 0.18) * sh, 0, (hum + 0.18) * sh);
    band.addColorStop(0, css(phosphor, 0));
    band.addColorStop(0.5, css(phosphor, 0.06));
    band.addColorStop(1, css(phosphor, 0));
    c.fillStyle = band;
    c.fillRect(0, 0, sw, sh);

    // Snow: faint when tuned, filling the screen when far off.
    const n = Math.floor(time * 24);
    const pattern = snowPatterns[n % snowPatterns.length];
    if (pattern) {
      const random = mulberry(9100 + n);
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.translate(Math.floor(random() * 192), Math.floor(random() * 192));
      c.globalAlpha = 0.07 + 0.83 * Math.pow(off, 0.8) + slip * 0.15;
      c.fillStyle = pattern;
      c.fillRect(-192, -192, sw * dpr + 384, sh * dpr + 384);
      c.restore();
    }

    // The whole picture breathes a little with the mains.
    const flicker = 0.03 * Math.sin(time * 9.7) + 0.02 * Math.sin(time * 23.3);
    c.fillStyle = flicker > 0 ? css(phosphor, flicker * 0.5) : css(BLACK, -flicker);
    c.fillRect(0, 0, sw, sh);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(raster, 0, 0);
    // How much light the screen throws into the room this frame.
    return 0.85 + flicker * 2 + off * 0.25 + Math.max(0, 0.15 - Math.abs(hum - 0.5) * 0.3);
  };

  /** The screen's cold light on the wall behind and the floor in front. */
  const drawSpill = (light: number) => {
    const cx = glass.x + glass.w / 2;
    const cy = glass.y + glass.h / 2;
    const reach = cab.w * 1.35;
    const wall = ctx.createRadialGradient(cx, cy, cab.w * 0.15, cx, cy, reach);
    wall.addColorStop(0, css(glowTint, 0.3 * light));
    wall.addColorStop(0.45, css(glowTint, 0.1 * light));
    wall.addColorStop(1, css(glowTint, 0));
    ctx.fillStyle = wall;
    ctx.fillRect(cx - reach, cy - reach, reach * 2, reach * 2);
    ctx.save();
    ctx.translate(cx, floorY + legH * 0.6);
    ctx.scale(1, 0.22);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, cab.w * 1.1);
    pool.addColorStop(0, css(glowTint, 0.3 * light));
    pool.addColorStop(0.5, css(glowTint, 0.1 * light));
    pool.addColorStop(1, css(glowTint, 0));
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, cab.w * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const scene: Scene = {
    // Seconds into its play (which opens at OPEN_AT): tuned, all nine points up.
    stillAt: 2.3,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      time += dt;
      // The pointer turns the dial across the set; away from it, the set is tuned.
      const over =
        pointer &&
        (phone ? pointer.y < floorY + legH : pointer.x > width * 0.5) &&
        pointer.x >= dialSpan.min - 40 &&
        pointer.x <= dialSpan.max + 40;
      const target = over
        ? clamp01((pointer!.x - dialSpan.min) / (dialSpan.max - dialSpan.min))
        : 0.5;
      tune += (target - tune) * Math.min(1, dt * (over ? 7 : 2.5));
      // Off tune the picture rolls; tuned, it settles back onto its frame.
      const off = detune();
      if (off > 0.02) {
        roll += dt * (0.25 + off * 1.6) * Math.sign(tune - 0.5 || 1);
      } else {
        const home = Math.round(roll);
        roll += (home - roll) * Math.min(1, dt * 5);
      }
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const light = drawScreen();
      drawSpill(light);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(set, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // The screen, inside its rounded glass.
      ctx.save();
      roundRect(ctx, glass.x, glass.y, glass.w, glass.h, glassR);
      ctx.clip();
      ctx.drawImage(frame, glass.x, glass.y, glass.w, glass.h);
      ctx.drawImage(glassLayer, glass.x, glass.y, glass.w, glass.h);
      ctx.restore();

      // The tuning knob, turned with the dial.
      drawKnob(ctx, tuneKnob.x, tuneKnob.y, tuneKnob.r, (tune - 0.5) * 2.5);
      // A pilot light by the knobs, on.
      const px = tuneKnob.x;
      const py = tuneKnob.y - tuneKnob.r * 1.62;
      const pilot = ctx.createRadialGradient(px, py, 0, px, py, tuneKnob.r * 0.32);
      pilot.addColorStop(0, css(lerp(accent, WHITE, 0.3), 0.9));
      pilot.addColorStop(1, css(accent, 0));
      ctx.fillStyle = pilot;
      ctx.fillRect(px - tuneKnob.r, py - tuneKnob.r, tuneKnob.r * 2, tuneKnob.r * 2);
    },
  };

  return play(canvas, scene, options);
};
