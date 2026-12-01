import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Option F, "Night assistant": inside an observatory dome on a night in
 * 1950, seen from the floor. A great riveted telescope on a heavy fork
 * stands under the open slit; an observer in a long coat waits on a wooden
 * platform at its plate holder; a red lamp lights a logbook on the desk.
 * Through the slit: a band of deep sky, the Milky Way and its stars, with
 * nothing in orbit.
 *
 * The verb is "a patient watch, rewarded". Every nine seconds nine brief
 * points of light come one after another in a short row in the slit, as
 * crisp as stars, then fade; the telescope is already pointed there.
 *
 * The pointer turns the dome: the slit slides toward it, the telescope
 * follows, and the observer turns to look. Wherever the slit settles, the
 * next run of points comes there. A warm tint marks only the points and the
 * lamp.
 */

const CYCLE = 9;
/** When in its cycle each of the nine lands, and how far apart. */
const FIRST = 0.5;
const STEP = 0.17;

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` toward `b` by `t`, as "r, g, b" for a colour at an opacity. */
function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(', ');
}

/** "r, g, b" back to "#rrggbb", to mix a mix again. */
function hex(channels: string): string {
  return (
    '#' +
    channels
      .split(',')
      .map((v) => Number(v).toString(16).padStart(2, '0'))
      .join('')
  );
}

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
}

export const createAssistant: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = options.ground;
  // The room: night-dark, a little warm where the lamp reaches.
  const vaultTop = mix(ground, '#000000', 0.55);
  const vaultLow = mix(ground, '#000000', 0.25);
  const rib = mix(ground, options.ink2, 0.35);
  const wallTop = mix(ground, '#000000', 0.3);
  const wallLow = mix(ground, options.ink2, 0.08);
  const floor = mix(ground, '#000000', 0.45);
  // The sky in the slit.
  const skyTop = mix(ground, '#000000', 0.5);
  const skyLow = mix(ground, options.ink2, 0.22);
  const starTint = mix(options.text, '#ffffff', 0.5);
  const milky = mix(options.text, options.ink2, 0.3);
  // The lamp: the accent pulled toward a darkroom red.
  const lampRed = mix(options.accent, '#c2301c', 0.5);
  const lampWarm = mix(options.accent, '#ffffff', 0.35);
  // The telescope's cream enamel, by lamp and in shade, and its iron.
  const enamelLit = mix(hex(mix(options.text, options.accent, 0.22)), ground, 0.4);
  const enamelMid = mix(hex(mix(options.text, options.accent, 0.12)), ground, 0.68);
  const enamelDark = mix(ground, options.ink2, 0.2);
  const iron = mix(ground, options.ink2, 0.42);
  const ironLit = mix(options.ink2, options.text, 0.35);
  const ironDark = mix(ground, '#000000', 0.2);
  const brass = mix(hex(mix(options.accent, options.text, 0.45)), ground, 0.35);
  const wood = mix(hex(mix(options.accent, '#5a3418', 0.55)), ground, 0.5);
  const woodLit = mix(hex(mix(options.accent, '#ffffff', 0.15)), ground, 0.45);
  const coat = mix(ground, '#000000', 0.55);
  const page = mix(hex(mix(options.text, options.accent, 0.3)), ground, 0.25);
  const core = mix(options.accent, '#ffffff', 0.82);
  const halo = mix(options.accent, '#ffffff', 0.35);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let unit = 1;
  let floorY = 0;
  let rimY = 0;
  /** The dome's crown, above the canvas: where its ribs meet. */
  let crown = { x: 0, y: 0 };
  let slitWidth = 0;
  let slitRest = 0;
  let slitMin = 0;
  let slitMax = 0;
  let rowY = 0;
  let spacing = 0;
  let heading = 0;
  /** How far the dome may turn, so the observer's hand stays on the plate holder. */
  let slitLo = 0;
  let slitHi = 0;
  let pivot = { x: 0, y: 0 };
  let length = 0;
  let observer = { x: 0, feet: 0, h: 0 };
  let desk = { x: 0, y: 0 };
  let stars: Star[] = [];

  // Fixed layers, drawn once per size: the sky behind the slit, the room
  // behind the telescope, and the desk in front of it.
  const sky = document.createElement('canvas');
  const room = document.createElement('canvas');
  const front = document.createElement('canvas');

  // Where the slit is now (its foot, in canvas x), and where it is going.
  let slit = 0;
  let slitTo = 0;
  let aim = 0;
  let look = -0.6;
  let time = 0;
  let row = { x: 0, y: 0 };
  let settled = 0;
  let pointer: { x: number; y: number } | null = null;

  /** How far along a rib toward the crown a height is: 1 at the rim. */
  const along = (y: number) => {
    const u = clamp01((y - crown.y) / (rimY - crown.y));
    return Math.sin((u * Math.PI) / 2);
  };
  /** The x of the rib that meets the rim at `foot`, at height `y`. */
  const ribX = (foot: number, y: number) => crown.x + (foot - crown.x) * along(y);
  /** The slit's two edges at height `y`: they narrow a little toward the crown. */
  const slitEdges = (foot: number, y: number) => {
    const centre = ribX(foot, y);
    const half = (slitWidth / 2) * (0.82 + 0.18 * along(y));
    return [centre - half, centre + half];
  };

  const angleTo = (x: number, y: number) =>
    Math.max(-0.62, Math.min(0.62, Math.atan2(x - pivot.x, pivot.y - y)));

  /** The plate holder, at the telescope's lower end, for a given aim. */
  const plateAt = (angle: number) => {
    const d = length * 0.4;
    return { x: pivot.x - Math.sin(angle) * d, y: pivot.y + Math.cos(angle) * d };
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      floorY = screen * 0.38;
      rimY = screen * 0.2;
      crown = { x: width * 0.6, y: -screen * 0.28 };
      length = Math.min(screen * 0.22, width * 0.5);
      pivot = { x: width * 0.58, y: screen * 0.275 };
      slitRest = width * 0.68;
      slitMin = width * 0.2;
      slitMax = width * 0.9;
      unit = Math.min(width, screen * 0.5);
    } else {
      floorY = height * 0.9;
      rimY = height * 0.5;
      crown = { x: width * 0.8, y: -height * 0.55 };
      length = Math.min(height * 0.6, width * 0.31);
      pivot = { x: width * 0.78, y: height * 0.56 };
      slitRest = width * 0.875;
      slitMin = width * 0.63;
      slitMax = width * 0.97;
      unit = Math.min(width * 0.42, height);
    }
    slitWidth = length * 0.44;
    slit = slitTo = slitRest;
    // The run of points sits high in the slit, clear of the telescope's dew
    // cap below it whatever the aim: its lowest point stays above the cap.
    spacing = unit * (phone ? 0.026 : 0.027);
    heading = phone ? -Math.PI + 0.55 : -Math.PI / 2 - 0.7;
    rowY = pivot.y - (length * 0.66 + 4 * spacing * Math.abs(Math.sin(heading)) + length * 0.13);

    // The observer stands where the plate holder hangs when the telescope
    // points at the slit's resting place: on the floor, or on a platform.
    const rest = angleTo(ribX(slitRest, rowY), rowY);
    aim = rest;
    const plate = plateAt(rest);
    const h = length * 0.43;
    const feet = Math.min(floorY, plate.y + h * 0.78);
    observer = { x: plate.x - h * 0.4, feet, h };

    // The dome turns only as far as keeps the plate holder in the observer's
    // reach: find that stretch of slit positions about its resting place.
    const shoulder = { x: observer.x + h * 0.06, y: feet - h * 0.75 };
    const reachable = (foot: number) => {
      const at = plateAt(angleTo(ribX(foot, rowY), rowY));
      return (
        at.x > shoulder.x + h * 0.08 && Math.hypot(at.x - shoulder.x, at.y - shoulder.y) < h * 0.42
      );
    };
    slitLo = slitHi = slitRest;
    const stride = width / 400;
    while (slitLo - stride > slitMin && reachable(slitLo - stride)) slitLo -= stride;
    while (slitHi + stride < slitMax && reachable(slitHi + stride)) slitHi += stride;
    desk = { x: pivot.x + length * 0.34, y: floorY - length * 0.17 };

    const random = mulberry(1950);
    const count = Math.round((width * rimY) / (phone ? 380 : 520));
    stars = Array.from({ length: count }, () => {
      const bright = Math.pow(random(), 7);
      return {
        x: random() * width,
        y: random() * rimY,
        size: 0.45 + bright * 1.7 + random() * 0.3,
        alpha: 0.3 + bright * 0.7 + random() * 0.2,
      };
    });

    row = { x: ribX(slit, rowY), y: rowY };
    drawSky();
    drawRoom();
    drawFront();
  };

  const sizeLayer = (layer: HTMLCanvasElement) => {
    layer.width = Math.max(1, Math.round(width * dpr));
    layer.height = Math.max(1, Math.round(height * dpr));
    const c = layer.getContext('2d');
    if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    return c;
  };

  /** The night: deep at the top, the Milky Way across, and its stars. */
  const drawSky = () => {
    const c = sizeLayer(sky);
    if (!c) return;
    const g = c.createLinearGradient(0, 0, 0, rimY);
    g.addColorStop(0, `rgb(${skyTop})`);
    g.addColorStop(1, `rgb(${skyLow})`);
    c.fillStyle = g;
    c.fillRect(0, 0, width, rimY + 2);
    // The Milky Way: soft clouds along a line that crosses the slit's range.
    const random = mulberry(1957);
    const from = { x: phone ? width * 0.05 : width * 0.55, y: rimY * 1.05 };
    const to = { x: width * 1.05, y: -rimY * 0.1 };
    for (let i = 0; i < 70; i++) {
      const u = random();
      const x = from.x + (to.x - from.x) * u + (random() - 0.5) * unit * 0.12;
      const y = from.y + (to.y - from.y) * u + (random() - 0.5) * unit * 0.12;
      const r = unit * (0.05 + random() * 0.09);
      const cloud = c.createRadialGradient(x, y, 0, x, y, r);
      cloud.addColorStop(0, `rgba(${milky}, ${0.05 + random() * 0.04})`);
      cloud.addColorStop(1, `rgba(${milky}, 0)`);
      c.fillStyle = cloud;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const s of stars) {
      c.fillStyle = `rgba(${starTint}, ${Math.min(1, s.alpha)})`;
      c.beginPath();
      c.arc(s.x, s.y, s.size * 0.75, 0, Math.PI * 2);
      c.fill();
    }
  };

  /** The wall below the dome, the floor, and the lamp's pool on it. */
  const drawRoom = () => {
    const c = sizeLayer(room);
    if (!c || length < 4) return;
    const wall = c.createLinearGradient(0, rimY, 0, floorY);
    wall.addColorStop(0, `rgb(${wallTop})`);
    wall.addColorStop(1, `rgb(${wallLow})`);
    c.fillStyle = wall;
    c.fillRect(0, rimY, width, floorY - rimY);
    // The wall's panels.
    // Away from the text column on wide screens: the room fades out to its left.
    const fadeFrom = phone ? -1 : width * 0.46;
    const fadeTo = phone ? 0 : width * 0.64;
    const fade = (rgbString: string, alpha: number) => {
      const g = c.createLinearGradient(fadeFrom, 0, fadeTo, 0);
      g.addColorStop(0, `rgba(${rgbString}, 0)`);
      g.addColorStop(1, `rgba(${rgbString}, ${alpha})`);
      return g;
    };
    c.strokeStyle = fade(rib, 0.35);
    c.lineWidth = 1;
    const panel = length * 0.42;
    for (let x = pivot.x - panel * 8; x < width + panel; x += panel) {
      c.beginPath();
      c.moveTo(x, rimY + length * 0.05);
      c.lineTo(x, floorY);
      c.stroke();
    }
    // The ledge the dome turns on.
    c.fillStyle = fade(mix(ground, options.ink2, 0.25), 1);
    c.fillRect(0, rimY, width, Math.max(2, length * 0.035));
    c.fillStyle = fade(starTint, 0.12);
    c.fillRect(0, rimY, width, 1);
    // The floor.
    c.fillStyle = `rgb(${floor})`;
    c.fillRect(0, floorY, width, height - floorY + 2);
    // The lamp's light, pooled on the floor and up the wall behind the desk.
    const lx = desk.x + length * 0.2;
    const pool = c.createRadialGradient(lx, floorY, 0, lx, floorY, length * 0.9);
    pool.addColorStop(0, `rgba(${lampRed}, 0.28)`);
    pool.addColorStop(1, `rgba(${lampRed}, 0)`);
    c.fillStyle = pool;
    c.fillRect(0, rimY, width, height - rimY);
  };

  /** The desk, the red lamp on it and the open logbook, in front of all. */
  const drawFront = () => {
    const c = sizeLayer(front);
    if (!c || length < 4) return;
    const top = desk.y;
    const left = desk.x;
    const thick = Math.max(2, length * 0.022);
    // Legs, then the top, lit along its front edge.
    c.fillStyle = `rgb(${wood})`;
    c.fillRect(left + length * 0.03, top, length * 0.03, floorY - top);
    c.fillRect(width - length * 0.06, top, length * 0.03, floorY - top);
    c.fillStyle = `rgb(${woodLit})`;
    c.fillRect(left, top - thick, width - left + 10, thick);
    c.fillStyle = `rgb(${wood})`;
    c.fillRect(left, top, width - left + 10, thick * 1.6);
    // The logbook, open, its pages lit red.
    const bx = left + length * 0.06;
    const bw = length * 0.11;
    const bh = length * 0.018;
    c.fillStyle = `rgb(${page})`;
    c.beginPath();
    c.moveTo(bx, top - thick);
    c.lineTo(bx + bw, top - thick - bh);
    c.lineTo(bx + bw * 2, top - thick);
    c.lineTo(bx + bw * 2 - bw * 0.1, top - thick + 1);
    c.lineTo(bx + bw * 0.1, top - thick + 1);
    c.closePath();
    c.fill();
    c.strokeStyle = `rgba(${ground}, 0.45)`;
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(bx + bw, top - thick - bh);
    c.lineTo(bx + bw, top - thick);
    c.stroke();
    // The lamp: a base, a stem bent over, and a small shade.
    const lx = left + length * 0.26;
    const stemTop = top - thick - length * 0.13;
    c.strokeStyle = `rgb(${iron})`;
    c.lineWidth = Math.max(1.2, length * 0.008);
    c.beginPath();
    c.moveTo(lx, top - thick);
    c.lineTo(lx, stemTop);
    c.lineTo(lx - length * 0.06, stemTop + length * 0.02);
    c.stroke();
    c.fillStyle = `rgb(${ironDark})`;
    c.fillRect(lx - length * 0.025, top - thick - length * 0.01, length * 0.05, length * 0.01);
    const sx = lx - length * 0.06;
    const sy = stemTop + length * 0.02;
    const sw = length * 0.05;
    c.fillStyle = `rgb(${iron})`;
    c.beginPath();
    c.moveTo(sx - sw * 0.35, sy);
    c.lineTo(sx + sw * 0.35, sy);
    c.lineTo(sx + sw * 0.6, sy + sw * 0.55);
    c.lineTo(sx - sw * 0.6, sy + sw * 0.55);
    c.closePath();
    c.fill();
    // The bulb's red under the shade, and the light falling from it.
    c.fillStyle = `rgb(${lampWarm})`;
    c.fillRect(sx - sw * 0.45, sy + sw * 0.5, sw * 0.9, Math.max(1, sw * 0.12));
    const fall = c.createRadialGradient(sx, sy + sw, 0, sx, sy + sw, length * 0.32);
    fall.addColorStop(0, `rgba(${lampRed}, 0.55)`);
    fall.addColorStop(1, `rgba(${lampRed}, 0)`);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = fall;
    c.fillRect(sx - length * 0.32, sy, length * 0.64, length * 0.4);
    c.globalCompositeOperation = 'source-over';
  };

  /** The dome's vault, with its slit open on the sky where it now stands. */
  const drawVault = () => {
    const vault = ctx.createLinearGradient(0, 0, 0, rimY);
    vault.addColorStop(0, `rgb(${vaultTop})`);
    vault.addColorStop(1, `rgb(${vaultLow})`);
    ctx.fillStyle = vault;
    ctx.fillRect(0, 0, width, rimY);

    // The ribs, turning with the dome.
    const spacing = length * 0.5;
    ctx.strokeStyle = `rgba(${rib}, 0.55)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = -14; k <= 14; k++) {
      if (Math.abs(k) * spacing < slitWidth * 0.8) continue;
      const foot = slit + k * spacing;
      for (let y = rimY; y >= -2; y -= 6) {
        const x = ribX(foot, y);
        if (y === rimY) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // The slit: the sky through it, and its edges catching the starlight.
    const left: { x: number; y: number }[] = [];
    const right: { x: number; y: number }[] = [];
    for (let y = rimY; y >= -6; y -= 6) {
      const [a, b] = slitEdges(slit, y);
      left.push({ x: a, y });
      right.push({ x: b, y });
    }
    ctx.save();
    ctx.beginPath();
    left.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.clip();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sky, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawPoints();
    ctx.restore();

    // The shutter's lips, a thin lit edge on each side.
    for (const [edge, alpha] of [
      [left, 0.32],
      [right, 0.18],
    ] as const) {
      ctx.strokeStyle = `rgba(${starTint}, ${alpha})`;
      ctx.lineWidth = Math.max(1, length * 0.006);
      ctx.beginPath();
      edge.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
    // The sky's faint light spilling just inside the slit.
    const foot = slitEdges(slit, rimY);
    const spill = ctx.createLinearGradient(0, rimY * 0.4, 0, rimY);
    spill.addColorStop(0, `rgba(${skyLow}, 0)`);
    spill.addColorStop(1, `rgba(${skyLow}, 0.25)`);
    ctx.fillStyle = spill;
    ctx.fillRect(foot[0] - slitWidth * 0.3, rimY * 0.4, slitWidth * 1.6, rimY * 0.6);
  };

  /** The nine points: each a crisp star that flashes, holds a moment and fades. */
  const drawPoints = () => {
    const t = time % CYCLE;
    // Across the slit on a slant, as a run along a line.
    for (let i = 0; i < 9; i++) {
      const since = t - (FIRST + i * STEP);
      if (since < 0) continue;
      const pop = Math.exp(-since / 0.09);
      const b = ramp(since, 0, 0.04) * Math.exp(-since / 1.5) * (0.75 + 0.35 * pop);
      if (b < 0.01) continue;
      const d = (i - 4) * spacing;
      const x = row.x + Math.cos(heading) * d;
      const y = row.y + Math.sin(heading) * d;
      const size = 1.5 + pop * 0.9 + unit * 0.0015;
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 4);
      g.addColorStop(0, `rgba(${halo}, ${0.45 * b})`);
      g.addColorStop(1, `rgba(${halo}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, size * 4, 0, Math.PI * 2);
      ctx.fill();
      const spike = size * (3.2 + pop * 2.5);
      ctx.strokeStyle = `rgba(${core}, ${0.55 * Math.min(1, b)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - spike, y);
      ctx.lineTo(x + spike, y);
      ctx.moveTo(x, y - spike);
      ctx.lineTo(x, y + spike);
      ctx.stroke();
      ctx.fillStyle = `rgba(${core}, ${Math.min(1, b)})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /** The telescope: tube, rings and rivets, mirror cell, plate holder, finder. */
  const drawTelescope = () => {
    const L = length;
    const D = L * 0.19;
    ctx.save();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(aim);

    // A counterweight on its bar, on the shaded side near the foot.
    ctx.fillStyle = `rgb(${iron})`;
    ctx.fillRect(-D / 2 - D * 0.22, L * 0.06, D * 0.22, Math.max(1, D * 0.06));
    ctx.fillStyle = `rgb(${ironDark})`;
    ctx.fillRect(-D / 2 - D * 0.36, L * 0.03, D * 0.16, L * 0.14);
    ctx.fillStyle = `rgba(${ironLit}, 0.4)`;
    ctx.fillRect(-D / 2 - D * 0.36, L * 0.03, D * 0.16, Math.max(1, L * 0.006));

    // The tube, cream enamel lit from the lamp's side.
    const body = ctx.createLinearGradient(-D / 2, 0, D / 2, 0);
    body.addColorStop(0, `rgb(${enamelDark})`);
    body.addColorStop(0.45, `rgb(${enamelMid})`);
    body.addColorStop(0.82, `rgb(${enamelLit})`);
    body.addColorStop(1, `rgb(${enamelMid})`);
    ctx.fillStyle = body;
    ctx.fillRect(-D / 2, -L * 0.6, D, L * 0.86);

    // Its rings, each with a row of rivets.
    const rivet = Math.max(0.7, D * 0.022);
    for (const y of [-L * 0.57, -L * 0.38, -L * 0.17, L * 0.05, L * 0.22]) {
      const band = ctx.createLinearGradient(-D / 2, 0, D / 2, 0);
      band.addColorStop(0, `rgb(${enamelDark})`);
      band.addColorStop(0.8, `rgb(${mix(hex(enamelLit), '#ffffff', 0.08)})`);
      band.addColorStop(1, `rgb(${enamelMid})`);
      ctx.fillStyle = band;
      ctx.fillRect(-D * 0.52, y, D * 1.04, L * 0.022);
      ctx.fillStyle = `rgba(${ironDark}, 0.5)`;
      ctx.fillRect(-D * 0.52, y + L * 0.022, D * 1.04, Math.max(0.6, L * 0.003));
      for (let j = 0; j < 7; j++) {
        const x = -D / 2 + ((j + 0.5) * D) / 7;
        const lit = 0.25 + 0.5 * ((j + 0.5) / 7);
        ctx.fillStyle = `rgba(${starTint}, ${lit * 0.5})`;
        ctx.beginPath();
        ctx.arc(x, y + L * 0.011, rivet, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The top ring and dew cap, a little wider, dark inside its mouth.
    const capTop = -L * 0.66;
    ctx.fillStyle = `rgb(${iron})`;
    ctx.fillRect(-D * 0.55, capTop, D * 1.1, L * 0.07);
    ctx.fillStyle = `rgba(${ironLit}, 0.55)`;
    ctx.fillRect(D * 0.25, capTop, D * 0.3, L * 0.07);
    ctx.fillStyle = `rgba(${starTint}, 0.4)`;
    ctx.fillRect(-D * 0.55, capTop, D * 1.1, Math.max(1, L * 0.004));

    // The mirror cell at the foot: wider, iron, bolted.
    ctx.fillStyle = `rgb(${iron})`;
    ctx.beginPath();
    ctx.moveTo(-D * 0.56, L * 0.26);
    ctx.lineTo(D * 0.56, L * 0.26);
    ctx.lineTo(D * 0.44, L * 0.34);
    ctx.lineTo(-D * 0.44, L * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(${ironLit}, 0.5)`;
    ctx.fillRect(D * 0.2, L * 0.26, D * 0.32, L * 0.08 * 0.9);
    for (let j = 0; j < 5; j++) {
      ctx.fillStyle = `rgba(${starTint}, 0.35)`;
      ctx.beginPath();
      ctx.arc(-D * 0.4 + (j * D * 0.8) / 4, L * 0.275, rivet * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // The plate holder below it, brass, with its knob.
    ctx.fillStyle = `rgb(${brass})`;
    ctx.fillRect(-D * 0.17, L * 0.34, D * 0.34, L * 0.04);
    ctx.fillStyle = `rgba(${lampWarm}, 0.3)`;
    ctx.fillRect(D * 0.05, L * 0.34, D * 0.12, L * 0.04);
    ctx.fillStyle = `rgb(${ironDark})`;
    ctx.fillRect(-D * 0.04, L * 0.38, D * 0.08, L * 0.015);

    // The finder: a small telescope riding on the big one, on two brackets.
    const fx = D * 0.5 + D * 0.1;
    const fd = D * 0.16;
    ctx.fillStyle = `rgb(${iron})`;
    ctx.fillRect(D * 0.5, -L * 0.46, D * 0.12, L * 0.012);
    ctx.fillRect(D * 0.5, -L * 0.25, D * 0.12, L * 0.012);
    const finder = ctx.createLinearGradient(fx, 0, fx + fd, 0);
    finder.addColorStop(0, `rgb(${enamelMid})`);
    finder.addColorStop(1, `rgb(${enamelLit})`);
    ctx.fillStyle = finder;
    ctx.fillRect(fx, -L * 0.5, fd, L * 0.3);
    ctx.fillStyle = `rgb(${iron})`;
    ctx.fillRect(fx - fd * 0.1, -L * 0.51, fd * 1.2, L * 0.03);
    ctx.restore();

    // The mount, as observatories built them then: a tapered pier on a
    // flange, a collar, the drum of the polar axis, and a broad fork whose
    // near arm holds the tube at its trunnion, in front of it.
    const pierTop = pivot.y + L * 0.5;
    const forkFoot = pivot.y + L * 0.3;
    // Nothing of it below the floor, where a short phone room cuts it off.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, floorY);
    ctx.clip();
    const shade = (x0: number, x1: number) => {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, `rgb(${ironDark})`);
      g.addColorStop(0.62, `rgb(${iron})`);
      g.addColorStop(0.86, `rgb(${mix(hex(iron), hex(ironLit), 0.45)})`);
      g.addColorStop(1, `rgb(${ironDark})`);
      return g;
    };
    if (floorY > pierTop) {
      const baseW = D * 1.25;
      const topW = D * 0.78;
      ctx.fillStyle = shade(pivot.x - baseW, pivot.x + baseW);
      ctx.beginPath();
      ctx.moveTo(pivot.x - topW, pierTop);
      ctx.lineTo(pivot.x + topW, pierTop);
      ctx.lineTo(pivot.x + baseW * 0.82, floorY);
      ctx.lineTo(pivot.x - baseW * 0.82, floorY);
      ctx.closePath();
      ctx.fill();
      // The flange it stands on, bolted to the floor.
      const flange = L * 0.028;
      ctx.fillStyle = shade(pivot.x - baseW * 1.1, pivot.x + baseW * 1.1);
      ctx.fillRect(pivot.x - baseW * 1.05, floorY - flange, baseW * 2.1, flange + 1);
      ctx.fillStyle = `rgba(${ironLit}, 0.5)`;
      ctx.fillRect(
        pivot.x - baseW * 1.05,
        floorY - flange,
        baseW * 2.1,
        Math.max(1, flange * 0.18)
      );
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = `rgba(${starTint}, 0.25)`;
        ctx.beginPath();
        ctx.arc(
          pivot.x - baseW * 0.9 + (j * baseW * 1.8) / 5,
          floorY - flange * 0.5,
          rivet * 1.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    // The collar, and the drum of the polar axis, leaning away from the observer.
    ctx.fillStyle = shade(pivot.x - D * 0.95, pivot.x + D * 0.95);
    ctx.fillRect(pivot.x - D * 0.92, pierTop - L * 0.035, D * 1.84, L * 0.04);
    ctx.save();
    ctx.translate(pivot.x + D * 0.12, (pierTop + forkFoot) / 2);
    ctx.rotate(0.42);
    ctx.fillStyle = shade(-D * 0.62, D * 0.62);
    ctx.beginPath();
    ctx.roundRect(-D * 0.62, -L * 0.13, D * 1.24, L * 0.24, D * 0.2);
    ctx.fill();
    ctx.restore();
    // The fork's near arm: broad at its foot, sweeping in to the trunnion.
    ctx.fillStyle = shade(pivot.x - D * 0.7, pivot.x + D * 0.7);
    ctx.beginPath();
    ctx.moveTo(pivot.x - D * 0.5, forkFoot + L * 0.02);
    ctx.quadraticCurveTo(pivot.x - D * 0.42, pivot.y + L * 0.1, pivot.x - D * 0.36, pivot.y);
    ctx.lineTo(pivot.x + D * 0.36, pivot.y);
    ctx.quadraticCurveTo(
      pivot.x + D * 0.42,
      pivot.y + L * 0.1,
      pivot.x + D * 0.5,
      forkFoot + L * 0.02
    );
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `rgba(${ironLit}, 0.35)`;
    ctx.lineWidth = Math.max(1, D * 0.025);
    ctx.beginPath();
    ctx.moveTo(pivot.x + D * 0.36, pivot.y);
    ctx.quadraticCurveTo(
      pivot.x + D * 0.42,
      pivot.y + L * 0.1,
      pivot.x + D * 0.5,
      forkFoot + L * 0.02
    );
    ctx.stroke();
    // The hub, with its ring of bolts.
    const hub = D * 0.42;
    ctx.fillStyle = `rgb(${iron})`;
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, hub, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(${ironLit}, 0.6)`;
    ctx.lineWidth = Math.max(1, D * 0.03);
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, hub * 0.92, -1.2, 0.6);
    ctx.stroke();
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2;
      ctx.fillStyle = `rgba(${starTint}, 0.3)`;
      ctx.beginPath();
      ctx.arc(
        pivot.x + Math.cos(a) * hub * 0.62,
        pivot.y + Math.sin(a) * hub * 0.62,
        rivet * 1.1,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  };

  /** The platform, and the observer on it in a long coat and a wool cap. */
  const drawObserver = () => {
    const { x, feet, h } = observer;
    if (h < 2) return;
    // The platform: a deck on legs, with steps up its far side.
    if (feet < floorY - 2) {
      const deckL = x - h * 0.34;
      const deckR = x + h * 0.3;
      const t = Math.max(2, h * 0.045);
      ctx.fillStyle = `rgb(${wood})`;
      ctx.fillRect(deckL + h * 0.03, feet, h * 0.05, floorY - feet);
      ctx.fillRect(deckR - h * 0.08, feet, h * 0.05, floorY - feet);
      ctx.fillStyle = `rgb(${woodLit})`;
      ctx.fillRect(deckL, feet, deckR - deckL, t);
      // Its steps, down and away from the telescope: wooden blocks.
      const rise = floorY - feet;
      const steps = Math.max(2, Math.round(rise / (h * 0.13)));
      const tread = h * 0.1;
      for (let k = 1; k < steps; k++) {
        const top = feet + (rise * k) / steps;
        const sx = deckL - k * tread;
        ctx.fillStyle = `rgb(${wood})`;
        ctx.fillRect(sx, top, tread + 1, floorY - top);
        ctx.fillStyle = `rgb(${woodLit})`;
        ctx.fillRect(sx, top, tread + 1, t * 0.7);
      }
      // A rail at its back.
      ctx.strokeStyle = `rgba(${woodLit}, 0.8)`;
      ctx.lineWidth = Math.max(1, h * 0.022);
      ctx.beginPath();
      ctx.moveTo(deckL + h * 0.04, feet);
      ctx.lineTo(deckL + h * 0.04, feet - h * 0.42);
      ctx.lineTo(deckL + h * 0.26, feet - h * 0.42);
      ctx.stroke();
    }

    // The figure, facing the telescope.
    const shoulder = feet - h * 0.79;
    const head = { x: x + h * 0.015, y: feet - h * 0.9 };
    const r = h * 0.062;
    const figure = new Path2D();
    figure.rect(x - h * 0.07, feet - h * 0.22, h * 0.05, h * 0.22);
    figure.rect(x + h * 0.01, feet - h * 0.22, h * 0.05, h * 0.22);
    figure.moveTo(x - h * 0.1, shoulder);
    figure.quadraticCurveTo(x, shoulder - h * 0.035, x + h * 0.09, shoulder);
    figure.lineTo(x + h * 0.085, feet - h * 0.5);
    figure.lineTo(x + h * 0.12, feet - h * 0.17);
    figure.lineTo(x - h * 0.14, feet - h * 0.17);
    figure.lineTo(x - h * 0.1, feet - h * 0.5);
    figure.closePath();
    figure.rect(head.x - r * 0.4, head.y + r * 0.5, r * 0.8, shoulder - head.y - r * 0.3);
    figure.moveTo(head.x + r, head.y);
    figure.ellipse(head.x, head.y, r, r * 1.08, 0, 0, Math.PI * 2);
    // The nose, turned to where they look.
    const n = { x: Math.cos(look), y: Math.sin(look) };
    figure.moveTo(head.x + n.x * r * 0.75 - n.y * r * 0.3, head.y + n.y * r * 0.75 + n.x * r * 0.3);
    figure.lineTo(head.x + n.x * r * 1.32, head.y + n.y * r * 1.32 + r * 0.12);
    figure.lineTo(head.x + n.x * r * 0.75 + n.y * r * 0.3, head.y + n.y * r * 0.75 - n.x * r * 0.3);
    figure.closePath();
    // A wool cap, pulled down.
    figure.moveTo(head.x - r * 1.05, head.y - r * 0.1);
    figure.arc(head.x - r * 0.05, head.y - r * 0.18, r * 1.04, Math.PI, 0);
    figure.closePath();

    // An arm raised to the plate holder; the other down at the side.
    const plate = plateAt(aim);
    const from = { x: x + h * 0.06, y: shoulder + h * 0.04 };
    const dx = plate.x - from.x;
    const dy = plate.y - from.y;
    const reach = Math.min(h * 0.4, Math.hypot(dx, dy) - h * 0.02);
    const a = Math.atan2(dy, dx);
    const hand = { x: from.x + Math.cos(a) * reach, y: from.y + Math.sin(a) * reach };

    // Rim light: the figure in the lamp's warmth, then its dark shape set
    // a hair to the side, so only the edges toward the lamp stay lit.
    const rim = Math.max(1, h * 0.014);
    const shape = (colour: string, dx: number, dy: number) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillStyle = colour;
      ctx.fill(figure);
      ctx.strokeStyle = colour;
      ctx.lineCap = 'round';
      ctx.lineWidth = h * 0.05;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(hand.x, hand.y);
      ctx.stroke();
      ctx.restore();
    };
    shape(`rgba(${lampRed}, 0.85)`, 0, 0);
    shape(`rgb(${coat})`, -rim, rim * 0.4);
    ctx.lineCap = 'butt';
  };

  /** The lamp's red glow, laid over what it reaches. */
  const drawGlow = () => {
    const lx = desk.x + length * 0.2;
    const ly = desk.y - length * 0.1;
    ctx.globalCompositeOperation = 'lighter';
    // Close to the lamp, and a wider, fainter reach across the floor to the
    // observer, the platform and the telescope's foot.
    for (const [reach, alpha] of [
      [length * 0.85, 0.2],
      [length * 1.7, 0.1],
    ] as const) {
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, reach);
      g.addColorStop(0, `rgba(${lampRed}, ${alpha})`);
      g.addColorStop(0.55, `rgba(${lampRed}, ${alpha * 0.35})`);
      g.addColorStop(1, `rgba(${lampRed}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(lx - reach, ly - reach, reach * 2, reach * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  /** Where the run of points goes: up the slit, wherever it now stands. */
  const placeRow = () => {
    row = { x: ribX(slit, rowY), y: rowY };
  };

  const scene: Scene = {
    // All nine lit, the first still bright, the telescope on them.
    stillAt: 2.3,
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
      if (Math.floor(time / CYCLE) !== before) placeRow();

      slitTo = pointer ? Math.max(slitLo, Math.min(slitHi, pointer.x)) : slitRest;
      const gap = slitTo - slit;
      slit += gap * Math.min(1, dt * 1.6);
      // Once the dome has come to rest somewhere new, the next run comes there.
      settled = Math.abs(gap) < 3 ? settled + dt : 0;
      const away = Math.abs(ribX(slit, rowY) - row.x) > slitWidth * 0.3;
      if (away && settled > 0.4) {
        time = (before + 1) * CYCLE;
        placeRow();
      }

      // The telescope follows the slit, a little behind it, as it would.
      const target = angleTo(ribX(slit, rowY), rowY);
      aim += (target - aim) * Math.min(1, dt * 2.2);

      // The observer looks up the tube at the run, or at the pointer.
      const head = { x: observer.x, y: observer.feet - observer.h * 0.9 };
      const at = pointer ?? (time % CYCLE < 4.5 ? row : plateAt(aim));
      const want = Math.max(-1.45, Math.min(0.55, Math.atan2(at.y - head.y, at.x - head.x)));
      look += (want - look) * Math.min(1, dt * 3);
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      if (length < 4) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawVault();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(room, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawTelescope();
      drawObserver();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(front, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGlow();
    },
  };

  return play(canvas, scene, options);
};
