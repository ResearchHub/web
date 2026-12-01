import { clamp01, mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Hero option N, "The plate": one glass plate from 1950, lit like a product
 * shot. Thick glass, ten by eight, its ground edges tinted green, a paper
 * label on one corner and a small chip off another. It floats in the dark
 * and turns slowly in a soft key light from the upper right, with a rim of
 * cool light behind it and its shadow below.
 *
 * In its emulsion is the night it was exposed, as a negative: dark specks
 * of stars on pale grey-green. The verb is "the light catches them": every
 * nine seconds the plate turns into the light, a bright streak crosses its
 * face, and nine points in a short row glow from within, one after another,
 * then fade as it turns away.
 *
 * The pointer tilts the plate toward it. Turned toward the light (up and to
 * the right), the streak crosses it and the nine points glow their brightest.
 */

const CYCLE = 9;
/** Where in the cycle the plate faces the light most, and the nine come. */
const PEAK = 2.6;
const FIRST_GLINT = 1.4;
const GLINT_STEP = 0.16;
/** The plate's shape: ten by eight, and its glass's thickness as a share of its width. */
const ASPECT = 0.8;
const THICK = 0.024;
/** Where the nine sit on the plate, in its own 0–1 coordinates. */
const ROW = { u: 0.6, v: 0.4, heading: -0.32, spacing: 0.047 };

type RGB = [number, number, number];
type V3 = [number, number, number];
type P2 = { x: number; y: number };

/** "#b5470e" as [181, 71, 14]. */
function rgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];

const lerp = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const normalize = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** Where the key light is, seen from the plate: up, right, and toward us. */
const KEY = normalize([0.42, -0.55, -0.72]);
/** Halfway between the key light and the eye, for the glass's shine. */
const HALF = normalize([KEY[0], KEY[1], KEY[2] - 1]);

