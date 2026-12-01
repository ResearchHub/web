import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option M, "Swiss geometric": the observatory and its sky as a
 * mid-century science poster would set them, in flat shapes on a grid. A
 * disc of night sky with its rings and stars; a half-circle dome on a
 * rectangle drum standing on a band of horizon, an open slit cut up the dome
 * and the telescope a short bar inside it, a small ring at its top, aimed
 * through the disc's centre. Hairline
 * rules, a ring of ticks and a register mark keep the grid in view.
 *
 * The verb is "line up". The disc turns; when the row it carries lines up
 * with the slit, nine circles come up along it one after another from the
 * telescope's side inward, what the telescope sees, with
 * a little overshoot, in the one strong colour on the canvas; when it turns
 * on, they shrink back to dots.
 *
 * Left alone, the disc turns slowly, pausing as it lines up once a cycle.
 * The pointer turns it: the row points toward the pointer, so setting the
 * pointer on the telescope's line of sight, between it and the disc, lights
 * the nine.
 */

/** Seconds for the disc to turn once, left alone. */
const CYCLE = 10;
/** Where in its turn the disc lines up, in seconds. */
const ALIGN_AT = 4;
/** How close to the telescope's line the row must be to light, in radians. */
const TOLERANCE = 0.14;
/** The opening: the shapes set themselves out over this long. */
const INTRO = 1.5;

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` toward `b` by `t`. */
const lerp = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** A colour as CSS, at an opacity. */
const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;

/** An angle brought into -π…π. */
const wrap = (a: number) => {
  const t = (a + Math.PI) % (Math.PI * 2);
  return (t < 0 ? t + Math.PI * 2 : t) - Math.PI;
};

/** Eased out, as a part slides into its place and stops. */
const settle = (x: number) => 1 - Math.pow(1 - clamp01(x), 4);

interface Dot {
  /** Ring radius as a share of the disc's, angle on the ring, and size in px. */
  ring: number;
  a: number;
  size: number;
}

export const createGeometric: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);

  // Four flat inks, and a step or two of each.
  const disc = lerp(ground, ink2, 0.2);
  const earth = lerp(ground, [0, 0, 0], 0.28);
  const drum = ink2;
  const bar = lerp(ink2, text, 0.22);
  const dim = lerp(ground, text, 0.4);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let screen = 1;
  let phone = false;
  let time = 0;
  let pointer: { x: number; y: number } | null = null;

  // The layout, set on resize.
  let centre = { x: 0, y: 0 };
  let radius = 1;
  let horizon = 0;
  let bandH = 0;
  let left = 0;
  let dome = { x: 0, r: 0, drumH: 0 };
  let pivot = { x: 0, y: 0 };
  /** The slit's line: from the pivot through the disc's centre. */
  let aim = 0;
  /** The line the row must lie on: from the centre back toward the slit. */
  let sight = 0;
  let dots: Dot[] = [];
  /** The row's direction on the disc, and where along it the nine sit. */
  const rowAngle = 0.35;
  let rowFar = 0;
  let rowStep = 0;
  let full = 1;

  // The disc's turn, and how long the row has been in line (or out of it).
  let turn = 0;
  let inLine = 0;
  let outLine = 0;
  /** Each circle's size, 0 (a dot) to 1, and how fast it is changing. */
  const level = Array.from({ length: 9 }, () => ({ s: 0, v: 0 }));

  /** A coordinate on the screen's own pixels, for a 1px rule. */
  const snap = (v: number) => (Math.round(v * dpr) + (dpr % 2 === 1 ? 0.5 : 0)) / dpr;

  const layout = () => {
    phone = width < 768;
    if (phone) {
      radius = Math.max(1, Math.min(screen * 0.135, width * 0.29));
      centre = { x: width * 0.62, y: screen * 0.2 };
      horizon = screen * 0.355;
      bandH = Math.max(3, screen * 0.008);
      left = 0;
      dome = { x: width * 0.3, r: Math.max(1, radius * 0.4), drumH: radius * 0.26 };
    } else {
      radius = Math.max(1, Math.min(height * 0.29, width * 0.165));
      centre = { x: width * 0.785, y: height * 0.42 };
      horizon = height * 0.84;
      bandH = Math.max(4, height * 0.01);
      left = width * 0.56;
      dome = { x: width * 0.64, r: Math.max(1, radius * 0.36), drumH: radius * 0.24 };
    }
    pivot = { x: dome.x, y: horizon - dome.drumH };
    aim = Math.atan2(centre.y - pivot.y, centre.x - pivot.x);
    sight = aim + Math.PI;
    rowFar = radius * 0.9;
    rowStep = radius * 0.086;
    full = radius * 0.028;

    // The disc's stars: dots set on its rings, and a few between.
    const random = mulberry(1950);
    dots = [];
    for (const [ring, count] of [
      [0.36, 6],
      [0.58, 10],
      [0.8, 14],
    ] as const) {
      for (let i = 0; i < count; i++) {
        dots.push({ ring, a: random() * Math.PI * 2, size: 1.4 + Math.pow(random(), 2) * 2.4 });
      }
    }
    for (let i = 0; i < 10; i++) {
      dots.push({
        ring: 0.15 + random() * 0.78,
        a: random() * Math.PI * 2,
        size: 1.2 + random() * 1.2,
      });
    }
    // Keep the row's own line clear of the scattered stars.
    dots = dots.filter((d) => Math.abs(wrap(d.a - rowAngle)) > 0.12 || d.ring < 0.18);
  };

  /** Where the disc stands, left alone: it pauses as it lines up. */
  const autoTurn = (t: number) => {
    const u = (t - ALIGN_AT) / CYCLE;
    const k = Math.floor(u);
    const f = u - k;
    // A turn that slows to a stop at each lining up and speeds between.
    const eased = f - Math.sin(Math.PI * 2 * f) / (Math.PI * 2);
    return sight - rowAngle + (k + eased) * Math.PI * 2;
  };

  /** One rule, snapped. */
  const rule = (x1: number, y1: number, x2: number, y2: number, alpha: number) => {
    ctx.strokeStyle = css(text, alpha);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1 === x2 ? snap(x1) : x1, y1 === y2 ? snap(y1) : y1);
    ctx.lineTo(x1 === x2 ? snap(x2) : x2, y1 === y2 ? snap(y2) : y2);
    ctx.stroke();
  };

  /** A register mark: a plus in a ring. */
  const register = (x: number, y: number, size: number, alpha: number) => {
    rule(x - size, y, x + size, y, alpha);
    rule(x, y - size, x, y + size, alpha);
    ctx.strokeStyle = css(text, alpha);
    ctx.beginPath();
    ctx.arc(snap(x), snap(y), size * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  };

  const drawGrid = (shown: number) => {
    if (shown <= 0) return;
    const a = 0.09 * shown;
    // The grid's rule across the disc fades in from the text's side, so it
    // makes no seam there; its columns stand on the horizon.
    const fadeTo = phone ? 0 : centre.x - radius * 1.1;
    const across = ctx.createLinearGradient(left, 0, Math.max(left + 1, fadeTo), 0);
    across.addColorStop(0, css(text, 0));
    across.addColorStop(1, css(text, a));
    ctx.strokeStyle = phone ? css(text, a) : across;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, snap(centre.y));
    ctx.lineTo(width, snap(centre.y));
    ctx.stroke();
    rule(centre.x, 0, centre.x, horizon, a);
    if (!phone) {
      rule(centre.x - radius, 0, centre.x - radius, horizon, a * 0.6);
      rule(centre.x + radius, 0, centre.x + radius, horizon, a * 0.6);
    }
    // The register mark, clear of the header's links on a phone.
    if (!phone) {
      const r = radius + 16;
      register(centre.x + r * 0.95, centre.y - r * 0.95, 8, 0.4 * shown);
    }
  };

  /** The ring of ticks round the disc, fixed while the disc turns inside it. */
  const drawTicks = (shown: number) => {
    if (shown <= 0) return;
    const inner = radius + (phone ? 4 : 7);
    ctx.lineWidth = 1;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const long = i % 6 === 0;
      const out = inner + (long ? (phone ? 7 : 11) : phone ? 3.5 : 5);
      ctx.strokeStyle = css(text, (long ? 0.42 : 0.2) * shown);
      ctx.beginPath();
      ctx.moveTo(centre.x + Math.cos(a) * inner, centre.y + Math.sin(a) * inner);
      ctx.lineTo(centre.x + Math.cos(a) * out, centre.y + Math.sin(a) * out);
      ctx.stroke();
    }
  };

  const drawDisc = (scale: number, shown: number) => {
    if (shown <= 0) return;
    const r = radius * scale;
    ctx.globalAlpha = shown;
    ctx.fillStyle = css(disc);
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, r, 0, Math.PI * 2);
    ctx.fill();

    // A second, smaller body laid over the disc's lower edge: where the two
    // overlap the ink is a step darker, as overprinted inks are.
    const moon = { x: centre.x + r * 0.7, y: centre.y + r * 0.64, r: r * 0.4 };
    ctx.fillStyle = css(ink2, 0.3);
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = css(ground, 0.35);
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Its rings, as pure geometry.
    ctx.lineWidth = 1;
    for (const k of [0.36, 0.58, 0.8]) {
      ctx.strokeStyle = css(text, 0.13);
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, r * k, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Its stars, turning with it.
    ctx.fillStyle = css(text, 0.9);
    for (const d of dots) {
      const a = d.a + turn;
      ctx.beginPath();
      ctx.arc(
        centre.x + Math.cos(a) * r * d.ring,
        centre.y + Math.sin(a) * r * d.ring,
        (d.size / 2) * Math.max(1, scale),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // The row: nine dots, or nine circles once in line, the first at the
    // disc's edge on the slit's side.
    const a = rowAngle + turn;
    for (let i = 0; i < 9; i++) {
      const along = (rowFar - i * rowStep) * scale;
      const x = centre.x + Math.cos(a) * along;
      const y = centre.y + Math.sin(a) * along;
      const s = level[i].s;
      const size = 1.6 + (full - 1.6) * Math.max(0, s);
      const lit = clamp01(s * 1.6);
      ctx.fillStyle = css(lerp(dim, accent, lit));
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.8, size), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /** The ground below the horizon, and the band along it. */
  const drawHorizon = (slide: number) => {
    const from = left + (width - left) * (1 - slide);
    const top = Math.round(horizon * dpr) / dpr;
    // Faded in from the text's side (desktop) and down into the ground, so
    // neither the band nor the earth below it makes a seam.
    const fadeW = phone ? 0 : (width - left) * 0.3;
    const fade = (x: number) => (fadeW > 0 ? clamp01((x - from) / fadeW) : 1);
    const depth = Math.min(height - top, phone ? 90 : 140);
    const down = ctx.createLinearGradient(0, top, 0, top + depth);
    down.addColorStop(0, css(earth));
    down.addColorStop(1, css(ground));
    ctx.fillStyle = down;
    ctx.fillRect(from, top, width - from, depth);
    const side = (c: RGB) => {
      if (fadeW <= 0) return css(c);
      const g = ctx.createLinearGradient(from, 0, from + fadeW, 0);
      g.addColorStop(0, css(c, 0));
      g.addColorStop(1, css(c));
      return g;
    };
    if (fadeW > 0) {
      const g = ctx.createLinearGradient(from, 0, from + fadeW, 0);
      g.addColorStop(0, css(ground));
      g.addColorStop(1, css(ground, 0));
      ctx.fillStyle = g;
      ctx.fillRect(from, top, fadeW, depth);
    }
    ctx.fillStyle = side(ink2);
    ctx.fillRect(from, top, width - from, bandH);
    // A ruler's ticks along the band.
    const step = phone ? 16 : 24;
    for (let x = Math.ceil(from / step) * step; x < width; x += step) {
      const long = Math.round(x / step) % 5 === 0;
      const f = fade(x);
      if (f <= 0) continue;
      rule(x, horizon + bandH, x, horizon + bandH + (long ? 9 : 4), (long ? 0.35 : 0.18) * f);
    }
  };

  /**
   * The drum and the dome on it, an open slit cut up the dome along the
   * telescope's line, and the telescope inside the slit: a short bar from
   * the dome's foot to the slit's top, where a small ring stands for its eye.
   */
  const drawObservatory = (rise: number, swing: number) => {
    if (dome.r < 1) return;
    const drop = (1 - rise) * (dome.r * 2 + dome.drumH);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, horizon);
    ctx.clip();
    ctx.translate(0, drop);

    const angle = aim * swing + (-Math.PI / 2) * (1 - swing);
    const w = Math.max(2.5, dome.r * 0.17);
    const slit = w * 2.1;
    const base = horizon - dome.drumH;

    ctx.fillStyle = css(drum);
    ctx.fillRect(dome.x - dome.r, base, dome.r * 2, dome.drumH + 1);
    ctx.fillStyle = css(text);
    ctx.beginPath();
    ctx.arc(dome.x, base, dome.r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(angle);
    // The slit, cut clean through the half circle in the ground's own ink.
    ctx.save();
    ctx.rotate(-angle);
    ctx.translate(-pivot.x, -pivot.y);
    ctx.beginPath();
    ctx.arc(dome.x, base, dome.r + 1, Math.PI, 0);
    ctx.closePath();
    ctx.clip();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(angle);
    ctx.fillStyle = css(ground);
    ctx.fillRect(0, -slit / 2, dome.r * 1.2, slit);
    ctx.restore();
    // The telescope, inside the slit, ending at its top.
    const ring = w * 0.78;
    const length = dome.r - ring * 0.6;
    ctx.fillStyle = css(bar);
    ctx.fillRect(0, -w / 2, length - ring, w);
    ctx.strokeStyle = css(text);
    ctx.lineWidth = Math.max(1.5, w * 0.3);
    ctx.beginPath();
    ctx.arc(length, 0, ring, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  };

  const scene: Scene = {
    // In line, all nine lit.
    stillAt: ALIGN_AT + 1.4,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      layout();
    },
    step(dt) {
      time += dt;
      const over =
        pointer &&
        (phone ? pointer.y < horizon : pointer.x > left) &&
        Math.hypot(pointer.x - centre.x, pointer.y - centre.y) > radius * 0.12;
      const target = over
        ? Math.atan2(pointer!.y - centre.y, pointer!.x - centre.x) - rowAngle
        : autoTurn(time);
      if (time < INTRO) {
        turn = target;
      } else {
        turn += wrap(target - turn) * Math.min(1, dt * (over ? 7 : 12));
      }

      const off = Math.abs(wrap(turn + rowAngle - sight));
      const lined = time > INTRO * 0.8 && off < TOLERANCE;
      if (lined) {
        inLine += dt;
        outLine = 0;
      } else {
        outLine += dt;
        inLine = 0;
      }
      // Each circle comes up in turn once in line, with a little overshoot,
      // and they go back to dots last-first once out of it.
      for (let i = 0; i < 9; i++) {
        const goal = lined
          ? inLine > 0.12 + i * 0.1
            ? 1
            : level[i].s > 0.5
              ? 1
              : 0
          : outLine > (8 - i) * 0.035
            ? 0
            : 1;
        const l = level[i];
        l.v += ((goal - l.s) * 260 - l.v * 17) * dt;
        l.s += l.v * dt;
      }
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = css(ground);
      ctx.fillRect(0, 0, width, height);

      // The opening: the band slides in, the disc grows into its ring, the
      // dome rises and the bar swings down onto its line.
      const band = settle(time / (INTRO * 0.55));
      const grow = settle((time - INTRO * 0.15) / (INTRO * 0.6));
      const rise = settle((time - INTRO * 0.35) / (INTRO * 0.5));
      const swing = settle((time - INTRO * 0.55) / (INTRO * 0.45));
      const marks = clamp01((time - INTRO * 0.5) / (INTRO * 0.5));

      drawGrid(marks);
      drawDisc(0.86 + 0.14 * grow, grow);
      drawTicks(marks);
      drawHorizon(band);
      drawObservatory(rise, swing);
    },
  };

  return play(canvas, scene, options);
};
