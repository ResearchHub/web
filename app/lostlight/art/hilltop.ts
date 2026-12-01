import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Option G, "Hilltop, 1950": a summer night before anything was in orbit.
 * Two people have driven up a hill in a rounded old sedan and left its door
 * open, its dome light glowing; one sits on the hood with her face to the
 * sky, the other stands beside a small refractor on a wooden tripod. Above
 * them the Milky Way arches over a clean sky, and a small town glows on the
 * far horizon.
 *
 * The verb is "nine points go by". Every nine seconds nine star-like points
 * light one after another in a short row high up, and the one standing
 * points at them as they come; they linger a moment and are gone.
 *
 * The pointer is where the standing one points; rest it on the sky and the
 * next nine come there. The warm tint is for the flashes and the car's
 * light only.
 */

const CYCLE = 9;
/** Where in its cycle the figure opens, so the first points come at once. */
const OPEN_AT = 0.2;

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

/** "r, g, b" back to "#rrggbb", so a mix can be mixed again. */
function hex(channels: string): string {
  return `#${channels
    .split(',')
    .map((v) => Number(v).toString(16).padStart(2, '0'))
    .join('')}`;
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(x));

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
  phase: number;
}

interface Run {
  x: number;
  y: number;
  heading: number;
}

interface Point {
  x: number;
  y: number;
}

/** Adds a tapered limb from `a` to `b` (half-widths `wa` and `wb`) to the path. */
function limb(k: CanvasRenderingContext2D, a: Point, b: Point, wa: number, wb: number) {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  // Wound clockwise, as arcs are, so overlapping parts fill solid.
  k.moveTo(a.x - nx * wa, a.y - ny * wa);
  k.lineTo(b.x - nx * wb, b.y - ny * wb);
  k.lineTo(b.x + nx * wb, b.y + ny * wb);
  k.lineTo(a.x + nx * wa, a.y + ny * wa);
  k.closePath();
}

