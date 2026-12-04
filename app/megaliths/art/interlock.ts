import { approach, css, figureBox, mix, rgb, WHITE, type Box, type Rgb } from './paint';
import { mulberry, play, ramp, type HeroStart, type Scene } from './scene';

/**
 * Interlocking. A course of andesite blocks of the kind at Pumapunku, on the
 * high plain under the Andes, each joined to the next by a stepped, angled
 * profile cut through its whole depth. The last block stands off to the
 * right; the end of the course shows the tongue it must take. It slides in,
 * its notch closes round the tongue, and the shared profile lights green.
 * Then a metal cramp settles into the I-shaped slot cut across the joint's
 * top, half in each stone, and locks them.
 *
 * The pointer: across the figure, it slides the last block out and in.
 */

type Pt = [number, number];
/** A joint's profile: across (x, in block lengths) at each height (y, 0 top to 1 foot). */
type Profile = Pt[];

const PROFILES: Profile[] = [
  [
    [0, 0],
    [0, 0.3],
    [0.16, 0.3],
    [0.16, 0.68],
    [0, 0.68],
    [0, 1],
  ],
  [
    [0.12, 0],
    [0.12, 0.42],
    [0, 0.56],
    [0, 1],
  ],
  [
    [0, 0],
    [0, 0.24],
    [0.18, 0.24],
    [0.18, 0.5],
    [0.07, 0.62],
    [0.07, 1],
  ],
  [
    [0.1, 0],
    [0.1, 0.36],
    [0, 0.36],
    [0, 1],
  ],
];

/** One play on its own: out, in, home and cramped, cramp lifted, out. */
const LOOP = 11;

