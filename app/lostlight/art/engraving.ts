import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option L, "Engraving": an observatory and its sky cut as a fine line
 * engraving, like a plate in an old atlas, printed in pale ink on dark paper
 * inside a ruled border. Everything is made of lines: the sky of fine level
 * strokes that thicken toward the horizon and along the Milky Way, broken
 * where a star sits; the dome of meridians, cross-hatched where the light
 * falls; the drum of upright hatching; the stone hut of courses and joints;
 * the hill of contour lines. The telescope shows in the dome's open slit.
 *
 * The verb is "look closer". A row of nine small engraved stars is picked
 * out in amber; every nine seconds they brighten one after another and fade
 * back to marks. A reading glass rests over them, magnifying the plate so
 * its lines show; the pointer moves the glass, and the nine glow brighter
 * under it.
 */

const CYCLE = 9;
/** How much the reading glass magnifies. */
const ZOOM = 1.8;
/** Stroke weights a tone is rounded to: each is one path, stroked once. */
const LEVELS = 9;

type RGB = [number, number, number];
type Point = [number, number];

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

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One cut of the plate: a path stroked or filled, inside its clips. */
interface Op {
  path: Path2D;
  stroke?: string;
  fill?: string;
  width?: number;
  clip?: Path2D[];
}

interface Gap {
  x: number;
  y: number;
  r: number;
}

