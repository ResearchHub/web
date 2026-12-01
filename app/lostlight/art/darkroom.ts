import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Option E, the darkroom: a glass plate developing in a tray on a counter,
 * lit only by a safelight on the wall. A second tray stands in the shadow
 * behind, and a pair of tongs lies by the first.
 *
 * The verb is "the image comes up". Every ten seconds a fresh plate lies in
 * the developer: first the stars come up as dark specks on the pale glass
 * (it is a negative), the bright ones first; last of all, nine points in a
 * short row come up and glow amber, the light no other plate has. Then the
 * plate is lifted out and the next one goes in. A slow wave of developer
 * crosses the tray as each plate starts.
 *
 * The pointer rocks the tray: the developer tilts toward it, and moving
 * across the tray sends a wave over the plate in that direction; the image
 * comes up faster where the wave passes. Amber is used only for the nine.
 */

const CYCLE = 10;
/** Where in its cycle the figure opens, so a plate is already in the tray. */
const OPEN_AT = 0.6;
/** When the developer starts working, and how long a plate takes to come up. */
const DEVELOP_FROM = 0.9;
const DEVELOP_FOR = 6.2;
/** When the plate is lifted out. */
const LIFT_FROM = 8.9;
/** How fast a wave crosses the tray, in tray widths a second. */
const WAVE_SPEED = 0.55;

type RGB = [number, number, number];

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
}

const css = (c: RGB, alpha = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];

/** A point on the plate, in the plate's own 0–1 coordinates. */
interface Speck {
  u: number;
  v: number;
  size: number;
  /** How far the plate must have developed for it to show. */
  threshold: number;
  /** How far it has developed (the wash speeds it up where it passes). */
  dev: number;
  /** One of the nine. */
  flash: boolean;
}

interface Wave {
  /** Direction of travel, in tray coordinates (unit length). */
  dx: number;
  dy: number;
  /** Where its front is, as a distance along the direction. */
  at: number;
  end: number;
  strength: number;
}

/** A tray seen from above and in front: a trapezoid, far edge narrower. */
interface Tray {
  cx: number;
  cy: number;
  /** Width of the near edge, and of the top face on screen. */
  w: number;
  h: number;
  /** How much narrower the far edge is. */
  far: number;
  /** The front wall's height. */
  wall: number;
  /**
   * A tray placed on another's plane: its corners are that tray's coordinates
   * (beyond 0–1 for a tray further back), so both share one perspective.
   */
  frame?: { on: Tray; u0: number; v0: number; u1: number; v1: number };
}

/** A point on a tray's top face; `drop` lowers it (the floor sits below the rim). */
function onTray(t: Tray, u: number, v: number, drop = 0): [number, number] {
  const f = t.frame;
  if (f) return onTray(f.on, f.u0 + u * (f.u1 - f.u0), f.v0 + v * (f.v1 - f.v0), drop);
  const half = (t.w * (t.far + (1 - t.far) * v)) / 2;
  return [t.cx + (u - 0.5) * 2 * half, t.cy - t.h / 2 + v * t.h + drop];
}

/** The tray coordinates under a screen point. */
function offTray(t: Tray, x: number, y: number): [number, number] {
  const v = (y - (t.cy - t.h / 2)) / t.h;
  const half = (t.w * (t.far + (1 - t.far) * Math.max(0, v))) / 2;
  return [(x - t.cx) / (2 * half) + 0.5, v];
}

function quad(
  ctx: CanvasRenderingContext2D,
  t: Tray,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  drop = 0
) {
  ctx.beginPath();
  ctx.moveTo(...onTray(t, u0, v0, drop));
  ctx.lineTo(...onTray(t, u1, v0, drop));
  ctx.lineTo(...onTray(t, u1, v1, drop));
  ctx.lineTo(...onTray(t, u0, v1, drop));
  ctx.closePath();
}

