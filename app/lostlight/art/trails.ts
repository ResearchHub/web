import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Option B, "Long exposure": the sky above an observatory as a telescope's
 * plate records it over hours. Every star draws an arc about the pole, with
 * the star itself at its end. One dome stands on the ridge below, its slit
 * open on its telescope: an open-truss reflector on a pier.
 *
 * The verb is "everything trails but the flashes". The shutter opens and the
 * arcs grow from points into long curves; partway through, nine star-like
 * points appear one after another in a short row. They were too brief to trail, so
 * they stay points while the arcs keep growing. Then the plate is changed (a
 * soft fade) and a new exposure starts.
 *
 * The pointer's place across the figure sets how long the shutter has been
 * open, left short and right long; while it is there the cycle waits. A warm
 * tint marks only the flashes and the light inside the dome.
 */

/** Seconds for the shutter to open fully, then to hold, then to change plates. */
const EXPOSE = 8;
const HOLD = 1.4;
const CHANGE = 1.3;
/** How far the sky turns in a full exposure, in radians (about five hours). */
const SWEEP = 1.3;
/** Where the exposure opens, so there is something to see at once. */
const START = 0.05;
/** The exposure at which the first and the last flash land. */
const FLASH_FROM = 0.3;
const FLASH_STEP = 0.014;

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

interface Trail {
  /** Distance from the pole, and where on its circle the star stood when the shutter opened. */
  r: number;
  a: number;
}

/** Arcs drawn with one stroke: one tint, one brightness. */
interface Batch {
  colour: string;
  alpha: number;
  width: number;
  trails: Trail[];
}

type Phase = 'expose' | 'hold' | 'change';