export const createEngraving: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const ground = rgb(options.ground);
  const text = rgb(options.text);
  const accent = rgb(options.accent);
  const ink2 = rgb(options.ink2);

  const paper = lerp(ground, BLACK, 0.3);
  const ink = lerp(text, accent, 0.12);
  const hollow = lerp(ground, BLACK, 0.72);
  const brassLit = lerp(accent, text, 0.5);
  const brass = lerp(accent, ink2, 0.22);
  const brassDark = lerp(accent, BLACK, 0.6);
  const wood = lerp(accent, BLACK, 0.74);
  const woodLit = lerp(accent, BLACK, 0.5);
  const flashCore = lerp(WHITE, accent, 0.12);
  const flashHalo = lerp(accent, WHITE, 0.15);

  let width = 1;
  let height = 1;
  let screen = 1;
  let dpr = 1;
  let phone = false;
  let time = 0;
  let pointer: { x: number; y: number } | null = null;

  /** The plate, inside its border, and the engraved field inside the rules. */
  let plate: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let field: Rect = { x: 0, y: 0, w: 1, h: 1 };
  /** The observatory: its middle, the dome's radius, the drum's width and height. */
  let obs = { x: 0, base: 0, r: 0, dw: 0, dh: 0, angle: 0 };
  /** The nine, and the glass. */
  let nine: Point[] = [];
  let lens = { x: 0, y: 0, r: 1 };
  let rest = { x: 0, y: 0 };

  let art: Op[] = [];
  let frameOps: Op[] = [];

  // The plate at the screen's pixels, and again magnified for the glass.
  const flat = document.createElement('canvas');
  const zoom = document.createElement('canvas');
  let zoomMargin = 0;

  const ridgeAt = (x: number) =>
    field.y +
    field.h * 0.85 -
    field.h * 0.11 * Math.exp(-Math.pow((x - obs.x) / (field.w * 0.34), 2)) +
    field.h * 0.008 * Math.sin(x * 0.031 + 1.2);

  const level = (b: number) => Math.round(clamp01(b) * (LEVELS - 1));
  const buckets = () => Array.from({ length: LEVELS }, () => new Path2D());

  /**
   * One engraved line, cut along `at(s)` for s from 0 to 1 in `n` steps, its
   * weight following `tone(s)`; where the tone is null the burin lifts.
   */
  const cut = (
    paths: Path2D[],
    n: number,
    at: (s: number) => Point,
    tone: (s: number) => number | null
  ) => {
    let current = -1;
    let [px, py] = at(0);
    for (let k = 1; k <= n; k++) {
      const [x, y] = at(k / n);
      const b = tone((k - 0.5) / n);
      if (b == null || b <= 0.03) {
        current = -1;
      } else {
        const l = level(b);
        if (l !== current) {
          paths[l].moveTo(px, py);
          current = l;
        }
        paths[l].lineTo(x, y);
      }
      px = x;
      py = y;
    }
  };

  /** Paths of one family of lines, from hairline to full weight. */
  const flush = (
    paths: Path2D[],
    weight: [number, number],
    alpha: [number, number],
    clip?: Path2D[]
  ) => {
    paths.forEach((path, i) => {
      const t = i / (LEVELS - 1);
      art.push({
        path,
        stroke: css(ink, alpha[0] + (alpha[1] - alpha[0]) * t),
        width: weight[0] + (weight[1] - weight[0]) * t,
        clip,
      });
    });
  };

  const line = (pts: Point[], width: number, alpha: number, clip?: Path2D[], into = art) => {
    const path = new Path2D();
    path.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) path.lineTo(x, y);
    into.push({ path, stroke: css(ink, alpha), width, clip });
  };

  const engraveSky = (gaps: Gap[]) => {
    const cell = 24;
    const grid = new Map<string, Gap[]>();
    for (const g of gaps) {
      const key = `${Math.floor(g.x / cell)},${Math.floor(g.y / cell)}`;
      const list = grid.get(key) ?? [];
      list.push(g);
      grid.set(key, list);
    }
    const inGap = (x: number, y: number) => {
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          for (const g of grid.get(`${cx + i},${cy + j}`) ?? []) {
            if ((x - g.x) ** 2 + (y - g.y) ** 2 < g.r * g.r) return true;
          }
        }
      }
      return false;
    };

    // The Milky Way runs corner to corner; a lane of dust down its side.
    const ax = field.x - field.w * 0.05;
    const ay = field.y + field.h * 0.92;
    const bx = field.x + field.w * 1.05;
    const by = field.y + field.h * 0.02;
    const len = Math.hypot(bx - ax, by - ay);
    const bw = field.w * 0.14;
    const tone = (x: number, y: number) => {
      const t = clamp01((y - field.y) / (field.h * 0.85));
      const base = 0.14 + 0.44 * Math.pow(t, 1.7);
      const d = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / len;
      const band =
        0.46 * Math.exp(-((d / bw) ** 2)) * (0.82 + 0.18 * Math.sin(x * 0.07 + y * 0.045));
      const dust = 0.26 * Math.exp(-(((d - bw * 0.28) / (bw * 0.2)) ** 2));
      return base + band - dust;
    };

    const spacing = phone ? 2.4 : 3;
    const paths = buckets();
    const bottom = field.y + field.h * 0.86;
    for (let y = field.y + spacing * 0.5; y < bottom; y += spacing) {
      cut(
        paths,
        Math.ceil(field.w / 2.5),
        (s) => [field.x + s * field.w, y],
        (s) => {
          const x = field.x + s * field.w;
          if (y > ridgeAt(x) - 0.8 || inGap(x, y)) return null;
          return tone(x, y);
        }
      );
    }
    flush(paths, [0.18, 1.05], [0.5, 0.95]);

    // Stipple in the Milky Way's heart, as engravers lay it.
    const random = mulberry(73);
    const stipple = new Path2D();
    for (let i = 0; i < (phone ? 140 : 320); i++) {
      const u = random();
      const off = (random() + random() + random() - 1.5) * bw * 0.9;
      const x = ax + (bx - ax) * u + ((by - ay) / len) * off;
      const y = ay + (by - ay) * u - ((bx - ax) / len) * off;
      if (y > ridgeAt(x) - 4 || inGap(x, y)) continue;
      stipple.moveTo(x + 0.45, y);
      stipple.arc(x, y, 0.45, 0, Math.PI * 2);
    }
    art.push({ path: stipple, fill: css(ink, 0.7) });
  };

  /** Stars: dots, the bright ones cut as small starbursts, each in a clear ring. */
  const engraveStars = (): Gap[] => {
    const random = mulberry(1950);
    const gaps: Gap[] = [];
    const dots = new Path2D();
    const faint = new Path2D();
    const rays = new Path2D();
    const count = Math.round((field.w * field.h) / (phone ? 1500 : 1900));
    const keepOut = nine.length ? lens.r * 0.62 : 0;
    const [mx, my] = nine.length ? nine[4] : [0, 0];
    for (let i = 0; i < count; i++) {
      const x = field.x + 6 + random() * (field.w - 12);
      const y = field.y + 6 + random() * (field.h * 0.84);
      const m = Math.pow(random(), 2.6);
      if (y > ridgeAt(x) - 10) continue;
      if (Math.hypot(x - mx, y - my) < keepOut) continue;
      const r = 0.55 + 1.5 * m;
      gaps.push({ x, y, r: r + 1.6 + 2.2 * m });
      const into = m > 0.12 ? dots : faint;
      into.moveTo(x + r, y);
      into.arc(x, y, r, 0, Math.PI * 2);
      if (m > 0.38) {
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const reach = r + (k % 2 === 0 ? 2.6 + 6 * m : 1.5 + 3 * m);
          rays.moveTo(x + Math.cos(a) * (r + 0.9), y + Math.sin(a) * (r + 0.9));
          rays.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
        }
      }
    }
    // The nine leave clear rings in the sky too; their marks are drawn live.
    for (const [x, y] of nine) gaps.push({ x, y, r: 5.5 });
    art.push({ path: faint, fill: css(ink, 0.7) });
    art.push({ path: dots, fill: css(ink, 0.97) });
    art.push({ path: rays, stroke: css(ink, 0.9), width: 0.5 });
    return gaps;
  };

  /** The stone hut, the drum and its door, the dome, the slit and the telescope. */
  const engraveObservatory = () => {
    const { x: ox, base, r, dw, dh, angle } = obs;
    if (r < 2) return;
    const foot = (x: number) => ridgeAt(x) + 5;
    const drumTop = base - dh;

    // The hut, of dressed stone, with two arched windows.
    const hx0 = ox - dw / 2 - r * 1.35;
    const hx1 = ox - dw / 2 + 1;
    const hTop = base - dh * 0.8;
    const hut = new Path2D();
    hut.moveTo(hx0, hTop);
    hut.lineTo(hx1, hTop);
    for (let x = hx1; x >= hx0; x -= 3) hut.lineTo(x, foot(x));
    hut.lineTo(hx0, foot(hx0));
    hut.closePath();
    art.push({ path: hut, fill: css(paper) });
    const windows: Rect[] = [0.27, 0.64].map((u) => ({
      x: hx0 + (hx1 - hx0) * u - r * 0.1,
      y: hTop + dh * 0.22,
      w: r * 0.2,
      h: dh * 0.36,
    }));
    const inWindow = (x: number, y: number) =>
      windows.some(
        (w) =>
          x > w.x - 1.2 && x < w.x + w.w + 1.2 && y > w.y - w.w * 0.5 - 1.2 && y < w.y + w.h + 1.2
      );
    const courses = buckets();
    const joints = new Path2D();
    const course = 4.2;
    let row = 0;
    for (let y = hTop + r * 0.12; y < base + r * 0.2; y += course, row++) {
      cut(
        courses,
        Math.ceil((hx1 - hx0) / 2.5),
        (s) => [hx0 + 0.6 + s * (hx1 - hx0 - 1.2), y],
        (s) => {
          const x = hx0 + s * (hx1 - hx0);
          if (y > foot(x) || inWindow(x, y)) return null;
          return 0.32 + 0.22 * (1 - s);
        }
      );
      for (let x = hx0 + (row % 2 ? 5.5 : 0) + 3; x < hx1 - 2; x += 11) {
        if (y + course > foot(x) || inWindow(x, y) || inWindow(x, y + course)) continue;
        joints.moveTo(x, y);
        joints.lineTo(x, y + course);
      }
    }
    flush(courses, [0.25, 0.75], [0.55, 0.85]);
    art.push({ path: joints, stroke: css(ink, 0.5), width: 0.4 });
    for (const w of windows) {
      const pane = new Path2D();
      pane.moveTo(w.x, w.y + w.h);
      pane.lineTo(w.x, w.y);
      pane.arc(w.x + w.w / 2, w.y, w.w / 2, Math.PI, 0);
      pane.lineTo(w.x + w.w, w.y + w.h);
      pane.closePath();
      art.push({ path: pane, fill: css(hollow), stroke: css(ink, 0.9), width: 0.8 });
      line(
        [
          [w.x + w.w / 2, w.y - w.w / 2],
          [w.x + w.w / 2, w.y + w.h],
        ],
        0.5,
        0.6
      );
      line(
        [
          [w.x - 1.5, w.y + w.h + 1],
          [w.x + w.w + 1.5, w.y + w.h + 1],
        ],
        0.9,
        0.85
      );
    }
    // Its parapet, and its two sides.
    line(
      [
        [hx0 - 1.5, hTop],
        [hx1, hTop],
      ],
      1.1,
      0.95
    );
    line(
      [
        [hx0 - 1.5, hTop + r * 0.07],
        [hx1, hTop + r * 0.07],
      ],
      0.6,
      0.8
    );
    line(
      [
        [hx0, hTop],
        [hx0, foot(hx0)],
      ],
      0.9,
      0.9
    );

    // The drum: upright hatching, full where the light falls, thinning round.
    const dx0 = ox - dw / 2;
    const dx1 = ox + dw / 2;
    const drum = new Path2D();
    drum.moveTo(dx0, drumTop);
    drum.lineTo(dx1, drumTop);
    for (let x = dx1; x >= dx0; x -= 3) drum.lineTo(x, foot(x));
    drum.lineTo(dx0, foot(dx0));
    drum.closePath();
    art.push({ path: drum, fill: css(paper) });
    const door = { x: ox + dw * 0.1, y: base - dh * 0.6, w: r * 0.3, h: dh * 0.6 + 4 };
    const hatch = buckets();
    for (let x = dx0 + 1.2; x < dx1 - 0.5; x += 2.3) {
      const u = (x - dx0) / dw;
      const b = 0.08 + 0.86 * Math.max(0, Math.cos((u - 0.3) * Math.PI * 0.92));
      const y0 = drumTop + r * 0.1;
      const y1 = foot(x);
      cut(
        hatch,
        Math.ceil((y1 - y0) / 3),
        (s) => [x, y0 + s * (y1 - y0)],
        (s) => {
          const y = y0 + s * (y1 - y0);
          if (x > door.x - 1.5 && x < door.x + door.w + 1.5 && y > door.y - 1.5) return null;
          return b;
        }
      );
    }
    flush(hatch, [0.2, 0.95], [0.5, 0.95]);
    const doorPath = new Path2D();
    doorPath.rect(door.x, door.y, door.w, door.h);
    art.push({ path: doorPath, fill: css(hollow), stroke: css(ink, 0.9), width: 0.8 });
    for (const y of [drumTop, drumTop + r * 0.085]) {
      line(
        [
          [dx0 - 1.5, y],
          [dx1 + 1.5, y],
        ],
        y === drumTop ? 1.1 : 0.7,
        0.95
      );
    }
    const dentils = new Path2D();
    for (let x = dx0 + 2; x < dx1 - 1; x += 3.6) {
      dentils.moveTo(x, drumTop + r * 0.02);
      dentils.lineTo(x, drumTop + r * 0.065);
    }
    art.push({ path: dentils, stroke: css(ink, 0.7), width: 0.45 });
    for (const x of [dx0, dx1]) {
      line(
        [
          [x, drumTop],
          [x, foot(x)],
        ],
        0.9,
        0.9
      );
    }

    // The dome: meridians shaded by the light, cross-hatched where it is full.
    const cy = drumTop;
    const dome = new Path2D();
    dome.arc(ox, cy, r, Math.PI, 0);
    dome.closePath();
    art.push({ path: dome, fill: css(paper) });
    const light = (() => {
      const v = [-0.62, 0.52, 0.6];
      const l = Math.hypot(v[0], v[1], v[2]);
      return v.map((c) => c / l);
    })();
    const lit = (nx: number, ny: number, nz: number) =>
      Math.max(0, nx * light[0] + ny * light[1] + nz * light[2]);
    const meridians = buckets();
    for (let deg = -84; deg <= 84; deg += 6) {
      const phi = (deg * Math.PI) / 180;
      cut(
        meridians,
        26,
        (s) => {
          const th = (s * Math.PI) / 2;
          return [ox + r * Math.sin(phi) * Math.cos(th), cy - r * Math.sin(th)];
        },
        (s) => {
          const th = (s * Math.PI) / 2;
          return (
            0.08 +
            0.88 * lit(Math.sin(phi) * Math.cos(th), Math.sin(th), Math.cos(phi) * Math.cos(th))
          );
        }
      );
    }
    flush(meridians, [0.22, 1], [0.5, 0.95], [dome]);
    const parallels = buckets();
    for (let deg = 9; deg <= 81; deg += 6) {
      const th = (deg * Math.PI) / 180;
      const half = r * Math.cos(th);
      cut(
        parallels,
        30,
        (s) => [ox - half + 2 * half * s, cy - r * Math.sin(th)],
        (s) => {
          const nx = (-half + 2 * half * s) / r;
          const ny = Math.sin(th);
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const b = (lit(nx, ny, nz) - 0.45) * 1.7;
          return b > 0 ? b : null;
        }
      );
    }
    flush(parallels, [0.2, 0.7], [0.45, 0.85], [dome]);

    // The slit, turned toward the nine, and the telescope in it.
    const dir: Point = [Math.sin(angle), -Math.cos(angle)];
    const perp: Point = [Math.cos(angle), Math.sin(angle)];
    const sw = r * 0.32;
    const slit = new Path2D();
    const corner = (along: number, side: number): Point => [
      ox + dir[0] * along + perp[0] * side,
      cy + dir[1] * along + perp[1] * side,
    ];
    for (const [i, p] of [
      corner(-r * 0.2, -sw / 2),
      corner(r * 2, -sw / 2),
      corner(r * 2, sw / 2),
      corner(-r * 0.2, sw / 2),
    ].entries()) {
      if (i === 0) slit.moveTo(p[0], p[1]);
      else slit.lineTo(p[0], p[1]);
    }
    slit.closePath();
    art.push({ path: slit, fill: css(hollow), clip: [dome] });
    // The telescope: a tube along the slit, hatched along its length.
    const inside = [dome, slit];
    const tw = r * 0.1;
    const t0 = -r * 0.2;
    const t1 = r * 0.92;
    const at = (along: number, side: number): Point => [
      ox + dir[0] * along + perp[0] * side,
      cy - r * 0.04 + dir[1] * along + perp[1] * side,
    ];
    const tube = new Path2D();
    for (const [i, p] of [at(t0, -tw), at(t1, -tw), at(t1, tw), at(t0, tw)].entries()) {
      if (i === 0) tube.moveTo(p[0], p[1]);
      else tube.lineTo(p[0], p[1]);
    }
    tube.closePath();
    art.push({ path: tube, fill: css(paper), clip: inside });
    const tubeLines = buckets();
    for (let o = -tw + 0.9; o < tw - 0.4; o += 1.5) {
      const b = 0.15 + 0.8 * Math.pow(1 - (o + tw) / (2 * tw), 0.9);
      cut(
        tubeLines,
        12,
        (s) => at(t0 + s * (t1 - t0), o),
        () => b
      );
    }
    flush(tubeLines, [0.25, 0.85], [0.55, 0.95], inside);
    // Its dew cap, a little wider, and the bands round the tube.
    const capFrom = t1 - r * 0.2;
    const cap = new Path2D();
    for (const [i, p] of [
      at(capFrom, -tw * 1.25),
      at(t1 + r * 0.04, -tw * 1.25),
      at(t1 + r * 0.04, tw * 1.25),
      at(capFrom, tw * 1.25),
    ].entries()) {
      if (i === 0) cap.moveTo(p[0], p[1]);
      else cap.lineTo(p[0], p[1]);
    }
    cap.closePath();
    art.push({ path: cap, fill: css(paper), stroke: css(ink, 0.95), width: 0.8, clip: inside });
    for (let o = -tw * 1.25 + 1; o < tw * 1.25; o += 1.6) {
      line([at(capFrom + 1, o), at(t1 + r * 0.03, o)], 0.35, 0.3 + 0.5 * (o < 0 ? 1 : 0.4), inside);
    }
    for (const along of [r * 0.18, r * 0.45]) {
      line([at(along, -tw), at(along, tw)], 0.8, 0.95, inside);
    }
    line([at(t0, -tw), at(capFrom, -tw)], 0.8, 0.95, inside);
    line([at(t0, tw), at(capFrom, tw)], 0.8, 0.95, inside);
    // The slit's edges.
    line([corner(-r * 0.2, -sw / 2), corner(r * 2, -sw / 2)], 0.8, 0.9, [dome]);
    line([corner(-r * 0.2, sw / 2), corner(r * 2, sw / 2)], 0.8, 0.9, [dome]);
    // The dome's rim, and its seat on the drum.
    const rim = new Path2D();
    rim.arc(ox, cy, r, Math.PI, 0);
    art.push({ path: rim, stroke: css(ink, 0.97), width: 1.15 });
  };

  /** The hill: contour lines following the ridge, thinning as the ground falls dark. */
  const engraveHill = () => {
    const spacing = phone ? 2.7 : 3.4;
    const paths = buckets();
    const lowest = field.y + field.h + 2;
    for (let k = 0; k < 80; k++) {
      const off = 2.4 + k * spacing;
      if (field.y + field.h * 0.73 + off > lowest) break;
      cut(
        paths,
        Math.ceil(field.w / 3),
        (s) => {
          const x = field.x + s * field.w;
          return [x, ridgeAt(x) + off];
        },
        (s) => {
          const x = field.x + s * field.w;
          return 0.07 + 0.6 * Math.exp(-k / 6) + 0.05 * Math.sin(x * 0.05 + k * 1.7);
        }
      );
    }
    flush(paths, [0.18, 0.95], [0.45, 0.9]);

    const ridge = new Path2D();
    for (let x = field.x; x <= field.x + field.w; x += 2) {
      if (x === field.x) ridge.moveTo(x, ridgeAt(x));
      else ridge.lineTo(x, ridgeAt(x));
    }
    art.push({ path: ridge, stroke: css(ink, 0.92), width: 1.05 });

    // Grass along the crest, kept clear of the buildings.
    const random = mulberry(5);
    const grass = new Path2D();
    const from = obs.x - obs.dw / 2 - obs.r * 1.35 - 3;
    const to = obs.x + obs.dw / 2 + 3;
    for (let x = field.x + 2; x < field.x + field.w - 2; x += 3 + random() * 4) {
      if (x > from && x < to) continue;
      const y = ridgeAt(x);
      const h = 1.5 + random() * 3.2;
      const lean = (random() - 0.5) * 1.8;
      grass.moveTo(x, y + 0.5);
      grass.lineTo(x + lean, y - h);
    }
    art.push({ path: grass, stroke: css(ink, 0.6), width: 0.5 });
  };

  /** The plate's border: two rules, degree ticks between them, and corner squares. */
  const engraveFrame = () => {
    frameOps = [];
    const rect = (r: Rect, inset: number) => {
      const p = new Path2D();
      p.rect(r.x + inset, r.y + inset, r.w - inset * 2, r.h - inset * 2);
      return p;
    };
    frameOps.push({ path: rect(plate, 0), stroke: css(ink, 0.88), width: 1.2 });
    frameOps.push({ path: rect(plate, 4), stroke: css(ink, 0.65), width: 0.5 });
    frameOps.push({ path: rect(field, 0), stroke: css(ink, 0.92), width: 0.75 });
    const ticks = new Path2D();
    const inner = 4;
    const strip = field.x - plate.x - inner;
    for (let x = field.x + 8, k = 1; x < field.x + field.w - 2; x += 8, k++) {
      const long = k % 5 === 0;
      const h = long ? strip : strip * 0.45;
      ticks.moveTo(x, field.y);
      ticks.lineTo(x, field.y - h);
      ticks.moveTo(x, field.y + field.h);
      ticks.lineTo(x, field.y + field.h + h);
    }
    for (let y = field.y + 8, k = 1; y < field.y + field.h - 2; y += 8, k++) {
      const long = k % 5 === 0;
      const h = long ? strip : strip * 0.45;
      ticks.moveTo(field.x, y);
      ticks.lineTo(field.x - h, y);
      ticks.moveTo(field.x + field.w, y);
      ticks.lineTo(field.x + field.w + h, y);
    }
    frameOps.push({ path: ticks, stroke: css(ink, 0.6), width: 0.45 });
    const corners = new Path2D();
    for (const [cx, cy] of [
      [plate.x + inner, plate.y + inner],
      [field.x + field.w, plate.y + inner],
      [plate.x + inner, field.y + field.h],
      [field.x + field.w, field.y + field.h],
    ]) {
      corners.rect(cx, cy, strip, strip);
      corners.moveTo(cx, cy);
      corners.lineTo(cx + strip, cy + strip);
      corners.moveTo(cx + strip, cy);
      corners.lineTo(cx, cy + strip);
    }
    frameOps.push({ path: corners, stroke: css(ink, 0.75), width: 0.5 });
  };

  /** Prints the plate onto `c`, under whatever transform it has. */
  const print = (c: CanvasRenderingContext2D) => {
    c.fillStyle = css(paper);
    c.fillRect(plate.x, plate.y, plate.w, plate.h);
    c.save();
    c.beginPath();
    c.rect(field.x, field.y, field.w, field.h);
    c.clip();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const op of art) {
      if (op.clip) {
        c.save();
        for (const p of op.clip) c.clip(p);
      }
      if (op.fill) {
        c.fillStyle = op.fill;
        c.fill(op.path);
      }
      if (op.stroke) {
        c.strokeStyle = op.stroke;
        c.lineWidth = op.width ?? 1;
        c.stroke(op.path);
      }
      if (op.clip) c.restore();
    }
    c.restore();
    for (const op of frameOps) {
      c.strokeStyle = op.stroke ?? css(ink);
      c.lineWidth = op.width ?? 1;
      c.stroke(op.path);
    }
  };

  const layout = () => {
    phone = width < 768;
    if (phone) {
      const top = 70;
      plate = { x: 16, y: top, w: width - 32, h: Math.max(60, screen * 0.355 - top) };
    } else {
      plate = { x: width * 0.6, y: height * 0.12, w: width * 0.36, h: height * 0.76 };
    }
    const border = 10;
    field = {
      x: plate.x + border,
      y: plate.y + border,
      w: plate.w - border * 2,
      h: plate.h - border * 2,
    };
    art = [];
    frameOps = [];
    if (field.w < 40 || field.h < 40) return;

    const dw = field.w * (phone ? 0.3 : 0.27);
    const r = dw * 0.52;
    const ox = field.x + field.w * (phone ? 0.7 : 0.64);
    obs = { x: ox, base: 0, r, dw, dh: r * 0.78, angle: 0 };
    obs.base = ridgeAt(ox) + r * 0.06;
    lens.r = phone
      ? Math.max(30, Math.min(field.h * 0.34, field.w * 0.2, 62))
      : Math.max(56, Math.min(field.w * 0.19, 112));
    const spacing = lens.r * 0.105;
    const centre: Point = phone
      ? [field.x + field.w * 0.3, field.y + field.h * 0.4]
      : [field.x + field.w * 0.33, field.y + field.h * 0.3];
    const heading = -0.3;
    nine = Array.from({ length: 9 }, (_, i) => [
      centre[0] + Math.cos(heading) * (i - 4) * spacing,
      centre[1] + Math.sin(heading) * (i - 4) * spacing,
    ]);
    rest = { x: centre[0], y: centre[1] };
    lens.x = rest.x;
    lens.y = rest.y;
    const cy = obs.base - obs.dh;
    obs.angle = Math.max(-0.62, Math.min(0.62, Math.atan2(centre[0] - ox, cy - centre[1])));

    const gaps = engraveStars();
    // The sky first, then everything that stands in front of it.
    const starOps = art;
    art = [];
    engraveSky(gaps);
    art.push(...starOps);
    engraveObservatory();
    engraveHill();
    engraveFrame();

    // The plate at the screen's pixels, lying on the ground with a shadow.
    flat.width = Math.max(1, Math.round(width * dpr));
    flat.height = Math.max(1, Math.round(height * dpr));
    const f = flat.getContext('2d');
    if (f) {
      f.setTransform(dpr, 0, 0, dpr, 0, 0);
      f.fillStyle = css(ground);
      f.fillRect(0, 0, width, height);
      f.save();
      f.shadowColor = css(BLACK, 0.55);
      f.shadowBlur = 40 * dpr;
      f.shadowOffsetY = 14 * dpr;
      f.fillStyle = css(paper);
      f.fillRect(plate.x, plate.y, plate.w, plate.h);
      f.restore();
      print(f);
    }

    // And magnified, with room round it for the glass to reach the edge.
    zoomMargin = lens.r / ZOOM + 4;
    const scale = dpr * ZOOM;
    zoom.width = Math.max(1, Math.round((plate.w + zoomMargin * 2) * scale));
    zoom.height = Math.max(1, Math.round((plate.h + zoomMargin * 2) * scale));
    const z = zoom.getContext('2d');
    if (z) {
      z.setTransform(
        scale,
        0,
        0,
        scale,
        -(plate.x - zoomMargin) * scale,
        -(plate.y - zoomMargin) * scale
      );
      z.fillStyle = css(ground);
      z.fillRect(
        plate.x - zoomMargin,
        plate.y - zoomMargin,
        plate.w + zoomMargin * 2,
        plate.h + zoomMargin * 2
      );
      print(z);
    }
  };

  /** How bright each of the nine is now, 0 to 1. */
  const brightness = (boost: number): number[] => {
    const t = time % CYCLE;
    return nine.map(([x, y], i) => {
      const since = t - (0.5 + i * 0.2);
      const flash = since >= 0 ? Math.min(1, since / 0.06) * Math.exp(-since / 1.7) : 0;
      const near = clamp01(1.25 - Math.hypot(x - lens.x, y - lens.y) / (lens.r / ZOOM));
      return Math.min(1, Math.max(flash, near * boost));
    });
  };

  /** The nine: amber engraved starbursts, and the light they give when lit. */
  const drawNine = (c: CanvasRenderingContext2D, glow: number[]) => {
    c.lineCap = 'round';
    nine.forEach(([x, y], i) => {
      const b = glow[i];
      if (b > 0.02) {
        const reach = 4 + 7 * b;
        const halo = c.createRadialGradient(x, y, 0, x, y, reach);
        halo.addColorStop(0, css(flashHalo, 0.45 * b));
        halo.addColorStop(1, css(flashHalo, 0));
        c.fillStyle = halo;
        c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      }
      c.strokeStyle = css(accent, 0.6 + 0.4 * b);
      c.lineWidth = 0.5;
      c.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const reach = (k % 2 === 0 ? 3.2 : 2) + (k % 2 === 0 ? 3.5 : 1.2) * b;
        c.moveTo(x + Math.cos(a) * 1.6, y + Math.sin(a) * 1.6);
        c.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
      }
      c.stroke();
      c.fillStyle = css(lerp(accent, flashCore, b), 0.9 + 0.1 * b);
      c.beginPath();
      c.arc(x, y, 1.05 + 0.5 * b, 0, Math.PI * 2);
      c.fill();
    });
  };

  /** The reading glass: its shadow, the magnified plate, the glass, the brass and the handle. */
  const drawLens = () => {
    const { x, y, r } = lens;
    // Its shadow on the plate.
    const shadow = ctx.createRadialGradient(
      x + r * 0.14,
      y + r * 0.2,
      r * 0.6,
      x + r * 0.14,
      y + r * 0.2,
      r * 1.25
    );
    shadow.addColorStop(0, css(BLACK, 0.45));
    shadow.addColorStop(1, css(BLACK, 0));
    ctx.fillStyle = shadow;
    ctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.8, r * 2.8);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    // The plate under it, magnified: copied pixel for pixel from the zoomed print.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = dpr * ZOOM;
    const size = 2 * r * dpr;
    ctx.drawImage(
      zoom,
      (x - r / ZOOM - (plate.x - zoomMargin)) * scale,
      (y - r / ZOOM - (plate.y - zoomMargin)) * scale,
      size,
      size,
      (x - r) * dpr,
      (y - r) * dpr,
      size,
      size
    );
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-x, -y);
    ctx.beginPath();
    ctx.rect(field.x, field.y, field.w, field.h);
    ctx.clip();
    drawNine(ctx, brightness(0.55));
    ctx.restore();
    // The glass: a little darker at its edge, a curved light across it.
    const edge = ctx.createRadialGradient(x, y, r * 0.7, x, y, r);
    edge.addColorStop(0, css(BLACK, 0));
    edge.addColorStop(1, css(BLACK, 0.38));
    ctx.fillStyle = edge;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = css(text, 0.025);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.lineCap = 'round';
    ctx.strokeStyle = css(WHITE, 0.3);
    ctx.lineWidth = Math.max(1.5, r * 0.045);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.8, Math.PI * 1.08, Math.PI * 1.42);
    ctx.stroke();
    ctx.strokeStyle = css(WHITE, 0.14);
    ctx.lineWidth = Math.max(1, r * 0.025);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.66, Math.PI * 1.15, Math.PI * 1.27);
    ctx.stroke();
    ctx.restore();

    // The handle, out to the lower right: a brass ferrule and turned wood.
    const ring = Math.max(4, r * 0.075);
    const a = phone ? Math.PI * 0.3 : Math.PI * 0.25;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a - Math.PI / 2);
    const fw = r * 0.2;
    const f0 = r + ring * 0.6;
    const f1 = f0 + r * 0.2;
    const ferrule = ctx.createLinearGradient(-fw / 2, 0, fw / 2, 0);
    ferrule.addColorStop(0, css(brassLit));
    ferrule.addColorStop(0.5, css(brass));
    ferrule.addColorStop(1, css(brassDark));
    ctx.fillStyle = ferrule;
    ctx.fillRect(-fw / 2, f0, fw, f1 - f0);
    const hw = r * 0.17;
    const h1 = f1 + r * 0.85;
    const handle = ctx.createLinearGradient(-hw / 2, 0, hw / 2, 0);
    handle.addColorStop(0, css(woodLit));
    handle.addColorStop(0.45, css(wood));
    handle.addColorStop(1, css(lerp(wood, BLACK, 0.4)));
    ctx.fillStyle = handle;
    ctx.beginPath();
    ctx.moveTo(-hw / 2, f1);
    ctx.lineTo(hw / 2, f1);
    ctx.lineTo(hw * 0.42, h1 - hw * 0.4);
    ctx.quadraticCurveTo(0, h1 + hw * 0.2, -hw * 0.42, h1 - hw * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = css(BLACK, 0.35);
    ctx.lineWidth = 0.8;
    for (const u of [0.12, 0.2]) {
      const yy = f1 + (h1 - f1) * u;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.48, yy);
      ctx.lineTo(hw * 0.48, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = css(brassLit, 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.22, f1 + 3);
    ctx.lineTo(-hw * 0.18, h1 - hw * 0.6);
    ctx.stroke();
    ctx.restore();

    // The brass rim, lit from the upper left.
    const brassRim = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    brassRim.addColorStop(0, css(brassLit));
    brassRim.addColorStop(0.45, css(brass));
    brassRim.addColorStop(1, css(brassDark));
    ctx.strokeStyle = brassRim;
    ctx.lineWidth = ring;
    ctx.beginPath();
    ctx.arc(x, y, r + ring / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = css(BLACK, 0.55);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = css(brassLit, 0.7);
    ctx.beginPath();
    ctx.arc(x, y, r + ring - 0.4, Math.PI * 1.0, Math.PI * 1.6);
    ctx.stroke();
  };

  const scene: Scene = {
    // All nine lit, under the glass.
    stillAt: 2.4,
    resize(w, h, ratio, visible) {
      width = w;
      height = h;
      screen = visible;
      dpr = ratio;
      layout();
    },
    step(dt) {
      time += dt;
      let target = rest;
      if (pointer) {
        const reach = lens.r * 0.6;
        const inside =
          pointer.x > plate.x - reach &&
          pointer.x < plate.x + plate.w + reach &&
          pointer.y > plate.y - reach &&
          pointer.y < plate.y + plate.h + reach;
        if (inside) {
          target = {
            x: Math.min(plate.x + plate.w, Math.max(plate.x, pointer.x)),
            y: Math.min(plate.y + plate.h, Math.max(plate.y, pointer.y)),
          };
        }
      }
      const k = Math.min(1, dt * (target === rest ? 3 : 9));
      lens.x += (target.x - lens.x) * k;
      lens.y += (target.y - lens.y) * k;
    },
    pointer(x, y) {
      pointer = { x, y };
    },
    pointerOut() {
      pointer = null;
    },
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(flat, 0, 0);
      if (field.w < 40 || field.h < 40) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(field.x, field.y, field.w, field.h);
      ctx.clip();
      drawNine(ctx, brightness(0));
      ctx.restore();
      drawLens();
    },
  };

  return play(canvas, scene, options);
};