export const createHero: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);
  const stone = mix(mix(text, ground, 0.5), accent, 0.05);
  const metal = mix(mix(ink2, text, 0.25), WHITE, 0.08);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let time = 0;
  let box: Box = { x: 0, y: 0, w: 1, h: 1, phone: false };
  let backdrop: HTMLCanvasElement | null = null;
  /** How far the last block is out of its place, in pixels, and where the cramp is (1 home). */
  let slide = 0;
  let cramp = 0;
  let aim: number | null = null;
  let seated = 0;

  const geometry = () => {
    const bh = box.h * (box.phone ? 0.27 : 0.2);
    const bw = bh * 1.35;
    const dz: Pt = [bh * 0.5, -bh * 0.3];
    const y1 = box.y + box.h * (box.phone ? 0.86 : 0.74);
    const gap = box.x + box.w * (box.phone ? 0.26 : 0.3);
    return { bh, bw, dz, y0: y1 - bh, y1, gap, far: bw * 0.72 };
  };

  /** The joints along the course: where each starts at its foot, and its profile. */
  const joints = () => {
    const { bw, gap } = geometry();
    const list: { x: number; profile: Profile }[] = [];
    for (let i = 0; i < 6; i++)
      list.push({ x: gap - i * bw, profile: PROFILES[i % PROFILES.length] });
    list.reverse();
    return list;
  };

  /** A joint's profile as points down the block's front, from top to foot. */
  const edge = (x: number, profile: Profile, dx = 0): Pt[] => {
    const { bw, bh, y0 } = geometry();
    return profile.map(([u, v]) => [x + dx + u * bw, y0 + v * bh] as Pt);
  };

  const fillPath = (g: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };

  const outline = (g: CanvasRenderingContext2D, alpha = 0.5, w = 1.3) => {
    g.lineJoin = 'round';
    g.lineWidth = w;
    g.strokeStyle = css(text, alpha);
    g.stroke();
  };

  /**
   * A block between two profiles (`left` and `right`, top to foot): its
   * right end (the faces of the profile that look our way), its top and its
   * front.
   */
  const block = (
    g: CanvasRenderingContext2D,
    left: Pt[],
    right: Pt[],
    shade: Rgb,
    end: boolean
  ) => {
    const { dz, y0, y1 } = geometry();
    if (end) {
      for (let i = 0; i + 1 < right.length; i++) {
        const p = right[i];
        const q = right[i + 1];
        // The outward normal of the right end, going down: (dy, -dx).
        const n: Pt = [q[1] - p[1], -(q[0] - p[0])];
        if (n[0] * dz[0] + n[1] * dz[1] <= 0) continue;
        const up = Math.abs(q[1] - p[1]) < 0.5;
        fillPath(
          g,
          [p, q, [q[0] + dz[0], q[1] + dz[1]], [p[0] + dz[0], p[1] + dz[1]]],
          css(up ? mix(shade, WHITE, 0.22) : mix(shade, text, 0.26))
        );
        outline(g, 0.45, 1.1);
      }
    }
    const l0 = left[0];
    const r0 = right[0];
    fillPath(
      g,
      [l0, r0, [r0[0] + dz[0], r0[1] + dz[1]], [l0[0] + dz[0], l0[1] + dz[1]]],
      css(mix(shade, WHITE, 0.24))
    );
    outline(g);
    const front = g.createLinearGradient(l0[0], y0, r0[0], y1);
    front.addColorStop(0, css(mix(shade, WHITE, 0.12)));
    front.addColorStop(1, css(mix(shade, text, 0.06)));
    fillPath(g, [...left, ...right.slice().reverse()], front);
    outline(g);
  };

  /** The I-shaped slot across a joint's top: one half, the left (`s` -1) or right (1). */
  const slotHalf = (x: number, s: number, dx = 0): Pt[] => {
    const { bw, y0, dz } = geometry();
    const a = bw * 0.14;
    const tb = bw * 0.06;
    const half: [number, number][] = [
      [0, 0.42],
      [a, 0.42],
      [a, 0.28],
      [a + tb, 0.28],
      [a + tb, 0.72],
      [a, 0.72],
      [a, 0.58],
      [0, 0.58],
    ];
    return half.map(([u, v]) => [x + dx + s * u + v * dz[0], y0 + v * dz[1]] as Pt);
  };

  const paintBackdrop = () => {
    const c = backdrop ?? document.createElement('canvas');
    backdrop = c;
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = options.ground;
    g.fillRect(0, 0, width, height);
    const { y1, bh } = geometry();

    // The altiplano: a wide sky, the Andes far off, the plain.
    const horizon = y1 - bh * (box.phone ? 1.7 : 2.1);
    const sky = g.createLinearGradient(0, box.phone ? 0 : box.y - box.h * 0.1, 0, horizon);
    sky.addColorStop(0, css(ground));
    sky.addColorStop(1, css(mix(ground, WHITE, 0.42)));
    g.fillStyle = sky;
    g.fillRect(0, 0, width, horizon);
    const range = (base: number, amp: number, seed: number, fill: Rgb, snow: boolean) => {
      const random = mulberry(seed);
      const peaks = Array.from({ length: 9 }, () => random());
      const pts: Pt[] = [];
      const steps = 80;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const f = u * (peaks.length - 1);
        const i = Math.floor(f);
        const e = f - i;
        const a = peaks[i];
        const b = peaks[Math.min(peaks.length - 1, i + 1)];
        pts.push([box.x - box.w * 0.3 + u * box.w * 1.4, base - (a + (b - a) * e) * amp]);
      }
      g.beginPath();
      g.moveTo(pts[0][0], base + 1);
      pts.forEach((p) => g.lineTo(p[0], p[1]));
      g.lineTo(pts[pts.length - 1][0], base + 1);
      g.closePath();
      g.fillStyle = css(fill);
      g.fill();
      if (snow) {
        g.save();
        g.clip();
        g.fillStyle = css(mix(ground, WHITE, 0.6));
        g.fillRect(0, base - amp, width, amp * 0.42);
        g.restore();
      }
    };
    range(horizon, bh * 0.7, 6, mix(mix(ground, text, 0.08), accent, 0.04), true);
    range(horizon, bh * 0.32, 13, mix(mix(ground, text, 0.14), accent, 0.06), false);
    const plain = g.createLinearGradient(0, horizon, 0, box.y + box.h);
    plain.addColorStop(0, css(mix(mix(ground, ink2, 0.2), WHITE, 0.2)));
    plain.addColorStop(0.6, css(mix(ground, ink2, 0.24)));
    plain.addColorStop(1, css(ground));
    g.fillStyle = plain;
    g.fillRect(0, horizon, width, box.y + box.h - horizon);
    g.fillStyle = css(ground);
    g.fillRect(0, box.y + box.h, width, height);

    // The course as laid, up to the last joint.
    const list = joints();
    const random = mulberry(9);
    for (let i = 0; i + 1 < list.length; i++) {
      const shade = mix(stone, random() > 0.5 ? WHITE : text, random() * 0.08);
      block(
        g,
        edge(list[i].x, list[i].profile),
        edge(list[i + 1].x, list[i + 1].profile),
        shade,
        i + 2 === list.length
      );
    }
    // The near half of the cramp's slot on the last laid block.
    const last = list[list.length - 1];
    const top = edge(last.x, last.profile)[0];
    fillPath(g, slotHalf(top[0], -1), css(mix(stone, text, 0.55)));

    // From tablet up, the course's near end fades into the page under the text.
    if (!box.phone) {
      const from = box.x - box.w * 0.3;
      const to = box.x + box.w * 0.04;
      const fade = g.createLinearGradient(from, 0, to, 0);
      fade.addColorStop(0, 'rgb(0 0 0 / 1)');
      fade.addColorStop(1, 'rgb(0 0 0 / 0)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = fade;
      g.fillRect(0, 0, to, height);
      g.globalCompositeOperation = 'source-over';
    }
  };

  /** Where the block is, on its own. */
  const autoAt = (s: number) => {
    const { far } = geometry();
    const u = s % LOOP;
    return far * (1 - ramp(u, 1.6, 4.6) + ramp(u, 9, 11));
  };

  const scene: Scene = {
    stillAt: 3.7,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      dpr = ratio;
      screen = visible;
      box = figureBox(width, height, screen);
      slide = aim ?? autoAt(time);
      paintBackdrop();
      options.onLabels?.([]);
    },
    step(dt) {
      time += dt;
      const { far, bw } = geometry();
      const u = time % LOOP;
      // The cramp goes in once the block has sat a moment, and comes out
      // before the block may leave.
      const wantOut = aim != null ? aim > bw * 0.06 : u > 8.4 || u < 1.6;
      const target = aim ?? autoAt(time);
      cramp = approach(cramp, !wantOut && seated > 0.5 ? 1 : 0, wantOut ? 4 : 2, dt);
      const free = cramp < 0.04;
      slide = approach(
        slide,
        free ? Math.min(far, Math.max(0, target)) : 0,
        aim != null ? 3 : 1.6,
        dt
      );
      seated = slide < bw * 0.01 ? seated + dt : 0;
    },
    pointer(x, y) {
      const within = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
      canvas.style.cursor = within ? 'ew-resize' : '';
      if (!within) {
        aim = null;
        return;
      }
      const { gap, bw } = geometry();
      aim = x - (gap + bw * 0.5);
    },
    pointerOut() {
      aim = null;
      canvas.style.cursor = '';
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { gap, bw, far, y1, dz } = geometry();
      const list = joints();
      const last = list[list.length - 1];
      const next = PROFILES[list.length % PROFILES.length];
      const near = 1 - Math.min(1, slide / far);

      // The tongue it must take, green, while the block is away.
      if (seated === 0) {
        ctx.beginPath();
        edge(last.x, last.profile).forEach((p, i) =>
          i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
        );
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = css(accent, 0.35 + 0.6 * near);
        ctx.stroke();
      }

      // The block's shadow on the plain, and the block.
      ctx.fillStyle = css(text, 0.12);
      ctx.beginPath();
      ctx.ellipse(gap + slide + bw * 0.62, y1 + 2, bw * 0.75, bw * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      const left = edge(last.x, last.profile, slide);
      const right = edge(gap + bw, next, slide);
      block(ctx, left, right, mix(stone, WHITE, 0.04), true);
      // Its notch, green on its own face, as the two profiles near.
      ctx.beginPath();
      left.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = css(
        accent,
        seated > 0 ? 0.9 - 0.35 * ramp(seated, 1.2, 2.6) : 0.3 + 0.6 * near
      );
      ctx.stroke();
      // Its half of the slot.
      fillPath(ctx, slotHalf(left[0][0] - slide, 1, slide), css(mix(stone, text, 0.55)));

      // The cramp, settling into the slot across the joint.
      if (cramp > 0.01) {
        const x = left[0][0];
        const lift = (1 - cramp) * bw * 0.5;
        const shape = [...slotHalf(x, -1), ...slotHalf(x, 1).reverse()].map(
          ([px, py]) => [px, py - lift] as Pt
        );
        ctx.globalAlpha = Math.min(1, cramp * 2);
        const sheen = ctx.createLinearGradient(x - bw * 0.2, 0, x + bw * 0.2 + dz[0], 0);
        sheen.addColorStop(0, css(mix(metal, WHITE, 0.3)));
        sheen.addColorStop(1, css(mix(metal, text, 0.1)));
        fillPath(ctx, shape, sheen);
        outline(ctx, 0.6, 1.1);
        ctx.globalAlpha = 1;
      }
    },
  };

  return play(canvas, scene, options);
};