export const createTrails: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = options.ground;
  const skyTop = mix(ground, '#000000', 0.4);
  const skyLow = mix(ground, options.ink2, 0.3);
  const ridge = mix(ground, '#000000', 0.5);
  const wall = mix(ground, options.ink2, 0.1);
  const shellLit = mix(ground, options.text, 0.3);
  const shellDark = mix(ground, '#000000', 0.15);
  const slit = mix(options.ink2, options.accent, 0.35);
  const interior = mix(ground, '#000000', 0.3);
  const tints = [
    mix(options.text, '#ffffff', 0.4),
    mix(options.text, options.ink2, 0.45),
    mix(options.text, options.accent, 0.22),
  ];
  const core = mix(options.accent, '#ffffff', 0.82);
  const halo = mix(options.accent, '#ffffff', 0.35);
  const steel = mix(options.ink2, options.text, 0.45);
  const steelDark = mix(ground, options.ink2, 0.45);
  const glowLight = mix(options.text, '#ffffff', 0.5);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let pole = { x: 0, y: 0 };
  let horizon = 0;
  let hill = 0;
  let dome = { x: 0, r: 0 };
  let row = { x: 0, y: 0, heading: 0, spacing: 0 };
  let unit = 1;
  let batches: Batch[] = [];

  // Fixed layers, drawn once per size: the sky behind the arcs, and the ridge
  // and dome in front of them.
  const back = document.createElement('canvas');
  const front = document.createElement('canvas');

  // The exposure, 0 (shutter just opened) to 1, and the plate's own opacity.
  let exposure = START;
  let plate = 1;
  let phase: Phase = 'expose';
  let phaseTime = 0;
  let pointer: { x: number; y: number } | null = null;

  const ridgeAt = (x: number) =>
    horizon -
    hill *
      (0.4 +
        0.22 * Math.sin(x * 0.0045 + 0.7) +
        0.14 * Math.sin(x * 0.012 + 2.1) +
        0.05 * Math.sin(x * 0.04) +
        (phone ? 0 : 0.45 * (x / width)));

  const domeBase = () =>
    Math.min(ridgeAt(dome.x - dome.r), ridgeAt(dome.x), ridgeAt(dome.x + dome.r)) + 2;

  /** Where the telescope's tube turns, inside the dome. */
  const pivot = () => ({ x: dome.x, y: domeBase() - dome.r * 0.62 });

  const layout = () => {
    phone = width < 768;
    if (phone) {
      horizon = screen * 0.36;
      hill = screen * 0.04;
      pole = { x: width * 0.7, y: screen * 0.07 };
      dome = { x: width * 0.78, r: Math.min(screen * 0.085, width * 0.17) };
      unit = Math.min(width, screen * 0.5);
      row = { x: width * 0.34, y: screen * 0.2, heading: -0.38, spacing: unit * 0.034 };
    } else {
      horizon = height * 0.92;
      hill = height * 0.065;
      pole = { x: width * 0.79, y: height * 0.22 };
      dome = { x: width * 0.82, r: Math.min(height * 0.15, width * 0.09) };
      unit = Math.min(width * 0.42, height);
      row = { x: width * 0.655, y: height * 0.5, heading: -0.36, spacing: unit * 0.03 };
    }

    // The arcs: denser toward the pole, out far enough to fill the figure.
    const random = mulberry(1950);
    const count = phone ? 190 : 300;
    const near = unit * 0.015;
    const far = phone
      ? Math.hypot(pole.x, screen * 0.5 - pole.y)
      : Math.hypot(pole.x - width * 0.25, height - pole.y);
    const levels = [
      { alpha: 0.16, width: 0.8 },
      { alpha: 0.3, width: 0.95 },
      { alpha: 0.5, width: 1.15 },
      { alpha: 0.82, width: 1.6 },
    ];
    batches = [];
    for (const colour of tints) {
      for (const level of levels) batches.push({ colour, ...level, trails: [] });
    }
    for (let i = 0; i < count; i++) {
      const r = near + (far - near) * Math.pow(random(), 0.8);
      const a = random() * Math.PI * 2;
      const bright = Math.pow(random(), 3);
      const level = bright > 0.7 ? 3 : bright > 0.35 ? 2 : bright > 0.1 ? 1 : 0;
      const pick = random();
      const tint = pick < 0.62 ? 0 : pick < 0.9 ? 1 : 2;
      batches[tint * levels.length + level].trails.push({ r, a });
    }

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

  /** The sky: night above, a little lighter at the horizon, and a glow about the pole. */
  const drawBack = () => {
    const c = sizeLayer(back);
    if (!c) return;
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, `rgb(${skyTop})`);
    sky.addColorStop(1, `rgb(${skyLow})`);
    c.fillStyle = sky;
    c.fillRect(0, 0, width, height);
    const reach = unit * 0.9;
    const glow = c.createRadialGradient(pole.x, pole.y, 0, pole.x, pole.y, reach);
    glow.addColorStop(0, `rgba(${glowLight}, 0.045)`);
    glow.addColorStop(1, `rgba(${glowLight}, 0)`);
    c.fillStyle = glow;
    c.fillRect(0, 0, width, height);
  };

  /** The ridge, and the dome on it with its slit open and the telescope out. */
  const drawFront = () => {
    const c = sizeLayer(front);
    if (!c || dome.r < 1) return;
    const base = domeBase();
    const r = dome.r;
    const wallH = r * 0.42;
    const cx = dome.x;
    const cy = base - wallH;

    // The building, down into the ridge.
    c.fillStyle = `rgb(${wall})`;
    c.fillRect(cx - r * 0.96, cy, r * 1.92, wallH + hill);

    const hemisphere = () => {
      c.beginPath();
      c.arc(cx, cy, r, Math.PI, 0);
      c.closePath();
    };

    // The dark inside, with a dim warm light low down.
    hemisphere();
    c.fillStyle = `rgb(${interior})`;
    c.fill();
    const inside = c.createRadialGradient(cx, cy, 0, cx, cy, r * 0.85);
    inside.addColorStop(0, `rgba(${slit}, 0.85)`);
    inside.addColorStop(1, `rgba(${slit}, 0)`);
    c.fillStyle = inside;
    c.fill();

    // The telescope inside: an open-truss reflector on a pier, tilted toward
    // the flashes. The shell drawn after hides all of it but what the slit
    // shows, as on a real night.
    const p = pivot();
    const angle = Math.max(-0.55, Math.min(0.55, Math.atan2(row.x - p.x, p.y - row.y)));
    const scope = r * 0.27;
    const reach = r * 1.12;
    c.save();
    hemisphere();
    c.clip();
    // The pier and the fork that carries the tube.
    c.fillStyle = `rgb(${steelDark})`;
    c.fillRect(p.x - scope * 0.32, p.y, scope * 0.64, base - p.y);
    c.fillRect(p.x - scope * 0.62, p.y + scope * 0.08, scope * 1.24, scope * 0.2);
    c.translate(p.x, p.y);
    c.rotate(angle);
    const rod = Math.max(1, r * 0.016);
    const top = -reach;
    const ring = (y: number, h: number, lit: number) => {
      c.fillStyle = `rgb(${mix(ground, options.text, lit)})`;
      c.fillRect(-scope / 2, y, scope, h);
    };
    // The mirror's box, below the pivot, and its mirror catching the sky.
    ring(-scope * 0.1, scope * 0.62, 0.22);
    c.fillStyle = `rgba(${tints[0]}, 0.5)`;
    c.fillRect(-scope * 0.36, -scope * 0.14, scope * 0.72, Math.max(1, scope * 0.06));
    // The truss: straight rods out to the top ring, crossed in each bay.
    c.strokeStyle = `rgb(${steel})`;
    c.lineWidth = rod;
    c.beginPath();
    const mid = top * 0.5;
    for (const [y0, y1] of [
      [-scope * 0.1, mid],
      [mid, top + scope * 0.3],
    ]) {
      c.moveTo(-scope / 2, y0);
      c.lineTo(-scope / 2, y1);
      c.moveTo(scope / 2, y0);
      c.lineTo(scope / 2, y1);
      c.moveTo(-scope / 2, y0);
      c.lineTo(scope / 2, y1);
      c.moveTo(scope / 2, y0);
      c.lineTo(-scope / 2, y1);
    }
    c.stroke();
    // A ring halfway, and the cage at the top that holds the small mirror.
    ring(mid - rod, rod * 2.2, 0.32);
    ring(top, scope * 0.3, 0.36);
    c.fillStyle = `rgba(${tints[0]}, 0.35)`;
    c.fillRect(-scope / 2, top, scope, Math.max(1, rod));
    c.strokeStyle = `rgba(${steel}, 0.7)`;
    c.lineWidth = Math.max(0.75, rod * 0.6);
    c.beginPath();
    c.moveTo(0, top + scope * 0.3);
    c.lineTo(0, top + scope * 0.62);
    c.stroke();
    c.restore();

    // The shell, with a slit cut from it along the telescope, as a dome
    // turns its slit to its target.
    const band = r * 0.52;
    c.save();
    c.beginPath();
    c.rect(0, 0, width, height);
    c.translate(p.x, p.y);
    c.rotate(angle);
    // Down to the dome's foot, so the mirror's box shows too.
    c.moveTo(-band / 2, r);
    c.lineTo(-band / 2, -r * 2);
    c.lineTo(band / 2, -r * 2);
    c.lineTo(band / 2, r);
    c.closePath();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clip('evenodd');
    const shell = c.createLinearGradient(cx - r, cy - r, cx + r * 0.6, cy);
    shell.addColorStop(0, `rgb(${shellLit})`);
    shell.addColorStop(1, `rgb(${shellDark})`);
    hemisphere();
    c.fillStyle = shell;
    c.fill();
    // The sky's light along its upper edge.
    c.beginPath();
    c.arc(cx, cy, Math.max(0, r - 0.5), Math.PI * 1.08, Math.PI * 1.45);
    c.strokeStyle = `rgba(${tints[0]}, 0.28)`;
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();

    // The slit's edges, catching the sky.
    c.save();
    hemisphere();
    c.clip();
    c.translate(p.x, p.y);
    c.rotate(angle);
    c.strokeStyle = `rgba(${tints[0]}, 0.22)`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-band / 2, r);
    c.lineTo(-band / 2, -r * 2);
    c.moveTo(band / 2, r);
    c.lineTo(band / 2, -r * 2);
    c.stroke();
    c.restore();

    // The ridge, in front of the building's feet.
    c.beginPath();
    c.moveTo(-10, height + 10);
    for (let x = -10; x <= width + 10; x += 8) c.lineTo(x, ridgeAt(x));
    c.lineTo(width + 10, height + 10);
    c.closePath();
    c.fillStyle = `rgb(${ridge})`;
    c.fill();
  };

  /** The arcs so far: each star from where it stood to where it is now. */
  const drawTrails = () => {
    const sweep = SWEEP * exposure;
    ctx.lineCap = 'round';
    for (const batch of batches) {
      if (batch.trails.length === 0) continue;
      ctx.beginPath();
      for (const s of batch.trails) {
        // Facing north the sky turns anticlockwise.
        const x = pole.x + Math.cos(s.a) * s.r;
        const y = pole.y + Math.sin(s.a) * s.r;
        ctx.moveTo(x, y);
        ctx.arc(pole.x, pole.y, s.r, s.a, s.a - sweep, true);
      }
      ctx.strokeStyle = `rgba(${batch.colour}, ${batch.alpha * plate})`;
      ctx.lineWidth = batch.width;
      ctx.stroke();
    }
    // The stars themselves, where each has turned to by now.
    for (const batch of batches) {
      if (batch.alpha < 0.3 || batch.trails.length === 0) continue;
      ctx.beginPath();
      const size = batch.width * (batch.alpha > 0.6 ? 1.15 : 0.85);
      for (const s of batch.trails) {
        const x = pole.x + Math.cos(s.a - sweep) * s.r;
        const y = pole.y + Math.sin(s.a - sweep) * s.r;
        ctx.moveTo(x + size, y);
        ctx.arc(x, y, size, 0, Math.PI * 2);
      }
      ctx.fillStyle = `rgba(${tints[0]}, ${Math.min(1, batch.alpha + 0.15) * plate})`;
      ctx.fill();
    }
  };

  /** The nine flashes: points, each from the moment the shutter caught it. */
  const drawFlashes = () => {
    for (let i = 0; i < 9; i++) {
      const since = exposure - (FLASH_FROM + i * FLASH_STEP);
      if (since < 0) continue;
      // A brief burst as it lands, then the mark it left on the plate.
      const pop = Math.exp(-since / 0.035);
      const b = (0.72 + 0.6 * pop) * plate * ramp(since, 0, 0.004);
      if (b < 0.01) continue;
      const along = (i - 4) * row.spacing;
      const x = row.x + Math.cos(row.heading) * along;
      const y = row.y + Math.sin(row.heading) * along;
      // A star, not a fireball: a crisp point, a small warm halo and the
      // short cross a telescope's struts put on a bright point.
      const size = 1.7 + pop * 0.9 + unit * 0.0015;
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

  /** How open the shutter should be for the pointer's place across the figure. */
  const exposureAt = (x: number) => clamp01((x - width * 0.12) / (width * 0.8));

  const scene: Scene = {
    // Most of an exposure: long arcs, and all nine flashes still points.
    stillAt: 6.2,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      if (pointer) {
        const target = Math.max(START, exposureAt(pointer.x));
        exposure += (target - exposure) * Math.min(1, dt * 3.2);
        plate += (1 - plate) * Math.min(1, dt * 4);
        phase = 'expose';
        phaseTime = 0;
        return;
      }
      phaseTime += dt;
      if (phase === 'expose') {
        plate += (1 - plate) * Math.min(1, dt * 4);
        // Steady, as a sky turns, slowing only into the last of it.
        exposure = Math.min(1, exposure + (dt / EXPOSE) * (1.15 - 0.3 * exposure));
        if (exposure >= 1) {
          phase = 'hold';
          phaseTime = 0;
        }
      } else if (phase === 'hold') {
        if (phaseTime >= HOLD) {
          phase = 'change';
          phaseTime = 0;
        }
      } else {
        plate = 1 - ramp(phaseTime, 0, CHANGE);
        if (phaseTime >= CHANGE) {
          exposure = START;
          plate = 0;
          phase = 'expose';
          phaseTime = 0;
        }
      }
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
      phase = 'expose';
      phaseTime = 0;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(back, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawTrails();
      drawFlashes();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(front, 0, 0);
    },
  };

  return play(canvas, scene, options);
};
