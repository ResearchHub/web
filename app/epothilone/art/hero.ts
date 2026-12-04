import { figureBox, type FigureBox } from './place';
import { clamp01, play, ramp, type HeroOptions, type HeroStart, type Scene } from './scene';

/**
 * The hero's figure: the reported result, set as a journal results figure
 * on a sheet of paper.
 *
 * One measure, "extra seconds to lose the righting reflex" under isoflurane
 * (the change from each animal's own baseline), and only the numbers the
 * papers report: mice on saline 10.5 s and mice a day after 8 mg/kg of
 * epothilone B 29.1 s (Huang et al. 2026), and rats after epothilone B 69 s
 * (Khan et al. 2024). Saline is in slate; epothilone B, the second ink, in
 * marigold. A fourth bar is open and dashed, with a "?": the independent
 * replication this call pays for. No error bars, points or counts are drawn,
 * because none are given here to draw.
 *
 * The bars grow one after another and their values count up; then the open
 * bar's level drifts, undecided. The cursor over the open bar's column (or
 * row, on narrow screens) sets where a replication might land, and a short
 * note says what that would do: near the saline bar it would challenge the
 * finding, well above it support it.
 *
 * Wide boxes get upright bars; narrow ones (a phone, a small tablet) lay the
 * same bars on their side, each under its own label.
 */

type Rgb = [number, number, number];