export const createPlate: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);

  // The glass is faintly green along its thickness, as old plate glass is.
  const glassGreen = lerp(lerp(ink2, text, 0.35), [150, 205, 175], 0.4);
  const emulsion = lerp(lerp(text, ink2, 0.28), [200, 214, 196], 0.45);
  const speck = lerp(ground, BLACK, 0.35);
  const paper = lerp(text, accent, 0.18);
  const ink = lerp(ground, [30, 40, 80], 0.4);
  const coreLight = lerp(WHITE, accent, 0.12);
  const glowLight = lerp(accent, WHITE, 0.2);
  const rim = lerp(text, ink2, 0.2);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = 0;
  let pointer: P2 | null = null;
  /** How much the pointer is steering, eased in and out. */
  let steer = 0;

  // The plate's place on the canvas and its size.
  let centre = { x: 0, y: 0 };
  let plateW = 1;
  let plateH = 1;
  let thick = 1;
  /** How far the eye is from the plate, for perspective. */
  let eye = 1;
  let yaw = 0;
  let pitch = 0;
  const roll = -0.07;

  // The emulsion, drawn once at about twice its size on screen.
  const texture = document.createElement('canvas');
  // The ground behind, with its glow and the plate's shadow, drawn once.
  const back = document.createElement('canvas');

  /** Turns a point on the plate (centred, in pixels) by roll, pitch then yaw. */
  const turn = (p: V3, y: number, x: number): V3 => {
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    let a = p[0] * cr - p[1] * sr;
    let b = p[0] * sr + p[1] * cr;
    let c = p[2];
    // Pitch: about the across axis; positive tips the face down.
    const cp = Math.cos(x);
    const sp = Math.sin(x);
    const b2 = b * cp - c * sp;
    const c2 = b * sp + c * cp;
    b = b2;
    c = c2;
    // Yaw: about the upright axis; positive turns the face to the right.
    const cy = Math.cos(y);
    const sy = Math.sin(y);
    const a2 = a * cy - c * sy;
    const c3 = a * sy + c * cy;
    a = a2;
    c = c3;
    return [a, b, c];
  };

  const project = (p: V3, bob: number): P2 => {
    const k = eye / (eye + p[2]);
    return { x: centre.x + p[0] * k, y: centre.y + bob + p[1] * k };
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      plateW = Math.min(width * 0.66, (screen * 0.29) / ASPECT);
      centre = { x: width * 0.5, y: screen * 0.235 };
    } else {
      plateW = Math.min(width * 0.33, (height * 0.56) / ASPECT);
      centre = { x: width * 0.77, y: height * 0.47 };
    }
    plateH = plateW * ASPECT;
    thick = Math.max(3, plateW * THICK);
    eye = plateW * 2.4;
    drawTexture();
    drawBack();
  };

  /** The plate's face: clear glass margins, the emulsion with its stars, a label, a chip. */
  const drawTexture = () => {
    const scale = Math.min(2.4, Math.max(1.4, 2.2 / Math.max(1, dpr))) * dpr;
    const tw = Math.max(64, Math.round(plateW * scale));
    const th = Math.round(tw * ASPECT);
    texture.width = tw;
    texture.height = th;
    const c = texture.getContext('2d');
    if (!c) return;
    const random = mulberry(1950);

    // The emulsion, poured on by hand: inset from the ground edges, its edge
    // a slow, soft swell rather than a cut line, rounded at the corners.
    const m = tw * 0.05;
    const phases = [random(), random(), random(), random()].map((x) => x * Math.PI * 2);
    const swell = (t: number, side: number) =>
      tw *
      (0.0024 * Math.sin(t * 2.1 + phases[side]) +
        0.0011 * Math.sin(t * 5.3 + phases[side] * 2) +
        0.0004 * Math.sin(t * 11.7 + phases[side] * 3));
    const pour = (ctx2: CanvasRenderingContext2D, dx: number) => {
      const steps = 90;
      const round = tw * 0.018;
      ctx2.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        ctx2.lineTo(dx + m + round + (tw - 2 * m - 2 * round) * t, m + swell(t * 6, 0));
      }
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        ctx2.lineTo(dx + tw - m + swell(t * 6, 1), m + round + (th - 2 * m - 2 * round) * t);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        ctx2.lineTo(dx + m + round + (tw - 2 * m - 2 * round) * t, th - m + swell(t * 6, 2));
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        ctx2.lineTo(dx + m + swell(t * 6, 3), m + round + (th - 2 * m - 2 * round) * t);
      }
      ctx2.closePath();
    };
    const fillColour = lerp(emulsion, ink2, 0.1);
    // Drawn off to the side and brought back as its blurred shadow, so the
    // edge is soft the way a poured layer thins out.
    const soft = Math.max(1, tw * 0.004);
    c.save();
    pour(c, -tw * 3);
    c.shadowColor = css(fillColour);
    c.shadowBlur = soft;
    c.shadowOffsetX = tw * 3;
    c.fillStyle = css(fillColour);
    c.fill();
    c.restore();
    // A slightly denser rim where the pour pooled at its edge.
    c.save();
    pour(c, -tw * 3);
    c.shadowColor = css(lerp(fillColour, ink2, 0.4), 0.28);
    c.shadowBlur = soft * 2.5;
    c.shadowOffsetX = tw * 3;
    c.lineWidth = tw * 0.004;
    c.strokeStyle = css(BLACK);
    c.stroke();
    c.restore();
    // Everything in the emulsion paints only where the emulsion is, and
    // thins out with it at the edge.
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const glow = c.createRadialGradient(tw * 0.62, th * 0.38, 0, tw * 0.5, th * 0.5, tw * 0.75);
    glow.addColorStop(0, css(lerp(emulsion, WHITE, 0.18), 0.85));
    glow.addColorStop(1, css(lerp(emulsion, ink2, 0.25), 0));
    c.fillStyle = glow;
    c.fillRect(0, 0, tw, th);

    // Fine grain in the emulsion.
    const grain = c.getImageData(0, 0, tw, th);
    for (let i = 0; i < grain.data.length; i += 4) {
      if (grain.data[i + 3] === 0) continue;
      const n = (random() - 0.5) * 14;
      grain.data[i] += n;
      grain.data[i + 1] += n;
      grain.data[i + 2] += n;
    }
    c.putImageData(grain, 0, 0);

    // The stars, as a negative: dark specks, the bright ones larger and soft.
    const count = Math.round((tw * th) / 900);
    for (let i = 0; i < count; i++) {
      const x = m + random() * (tw - 2 * m);
      const y = m + random() * (th - 2 * m);
      const bright = Math.pow(random(), 7);
      const r = (0.35 + bright * 3.4 + random() * 0.5) * (tw / 1000);
      if (bright > 0.25) {
        const halo = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
        halo.addColorStop(0, css(speck, 0.35));
        halo.addColorStop(1, css(speck, 0));
        c.fillStyle = halo;
        c.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
      }
      c.fillStyle = css(speck, 0.35 + bright * 0.6 + random() * 0.15);
      c.beginPath();
      c.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
      c.fill();
    }
    // A faint band of the Milky Way, as a grey haze of more specks.
    for (let i = 0; i < count * 1.4; i++) {
      const u = random();
      const off = (random() + random() + random() - 1.5) * th * 0.16;
      const x = u * tw;
      const y = th * (0.82 - u * 0.6) + off;
      c.fillStyle = css(speck, 0.12 + random() * 0.18);
      const s = (0.4 + random() * 0.7) * (tw / 1000);
      c.fillRect(x, y, s, s);
    }
    // The nine, as the plate holds them: small round dark marks in a row.
    for (let i = 0; i < 9; i++) {
      const p = rowAt(i);
      c.fillStyle = css(speck, 0.9);
      c.beginPath();
      c.arc(p.u * tw, p.v * th, 1.6 * (tw / 1000), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // The glass itself, behind: clear, a little green.
    c.save();
    c.globalCompositeOperation = 'destination-over';
    c.fillStyle = css(glassGreen, 0.34);
    c.fillRect(0, 0, tw, th);
    c.restore();

    // The label: a strip of paper across the top left corner, inked by hand.
    c.save();
    c.translate(tw * 0.03, th * 0.04);
    c.rotate(-0.012);
    const lw = tw * 0.27;
    const lh = th * 0.085;
    c.fillStyle = css(BLACK, 0.18);
    c.fillRect(tw * 0.004, th * 0.006, lw, lh);
    const label = c.createLinearGradient(0, 0, lw, lh);
    label.addColorStop(0, css(lerp(paper, WHITE, 0.15)));
    label.addColorStop(1, css(lerp(paper, accent, 0.12)));
    c.fillStyle = label;
    c.fillRect(0, 0, lw, lh);
    // A ruled line, and strokes of handwriting that say nothing.
    c.strokeStyle = css(ink, 0.3);
    c.lineWidth = Math.max(1, tw * 0.0012);
    c.beginPath();
    c.moveTo(lw * 0.05, lh * 0.72);
    c.lineTo(lw * 0.95, lh * 0.72);
    c.stroke();
    c.strokeStyle = css(ink, 0.82);
    c.lineWidth = Math.max(1, tw * 0.0022);
    c.lineCap = 'round';
    let x = lw * 0.07;
    while (x < lw * 0.88) {
      const word = lw * (0.06 + random() * 0.1);
      c.beginPath();
      c.moveTo(x, lh * 0.55);
      for (let k = 0; k < 5; k++) {
        const x1 = x + (word * (k + 0.5)) / 5;
        const x2 = x + (word * (k + 1)) / 5;
        c.quadraticCurveTo(x1, lh * (0.18 + random() * 0.16), x2, lh * (0.5 + random() * 0.1));
      }
      c.stroke();
      x += word + lw * 0.04;
    }
    c.restore();

    // A small chip off the bottom right corner.
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.moveTo(tw, th - th * 0.055);
    c.lineTo(tw - tw * 0.02, th - th * 0.012);
    c.lineTo(tw - tw * 0.035, th);
    c.lineTo(tw, th);
    c.closePath();
    c.fill();
    c.restore();
  };

  /** The dark ground, a soft spill of the key light behind the plate, and its shadow. */
  const drawBack = () => {
    back.width = Math.max(1, Math.round(width * dpr));
    back.height = Math.max(1, Math.round(height * dpr));
    const c = back.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = css(ground);
    c.fillRect(0, 0, width, height);
    const spill = c.createRadialGradient(
      centre.x + plateW * 0.35,
      centre.y - plateH * 0.45,
      0,
      centre.x,
      centre.y,
      plateW * 1.25
    );
    spill.addColorStop(0, css(lerp(ink2, text, 0.2), 0.2));
    spill.addColorStop(0.5, css(ink2, 0.07));
    spill.addColorStop(1, css(ink2, 0));
    c.fillStyle = spill;
    c.fillRect(0, 0, width, height);
  };

  /** A point of the nine, in the plate's own 0–1 coordinates. */
  function rowAt(i: number) {
    const along = (i - 4) * ROW.spacing;
    return {
      u: ROW.u + Math.cos(ROW.heading) * along,
      v: ROW.v + (Math.sin(ROW.heading) * along) / ASPECT,
    };
  }

  /** A point on the plate's front face, from its 0–1 coordinates. */
  const facePoint = (u: number, v: number, z = -thick / 2): V3 => [
    (u - 0.5) * plateW,
    (v - 0.5) * plateH,
    z,
  ];

  /** Draws the texture's triangle (s0, s1, s2) onto the screen's (d0, d1, d2). */
  const drawTriangle = (s: P2[], d: P2[]) => {
    // Grown a little about its middle, so the seam between the two never shows.
    const mx = (d[0].x + d[1].x + d[2].x) / 3;
    const my = (d[0].y + d[1].y + d[2].y) / 3;
    const g = d.map((p) => {
      const dx = p.x - mx;
      const dy = p.y - my;
      const l = Math.hypot(dx, dy) || 1;
      return { x: p.x + (dx / l) * 0.6, y: p.y + (dy / l) * 0.6 };
    });
    const [s0, s1, s2] = s;
    const [d0, d1, d2] = d;
    const den = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y);
    if (Math.abs(den) < 1e-6) return;
    const a = ((d1.x - d0.x) * (s2.y - s0.y) - (d2.x - d0.x) * (s1.y - s0.y)) / den;
    const b = ((d1.y - d0.y) * (s2.y - s0.y) - (d2.y - d0.y) * (s1.y - s0.y)) / den;
    const c = ((d2.x - d0.x) * (s1.x - s0.x) - (d1.x - d0.x) * (s2.x - s0.x)) / den;
    const dd = ((d2.y - d0.y) * (s1.x - s0.x) - (d1.y - d0.y) * (s2.x - s0.x)) / den;
    const e = d0.x - a * s0.x - c * s0.y;
    const f = d0.y - b * s0.x - dd * s0.y;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(g[0].x, g[0].y);
    ctx.lineTo(g[1].x, g[1].y);
    ctx.lineTo(g[2].x, g[2].y);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, dd, e, f);
    ctx.drawImage(texture, 0, 0);
    ctx.restore();
  };

  const polygon = (points: P2[]) => {
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  };

  /** How the plate is turned at this moment, without the pointer. */
  const swayAt = (t: number) => {
    const phase = Math.cos((2 * Math.PI * (t - PEAK)) / CYCLE);
    return {
      // Turned about 18° to the left and tipped back about 10°, so its right
      // and bottom edges show; at the peak it lifts its face into the light.
      yaw: -0.36 + 0.1 * phase + 0.03 * Math.sin(t * 0.37),
      pitch: -0.1 - 0.12 * phase + 0.025 * Math.sin(t * 0.29 + 1),
    };
  };

  const scene: Scene = {
    // In the light, with all nine glowing.
    stillAt: 2.9,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      if (w < 2 || h < 2) return;
      layout();
      const sway = swayAt(time);
      yaw = sway.yaw;
      pitch = sway.pitch;
    },
    step(dt) {
      time += dt;
      steer += ((pointer ? 1 : 0) - steer) * Math.min(1, dt * 2.5);
      const sway = swayAt(time);
      let ty = sway.yaw;
      let tp = sway.pitch;
      if (pointer) {
        const reach = phone ? width * 0.5 : width * 0.3;
        const px = clamp01((pointer.x - centre.x) / reach / 2 + 0.5) * 2 - 1;
        const py = clamp01((pointer.y - centre.y) / (reach * 0.8) / 2 + 0.5) * 2 - 1;
        ty = ty * (1 - steer) + px * 0.55 * steer;
        tp = tp * (1 - steer) + py * 0.42 * steer;
      }
      const ease = Math.min(1, dt * 4);
      yaw += (ty - yaw) * ease;
      pitch += (tp - pitch) * ease;
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      if (width < 2 || height < 2 || texture.width < 2) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(back, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const bob = Math.sin(time * 0.8) * plateH * 0.012;
      const normal = turn([0, 0, -1], yaw, pitch);
      const facing = ramp(dot(normal, KEY), 0.45, 0.85);
      const shine = Math.pow(Math.max(0, dot(normal, HALF)), 26);

      // The corners, front and back.
      const local: [number, number][] = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      const front3 = local.map(([u, v]) => turn(facePoint(u, v, -thick / 2), yaw, pitch));
      const back3 = local.map(([u, v]) => turn(facePoint(u, v, thick / 2), yaw, pitch));
      const front = front3.map((p) => project(p, bob));
      const rear = back3.map((p) => project(p, bob));
      const tw = texture.width;
      const th = texture.height;
      const src: P2[] = [
        { x: 0, y: 0 },
        { x: tw, y: 0 },
        { x: tw, y: th },
        { x: 0, y: th },
      ];

      // A dark glossy surface below, implied only by the plate's faint
      // reflection in it, fading out as it goes.
      const floor = centre.y + plateH * 0.66;
      const mirror = front.map((p) => ({ x: p.x, y: 2 * floor - p.y }));
      const fade = plateH * (phone ? 0.22 : 0.5);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, floor, width, fade);
      ctx.clip();
      ctx.globalAlpha = 0.11;
      drawTriangle([src[0], src[1], src[2]], [mirror[0], mirror[1], mirror[2]]);
      drawTriangle([src[0], src[2], src[3]], [mirror[0], mirror[2], mirror[3]]);
      ctx.globalAlpha = 1;
      const away = ctx.createLinearGradient(0, floor, 0, floor + fade);
      away.addColorStop(0, css(ground, 0.2));
      away.addColorStop(1, css(ground, 1));
      ctx.fillStyle = away;
      ctx.fillRect(0, floor, width, fade);
      ctx.restore();

      // Its shadow, soft, on that surface.
      const sy = floor;
      const sw = plateW * (0.42 + 0.08 * Math.abs(Math.cos(yaw)));
      ctx.save();
      ctx.translate(centre.x - plateW * 0.05, sy);
      ctx.scale(1, 0.16);
      const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, sw);
      shadow.addColorStop(0, css(BLACK, 0.4 - bob / plateH));
      shadow.addColorStop(1, css(BLACK, 0));
      ctx.fillStyle = shadow;
      ctx.fillRect(-sw, -sw, sw * 2, sw * 2);
      ctx.restore();
      // The warm light the nine throw down, faintly.
      if (facing > 0.05) {
        ctx.save();
        ctx.translate(centre.x, sy);
        ctx.scale(1, 0.2);
        const warm = ctx.createRadialGradient(0, 0, 0, 0, 0, sw * 0.8);
        warm.addColorStop(0, css(accent, 0.07 * facing));
        warm.addColorStop(1, css(accent, 0));
        ctx.fillStyle = warm;
        ctx.fillRect(-sw, -sw, sw * 2, sw * 2);
        ctx.restore();
      }

      // The edges we can see: the glass's thickness, green and lit by the key.
      const sides: V3[] = [
        [0, -1, 0],
        [1, 0, 0],
        [0, 1, 0],
        [-1, 0, 0],
      ];
      for (let i = 0; i < 4; i++) {
        const n = turn(sides[i], yaw, pitch);
        if (n[2] >= 0) continue;
        const j = (i + 1) % 4;
        const lit = clamp01(0.25 + 0.75 * Math.max(0, dot(n, KEY)));
        const quad = [front[i], front[j], rear[j], rear[i]];
        const g = ctx.createLinearGradient(front[i].x, front[i].y, rear[i].x, rear[i].y);
        g.addColorStop(0, css(lerp(glassGreen, WHITE, 0.25 * lit), 0.55 + 0.4 * lit));
        g.addColorStop(1, css(lerp(glassGreen, BLACK, 0.45), 0.85));
        polygon(quad);
        ctx.fillStyle = g;
        ctx.fill();
      }

      // The face: the texture over two triangles.
      drawTriangle([src[0], src[1], src[2]], [front[0], front[1], front[2]]);
      drawTriangle([src[0], src[2], src[3]], [front[0], front[2], front[3]]);

      // Light on the face: darker turned away, the key's warmth from its corner.
      const diffuse = clamp01(0.35 + 0.65 * dot(normal, KEY));
      ctx.save();
      polygon(front);
      ctx.clip();
      ctx.fillStyle = css(BLACK, 0.34 * (1 - diffuse));
      ctx.fillRect(0, 0, width, height);
      const keyGlow = ctx.createLinearGradient(front[1].x, front[1].y, front[3].x, front[3].y);
      keyGlow.addColorStop(0, css(WHITE, 0.16 * diffuse));
      keyGlow.addColorStop(0.55, css(WHITE, 0));
      ctx.fillStyle = keyGlow;
      ctx.fillRect(0, 0, width, height);

      // The glass's thickness seen through its face along the near edges:
      // a bright line where edge meets face, green glass, then a darker band.
      const at = (u: number, v: number) => project(turn(facePoint(u, v), yaw, pitch), bob);
      const bandU = THICK * 1.1;
      const bandV = (THICK * 1.1) / ASPECT;
      const sideU = yaw < 0 ? 1 : 0;
      const sideV = pitch < 0 ? 1 : 0;
      const bands: { quad: P2[]; from: P2; to: P2 }[] = [
        {
          quad: [
            at(0, sideV),
            at(1, sideV),
            at(1, sideV ? 1 - bandV : bandV),
            at(0, sideV ? 1 - bandV : bandV),
          ],
          from: at(0.5, sideV),
          to: at(0.5, sideV ? 1 - bandV : bandV),
        },
        {
          quad: [
            at(sideU, 0),
            at(sideU, 1),
            at(sideU ? 1 - bandU : bandU, 1),
            at(sideU ? 1 - bandU : bandU, 0),
          ],
          from: at(sideU, 0.5),
          to: at(sideU ? 1 - bandU : bandU, 0.5),
        },
      ];
      for (const band of bands) {
        const g = ctx.createLinearGradient(band.from.x, band.from.y, band.to.x, band.to.y);
        g.addColorStop(0, css(lerp(glassGreen, WHITE, 0.8), 0.95));
        g.addColorStop(0.14, css(lerp(glassGreen, WHITE, 0.3), 0.6));
        g.addColorStop(0.45, css(glassGreen, 0.7));
        g.addColorStop(0.8, css(lerp(glassGreen, BLACK, 0.6), 0.75));
        g.addColorStop(1, css(lerp(glassGreen, BLACK, 0.4), 0.1));
        polygon(band.quad);
        ctx.fillStyle = g;
        ctx.fill();
      }

      // The streak of reflected light, crossing as the plate turns.
      const s = 0.5 + (yaw - pitch) * 1.25;
      const a = at(s - 0.16, 0.2);
      const b = at(s + 0.16, 0.8);
      const streak = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const power = 0.1 + 0.45 * facing + 0.4 * shine;
      streak.addColorStop(0, css(WHITE, 0));
      streak.addColorStop(0.42, css(WHITE, power * 0.4));
      streak.addColorStop(0.5, css(WHITE, power));
      streak.addColorStop(0.58, css(WHITE, power * 0.4));
      streak.addColorStop(1, css(WHITE, 0));
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = streak;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();

      // The ground edges catching light: bright toward the key, cool behind.
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        const n = turn(sides[i], yaw, pitch);
        const toKey = Math.max(0, dot(n, KEY));
        const away = Math.max(0, -n[0] * 0.8 - n[1] * 0.3);
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = css(WHITE, 0.12 + 0.6 * toKey);
        ctx.beginPath();
        ctx.moveTo(front[i].x, front[i].y);
        ctx.lineTo(front[j].x, front[j].y);
        ctx.stroke();
        if (away > 0.1) {
          ctx.strokeStyle = css(rim, 0.35 * away);
          ctx.beginPath();
          ctx.moveTo(rear[i].x, rear[i].y);
          ctx.lineTo(rear[j].x, rear[j].y);
          ctx.stroke();
        }
      }

      // The nine, lit from within as the light comes through the glass.
      const k = Math.floor(time / CYCLE);
      const t = time - k * CYCLE;
      const unit = plateW / 420;
      for (let i = 0; i < 9; i++) {
        const since = t - (FIRST_GLINT + i * GLINT_STEP);
        const timed =
          since < 0 ? 0 : Math.min(1, since / 0.08) * Math.exp(-since / 3.2) * (0.4 + 0.6 * facing);
        const held = steer * facing * 0.95;
        const b = Math.max(timed, held);
        if (b < 0.02) continue;
        const r = rowAt(i);
        const p = at(r.u, r.v);
        const size = (1.4 + b * 1.6) * unit;
        const reach = size * 5.5;
        const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, reach);
        halo.addColorStop(0, css(glowLight, 0.7 * b));
        halo.addColorStop(1, css(glowLight, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(p.x - reach, p.y - reach, reach * 2, reach * 2);
        const spike = size * (2.4 + 2 * b);
        ctx.strokeStyle = css(coreLight, 0.5 * b);
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(p.x - spike, p.y);
        ctx.lineTo(p.x + spike, p.y);
        ctx.moveTo(p.x, p.y - spike);
        ctx.lineTo(p.x, p.y + spike);
        ctx.stroke();
        ctx.fillStyle = css(coreLight, Math.min(1, b * 1.3));
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };

  return play(canvas, scene, options);
};