export const createHilltop: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = options.ground;
  const skyTop = mix(ground, '#000000', 0.45);
  const skyLow = mix(ground, options.ink2, 0.42);
  const farHills = mix(ground, '#000000', 0.2);
  const hill = mix(ground, '#000000', 0.58);
  const figure = mix(ground, '#000000', 0.72);
  const star = mix(options.text, '#ffffff', 0.4);
  const rim = mix(options.text, options.ink2, 0.3);
  const warm = mix(options.accent, '#ffffff', 0.32);
  const lamp = mix(options.accent, '#ffffff', 0.62);
  const core = mix(options.accent, '#ffffff', 0.82);
  const halo = mix(options.accent, '#ffffff', 0.35);
  const paintLow = mix(ground, '#000000', 0.3);
  const paintHigh = mix(ground, options.ink2, 0.45);
  const roofTone = mix(ground, options.text, 0.38);
  const chrome = mix(options.text, options.ink2, 0.2);
  const wood = mix(hex(mix(ground, options.accent, 0.3)), '#000000', 0.25);
  const tubeLit = mix(options.text, ground, 0.25);
  const tubeShade = mix(options.text, ground, 0.62);
  const brass = mix(options.accent, options.text, 0.35);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let unit = 1;
  /** The car's length and a standing person's height. */
  let L = 1;
  let H = 1;
  let carX = 0;
  let standX = 0;
  let scopeX = 0;
  let field = { x: 0, y: 0, w: 1, h: 1 };
  let bright: Star[] = [];

  // Fixed layers, drawn once per size: the sky behind the flashes, and the
  // hill, the car and the telescope in front of them.
  const back = document.createElement('canvas');
  const front = document.createElement('canvas');
  const haze = document.createElement('canvas');

  let time = OPEN_AT;
  let pointer: Point | null = null;
  let restAt: Point | null = null;
  let resting = 0;
  /** How far the arm is raised, 0 to 1, and the angle it points, from straight up. */
  let raise = 0;
  let aim = -0.4;

  /** The hill's edge: a broad crest under the car, falling away toward the town. */
  const hillAt = (x: number) => {
    if (phone) {
      const crest = screen * 0.335;
      return (
        crest +
        screen * 0.08 * sigmoid(-(x - width * 0.86) / (width * 0.04)) +
        screen * 0.05 * ((x - width * 0.4) / width) ** 2 +
        screen * 0.003 * Math.sin(x * 0.05)
      );
    }
    const crest = height * 0.86;
    return (
      crest +
      height * 0.16 * sigmoid((x - width * 0.46) / (width * 0.045)) +
      height * 0.25 * ((x - width * 0.79) / width) ** 2 +
      height * 0.005 * Math.sin(x * 0.02)
    );
  };

  /** The far hills, low on the horizon. */
  const farAt = (x: number) =>
    (phone ? screen * 0.352 : height * 0.885) -
    (phone ? screen : height) *
      (0.008 + 0.006 * Math.sin(x * 0.006 + 1.2) + 0.004 * Math.sin(x * 0.017 + 0.4));

  /** The Milky Way's line: a long arch over the hill. */
  const arch = (u: number): Point => {
    const [p0, p1, p2] = phone
      ? [
          { x: -width * 0.15, y: screen * 0.34 },
          { x: width * 0.55, y: -screen * 0.16 },
          { x: width * 1.15, y: screen * 0.26 },
        ]
      : [
          { x: width * 0.18, y: height * 1.0 },
          { x: width * 0.7, y: -height * 0.18 },
          { x: width * 1.12, y: height * 0.42 },
        ];
    const v = 1 - u;
    return {
      x: v * v * p0.x + 2 * v * u * p1.x + u * u * p2.x,
      y: v * v * p0.y + 2 * v * u * p1.y + u * u * p2.y,
    };
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      unit = Math.min(width, screen * 0.5);
      L = Math.min(width * 0.42, screen * 0.2);
      carX = width * 0.08;
      field = { x: width * 0.1, y: screen * 0.11, w: width * 0.5, h: screen * 0.08 };
    } else {
      unit = Math.min(width * 0.42, height);
      L = Math.min(width * 0.29, height * 0.46);
      carX = width * 0.55;
      field = { x: width * 0.52, y: height * 0.12, w: width * 0.22, h: height * 0.22 };
    }
    H = L / 2.9;
    standX = carX + L + H * (phone ? 0.55 : 0.42);
    scopeX = standX + H * (phone ? 0.74 : 0.62);
    runs.clear();
    drawBack();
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

  /** The Milky Way's glow, at half resolution: soft light with a dark lane in it. */
  const drawHaze = () => {
    const scale = 0.5;
    haze.width = Math.max(1, Math.round(width * scale));
    haze.height = Math.max(1, Math.round(height * scale));
    const h = haze.getContext('2d');
    if (!h) return;
    h.setTransform(scale, 0, 0, scale, 0, 0);
    h.clearRect(0, 0, width, height);
    const random = mulberry(1950);
    const band = phone ? screen * 0.07 : height * 0.1;
    const strength = phone ? 0.032 : 0.045;
    for (let i = 0; i < 260; i++) {
      const u = random();
      const p = arch(u);
      const spread = band * (0.3 + random() * 0.8);
      const x = p.x + (random() - 0.5) * band * 0.9;
      const y = p.y + (random() - 0.5) * band * 0.9;
      // Warmer and brighter toward the middle of the arch.
      const middle = Math.exp(-(((u - 0.55) / 0.2) ** 2));
      const tone = mix(options.text, options.accent, 0.08 + 0.22 * middle);
      const g = h.createRadialGradient(x, y, 0, x, y, spread);
      g.addColorStop(0, `rgba(${tone}, ${strength * (0.5 + random() * 0.6) * (0.6 + middle)})`);
      g.addColorStop(1, `rgba(${tone}, 0)`);
      h.fillStyle = g;
      h.fillRect(x - spread, y - spread, spread * 2, spread * 2);
    }
    // The dark lane of dust along it.
    h.globalCompositeOperation = 'destination-out';
    // Many faint, overlapping shadows, evenly along it, so it reads as one lane.
    for (let i = 0; i < 220; i++) {
      const u = 0.12 + (i / 220) * 0.78;
      const p = arch(u);
      const q = arch(Math.min(1, u + 0.01));
      const nx = -(q.y - p.y);
      const ny = q.x - p.x;
      const n = Math.hypot(nx, ny) || 1;
      const off = band * (0.1 + Math.sin(u * 9) * 0.07);
      const x = p.x + (nx / n) * off;
      const y = p.y + (ny / n) * off;
      const spread = band * (0.26 + random() * 0.12);
      const g = h.createRadialGradient(x, y, 0, x, y, spread);
      g.addColorStop(0, `rgba(0, 0, 0, ${0.05 + random() * 0.04})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      h.fillStyle = g;
      h.fillRect(x - spread, y - spread, spread * 2, spread * 2);
    }
    h.globalCompositeOperation = 'source-over';
  };

  /** The sky: night, the Milky Way and its stars, the far hills and the town's glow. */
  const drawBack = () => {
    const c = sizeLayer(back);
    if (!c) return;
    const horizon = phone ? screen * 0.36 : height * 0.9;
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, `rgb(${skyTop})`);
    sky.addColorStop(0.7, `rgb(${mix(hex(skyTop), hex(skyLow), 0.55)})`);
    sky.addColorStop(1, `rgb(${skyLow})`);
    c.fillStyle = sky;
    c.fillRect(0, 0, width, height);

    drawHaze();
    c.drawImage(haze, 0, 0, width, height);

    // The stars: a scatter over the whole sky, and many faint ones in the band.
    const random = mulberry(1957);
    const area = width * (phone ? screen * 0.4 : height);
    const count = Math.min(1400, Math.round(area / (phone ? 900 : 1100)));
    bright = [];
    const plot = (x: number, y: number, size: number, alpha: number) => {
      if (y > farAt(x) - 2) return;
      if (size > 1.35 && alpha > 0.7) {
        bright.push({ x, y, size, alpha, phase: random() * Math.PI * 2 });
        return;
      }
      c.fillStyle = `rgba(${star}, ${alpha})`;
      if (size < 1.1) {
        c.fillRect(x - size / 2, y - size / 2, size, size);
      } else {
        c.beginPath();
        c.arc(x, y, size * 0.7, 0, Math.PI * 2);
        c.fill();
      }
    };
    for (let i = 0; i < count; i++) {
      const lit = Math.pow(random(), 8);
      plot(
        random() * width,
        random() * (phone ? screen * 0.36 : height),
        0.45 + lit * 2 + random() * 0.35,
        0.2 + lit * 0.75 + random() * 0.25
      );
    }
    const band = phone ? screen * 0.07 : height * 0.1;
    for (let i = 0; i < (phone ? 500 : 900); i++) {
      const p = arch(random());
      const g = (random() + random() + random() - 1.5) * band * 0.7;
      const g2 = (random() + random() + random() - 1.5) * band * 0.7;
      plot(p.x + g, p.y + g2, 0.4 + random() * 0.5, 0.12 + random() * 0.3);
    }

    // The far hills, a little lighter than the hill in front.
    const left = phone ? width * 0.55 : 0;
    c.beginPath();
    c.moveTo(left - 10, height + 10);
    for (let x = left - 10; x <= width + 10; x += 6) c.lineTo(x, farAt(x));
    c.lineTo(width + 10, height + 10);
    c.closePath();
    c.fillStyle = `rgb(${farHills})`;
    c.fill();

    // The small town beyond, glowing on the horizon.
    const town = phone ? width * 0.93 : width * 0.5;
    const ty = farAt(town);
    const reach = phone ? width * 0.35 : width * 0.16;
    c.save();
    c.translate(town, ty);
    c.scale(1, 0.42);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, reach);
    glow.addColorStop(0, `rgba(${warm}, 0.2)`);
    glow.addColorStop(0.5, `rgba(${warm}, 0.06)`);
    glow.addColorStop(1, `rgba(${warm}, 0)`);
    c.fillStyle = glow;
    c.fillRect(-reach, -reach, reach * 2, reach * 2);
    c.restore();
    const lights = mulberry(12);
    for (let i = 0; i < 11; i++) {
      const x = town + (lights() - 0.5) * reach * 0.8;
      const y = farAt(x) + 1 + lights() * 3;
      c.fillStyle = `rgba(${lamp}, ${0.35 + lights() * 0.45})`;
      c.fillRect(x, y, 1.3, 1.3);
    }
  };

  /** Fills `path` dark, with a thin light edge where the sky (upper left) and the car's lamp catch it. */
  const silhouette = (
    c: CanvasRenderingContext2D,
    path: (c: CanvasRenderingContext2D) => void,
    fill: string,
    edge = 1
  ) => {
    // The style is set first: a path may fill its parts one at a time.
    c.save();
    c.translate(-edge, -edge);
    c.fillStyle = `rgba(${rim}, 0.55)`;
    path(c);
    c.fill();
    c.restore();
    c.fillStyle = fill;
    path(c);
    c.fill();
  };

  /** The car, in its own frame: one car-length to a unit, the ground at y = 0. */
  const drawCar = (c: CanvasRenderingContext2D) => {
    const body = (k: CanvasRenderingContext2D) => {
      k.beginPath();
      k.moveTo(0.03, -0.055);
      k.bezierCurveTo(0.0, -0.06, 0.0, -0.13, 0.045, -0.16);
      k.quadraticCurveTo(0.12, -0.192, 0.24, -0.198);
      k.bezierCurveTo(0.3, -0.272, 0.4, -0.302, 0.47, -0.302);
      k.bezierCurveTo(0.55, -0.302, 0.6, -0.282, 0.665, -0.205);
      k.quadraticCurveTo(0.8, -0.2, 0.92, -0.182);
      k.bezierCurveTo(0.98, -0.172, 1.0, -0.125, 0.99, -0.08);
      k.lineTo(0.985, -0.055);
      k.lineTo(0.87, -0.055);
      k.arc(0.78, -0.075, 0.092, 0.218, Math.PI - 0.218, true);
      k.closePath();
    };

    // Wheels: the rear one mostly under its skirt.
    for (const wx of [0.2, 0.78]) {
      c.beginPath();
      c.arc(wx, -0.072, 0.072, 0, Math.PI * 2);
      c.fillStyle = `rgb(${figure})`;
      c.fill();
      c.beginPath();
      c.arc(wx, -0.072, 0.046, 0, Math.PI * 2);
      c.strokeStyle = `rgba(${chrome}, 0.42)`;
      c.lineWidth = 0.012;
      c.stroke();
      c.beginPath();
      c.arc(wx, -0.072, 0.022, 0, Math.PI * 2);
      c.fillStyle = `rgba(${chrome}, 0.35)`;
      c.fill();
    }

    // The body: two-tone, light above the windows' foot, its edge catching the sky.
    c.save();
    c.translate(-0.004, -0.004);
    body(c);
    c.fillStyle = `rgba(${rim}, 0.5)`;
    c.fill();
    c.restore();
    const paint = c.createLinearGradient(0, -0.3, 0, -0.05);
    paint.addColorStop(0, `rgb(${paintHigh})`);
    paint.addColorStop(1, `rgb(${paintLow})`);
    body(c);
    c.fillStyle = paint;
    c.fill();
    c.save();
    body(c);
    c.clip();
    const roof = c.createLinearGradient(0, -0.3, 0, -0.2);
    roof.addColorStop(0, `rgb(${roofTone})`);
    roof.addColorStop(1, `rgb(${mix(hex(roofTone), ground, 0.35)})`);
    c.fillStyle = roof;
    c.fillRect(0.2, -0.32, 0.5, 0.118);

    // The windows, lit from inside by the dome light.
    const glass = (k: CanvasRenderingContext2D) => {
      k.beginPath();
      k.moveTo(0.29, -0.202);
      k.bezierCurveTo(0.335, -0.262, 0.4, -0.284, 0.47, -0.284);
      k.bezierCurveTo(0.54, -0.284, 0.585, -0.27, 0.63, -0.207);
      k.closePath();
    };
    glass(c);
    const inside = c.createRadialGradient(0.53, -0.26, 0, 0.53, -0.26, 0.24);
    inside.addColorStop(0, `rgba(${lamp}, 0.95)`);
    inside.addColorStop(0.45, `rgba(${warm}, 0.6)`);
    inside.addColorStop(1, `rgba(${warm}, 0.18)`);
    c.fillStyle = inside;
    c.fill();
    // The pillar between the windows, and a seat's back against the light.
    c.fillStyle = `rgb(${roofTone})`;
    c.fillRect(0.455, -0.29, 0.016, 0.09);
    c.beginPath();
    c.moveTo(0.36, -0.2);
    c.quadraticCurveTo(0.37, -0.25, 0.41, -0.252);
    c.lineTo(0.43, -0.2);
    c.closePath();
    c.fillStyle = `rgba(${figure}, 0.75)`;
    c.fill();

    // The open door's frame: the warm cab inside, a seat and a wheel.
    c.beginPath();
    c.rect(0.475, -0.2, 0.17, 0.138);
    const cab = c.createLinearGradient(0, -0.2, 0, -0.06);
    cab.addColorStop(0, `rgb(${warm})`);
    cab.addColorStop(1, `rgb(${mix(options.accent, '#000000', 0.55)})`);
    c.fillStyle = cab;
    c.fill();
    c.fillStyle = `rgba(${figure}, 0.85)`;
    c.beginPath();
    c.moveTo(0.48, -0.06);
    c.lineTo(0.48, -0.17);
    c.quadraticCurveTo(0.5, -0.19, 0.52, -0.17);
    c.lineTo(0.53, -0.11);
    c.lineTo(0.6, -0.105);
    c.lineTo(0.6, -0.06);
    c.closePath();
    c.fill();

    // Chrome: a spear along the side and the bumpers.
    c.strokeStyle = `rgba(${chrome}, 0.4)`;
    c.lineWidth = 0.006;
    c.beginPath();
    c.moveTo(0.07, -0.125);
    c.quadraticCurveTo(0.5, -0.132, 0.95, -0.118);
    c.stroke();
    c.restore();

    c.fillStyle = `rgba(${chrome}, 0.55)`;
    c.beginPath();
    c.roundRect(0.95, -0.08, 0.06, 0.028, 0.012);
    c.roundRect(-0.012, -0.078, 0.06, 0.026, 0.012);
    c.fill();
    // A headlamp, off, catching a little of the sky.
    c.beginPath();
    c.arc(0.972, -0.137, 0.016, 0, Math.PI * 2);
    c.fillStyle = `rgb(${paintHigh})`;
    c.fill();
    c.beginPath();
    c.arc(0.968, -0.141, 0.006, 0, Math.PI * 2);
    c.fillStyle = `rgba(${star}, 0.6)`;
    c.fill();

    // The door, swung open toward us on its front hinge, lit on its inner face.
    c.beginPath();
    c.moveTo(0.645, -0.205);
    c.lineTo(0.725, -0.214);
    c.lineTo(0.73, -0.052);
    c.lineTo(0.645, -0.06);
    c.closePath();
    const door = c.createLinearGradient(0.645, 0, 0.73, 0);
    door.addColorStop(0, `rgb(${mix(options.accent, ground, 0.55)})`);
    door.addColorStop(1, `rgb(${paintLow})`);
    c.fillStyle = door;
    c.fill();
    c.strokeStyle = `rgba(${chrome}, 0.35)`;
    c.lineWidth = 0.005;
    c.stroke();

    // Her, on the hood: sat near its nose, leaning back on both hands, her
    // knees over its front and her face turned up toward where the nine come.
    const h = H / L;
    const hip = { x: 0.86, y: -0.19 };
    const headAt = { x: hip.x - 0.2 * h, y: hip.y - 0.42 * h };
    const target = { x: field.x + field.w * 0.5, y: field.y + field.h * 0.5 };
    const gaze = Math.atan2(
      target.x - (carX + headAt.x * L),
      hillAt(carX + 0.2 * L) + headAt.y * L - target.y
    );
    const at = (dx: number, dy: number): Point => ({ x: hip.x + dx * h, y: hip.y + dy * h });
    const sit = (k: CanvasRenderingContext2D) => {
      k.beginPath();
      // Her body, leaning back from the hips.
      k.moveTo(at(0.05, 0.005).x, at(0.05, 0.005).y);
      k.lineTo(at(-0.09, 0.005).x, at(-0.09, 0.005).y);
      k.quadraticCurveTo(
        at(-0.17, -0.12).x,
        at(-0.17, -0.12).y,
        at(-0.23, -0.28).x,
        at(-0.23, -0.28).y
      );
      k.lineTo(at(-0.12, -0.34).x, at(-0.12, -0.34).y);
      k.quadraticCurveTo(
        at(-0.04, -0.2).x,
        at(-0.04, -0.2).y,
        at(0.05, -0.09).x,
        at(0.05, -0.09).y
      );
      k.closePath();
      // Both arms straight down behind her, hands flat on the hood.
      limb(k, at(-0.21, -0.29), at(-0.33, 0.005), 0.028 * h, 0.022 * h);
      limb(k, at(-0.15, -0.31), at(-0.25, 0.005), 0.028 * h, 0.022 * h);
      k.moveTo(at(-0.3, 0.005).x, at(-0.3, 0.005).y);
      k.ellipse(at(-0.33, -0.005).x, at(-0.33, -0.005).y, 0.035 * h, 0.012 * h, 0, 0, Math.PI * 2);
      // The neck, and her head tipped back, face up toward the nine.
      limb(k, at(-0.17, -0.32), headAt, 0.022 * h, 0.022 * h);
      k.moveTo(headAt.x + 0.06 * h, headAt.y);
      k.arc(headAt.x, headAt.y, 0.058 * h, 0, Math.PI * 2);
      k.fill();
      k.beginPath();
      const fx = Math.sin(gaze);
      const fy = -Math.cos(gaze);
      // The nose and chin on the side she faces; her hair tied back behind.
      k.moveTo(headAt.x + fx * 0.05 * h - fy * 0.02 * h, headAt.y + fy * 0.05 * h + fx * 0.02 * h);
      k.lineTo(headAt.x + fx * 0.078 * h, headAt.y + fy * 0.078 * h);
      k.lineTo(
        headAt.x + fx * 0.05 * h + fy * 0.025 * h,
        headAt.y + fy * 0.05 * h - fx * 0.025 * h
      );
      k.closePath();
      k.fill();
      k.beginPath();
      k.arc(headAt.x - fx * 0.06 * h, headAt.y - fy * 0.06 * h, 0.032 * h, 0, Math.PI * 2);
      k.fill();
      k.beginPath();
      // Thighs along the hood under her skirt, knees over its front, shins hanging.
      const knee = at(0.3, 0.02);
      const ankle = at(0.33, 0.27);
      limb(k, at(-0.02, -0.04), knee, 0.06 * h, 0.04 * h);
      limb(k, knee, ankle, 0.03 * h, 0.022 * h);
      limb(k, ankle, at(0.4, 0.28), 0.018 * h, 0.012 * h);
    };
    silhouette(c, sit, `rgb(${figure})`, 1.2 / L);
  };

  /** The refractor on its wooden tripod, aimed at where the nine come. */
  const drawScope = (c: CanvasRenderingContext2D) => {
    const g = hillAt(scopeX);
    const apex = { x: scopeX, y: g - H * 0.6 };
    c.lineCap = 'round';
    c.strokeStyle = `rgb(${wood})`;
    c.lineWidth = Math.max(1.4, H * 0.028);
    c.beginPath();
    for (const [dx, dy] of [
      [-0.28, 0],
      [0.26, 0.01],
      [0.06, 0.03],
    ]) {
      c.moveTo(apex.x, apex.y);
      c.lineTo(apex.x + dx * H, g + dy * H);
    }
    c.stroke();
    // The spreader's tray, and the mount's head.
    c.lineWidth = Math.max(1, H * 0.014);
    c.beginPath();
    c.moveTo(apex.x - H * 0.12, apex.y + H * 0.28);
    c.lineTo(apex.x + H * 0.11, apex.y + H * 0.28);
    c.stroke();
    c.fillStyle = `rgb(${figure})`;
    c.fillRect(apex.x - H * 0.04, apex.y - H * 0.07, H * 0.08, H * 0.08);

    // The tube, toward the middle of the field.
    const target = { x: field.x + field.w * 0.5, y: field.y + field.h * 0.5 };
    const pivot = { x: apex.x, y: apex.y - H * 0.08 };
    const angle = Math.max(-1.1, Math.min(1.1, Math.atan2(target.x - pivot.x, pivot.y - target.y)));
    const d = H * 0.072;
    c.save();
    c.translate(pivot.x, pivot.y);
    c.rotate(angle);
    // The body, cream paint with its shaded side.
    const paint = c.createLinearGradient(-d / 2, 0, d / 2, 0);
    paint.addColorStop(0, `rgb(${tubeLit})`);
    paint.addColorStop(1, `rgb(${tubeShade})`);
    c.fillStyle = paint;
    c.fillRect(-d / 2, -H * 0.55, d, H * 0.86);
    // The dew shield, a little wider, at the sky end.
    c.fillRect(-d * 0.62, -H * 0.72, d * 1.24, H * 0.2);
    c.fillStyle = `rgba(${figure}, 0.5)`;
    c.fillRect(-d * 0.62, -H * 0.53, d * 1.24, Math.max(1, H * 0.012));
    // The lens's dark glass catching a little sky.
    c.fillStyle = `rgba(${star}, 0.5)`;
    c.fillRect(-d * 0.5, -H * 0.725, d, Math.max(1, H * 0.01));
    // The brass focuser and the eyepiece at the near end.
    c.fillStyle = `rgb(${brass})`;
    c.fillRect(-d * 0.3, H * 0.31, d * 0.6, H * 0.1);
    c.fillStyle = `rgb(${figure})`;
    c.fillRect(-d * 0.22, H * 0.41, d * 0.44, H * 0.06);
    // The cradle that holds it to the mount.
    c.fillStyle = `rgba(${figure}, 0.85)`;
    c.fillRect(-d * 0.7, -H * 0.02, d * 1.4, H * 0.05);
    c.restore();
  };

  /** The hill, the lamp's light on the grass, the car with her on it, and the telescope. */
  const drawFront = () => {
    const c = sizeLayer(front);
    if (!c || L < 4) return;
    const edge = (k: CanvasRenderingContext2D) => {
      k.beginPath();
      k.moveTo(-10, height + 10);
      for (let x = -10; x <= width + 10; x += 6) k.lineTo(x, hillAt(x));
      k.lineTo(width + 10, height + 10);
      k.closePath();
    };
    edge(c);
    c.fillStyle = `rgb(${hill})`;
    c.fill();
    // Grass along the crest, against the sky.
    const random = mulberry(8);
    c.strokeStyle = `rgb(${hill})`;
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 0; x < width; x += 2 + random() * 4) {
      const y = hillAt(x) + 1;
      const tall = 2 + random() * (phone ? 4 : 6);
      c.moveTo(x, y);
      c.lineTo(x + (random() - 0.5) * 3, y - tall);
    }
    c.stroke();

    // The car stands on the slope as it falls.
    const rear = hillAt(carX + 0.2 * L);
    const fore = hillAt(carX + 0.78 * L);
    const slope = Math.atan2(fore - rear, 0.58 * L);

    // The dome light's spill on the grass by the open door.
    c.save();
    edge(c);
    c.clip();
    const spillX = carX + 0.7 * L;
    const spillY = hillAt(spillX) + 2;
    c.translate(spillX, spillY);
    c.scale(1, 0.22);
    const spill = c.createRadialGradient(0, 0, 0, 0, 0, L * 0.55);
    spill.addColorStop(0, `rgba(${warm}, 0.32)`);
    spill.addColorStop(1, `rgba(${warm}, 0)`);
    c.fillStyle = spill;
    c.fillRect(-L * 0.6, -L * 0.6, L * 1.2, L * 1.2);
    c.restore();

    c.save();
    c.translate(carX + 0.2 * L, rear + 1);
    c.rotate(slope);
    c.translate(-0.2 * L, 0);
    c.scale(L, L);
    drawCar(c);
    c.restore();

    drawScope(c);
  };

  /** The one standing: coat and hat, the near arm pointing where `aim` says. */
  const drawStander = () => {
    const foot = hillAt(standX) + 1;
    const x = standX;
    const s = H;
    // He points with the arm on the side of what he points at, and never
    // straight up, so his arm never crosses his hat.
    const side = aim < 0 ? -1 : 1;
    const point = side * Math.max(0.42, Math.abs(aim));
    const shoulder = { x: x + side * s * 0.085, y: foot - s * 0.77 };
    const look = Math.max(-0.5, Math.min(0.35, aim * 0.3)) * raise;
    const head = { x: x + s * 0.01 + look * s * 0.05, y: foot - s * 0.9 };
    const body = (k: CanvasRenderingContext2D) => {
      k.beginPath();
      // Legs.
      k.moveTo(x - s * 0.085, foot - s * 0.36);
      k.lineTo(x - s * 0.1, foot);
      k.lineTo(x - s * 0.03, foot);
      k.lineTo(x - s * 0.01, foot - s * 0.36);
      k.closePath();
      k.moveTo(x + s * 0.0, foot - s * 0.36);
      k.lineTo(x + s * 0.05, foot);
      k.lineTo(x + s * 0.12, foot);
      k.lineTo(x + s * 0.075, foot - s * 0.36);
      k.closePath();
      // The overcoat, from the shoulders to below the knee.
      k.moveTo(x - s * 0.1, foot - s * 0.79);
      k.quadraticCurveTo(x - s * 0.13, foot - s * 0.55, x - s * 0.13, foot - s * 0.3);
      k.lineTo(x + s * 0.13, foot - s * 0.3);
      k.quadraticCurveTo(x + s * 0.12, foot - s * 0.55, x + s * 0.11, foot - s * 0.79);
      k.quadraticCurveTo(x, foot - s * 0.83, x - s * 0.1, foot - s * 0.79);
      k.closePath();
      // The arm he is not pointing with, hanging at his side.
      limb(
        k,
        { x: x - side * s * 0.085, y: foot - s * 0.77 },
        { x: x - side * s * 0.12, y: foot - s * 0.47 },
        s * 0.034,
        s * 0.028
      );
      // The neck, the head and the hat.
      k.rect(head.x - s * 0.025, head.y, s * 0.05, s * 0.09);
      k.moveTo(head.x + s * 0.06, head.y);
      k.ellipse(head.x, head.y, s * 0.058, s * 0.066, look, 0, Math.PI * 2);
      k.moveTo(head.x, head.y);
      const tilt = look * 0.9;
      const bx = head.x + Math.sin(tilt) * s * 0.04;
      const by = head.y - Math.cos(tilt) * s * 0.04;
      k.ellipse(bx, by, s * 0.11, s * 0.018, tilt, 0, Math.PI * 2);
      k.moveTo(bx, by);
      k.ellipse(
        bx + Math.sin(tilt) * s * 0.035,
        by - Math.cos(tilt) * s * 0.035,
        s * 0.06,
        s * 0.04,
        tilt,
        Math.PI,
        Math.PI * 2
      );
      k.closePath();
    };
    // Warm light from the car's door on the side toward it.
    ctx.save();
    ctx.translate(-1.2, 0);
    body(ctx);
    ctx.fillStyle = `rgba(${warm}, 0.35)`;
    ctx.fill();
    ctx.restore();
    silhouette(ctx, body, `rgb(${figure})`, 1);

    // The near arm: hanging at rest, raised to point.
    const restUpper = side > 0 ? 2.95 : 3.33;
    const restLower = side > 0 ? 2.75 : 3.53;
    const upperA = restUpper + (point - restUpper) * raise;
    const lowerA = restLower + (point - restLower) * raise;
    const elbow = {
      x: shoulder.x + Math.sin(upperA) * s * 0.25,
      y: shoulder.y - Math.cos(upperA) * s * 0.25,
    };
    const hand = {
      x: elbow.x + Math.sin(lowerA) * s * 0.24,
      y: elbow.y - Math.cos(lowerA) * s * 0.24,
    };
    const arm = (k: CanvasRenderingContext2D, dx: number, dy: number, colour: string) => {
      k.strokeStyle = colour;
      k.lineCap = 'round';
      k.lineJoin = 'round';
      k.lineWidth = s * 0.07;
      k.beginPath();
      k.moveTo(shoulder.x + dx, shoulder.y + dy);
      k.lineTo(elbow.x + dx, elbow.y + dy);
      k.lineTo(hand.x + dx, hand.y + dy);
      k.stroke();
      // The hand: a fist with one finger out along the arm.
      k.fillStyle = colour;
      k.beginPath();
      k.arc(hand.x + dx, hand.y + dy, s * 0.042, 0, Math.PI * 2);
      k.fill();
      k.lineWidth = s * 0.022;
      k.beginPath();
      k.moveTo(hand.x + dx, hand.y + dy);
      k.lineTo(
        hand.x + dx + Math.sin(lowerA) * s * 0.085,
        hand.y + dy - Math.cos(lowerA) * s * 0.085
      );
      k.stroke();
    };
    arm(ctx, -1, -1, `rgba(${rim}, 0.55)`);
    arm(ctx, 0, 0, `rgb(${figure})`);
  };

  /** The run of nine for cycle `k`: seeded, or where the pointer rested. */
  const runs = new Map<number, Run>();
  const runFor = (k: number, at?: Point): Run => {
    const cached = runs.get(k);
    if (cached) return cached;
    const random = mulberry(300 + k * 41);
    const run = {
      x: at ? at.x : field.x + (0.15 + random() * 0.7) * field.w,
      y: at ? at.y : field.y + (0.2 + random() * 0.6) * field.h,
      heading: -0.25 + (random() - 0.5) * 0.7,
    };
    runs.set(k, run);
    if (runs.size > 6) runs.delete(Math.min(...runs.keys()));
    return run;
  };

  const moment = () => {
    const k = Math.floor(time / CYCLE);
    return { k, t: time - k * CYCLE };
  };

  /** Whether a point is open sky, above the hill and the people on it. */
  const inSky = (x: number, y: number) => y < hillAt(x) - H * 1.15 && (!phone || y < screen * 0.3);

  /** The arm's angle, from straight up, toward a point. */
  const angleTo = (p: Point) => {
    const sx = standX;
    const sy = hillAt(standX) - H * 0.77;
    return Math.max(-1.45, Math.min(1.45, Math.atan2(p.x - sx, sy - p.y)));
  };

  /** The nine: star-like points, one after another, lingering, then gone. */
  const drawFlashes = () => {
    const { k, t } = moment();
    const run = runFor(k);
    const spacing = unit * (phone ? 0.034 : 0.03);
    const gone = 1 - ramp(t, 4.8, 6.8);
    for (let i = 0; i < 9; i++) {
      const since = t - (0.4 + i * 0.16);
      if (since < 0) continue;
      const pop = Math.exp(-since / 0.12);
      const b = Math.min(1, since / 0.05) * (0.38 + 0.62 * Math.exp(-since / 0.9)) * gone;
      if (b < 0.01) continue;
      const along = (i - 4) * spacing;
      const x = run.x + Math.cos(run.heading) * along;
      const y = run.y + Math.sin(run.heading) * along;
      // A star, not a fireball: a crisp point, a small warm halo, a fine cross.
      const size = 1.5 + pop * 0.9 + unit * 0.0015;
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 4);
      g.addColorStop(0, `rgba(${halo}, ${0.45 * b})`);
      g.addColorStop(1, `rgba(${halo}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, size * 4, 0, Math.PI * 2);
      ctx.fill();
      const spike = size * (3 + pop * 2.5);
      ctx.strokeStyle = `rgba(${core}, ${0.5 * Math.min(1, b)})`;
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

  /** The brightest stars, twinkling a little. */
  const drawBright = () => {
    for (const s of bright) {
      const twinkle = 0.8 + 0.2 * Math.sin(time * 1.6 + s.phase);
      ctx.fillStyle = `rgba(${star}, ${Math.min(1, s.alpha * twinkle)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const scene: Scene = {
    // The nine all showing, and the one standing pointing at them.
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
      const { t } = moment();
      const there = pointer && inSky(pointer.x, pointer.y) ? pointer : null;
      if (there && restAt && Math.hypot(there.x - restAt.x, there.y - restAt.y) < 14) {
        resting += dt;
      } else {
        resting = 0;
        restAt = there;
      }
      // A pointer resting on the sky brings the next nine there.
      if (there && resting > 1 && t > 3) {
        time = (before + 1) * CYCLE;
        runs.delete(before + 1);
        runFor(before + 1, there);
        resting = 0;
      } else {
        time += dt;
      }

      // Point where the pointer is; without one, at the nine while they show.
      const now = moment();
      let lift = 0;
      let toward = aim;
      if (pointer) {
        const above = pointer.y < hillAt(standX) - H * 0.79;
        lift = above ? 1 : 0;
        if (above) toward = angleTo(pointer);
      } else {
        const run = runFor(now.k);
        lift = ramp(now.t, 0.3, 1.1) * (1 - ramp(now.t, 5.6, 6.8));
        toward = angleTo(run);
      }
      raise += (lift - raise) * Math.min(1, dt * 3);
      aim += (toward - aim) * Math.min(1, dt * 4);
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
      restAt = null;
      resting = 0;
    },
    draw() {
      if (L < 4) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(back, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBright();
      drawFlashes();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(front, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStander();
    },
  };

  return play(canvas, scene, options);
};