/** The rim's inner edge, in tray coordinates. */
const IN_U = 0.04;
const IN_V = 0.06;
/** The plate, in tray coordinates. */
const PLATE = { u0: 0.15, v0: 0.17, u1: 0.85, v1: 0.85 };

export const createDarkroom: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  // The safelight: the accent, deepened toward red.
  const safe: RGB = [accent[0], Math.round(accent[1] * 0.6), Math.round(accent[2] * 0.45)];
  const room = mix(mix(ground, BLACK, 0.5), safe, 0.05);
  const counter = mix(mix(ground, BLACK, 0.3), safe, 0.12);
  const counterFront = mix(ground, BLACK, 0.62);
  const body = mix(mix(ground, ink2, 0.1), BLACK, 0.45);
  const innerWall = mix(body, safe, 0.22);
  const floor = mix(mix(ground, BLACK, 0.55), safe, 0.1);
  const plateLit = mix(mix(text, safe, 0.42), BLACK, 0.12);
  const speck = mix(ground, BLACK, 0.55);
  const developer = mix(safe, BLACK, 0.7);
  const sheen = mix(safe, WHITE, 0.35);
  const core = mix(accent, WHITE, 0.55);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let tray: Tray = { cx: 0, cy: 0, w: 1, h: 1, far: 0.8, wall: 1 };
  let behind: Tray | null = null;
  let lamp = { x: 0, y: 0, w: 1, h: 1 };
  let counterY = 0;

  const backdrop = document.createElement('canvas');

  // The plate's sky: about a hundred stars, and the nine in a short row.
  const random = mulberry(1950);
  const specks: Speck[] = Array.from({ length: 120 }, () => {
    const bright = Math.pow(random(), 5);
    return {
      u: 0.05 + random() * 0.9,
      v: 0.05 + random() * 0.9,
      size: 0.55 + bright * 2.4 + random() * 0.3,
      threshold: 0.04 + (1 - bright) * 0.55 + random() * 0.1,
      dev: 0,
      flash: false,
    };
  });
  for (let i = 0; i < 9; i++) {
    specks.push({
      u: 0.3 + i * 0.05 + (random() - 0.5) * 0.008,
      v: 0.36 + i * 0.024 + (random() - 0.5) * 0.008,
      size: 1,
      threshold: 0.8 + i * 0.022,
      dev: 0,
      flash: true,
    });
  }

  let time = OPEN_AT;
  let tiltX = 0;
  let tiltY = 0;
  let waves: Wave[] = [];
  let pointer: { u: number; v: number } | null = null;
  let motion = { x: 0, y: 0 };
  let sinceWave = 10;

  const layout = () => {
    phone = width < 768;
    if (phone) {
      const w = Math.min(width * 0.8, screen * 0.42);
      tray = {
        cx: width * 0.53,
        cy: screen * 0.245,
        w,
        h: w * 0.44,
        far: 0.8,
        wall: w * 0.055,
      };
      behind = null;
      counterY = screen * 0.155;
      lamp = { x: width * 0.84, y: screen * 0.105, w: width * 0.12, h: width * 0.08 };
    } else {
      const w = Math.min(width * 0.36, height * 0.72);
      const h = w * 0.43;
      tray = {
        cx: width * 0.775,
        cy: height * 0.6,
        w,
        h,
        far: 0.8,
        wall: w * 0.05,
      };
      // Further back on the same counter, partly behind the first.
      behind = {
        cx: 0,
        cy: 0,
        w: w * 0.6,
        h: h * 0.5,
        far: 0.8,
        wall: w * 0.032,
        frame: { on: tray, u0: -0.62, v0: -0.6, u1: 0.18, v1: -0.08 },
      };
      counterY = height * 0.3;
      lamp = { x: width * 0.905, y: height * 0.13, w: width * 0.075, h: width * 0.048 };
    }
    drawBackdrop();
  };

  /** A tray's body: its shadow, front wall and rim. The developer is drawn each frame. */
  const drawTrayBody = (c: CanvasRenderingContext2D, t: Tray, dim: number) => {
    // Its shadow on the counter, away from the light.
    c.save();
    c.translate(-t.w * 0.05, t.wall * 1.4);
    quad(c, t, -0.02, 0.05, 1.0, 1.08);
    c.fillStyle = css(BLACK, 0.4 * dim);
    c.filter = `blur(${Math.max(1, t.w * 0.03)}px)`;
    c.fill();
    c.restore();

    // The front wall.
    const [nlx, nly] = onTray(t, 0, 1);
    const [nrx] = onTray(t, 1, 1);
    const front = c.createLinearGradient(nlx, nly, nrx, nly);
    front.addColorStop(0, css(mix(body, BLACK, 0.4)));
    front.addColorStop(1, css(mix(body, safe, 0.18 * dim)));
    c.beginPath();
    c.moveTo(nlx, nly);
    c.lineTo(nrx, nly);
    c.lineTo(nrx - t.wall * 0.3, nly + t.wall);
    c.lineTo(nlx + t.wall * 0.3, nly + t.wall);
    c.closePath();
    c.fillStyle = front;
    c.fill();

    // The rim.
    const [flx, fly] = onTray(t, 0, 0);
    const [frx] = onTray(t, 1, 0);
    const rim = c.createLinearGradient(flx, fly, frx, fly);
    rim.addColorStop(0, css(mix(body, safe, 0.08 * dim)));
    rim.addColorStop(1, css(mix(body, safe, 0.32 * dim)));
    quad(c, t, 0, 0, 1, 1);
    c.fillStyle = rim;
    c.fill();
    c.lineJoin = 'round';
    c.lineWidth = Math.max(1, t.w * 0.008);
    c.strokeStyle = rim;
    c.stroke();
    // The inside: the far wall shows above the floor, lit from the right.
    const [ilx, ily] = onTray(t, IN_U, IN_V);
    const [irx] = onTray(t, 1 - IN_U, IN_V);
    const wall = c.createLinearGradient(ilx, ily, irx, ily);
    wall.addColorStop(0, css(mix(innerWall, BLACK, 0.45)));
    wall.addColorStop(1, css(mix(innerWall, BLACK, 1 - dim)));
    quad(c, t, IN_U, IN_V, 1 - IN_U, 1 - IN_V);
    c.fillStyle = wall;
    c.fill();
  };

  /** Everything that does not move: the wall, the safelight, the counter, the trays' bodies. */
  const drawBackdrop = () => {
    backdrop.width = Math.max(1, Math.round(width * dpr));
    backdrop.height = Math.max(1, Math.round(height * dpr));
    const b = backdrop.getContext('2d');
    if (!b) return;
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    const reach = Math.max(width, phone ? screen : height);

    b.fillStyle = css(room);
    b.fillRect(0, 0, width, height);

    // The safelight's glow on the wall.
    const glow = b.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, reach * 0.62);
    glow.addColorStop(0, css(safe, 0.26));
    glow.addColorStop(0.3, css(safe, 0.09));
    glow.addColorStop(1, css(safe, 0));
    b.fillStyle = glow;
    b.fillRect(0, 0, width, counterY);

    // The counter, its back edge catching the light.
    const top = b.createLinearGradient(0, counterY, 0, height);
    top.addColorStop(0, css(mix(counter, safe, 0.1)));
    top.addColorStop(Math.min(1, (phone ? screen * 0.4 : height) / height), css(counter));
    top.addColorStop(1, css(counterFront));
    b.fillStyle = top;
    b.fillRect(0, counterY, width, height - counterY);
    const pool = b.createRadialGradient(
      tray.cx + tray.w * 0.15,
      tray.cy,
      0,
      tray.cx + tray.w * 0.15,
      tray.cy,
      tray.w * 1.1
    );
    pool.addColorStop(0, css(safe, 0.16));
    pool.addColorStop(1, css(safe, 0));
    b.save();
    b.translate(0, tray.cy);
    b.scale(1, 0.55);
    b.translate(0, -tray.cy);
    b.fillStyle = pool;
    b.fillRect(0, tray.cy - tray.w * 1.2, width, tray.w * 2.4);
    b.restore();
    // On wide screens the counter fades into the dark under the headline.
    if (!phone) {
      const fade = b.createLinearGradient(0, 0, width * 0.62, 0);
      fade.addColorStop(0, css(room));
      fade.addColorStop(0.55, css(room, 0.75));
      fade.addColorStop(1, css(room, 0));
      b.fillStyle = fade;
      b.fillRect(0, counterY - 1, width * 0.62, height - counterY + 1);
    }
    const edge = b.createLinearGradient(0, 0, width, 0);
    edge.addColorStop(0, css(safe, 0));
    edge.addColorStop(phone ? 0 : 0.5, css(safe, phone ? 0.04 : 0));
    edge.addColorStop(1, css(safe, 0.32));
    b.fillStyle = edge;
    b.fillRect(0, counterY - 0.5, width, 1.2);

    // The safelight: a dark box with a glowing face, on a bracket.
    const { x, y, w, h } = lamp;
    b.fillStyle = css(mix(room, BLACK, 0.4));
    b.fillRect(x - w * 0.04, y - h * 1.5, w * 0.08, h);
    b.beginPath();
    b.roundRect(x - w / 2, y - h / 2, w, h, Math.max(1, h * 0.12));
    b.fillStyle = css(mix(room, BLACK, 0.5));
    b.fill();
    const face = b.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    face.addColorStop(0, css(mix(safe, WHITE, 0.25)));
    face.addColorStop(1, css(mix(safe, BLACK, 0.25)));
    b.beginPath();
    b.roundRect(x - w * 0.42, y - h * 0.3, w * 0.84, h * 0.72, Math.max(1, h * 0.06));
    b.fillStyle = face;
    b.fill();
    const halo = b.createRadialGradient(x, y, 0, x, y, w * 1.3);
    halo.addColorStop(0, css(safe, 0.35));
    halo.addColorStop(1, css(safe, 0));
    b.fillStyle = halo;
    b.fillRect(x - w * 1.3, y - w * 1.3, w * 2.6, w * 2.6);

    // The tray in the shadow behind, then the one in front.
    if (behind) {
      drawTrayBody(b, behind, 0.35);
      quad(b, behind, IN_U, IN_V + 0.1, 1 - IN_U, 1 - IN_V, behind.wall * 0.5);
      b.fillStyle = css(mix(developer, BLACK, 0.45));
      b.fill();
      // Mostly in shadow: the light falls off toward the left.
      const [lx, ly] = onTray(behind, 0, 0.5);
      const [rx] = onTray(behind, 1, 0.5);
      const shade = b.createLinearGradient(lx, ly, rx, ly);
      shade.addColorStop(0, css(room, 0.6));
      shade.addColorStop(1, css(room, 0.1));
      quad(b, behind, -0.01, -0.01, 1.01, 1.0);
      b.fillStyle = shade;
      b.fill();
    }
    drawTrayBody(b, tray, 1);

    // Tongs on the counter, in front of the tray.
    if (!phone) {
      const [, fy] = onTray(tray, 0, 1);
      const len = tray.w * 0.44;
      const angle = -0.07;
      b.save();
      b.translate(tray.cx - tray.w * 0.12, fy + tray.wall * 3);
      b.rotate(angle);
      b.fillStyle = css(BLACK, 0.35);
      b.fillRect(-len * 0.02, tray.w * 0.012, len, tray.w * 0.02);
      for (const spread of [-1, 1]) {
        b.save();
        b.rotate(spread * 0.03);
        const arm = b.createLinearGradient(0, 0, len, 0);
        arm.addColorStop(0, css(mix(counter, safe, 0.18)));
        arm.addColorStop(1, css(mix(counter, safe, 0.42)));
        b.beginPath();
        b.roundRect(0, -tray.w * 0.007, len, tray.w * 0.014, tray.w * 0.007);
        b.fillStyle = arm;
        b.fill();
        b.restore();
      }
      b.beginPath();
      b.arc(0, 0, tray.w * 0.014, 0, Math.PI * 2);
      b.fillStyle = css(mix(counter, safe, 0.28));
      b.fill();
      b.restore();
    }
  };

  const moment = () => {
    const k = Math.floor(time / CYCLE);
    return { k, t: time - k * CYCLE };
  };

  const spawnWave = (dx: number, dy: number, strength: number) => {
    const n = Math.hypot(dx, dy) || 1;
    const ux = dx / n;
    const uy = dy / n;
    const corners = [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ].map(([u, v]) => u * ux + v * uy);
    waves.push({
      dx: ux,
      dy: uy,
      at: Math.min(...corners) - 0.08,
      end: Math.max(...corners) + 0.5,
      strength,
    });
    if (waves.length > 3) waves.shift();
  };

  /** How much the waves are washing over a point of the tray just now. */
  const washAt = (u: number, v: number) => {
    let sum = 0;
    for (const w of waves) {
      const passed = w.at - (u * w.dx + v * w.dy);
      if (passed > 0 && passed < 0.7) sum += w.strength * Math.exp(-passed / 0.16);
    }
    return sum;
  };

  /** A point of the plate, in tray coordinates. */
  const plateToTray = (s: Speck): [number, number] => [
    PLATE.u0 + s.u * (PLATE.u1 - PLATE.u0),
    PLATE.v0 + s.v * (PLATE.v1 - PLATE.v0),
  ];

  const drawDeveloper = () => {
    const { t } = moment();
    const drop = tray.wall * 0.7;
    const scale = tray.w / 520;
    // The plate goes in at the start of its cycle and is lifted out at the end.
    const plateIn = ramp(t, 0, 0.5) * (1 - ramp(t, LIFT_FROM, CYCLE - 0.15));
    const lift = ramp(t, LIFT_FROM, CYCLE) * tray.h * 0.22;

    ctx.save();
    quad(ctx, tray, IN_U, IN_V, 1 - IN_U, 1 - IN_V);
    ctx.clip();

    // The floor, below the rim, so the far wall shows above it.
    quad(ctx, tray, IN_U, IN_V + 0.07, 1 - IN_U, 1 - IN_V + 0.05, drop);
    ctx.fillStyle = css(floor);
    ctx.fill();

    if (plateIn > 0.001) {
      ctx.save();
      ctx.globalAlpha = plateIn;
      ctx.translate(0, -lift);
      // Its shadow on the floor, then the glass, lit from the right.
      ctx.save();
      ctx.translate(-tray.w * 0.012, tray.h * 0.02);
      quad(ctx, tray, PLATE.u0, PLATE.v0, PLATE.u1, PLATE.v1, drop);
      ctx.fillStyle = css(BLACK, 0.35);
      ctx.fill();
      ctx.restore();
      const [px0, py0] = onTray(tray, PLATE.u0, PLATE.v0, drop);
      const [px1, py1] = onTray(tray, PLATE.u1, PLATE.v1, drop);
      const glass = ctx.createLinearGradient(px0, py1, px1, py0);
      glass.addColorStop(0, css(mix(plateLit, BLACK, 0.35)));
      glass.addColorStop(1, css(plateLit));
      quad(ctx, tray, PLATE.u0, PLATE.v0, PLATE.u1, PLATE.v1, drop);
      ctx.fillStyle = glass;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = css(mix(plateLit, WHITE, 0.4), 0.5);
      ctx.stroke();

      // The stars, dark on the pale glass.
      for (const s of specks) {
        if (s.flash) continue;
        const shown = ramp(s.dev, s.threshold, s.threshold + 0.16);
        if (shown < 0.02) continue;
        const [u, v] = plateToTray(s);
        const [x, y] = onTray(tray, u, v, drop);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.3, s.size * scale * (0.55 + 0.45 * shown)), 0, Math.PI * 2);
        ctx.fillStyle = css(speck, 0.85 * shown);
        ctx.fill();
      }
      ctx.restore();
    }

    // The developer over it: deeper on the side it has tilted toward.
    const [ax, ay] = onTray(tray, 0.5 - tiltX * 0.6, 0.5 - tiltY * 0.6);
    const [bx, by] = onTray(tray, 0.5 + tiltX * 0.6, 0.5 + tiltY * 0.6);
    const depth = ctx.createLinearGradient(ax, ay, bx + 0.01, by + 0.01);
    depth.addColorStop(0, css(developer, 0.12));
    depth.addColorStop(1, css(developer, 0.12 + Math.min(0.3, Math.hypot(tiltX, tiltY) * 0.9)));
    quad(ctx, tray, 0, 0, 1, 1);
    ctx.fillStyle = depth;
    ctx.fill();

    // The nine, glowing through the developer.
    if (plateIn > 0.001) {
      ctx.save();
      ctx.translate(0, -lift);
      ctx.globalCompositeOperation = 'lighter';
      for (const s of specks) {
        if (!s.flash) continue;
        const shown = ramp(s.dev, s.threshold, s.threshold + 0.09) * plateIn;
        if (shown < 0.01) continue;
        const [u, v] = plateToTray(s);
        const [x, y] = onTray(tray, u, v, drop);
        const r = 15 * scale * (0.6 + 0.4 * shown);
        const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
        halo.addColorStop(0, css(accent, 0.75 * shown));
        halo.addColorStop(0.35, css(accent, 0.22 * shown));
        halo.addColorStop(1, css(accent, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.6, 2.1 * scale), 0, Math.PI * 2);
        ctx.fillStyle = css(core, shown);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'lighter';
    // The safelight in the surface, sliding as the developer tilts.
    const [hx, hy] = onTray(tray, 0.72 - tiltX * 0.3, 0.24 - tiltY * 0.3);
    const rx = tray.w * 0.3;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(1, 0.38);
    const shine = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    shine.addColorStop(0, css(sheen, 0.2));
    shine.addColorStop(0.4, css(sheen, 0.07));
    shine.addColorStop(1, css(sheen, 0));
    ctx.fillStyle = shine;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
    // The lamp itself, mirrored in the developer.
    const [lx, ly] = onTray(tray, 0.8 - tiltX * 0.35, 0.17 - tiltY * 0.35);
    const lw = tray.w * 0.12;
    const lh = tray.h * 0.075;
    const mirror = ctx.createLinearGradient(lx, ly - lh / 2, lx, ly + lh / 2);
    mirror.addColorStop(0, css(sheen, 0.05));
    mirror.addColorStop(1, css(sheen, 0.24));
    ctx.beginPath();
    ctx.roundRect(lx - lw / 2, ly - lh / 2, lw, lh, lh * 0.25);
    ctx.fillStyle = mirror;
    ctx.fill();
    // The developer's edge against the far wall.
    ctx.beginPath();
    ctx.moveTo(...onTray(tray, IN_U, IN_V + 0.035 + tiltY * 0.05));
    ctx.lineTo(...onTray(tray, 1 - IN_U, IN_V + 0.035 - tiltX * 0.04 + tiltY * 0.05));
    ctx.lineWidth = Math.max(1, tray.w * 0.003);
    ctx.strokeStyle = css(sheen, 0.22);
    ctx.stroke();

    // Each wave: a bright crest, and a fainter wash behind it.
    for (const w of waves) {
      const fade = Math.min(1, (w.end - w.at) / 0.5) * w.strength;
      if (fade <= 0) continue;
      for (const [back, width, alpha] of [
        [0.07, 0.1, 0.06],
        [0.015, 0.035, 0.1],
        [0, 0.01, 0.3],
      ]) {
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const s = -1 + (i / 16) * 2;
          // The crest bows forward in the middle, as a wave does.
          const along = w.at - back + 0.05 * (1 - s * s);
          const [x, y] = onTray(tray, w.dx * along - w.dy * s, w.dy * along + w.dx * s);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineWidth = tray.w * width;
        ctx.lineCap = 'round';
        ctx.strokeStyle = css(sheen, alpha * Math.min(1, fade));
        ctx.stroke();
      }
    }
    ctx.restore();

    // The rim's inner edge, catching the light on the far and right sides.
    ctx.lineWidth = Math.max(1, tray.w * 0.004);
    ctx.beginPath();
    ctx.moveTo(...onTray(tray, IN_U, IN_V));
    ctx.lineTo(...onTray(tray, 1 - IN_U, IN_V));
    ctx.lineTo(...onTray(tray, 1 - IN_U, 1 - IN_V));
    ctx.strokeStyle = css(sheen, 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...onTray(tray, 0, 0));
    ctx.lineTo(...onTray(tray, 1, 0));
    ctx.lineTo(...onTray(tray, 1, 1));
    ctx.strokeStyle = css(sheen, 0.4);
    ctx.stroke();
  };

  const scene: Scene = {
    // Seconds into its play (which opens at OPEN_AT): the plate developed, all nine lit.
    stillAt: 7.6,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      const before = moment().k;
      time += dt;
      const { k, t } = moment();
      if (k !== before) {
        for (const s of specks) s.dev = 0;
      }
      // A slow wave as each plate starts.
      if (t - dt < 1.1 && t >= 1.1) spawnWave(0.85, 0.45, 0.6);

      sinceWave += dt;
      if (pointer && Math.hypot(motion.x, motion.y) > 0.22 && sinceWave > 0.7) {
        spawnWave(motion.x, motion.y, 1);
        motion = { x: 0, y: 0 };
        sinceWave = 0;
      }
      const decay = Math.exp(-dt * 2.5);
      motion = { x: motion.x * decay, y: motion.y * decay };

      for (const w of waves) w.at += dt * WAVE_SPEED;
      waves = waves.filter((w) => w.at < w.end);

      const working = t > DEVELOP_FROM && t < LIFT_FROM;
      if (working) {
        const rate = 1 / DEVELOP_FOR;
        for (const s of specks) {
          if (s.dev >= 1) continue;
          const [u, v] = plateToTray(s);
          s.dev = Math.min(1, s.dev + dt * rate * (1 + 4 * washAt(u, v)));
        }
      }

      // The developer tilts toward the pointer, or rocks gently on its own.
      const targetX = pointer
        ? Math.max(-0.3, Math.min(0.3, (pointer.u - 0.5) * 0.6))
        : 0.08 * Math.sin(time * 0.7);
      const targetY = pointer
        ? Math.max(-0.3, Math.min(0.3, (pointer.v - 0.5) * 0.6))
        : 0.05 * Math.sin(time * 0.5 + 1);
      const ease = Math.min(1, dt * 2.2);
      tiltX += (targetX - tiltX) * ease;
      tiltY += (targetY - tiltY) * ease;
    },
    pointer(x, y) {
      const [u, v] = offTray(tray, x, y);
      const over = u > -0.2 && u < 1.2 && v > -0.35 && v < 1.35;
      if (!over) {
        pointer = null;
        return;
      }
      if (pointer) motion = { x: motion.x + (u - pointer.u), y: motion.y + (v - pointer.v) };
      pointer = { u, v };
    },
    pointerOut() {
      pointer = null;
      motion = { x: 0, y: 0 };
    },
    draw() {
      if (tray.w < 4) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawDeveloper();
    },
  };

  return play(canvas, scene, options);
};
