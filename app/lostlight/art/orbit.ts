import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Hero option C, "In the sunlight": Earth from high above, half in night,
 * with the sun off to the left. Its shadow reaches away into space on the
 * night side. A faint orbit rings it, and one small flat thing rides the
 * orbit, tumbling: a plain flat shard, nothing built.
 *
 * The verb is "it glints only where the sun reaches it". In sunlight, each
 * time its face turns to the sun it flashes amber and leaves a point that
 * fades, so a pass draws a row of points like the ones on the 1950 plate. In
 * Earth's shadow it goes dark and the flashes stop: it says "fewer in
 * Earth's shadow" without a word.
 *
 * The pointer, near the orbit, takes hold of the object and moves it along
 * the orbit to the nearest point, into the shadow and out again; let go, and
 * it carries on round by itself. Amber is used only for the flashes.
 */

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` toward `b` by `t`, as [r, g, b]. */
function mixRgb(a: string, b: string, t: number): [number, number, number] {
  const x = rgb(a);
  const y = rgb(b);
  return [0, 1, 2].map((i) => Math.round(x[i] + (y[i] - x[i]) * t)) as [number, number, number];
}

const mix = (a: string, b: string, t: number) => mixRgb(a, b, t).join(', ');

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A small 3D value noise, for the planet's seas, land and cloud. */
function makeNoise(seed: number) {
  const random = mulberry(seed);
  const table = Array.from({ length: 512 }, () => random());
  const perm = Array.from({ length: 512 }, () => Math.floor(random() * 512));
  const at = (x: number, y: number, z: number) =>
    table[perm[(perm[(perm[x & 511] + y) & 511] + z) & 511]];
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const noise = (x: number, y: number, z: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const fx = x - xi;
    const fy = y - yi;
    const fz = z - zi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const w = fz * fz * (3 - 2 * fz);
    return lerp(
      lerp(
        lerp(at(xi, yi, zi), at(xi + 1, yi, zi), u),
        lerp(at(xi, yi + 1, zi), at(xi + 1, yi + 1, zi), u),
        v
      ),
      lerp(
        lerp(at(xi, yi, zi + 1), at(xi + 1, yi, zi + 1), u),
        lerp(at(xi, yi + 1, zi + 1), at(xi + 1, yi + 1, zi + 1), u),
        v
      ),
      w
    );
  };
  return (x: number, y: number, z: number, octaves: number) => {
    let sum = 0;
    let amp = 0.5;
    let f = 1;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise(x * f + 31.7 * i, y * f, z * f);
      f *= 2.03;
      amp *= 0.5;
    }
    return sum / (1 - Math.pow(0.5, octaves));
  };
}

/** The orbit's ellipse: its far side is this much shorter than its width. */
const SQUASH = 0.92;
/** How far each orbit point stands toward the viewer, for its depth. */
const DEPTH = Math.sqrt(1 - SQUASH * SQUASH);
/** Seconds the object takes to cross the sunlit part of the orbit in view. */
const LIT_PASS = 4.6;
/** Flashes on that crossing. */
const FLASHES = 9;
/** Seconds a flash's point stays on the sky. */
const MARK_LIFE = 4;

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
}

interface Mark {
  x: number;
  y: number;
  born: number;
}

export const createOrbit: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = options.ground;
  const spaceTop = mix(ground, '#000000', 0.4);
  const spaceLow = mix(ground, '#000000', 0.1);
  const star = mix(options.text, '#ffffff', 0.4);
  const amber = rgb(options.accent).join(', ');
  const core = mix(options.accent, '#ffffff', 0.7);
  const sunlight = mix(options.text, '#ffffff', 0.6);
  const lit = mix(options.ink2, options.text, 0.62);
  const unlit = mix(ground, options.ink2, 0.25);
  // The planet's colours, from the page's own.
  const sea = mixRgb(ground, options.ink2, 0.62);
  const land = mixRgb(options.ink2, options.text, 0.2);
  const cloud = mixRgb(options.text, '#ffffff', 0.3);
  const night = mixRgb(ground, options.ink2, 0.07);
  const air = mixRgb(options.ink2, options.text, 0.5);

  let width = 0;
  let height = 0;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = 0;
  let pointer: { x: number; y: number } | null = null;

  // The layout, set on resize.
  let earth = { x: 0, y: 0, r: 1 };
  let ring = 1;
  /** The orbit ellipse's turn on the screen. */
  let tilt = 0;
  /** Toward the sun, in screen x and y (down) and toward the viewer. */
  let sun = { x: 1, y: 0, z: 0 };
  let stars: Star[] = [];
  /** The visible, sunlit arc of the orbit, in its own angle. */
  let litFrom = -2;
  let litTo = -1;
  let speed = 0.3;
  let flashEvery = 0.5;

  /** Where on the orbit the object is, as an angle: -π is its left end. */
  let angle = 0;
  let tumble = 0;
  let marks: Mark[] = [];
  /** When the object last flashed, and its brightness then. */
  let flashAt = -10;

  const planet = document.createElement('canvas');
  let planetBox = { x: 0, y: 0, w: 0, h: 0 };
  const noise = makeNoise(1950);

  /** The orbit point at `a`: on the screen, and how far toward the viewer. */
  const orbitAt = (a: number) => {
    const ox = ring * Math.cos(a);
    const oy = ring * SQUASH * Math.sin(a);
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return {
      x: earth.x + ox * c - oy * s,
      y: earth.y + ox * s + oy * c,
      // The upper half of the orbit is the near half.
      z: -ring * DEPTH * Math.sin(a),
    };
  };

  /** Whether the orbit point at `a` is in Earth's shadow. */
  const inShadow = (a: number) => {
    const p = orbitAt(a);
    const px = p.x - earth.x;
    const py = p.y - earth.y;
    const pz = p.z;
    const along = px * sun.x + py * sun.y + pz * sun.z;
    if (along > 0) return false;
    const qx = px - along * sun.x;
    const qy = py - along * sun.y;
    const qz = pz - along * sun.z;
    return Math.hypot(qx, qy, qz) < earth.r;
  };

  const onScreen = (a: number) => {
    const p = orbitAt(a);
    return p.x > 8 && p.x < width - 8 && p.y > 8 && p.y < (phone ? screen * 0.4 : height) - 8;
  };

  const wrap = (a: number) => {
    let x = (a + Math.PI) % (Math.PI * 2);
    if (x < 0) x += Math.PI * 2;
    return x - Math.PI;
  };

  /** The planet, lit, with its air, drawn once per size. */
  const drawPlanet = () => {
    const scale = Math.min(dpr, 1.5);
    const reach = earth.r * 1.07;
    const bottom = phone ? Math.min(height, screen * 0.5) : height;
    const x0 = Math.max(0, Math.floor(earth.x - reach));
    const x1 = Math.min(width, Math.ceil(earth.x + reach));
    const y0 = Math.max(0, Math.floor(earth.y - reach));
    const y1 = Math.min(bottom, Math.ceil(earth.y + reach));
    planetBox = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
    const pw = Math.max(1, Math.round(planetBox.w * scale));
    const ph = Math.max(1, Math.round(planetBox.h * scale));
    planet.width = pw;
    planet.height = ph;
    const p = planet.getContext('2d');
    if (!p || x1 <= x0 || y1 <= y0) return;
    const image = p.createImageData(pw, ph);
    const data = image.data;
    const R = earth.r;
    for (let j = 0; j < ph; j++) {
      const y = y0 + (j + 0.5) / scale;
      const ny = (y - earth.y) / R;
      for (let i = 0; i < pw; i++) {
        const x = x0 + (i + 0.5) / scale;
        const nx = (x - earth.x) / R;
        const d2 = nx * nx + ny * ny;
        const o = (j * pw + i) * 4;
        const d = Math.sqrt(d2);
        // How much the limb's edge at this direction faces the sun.
        const edgeLight = d > 0 ? (nx * sun.x + ny * sun.y) / d : 0;
        // The air beyond the limb: a thin glow, bright on the day side.
        const out = Math.max(0, d - 1) / 0.055;
        const glow =
          out >= 1
            ? 0
            : 0.85 * Math.pow(1 - out, 2.4) * (0.06 + 0.94 * smooth(-0.25, 0.6, edgeLight));
        const ar = air[0] + (255 - air[0]) * 0.25;
        const ag = air[1] + (255 - air[1]) * 0.25;
        const ab = air[2] + (255 - air[2]) * 0.3;
        // How much of this pixel the planet covers: its edge is antialiased.
        const cover = Math.min(1, Math.max(0, (1 - d) * R * scale + 0.5));
        if (cover <= 0) {
          if (glow <= 0) continue;
          data[o] = ar;
          data[o + 1] = ag;
          data[o + 2] = ab;
          data[o + 3] = Math.round(255 * glow);
          continue;
        }
        const nz = Math.sqrt(Math.max(0, 1 - d2));
        const light = nx * sun.x + ny * sun.y + nz * sun.z;
        const day = smooth(-0.03, 0.1, light);
        // Seas, land and cloud, from noise on the sphere.
        const lands = smooth(0.53, 0.6, noise(nx * 2.1 + 4, ny * 2.1, nz * 2.1, 4));
        const swirl = noise(nx * 4.2, ny * 5.6 + 9, nz * 4.2, 4);
        const clouds = smooth(0.5, 0.72, swirl) * 0.8;
        let r = sea[0] + (land[0] - sea[0]) * lands;
        let g = sea[1] + (land[1] - sea[1]) * lands;
        let b = sea[2] + (land[2] - sea[2]) * lands;
        r += (cloud[0] - r) * clouds;
        g += (cloud[1] - g) * clouds;
        b += (cloud[2] - b) * clouds;
        // Sunlit, with the limb softened by the air it is seen through.
        const shade = 0.45 + 0.55 * Math.max(0, light);
        r *= shade;
        g *= shade;
        b *= shade;
        const rim = Math.pow(1 - nz, 3) * smooth(-0.2, 0.5, edgeLight);
        r += (air[0] + 40 - r) * rim * 0.75;
        g += (air[1] + 45 - g) * rim * 0.75;
        b += (air[2] + 55 - b) * rim * 0.75;
        const nr = night[0] + 6 * clouds;
        const ng = night[1] + 7 * clouds;
        const nb = night[2] + 9 * clouds;
        // A faint line of air on the night limb, so the planet's edge shows.
        const dusk = Math.pow(1 - nz, 6) * 0.25;
        const fr = Math.min(255, nr + (r - nr) * day + air[0] * dusk * (1 - day));
        const fg = Math.min(255, ng + (g - ng) * day + air[1] * dusk * (1 - day));
        const fb = Math.min(255, nb + (b - nb) * day + air[2] * dusk * (1 - day));
        // At the limb, the planet's edge over the glow of its air.
        const alpha = cover + (1 - cover) * glow;
        const w = cover / Math.max(alpha, 1e-3);
        data[o] = fr * w + ar * (1 - w);
        data[o + 1] = fg * w + ag * (1 - w);
        data[o + 2] = fb * w + ab * (1 - w);
        data[o + 3] = Math.round(255 * alpha);
      }
    }
    p.putImageData(image, 0, 0);
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      const r = Math.max(1, width * 0.78);
      earth = { x: width * 0.7, y: screen * 0.36 + r * 0.6, r };
      ring = r * 1.2;
      tilt = -0.12;
      sun = norm(-0.78, 0.4, -0.3);
    } else {
      const r = Math.max(1, Math.min(height * 0.56, width * 0.33));
      earth = { x: width * 0.9, y: height * 0.9, r };
      ring = r * 1.16;
      tilt = -0.1;
      sun = norm(-0.72, 0.42, -0.2);
    }

    // The longest sunlit arc in view, and how fast to cross it.
    const samples = 720;
    let from: number | null = null;
    let to: number | null = null;
    let runFrom: number | null = null;
    for (let i = 0; i <= samples; i++) {
      const a = -Math.PI + (i / samples) * Math.PI * 2;
      if (onScreen(a) && !inShadow(a)) {
        if (runFrom == null) runFrom = a;
        if (from == null || to == null || a - runFrom > to - from) {
          from = runFrom;
          to = a;
        }
      } else {
        runFrom = null;
      }
    }
    litFrom = from ?? -Math.PI * 0.6;
    litTo = to ?? -Math.PI * 0.2;
    speed = Math.max(0.05, (litTo - litFrom) / LIT_PASS);
    flashEvery = LIT_PASS / FLASHES;

    const random = mulberry(57);
    const count = Math.round((width * height) / (phone ? 2600 : 3400));
    stars = Array.from({ length: count }, () => {
      const bright = Math.pow(random(), 10);
      return {
        x: random() * width,
        y: random() * (phone ? screen * 0.45 : height),
        size: 0.45 + bright * 1.8 + random() * 0.3,
        alpha: 0.18 + bright * 0.7 + random() * 0.2,
      };
    });
    marks = [];
    drawBack();
    drawPlanet();
  };

  function norm(x: number, y: number, z: number) {
    const l = Math.hypot(x, y, z) || 1;
    return { x: x / l, y: y / l, z: z / l };
  }

  /** Where the play opens: in the shadow, a moment before the sunlight. */
  const start = () => litTo + speed * 1.1;

  const drawSpace = (c: CanvasRenderingContext2D) => {
    const bottom = phone ? screen * 0.45 : height;
    const g = c.createLinearGradient(0, 0, 0, bottom);
    g.addColorStop(0, `rgb(${spaceTop})`);
    g.addColorStop(1, `rgb(${spaceLow})`);
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
    // The sun, off the right edge: a faint wash of its light.
    const sx = earth.x - earth.r * 2.2;
    const sy = earth.y + earth.r * 0.4;
    const wash = c.createRadialGradient(sx, sy, 0, sx, sy, earth.r * 1.6);
    wash.addColorStop(0, `rgba(${sunlight}, 0.11)`);
    wash.addColorStop(1, `rgba(${sunlight}, 0)`);
    c.fillStyle = wash;
    c.fillRect(0, 0, width, height);
    for (const s of stars) {
      c.fillStyle = `rgba(${star}, ${Math.min(1, s.alpha)})`;
      c.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
  };

  /** Earth's shadow: a band of deeper dark away from the sun, from the night side. */
  const drawShadow = (c: CanvasRenderingContext2D) => {
    const l = Math.hypot(sun.x, sun.y) || 1;
    const dx = -sun.x / l;
    const dy = -sun.y / l;
    const px = -dy;
    const py = dx;
    const far = Math.max(width, height) * 2;
    const R = earth.r;
    c.save();
    c.beginPath();
    c.moveTo(earth.x + px * R, earth.y + py * R);
    c.lineTo(earth.x + px * R + dx * far, earth.y + py * R + dy * far);
    c.lineTo(earth.x - px * R + dx * far, earth.y - py * R + dy * far);
    c.lineTo(earth.x - px * R, earth.y - py * R);
    c.closePath();
    const g = c.createLinearGradient(
      earth.x,
      earth.y,
      earth.x + dx * R * 2.4,
      earth.y + dy * R * 2.4
    );
    g.addColorStop(0, `rgba(0, 0, 0, 0.55)`);
    g.addColorStop(1, `rgba(0, 0, 0, 0.1)`);
    c.fillStyle = g;
    c.fill();
    c.restore();
  };

  /** Space, its stars, the sun's wash and Earth's shadow: drawn once per size. */
  const back = document.createElement('canvas');
  const drawBack = () => {
    back.width = Math.max(1, Math.round(width * dpr));
    back.height = Math.max(1, Math.round(height * dpr));
    const c = back.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSpace(c);
    // The shadow's edges are soft: the sun is a disc, not a point.
    c.filter = `blur(${Math.round(earth.r * 0.05)}px)`;
    drawShadow(c);
    // Where the orbit runs through the shadow: a soft dark wedge along it,
    // widening toward the night limb, so the shadow shows where it matters.
    c.lineCap = 'round';
    const steps = 160;
    for (let i = 0; i < steps; i++) {
      const a = -Math.PI + (i / steps) * Math.PI * 2;
      const b = -Math.PI + ((i + 1) / steps) * Math.PI * 2;
      if (!inShadow((a + b) / 2)) continue;
      const p = orbitAt(a);
      const q = orbitAt(b);
      c.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      c.lineWidth = earth.r * 0.16;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(q.x, q.y);
      c.stroke();
    }
    c.filter = 'none';
  };

  /** The orbit: a faint line, fainter still where it runs through the shadow. */
  const drawOrbit = (near: boolean) => {
    const steps = 240;
    ctx.lineWidth = 1;
    for (let i = 0; i < steps; i++) {
      const a = -Math.PI + (i / steps) * Math.PI * 2;
      const b = -Math.PI + ((i + 1) / steps) * Math.PI * 2;
      const p = orbitAt(a);
      if (p.z >= 0 !== near) continue;
      // Behind the planet, hidden.
      if (p.z < 0 && Math.hypot(p.x - earth.x, p.y - earth.y) < earth.r) continue;
      const q = orbitAt(b);
      const dark = inShadow((a + b) / 2);
      ctx.strokeStyle = `rgba(${star}, ${dark ? 0.07 : 0.2})`;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
  };

  const glint = (x: number, y: number, b: number, size: number) => {
    const glow = size * (0.7 + b);
    const g = ctx.createRadialGradient(x, y, 0, x, y, glow);
    g.addColorStop(0, `rgba(${amber}, ${0.8 * b})`);
    g.addColorStop(1, `rgba(${amber}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, glow, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${core}, ${Math.min(1, b * 1.4)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + b * 1.7, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawObject = () => {
    const p = orbitAt(angle);
    if (p.z < 0 && Math.hypot(p.x - earth.x, p.y - earth.y) < earth.r) return;
    const unit = phone ? earth.r * 0.035 : earth.r * 0.024;
    const sunny = !inShadow(angle);

    // The points its flashes left, fading.
    for (const m of marks) {
      const age = time - m.born;
      const b = Math.exp(-age / (MARK_LIFE * 0.5)) * 0.7;
      if (b > 0.02) glint(m.x, m.y, b, unit * 1.3);
    }

    // The thing itself: an uneven flat shard, foreshortened as it turns, so
    // it reads as something flat and unknown rather than anything built.
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(0.6 + tumble * 0.35);
    const face = Math.cos(tumble);
    ctx.scale(unit * 0.85, Math.max(0.08, Math.abs(face)) * unit * 0.85);
    ctx.beginPath();
    ctx.moveTo(-1, -0.2);
    ctx.lineTo(-0.15, -0.62);
    ctx.lineTo(0.95, -0.28);
    ctx.lineTo(0.55, 0.5);
    ctx.lineTo(-0.5, 0.42);
    ctx.closePath();
    ctx.restore();
    ctx.fillStyle = sunny
      ? `rgba(${lit}, ${0.55 + 0.45 * Math.abs(face)})`
      : `rgba(${unlit}, 0.95)`;
    ctx.fill();

    const since = time - flashAt;
    if (since >= 0 && since < 1.4) {
      const b = Math.min(1, since / 0.05) * Math.exp(-since / 0.32);
      if (b > 0.01) glint(p.x, p.y, b, unit * 3.2);
    }
  };

  const scene: Scene = {
    // Seconds into its play: a flash, with a row of points behind it and
    // the shadow it came out of.
    stillAt: 4.13,
    resize(w, h, ratio, visible) {
      // The observer reports the same size again: keep the flashes' points.
      if (w === width && h === height && visible === screen && ratio === dpr) return;
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
      if (time === 0) angle = start();
    },
    step(dt) {
      time += dt;
      const before = angle;
      const hold = pointer ? nearest(pointer.x, pointer.y) : null;
      if (hold != null) {
        // Taken in hand: eased along the orbit to the pointer's point.
        const gap = wrap(hold - angle);
        angle += gap * Math.min(1, dt * 5);
      } else {
        // Unwatched stretches go by quickly, so it comes back sooner.
        const watched = onScreen(angle);
        angle -= speed * dt * (watched ? 1 : 5);
      }
      angle = wrap(angle);
      // It turns at a steady rate; a flash comes as its face meets the sun.
      const turnRate = Math.PI / flashEvery;
      const was = Math.floor(tumble / Math.PI);
      tumble += turnRate * dt;
      const now = Math.floor(tumble / Math.PI);
      if (now !== was && !inShadow(angle) && onScreen(angle)) {
        flashAt = time;
        const p = orbitAt(angle);
        marks.push({ x: p.x, y: p.y, born: time });
      }
      marks = marks.filter((m) => time - m.born < MARK_LIFE * 2);
      if (marks.length > 14) marks = marks.slice(-14);
      // A jump across the shadow's edge leaves no stale flash glowing.
      if (inShadow(angle) && !inShadow(before)) flashAt = -10;
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(back, 0, 0, width, height);
      drawOrbit(false);
      if (planetBox.w > 1 && planetBox.h > 1) {
        ctx.drawImage(planet, planetBox.x, planetBox.y, planetBox.w, planetBox.h);
      }
      drawOrbit(true);
      drawObject();
      // The first breath: the sky comes up before the object is seen.
      const open = 1 - ramp(time, 0, 0.6);
      if (open > 0) {
        ctx.fillStyle = `rgba(${spaceTop}, ${open * 0.5})`;
        ctx.fillRect(0, 0, width, height);
      }
    },
  };

  /** The orbit angle nearest the pointer, if the pointer is near the orbit. */
  function nearest(x: number, y: number): number | null {
    let best = Infinity;
    let at = 0;
    for (let i = 0; i < 180; i++) {
      const a = -Math.PI + (i / 180) * Math.PI * 2;
      const p = orbitAt(a);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < best) {
        best = d;
        at = a;
      }
    }
    return best < Math.max(60, earth.r * 0.22) ? at : null;
  }

  return play(canvas, scene, options);
};