const hex = (value: string, fallback: Rgb): Rgb => {
  const m = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: Rgb, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`;

const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

/** The axis runs from 0 to this many seconds. */
const MAX = 80;
const TICKS = [0, 20, 40, 60, 80];

interface Bar {
  /** Its name, in two lines where it is upright. */
  name: [string, string];
  /** Its name on one line, for the bars on their side. */
  line: string;
  source: string;
  value: number;
  decimals: number;
  drug: boolean;
}

/** The reported numbers (content.ts: khan2024, huang2026). Nothing else. */
const BARS: Bar[] = [
  {
    name: ['Mice,', 'saline'],
    line: 'Mice, saline',
    source: 'Huang 2026',
    value: 10.5,
    decimals: 1,
    drug: false,
  },
  {
    name: ['Mice,', 'epothilone B'],
    line: 'Mice, epothilone B',
    source: 'Huang 2026',
    value: 29.1,
    decimals: 1,
    drug: true,
  },
  {
    name: ['Rats,', 'epothilone B'],
    line: 'Rats, epothilone B',
    source: 'Khan 2024',
    value: 69,
    decimals: 0,
    drug: true,
  },
];
const SALINE = BARS[0].value;

const OPEN_NAME: [string, string] = ['Independent', 'replication'];
const TITLE = 'Extra seconds to lose the righting reflex';
const OPEN_SOURCE = 'This call';

/* The round ------------------------------------------------------------------ */

/** When the axes are drawn, each bar starts to grow, and how long it takes. */
const AXES = [0.1, 0.8] as const;
const BAR_START = 0.7;
const BAR_GAP = 0.75;
const BAR_GROW = 1.2;
/** The open bar's outline, then its "?". */
const OPEN = [BAR_START + 3 * BAR_GAP, BAR_START + 3 * BAR_GAP + 1] as const;
const ASK = OPEN[1] - 0.2;
const STILL_AT = OPEN[1] + 0.6;
/** Where the open bar rests when it first appears. */
const OPEN_REST = 40;

/** Where an undecided replication drifts to, `s` seconds after it starts. */
const drift = (s: number) =>
  Math.min(74, Math.max(6, OPEN_REST + 21 * Math.sin(0.33 * s) + 9 * Math.sin(0.81 * s + 1.3)));

/** What a replication landing at `level` would do, in two short lines. */
function verdict(level: number): [string, string] {
  if (level < SALINE + 5) return ['Would challenge', 'the finding'];
  if (level < 22) return ['Would leave it', 'unsettled'];
  return ['Would support', 'the finding'];
}

/* Layout --------------------------------------------------------------------- */

interface Sheet {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Upright {
  kind: 'upright';
  sheet: Sheet;
  pad: number;
  /** The plot: its left (after tick labels), right, top (the 80 line) and baseline. */
  left: number;
  right: number;
  top: number;
  base: number;
  col: number;
  barW: number;
  title: number;
  sub: number;
  value: number;
  label: number;
}

interface Sideways {
  kind: 'sideways';
  sheet: Sheet;
  pad: number;
  left: number;
  right: number;
  rows: { top: number; bar: number }[];
  barH: number;
  axisY: number;
  title: number;
  value: number;
  label: number;
  /** Whether a subtitle line fits under the title. */
  sub: boolean;
  /** The open bar's name, shortened where its note would not fit beside it. */
  openLine: string;
}

type Layout = Upright | Sideways;

function layout(
  box: FigureBox,
  measure: (text: string, size: number, mono?: boolean) => number
): Layout {
  const bw = box.right - box.left;
  const bh = box.bottom - box.top;

  if (!box.phone && bw >= 500 && bh >= 460) {
    const w = Math.min(bw, 740);
    const h = Math.min(bh, w * 1.08);
    const sheet = { x: box.left + (bw - w) / 2, y: box.top + (bh - h) / 2, w, h };
    const pad = Math.max(26, w * 0.065);
    const title = Math.min(30, Math.max(21, w * 0.042));
    const sub = 13;
    const label = w > 600 ? 13.5 : 12.5;
    const lines = measure(TITLE, title, false) > w - 2 * pad ? 2 : 1;
    const headH = 13 + 10 + title * 1.2 * lines + 6 + sub;
    const top = sheet.y + pad + headH + Math.max(84, h * 0.12);
    const base = sheet.y + h - pad - label * 1.45 * 3 - 18;
    const left = sheet.x + pad + 30;
    const right = sheet.x + w - pad;
    const col = (right - left) / 4;
    return {
      kind: 'upright',
      sheet,
      pad,
      left,
      right,
      top,
      base,
      col,
      barW: Math.min(72, col * 0.5),
      title,
      sub,
      value: Math.min(40, Math.max(24, col * 0.25)),
      label,
    };
  }

  // On their side: a phone, or a narrow tablet column.
  const w = bw;
  const h = box.phone ? bh : Math.min(bh, w * 1.25);
  const sheet = { x: box.left, y: box.top + (bh - h) / 2, w, h };
  const pad = Math.max(12, Math.min(26, w * 0.045));
  let title = box.phone ? 15 : Math.min(22, Math.max(17, w * 0.05));
  while (title > 13 && measure(TITLE, title, false) > w - 2 * pad) title -= 0.5;
  const sub = !box.phone && h > 380;
  const label = 12;
  const headH = title * 1.3 + (sub ? 20 : 0) + (box.phone ? 4 : 16);
  const axisH = 20;
  const top0 = sheet.y + pad + headH;
  const bottom0 = sheet.y + h - pad - axisH;
  const rowH = (bottom0 - top0) / 4;
  const barH = Math.max(11, Math.min(30, rowH * 0.34));
  const lineH = label * 1.35;
  const rows = [0, 1, 2, 3].map((i) => {
    const t = top0 + i * rowH;
    // The label line, then the bar, centred in what is left of the row.
    const free = rowH - lineH - barH;
    const top = t + Math.max(0, free * 0.3);
    return { top, bar: top + lineH + Math.max(3, free * 0.25) };
  });
  const value = Math.max(16, Math.min(26, barH * 1.2));
  const valueRoom = measure('29.1', value) + 22;
  const left = sheet.x + pad;
  const right = sheet.x + w - pad - valueRoom;
  const longNote = 'Would challenge the finding';
  const fits = measure(OPEN_NAME.join(' '), label) + 14 + measure(longNote, label) <= w - 2 * pad;
  return {
    kind: 'sideways',
    sheet,
    pad,
    left,
    right,
    rows,
    barH,
    axisY: bottom0 + 6,
    title,
    value,
    label,
    sub,
    openLine: fits ? OPEN_NAME.join(' ') : 'Replication',
  };
}

/* The figure ------------------------------------------------------------------ */

class ResultScene implements Scene {
  stillAt = STILL_AT;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private lay: Layout | null = null;
  private t = 0;
  private level = OPEN_REST;
  /** How far the cursor has taken the open bar over from its drift (0 to 1). */
  private control = 0;
  private pointerAt: { x: number; y: number } | null = null;

  private ground: Rgb;
  private paper: Rgb;
  private ink: Rgb;
  private accent: Rgb;
  private gold: Rgb;
  private slate: Rgb;
  private display: string;
  private mono: string;

  constructor(
    private canvas: HTMLCanvasElement,
    options: HeroOptions
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.ground = hex(options.ground, [236, 240, 234]);
    this.paper = hex(options.ground2, [247, 249, 245]);
    this.ink = hex(options.text, [24, 34, 25]);
    this.accent = hex(options.accent, [106, 63, 214]);
    this.gold = hex(options.ink2, [221, 138, 20]);
    this.slate = mix(this.ink, this.ground, 0.47);
    this.display = options.fonts?.display || "'Iowan Old Style', Georgia, serif";
    this.mono = options.fonts?.label || 'ui-monospace, Menlo, monospace';
  }

  private font(size: number, mono = true, weight = 400, italic = false) {
    return `${italic ? 'italic ' : ''}${weight} ${size}px ${mono ? this.mono : this.display}`;
  }

  resize(width: number, height: number, dpr: number, screen: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    const measure = (text: string, size: number, mono = true) => {
      this.ctx.font = this.font(size, mono);
      return this.ctx.measureText(text).width;
    };
    this.lay = layout(figureBox(width, height, screen), measure);
  }

  pointer(x: number, y: number) {
    this.pointerAt = { x, y };
  }

  pointerOut() {
    this.pointerAt = null;
  }

  /** The level the cursor asks for, if it is over the open bar. */
  private asked(): number | null {
    const p = this.pointerAt;
    const lay = this.lay;
    if (!p || !lay || this.t < OPEN[0]) return null;
    if (lay.kind === 'upright') {
      const x0 = lay.left + lay.col * 3;
      const x1 = lay.right + lay.pad * 0.6;
      if (p.x < x0 || p.x > x1) return null;
      if (p.y < lay.top - 70 || p.y > lay.base + 50) return null;
      return Math.min(MAX, Math.max(0, ((lay.base - p.y) / (lay.base - lay.top)) * MAX));
    }
    const row = lay.rows[3];
    if (p.y < row.top - 10 || p.y > row.bar + lay.barH + 12) return null;
    if (p.x < lay.left - 10 || p.x > lay.right + 30) return null;
    return Math.min(MAX, Math.max(0, ((p.x - lay.left) / (lay.right - lay.left)) * MAX));
  }

  step(dt: number) {
    this.t += dt;
    const asked = this.asked();
    const wander = this.t < STILL_AT ? OPEN_REST : drift(this.t - STILL_AT);
    const blend = ramp(this.t, STILL_AT, STILL_AT + 2);
    const target = asked ?? OPEN_REST + (wander - OPEN_REST) * blend;
    const k = 1 - Math.exp(-dt * (asked != null ? 9 : 2.2));
    this.level += (target - this.level) * k;
    this.control += ((asked != null ? 1 : 0) - this.control) * (1 - Math.exp(-dt * 7));
  }

  /** How far bar `i` has grown, 0 to 1. */
  private grown(i: number) {
    return easeOut((this.t - (BAR_START + i * BAR_GAP)) / BAR_GROW);
  }

  private format(bar: Bar, grow: number) {
    return (bar.value * grow).toFixed(bar.decimals);
  }

  draw() {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const lay = this.lay;
    if (!lay) return;
    this.drawSheet(lay.sheet);
    if (lay.kind === 'upright') this.drawUpright(lay);
    else this.drawSideways(lay);
  }

  private drawSheet(s: Sheet) {
    const { ctx } = this;
    const appear = ramp(this.t, 0, 0.6);
    ctx.save();
    ctx.globalAlpha = appear;
    ctx.shadowColor = css(this.ink, 0.1);
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = css(this.paper);
    roundRect(ctx, s.x, s.y, s.w, s.h, 6);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = css(this.ink, 0.1);
    ctx.lineWidth = 1;
    roundRect(ctx, s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1, 6);
    ctx.stroke();
    ctx.restore();
  }

  private text(
    value: string,
    x: number,
    y: number,
    font: string,
    color: string,
    align: CanvasTextAlign = 'left',
    baseline: CanvasTextBaseline = 'alphabetic'
  ) {
    const { ctx } = this;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(value, x, y);
    return ctx.measureText(value).width;
  }

  /** A bar's fill and its fine outline. */
  private paintBar(x: number, y: number, w: number, h: number, drug: boolean) {
    if (w <= 0 || h <= 0) return;
    const { ctx } = this;
    const fill = drug ? this.gold : this.slate;
    ctx.fillStyle = css(fill);
    ctx.fillRect(x, y, w, h);
    // A little light along the top edge, as on a printed plate.
    ctx.fillStyle = css(mix(fill, this.paper, 0.35));
    ctx.fillRect(x, y, w, Math.min(2, h));
    ctx.strokeStyle = css(mix(fill, this.ink, 0.35), 0.9);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  private drawUpright(l: Upright) {
    const { ctx } = this;
    const muted = css(this.ink, 0.56);
    const soft = css(this.ink, 0.78);
    const s = l.sheet;
    const yOf = (v: number) => l.base - (v / MAX) * (l.base - l.top);
    const axes = ramp(this.t, AXES[0], AXES[1]);

    // The caption.
    ctx.save();
    ctx.globalAlpha = axes;
    let y = s.y + l.pad + 13;
    this.text('Fig. 1', s.x + l.pad, y, this.font(13, true, 500), css(this.ink, 0.62));
    y += 10 + l.title;
    const titleW = s.w - 2 * l.pad;
    const lines = wrap(ctx, TITLE, this.font(l.title, false), titleW);
    for (const line of lines) {
      this.text(line, s.x + l.pad, y, this.font(l.title, false), css(this.ink));
      y += l.title * 1.2;
    }
    y += 6;
    let x = s.x + l.pad;
    x += this.text('Change from baseline, ', x, y, this.font(l.sub), soft);
    this.text('under isoflurane', x, y, this.font(l.sub), css(this.accent, 0.9));

    // Gridlines and the axis.
    ctx.lineWidth = 1;
    for (const v of TICKS) {
      const gy = Math.round(yOf(v)) + 0.5;
      ctx.strokeStyle = css(this.ink, v === 0 ? 0.55 : 0.09);
      ctx.beginPath();
      ctx.moveTo(l.left - (v === 0 ? 6 : 0), gy);
      ctx.lineTo(l.left + (l.right - l.left) * (v === 0 ? 1 : axes), gy);
      ctx.stroke();
      this.text(
        v === MAX ? `${v} s` : `${v}`,
        l.left - 10,
        gy,
        this.font(12.5),
        muted,
        'right',
        'middle'
      );
    }
    ctx.restore();

    // The saline level, carried across as a fine dashed line.
    const salineY = Math.round(yOf(SALINE)) + 0.5;
    const reach = ramp(this.t, BAR_START + BAR_GROW, BAR_START + BAR_GROW + 1.6);
    if (reach > 0) {
      const x0 = l.left + l.col * 0.5 + l.barW / 2;
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = css(this.slate, 0.75);
      ctx.beginPath();
      ctx.moveTo(x0, salineY);
      ctx.lineTo(x0 + (l.right - x0) * reach, salineY);
      ctx.stroke();
      ctx.restore();
    }

    // Where the open bar would sit beside the others, while the cursor
    // holds it: drawn first, so it runs behind the bars.
    if (this.t >= OPEN[1] && this.control > 0.01) {
      const gy = Math.round(yOf(this.level)) + 0.5;
      ctx.save();
      ctx.globalAlpha = this.control;
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = css(this.ink, 0.35);
      ctx.beginPath();
      ctx.moveTo(l.left, gy);
      ctx.lineTo(l.left + l.col * 3.5 - l.barW / 2, gy);
      ctx.stroke();
      ctx.restore();
    }

    // The three reported bars.
    BARS.forEach((bar, i) => {
      const g = this.grown(i);
      const cx = l.left + l.col * (i + 0.5);
      const top = yOf(bar.value * g);
      this.paintBar(cx - l.barW / 2, top, l.barW, l.base - top, bar.drug);
      if (g > 0) this.value(this.format(bar, g), cx, top - 12, l.value, clamp01(g * 3));
      this.names(bar.name, bar.source, cx, l.base + 22, l.label, axes);
    });

    // The open bar: a replication, not yet run.
    const open = ramp(this.t, OPEN[0], OPEN[1]);
    const cx = l.left + l.col * 3.5;
    this.names(OPEN_NAME, OPEN_SOURCE, cx, l.base + 22, l.label, axes);
    if (open > 0) {
      const level = this.level * easeOut(open);
      const top = yOf(level);
      ctx.save();
      ctx.fillStyle = css(this.ink, 0.035);
      ctx.fillRect(cx - l.barW / 2, top, l.barW, l.base - top);
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -this.t * 6;
      ctx.strokeStyle = css(this.ink, 0.62);
      ctx.lineWidth = 1.25;
      ctx.strokeRect(cx - l.barW / 2 + 0.5, top + 0.5, l.barW - 1, l.base - top - 1);
      ctx.restore();

      const ask = ramp(this.t, ASK, ASK + 0.6) * (1 - this.control);
      if (ask > 0.01) {
        ctx.save();
        ctx.globalAlpha = ask;
        this.knock(cx - l.value * 0.4, top - 12 - l.value * 0.85, l.value * 0.8, l.value);
        this.text(
          '?',
          cx,
          top - 12,
          this.font(l.value * 1.15, false, 400, true),
          css(this.ink),
          'center'
        );
        ctx.restore();
      }
      if (this.control > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.control;
        this.value(this.level.toFixed(0), cx, top - 12, l.value, 1, 0.7);
        const [a, b] = verdict(this.level);
        const ny = top - 12 - l.value - 14;
        this.text(a, cx, ny - 17, this.font(12.5, true, 500), css(this.ink), 'center');
        this.text(b, cx, ny, this.font(12.5, true, 500), css(this.ink), 'center');
        ctx.restore();
      }
    }
  }

  /** Paper behind a figure's words, so no gridline runs through them. */
  private knock(x: number, y: number, w: number, h: number) {
    this.ctx.fillStyle = css(this.paper);
    this.ctx.fillRect(x, y, w, h);
  }

  /** A bar's value in the display face, with "s" set small after it, at `x`. */
  private sideValue(digits: string, x: number, row: number, l: Sideways, inkAlpha = 1) {
    const { ctx } = this;
    const base = row + l.barH / 2 + l.value * 0.34;
    ctx.font = this.font(l.value, false);
    const dw = ctx.measureText(digits).width;
    ctx.font = this.font(l.value * 0.55);
    const uw = ctx.measureText(' s').width;
    this.knock(x - 4, row - 5, dw + uw + 10, l.barH + 10);
    this.text(digits, x, base, this.font(l.value, false), css(this.ink, inkAlpha));
    this.text(' s', x + dw, base, this.font(l.value * 0.55), css(this.ink, 0.6 * inkAlpha));
  }

  /** A bar's value in the display face, with "s" set small after it. */
  private value(
    digits: string,
    cx: number,
    baseline: number,
    size: number,
    alpha: number,
    inkAlpha = 1
  ) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = this.font(size, false);
    const dw = ctx.measureText(digits).width;
    ctx.font = this.font(size * 0.48);
    const unit = ' s';
    const uw = ctx.measureText(unit).width;
    const x0 = cx - (dw + uw) / 2;
    this.knock(x0 - 5, baseline - size * 0.78, dw + uw + 10, size * 0.98);
    this.text(digits, x0, baseline, this.font(size, false), css(this.ink, inkAlpha));
    this.text(unit, x0 + dw, baseline, this.font(size * 0.48), css(this.ink, 0.6 * inkAlpha));
    ctx.restore();
  }

  /** Two lines of name and a line of source, centred under a bar. */
  private names(
    name: [string, string],
    source: string,
    cx: number,
    y: number,
    size: number,
    alpha: number
  ) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = alpha;
    this.text(name[0], cx, y, this.font(size, true, 500), css(this.ink), 'center');
    this.text(name[1], cx, y + size * 1.45, this.font(size, true, 500), css(this.ink), 'center');
    this.text(source, cx, y + size * 2.9 + 2, this.font(12), css(this.ink, 0.52), 'center');
    ctx.restore();
  }

  private drawSideways(l: Sideways) {
    const { ctx } = this;
    const s = l.sheet;
    const xOf = (v: number) => l.left + (v / MAX) * (l.right - l.left);
    const axes = ramp(this.t, AXES[0], AXES[1]);
    const muted = css(this.ink, 0.56);
    const gridTop = l.rows[0].bar - 4;
    const gridBottom = l.axisY - 4;

    ctx.save();
    ctx.globalAlpha = axes;
    let y = s.y + l.pad + l.title * 0.95;
    this.text(TITLE, s.x + l.pad, y, this.font(l.title, false), css(this.ink));
    if (l.sub) {
      y += 20;
      let x = s.x + l.pad;
      x += this.text('Change from baseline, ', x, y, this.font(12), css(this.ink, 0.78));
      this.text('under isoflurane', x, y, this.font(12), css(this.accent, 0.9));
    }

    ctx.lineWidth = 1;
    for (const v of TICKS) {
      const gx = Math.round(xOf(v)) + 0.5;
      ctx.strokeStyle = css(this.ink, v === 0 ? 0.5 : 0.09);
      ctx.beginPath();
      if (v === 0) {
        ctx.moveTo(gx, gridTop);
        ctx.lineTo(gx, gridTop + (gridBottom - gridTop) * axes);
      } else {
        // Through the bars' bands only, so the labels stay clear.
        for (const row of l.rows) {
          ctx.moveTo(gx, row.bar - 4);
          ctx.lineTo(gx, row.bar + l.barH + 4);
        }
      }
      ctx.stroke();
      this.text(
        v === MAX ? `${v} s` : `${v}`,
        gx,
        l.axisY + 6,
        this.font(12),
        muted,
        'center',
        'top'
      );
    }
    ctx.restore();

    // The saline level, carried down as a fine dashed line.
    const reach = ramp(this.t, BAR_START + BAR_GROW, BAR_START + BAR_GROW + 1.6);
    if (reach > 0) {
      const sx = Math.round(xOf(SALINE)) + 0.5;
      ctx.save();
      ctx.globalAlpha = reach;
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = css(this.slate, 0.85);
      ctx.beginPath();
      for (const row of l.rows.slice(1)) {
        ctx.moveTo(sx, row.bar - 4);
        ctx.lineTo(sx, row.bar + l.barH + 4);
      }
      ctx.stroke();
      ctx.restore();
    }

    const labelLine = (row: { top: number }, name: string, note: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const ly = row.top + l.label;
      const w = this.text(name, l.left, ly, this.font(l.label, true, 500), css(this.ink));
      this.text(note, l.left + w + 10, ly, this.font(l.label), css(this.ink, 0.52));
      ctx.restore();
    };

    BARS.forEach((bar, i) => {
      const row = l.rows[i];
      const g = this.grown(i);
      labelLine(row, bar.line, bar.source, axes);
      const end = xOf(bar.value * g);
      this.paintBar(l.left, row.bar, end - l.left, l.barH, bar.drug);
      if (g > 0) {
        ctx.save();
        ctx.globalAlpha = clamp01(g * 3);
        this.sideValue(this.format(bar, g), end + 8, row.bar, l);
        ctx.restore();
      }
    });

    // The open bar.
    const row = l.rows[3];
    const open = ramp(this.t, OPEN[0], OPEN[1]);
    ctx.save();
    ctx.globalAlpha = axes;
    const ly = row.top + l.label;
    const nameW = this.text(l.openLine, l.left, ly, this.font(l.label, true, 500), css(this.ink));
    ctx.globalAlpha = axes * (1 - this.control);
    this.text(OPEN_SOURCE, l.left + nameW + 10, ly, this.font(l.label), css(this.ink, 0.52));
    if (this.control > 0.01) {
      ctx.globalAlpha = this.control;
      this.text(
        verdict(this.level).join(' '),
        l.left + nameW + 14,
        ly,
        this.font(l.label, true, 500),
        css(this.ink)
      );
    }
    ctx.restore();
    if (open > 0) {
      const end = xOf(this.level * easeOut(open));
      ctx.save();
      ctx.fillStyle = css(this.ink, 0.035);
      ctx.fillRect(l.left, row.bar, end - l.left, l.barH);
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -this.t * 6;
      ctx.strokeStyle = css(this.ink, 0.62);
      ctx.lineWidth = 1.25;
      ctx.strokeRect(l.left + 0.5, row.bar + 0.5, Math.max(0, end - l.left - 1), l.barH - 1);
      ctx.restore();
      const base = row.bar + l.barH / 2 + l.value * 0.34;
      const ask = ramp(this.t, ASK, ASK + 0.6) * (1 - this.control);
      if (ask > 0.01) {
        ctx.save();
        ctx.globalAlpha = ask;
        this.knock(end + 4, row.bar - 5, l.value * 0.8, l.barH + 10);
        this.text('?', end + 8, base, this.font(l.value * 1.1, false, 400, true), css(this.ink));
        ctx.restore();
      }
      if (this.control > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.control;
        this.sideValue(this.level.toFixed(0), end + 8, row.bar, l, 0.7);
        ctx.restore();
      }
    }
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Breaks `text` into lines no wider than `width`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, font: string, width: number): string[] {
  ctx.font = font;
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export const createHero: HeroStart = (canvas, options) =>
  play(canvas, new ResultScene(canvas, options), options);
