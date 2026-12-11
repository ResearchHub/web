import { clamp01, play, ramp, thermal, type HeroStart, type Scene } from './scene';

/**
 * Hero option D, "The missing recording": an instrument's trace, drawn from
 * the left up to the moment a knot is felt to let go. No one has recorded
 * past that moment, so there the one line becomes seven: what each of the
 * seven accounts expects a recording to show, from a flood of flow to
 * nothing in the tissue at all. It holds, fades and begins again. The seven
 * measure different things and are set on one axis only as a picture: a
 * schematic, not data.
 */

const TEXT = '244 238 230';
/** Seconds for one play. */
const LOOP = 13;
const RELEASE = 4;

type Kind = 'flood' | 'unstick' | 'slow-rise' | 'flat' | 'dip' | 'slow-fall' | 'silence';

/**
 * The seven predictions, top to bottom: what a recording would show on each
 * account (its words on the page's "Seven explanations"), where its line
 * ends relative to the baseline, and its place on the thermal ramp.
 */
const LINES: ReadonlyArray<{ label: string; kind: Kind; end: number; heat: number }> = [
  { label: 'Flow floods in', kind: 'flood', end: -95, heat: 1 },
  { label: 'The layers slide again', kind: 'unstick', end: -74, heat: 0.84 },
  { label: 'Flow rises slowly', kind: 'slow-rise', end: -48, heat: 0.66 },
  { label: 'Nothing in the tissue', kind: 'flat', end: 0, heat: 0.48 },
  { label: 'The nerve’s firing falls', kind: 'dip', end: 19, heat: 0.34 },
  { label: 'Stiffness falls', kind: 'slow-fall', end: 52, heat: 0.18 },
  { label: 'A motor unit falls silent', kind: 'silence', end: 88, heat: 0.03 },
];

/** How far a line has moved from the baseline, `u` of the way past the release. */
function offset(kind: Kind, end: number, u: number): number {
  switch (kind) {
    case 'flood':
      return end * (1 - Math.exp(-u / 0.03)) - 30 * (u / 0.07) * Math.exp(1 - u / 0.07);
    case 'unstick':
      return end / (1 + Math.exp(-(u - 0.36) * 13));
    case 'slow-rise':
      return (end * (1 - Math.exp(-u * 2.4))) / (1 - Math.exp(-2.4));
    case 'flat':
      return 0;
    case 'dip':
      return (end * (1 - Math.exp(-u * 3))) / (1 - Math.exp(-3));
    case 'slow-fall':
      return (end * (1 - Math.exp(-u * 2.6))) / (1 - Math.exp(-2.6));
    case 'silence':
      return end * (1 - Math.exp(-u / 0.02));
  }
}

/** The living signal's own unevenness: a slow swell and a small regular beat. */
function ripple(x: number): number {
  const beat = ((x % 62) + 62) % 62;
  return (
    2.6 * Math.sin(x / 23) + 1.6 * Math.sin(x / 9.5 + 1) - 6 * Math.exp(-((beat - 31) ** 2) / 26)
  );
}

export const createTrace: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');
  const mono = getComputedStyle(canvas).getPropertyValue('--k-mono').trim() || 'monospace';

  let W = 1;
  let H = 1;
  let dpr = 1;
  let tall = false;
  /** The baseline, the release and the lines' end, in CSS pixels; and their scale. */
  let y0 = 0;
  let xm = 0;
  let xe = 0;
  let scale = 1;
  let time = 0;
  const pointer = { x: -1, y: -1, last: -10 };

  const label = (text: string, x: number, y: number, colour: string, align: CanvasTextAlign) => {
    ctx.font = `500 10.5px ${mono}`;
    // Not yet in every TypeScript DOM library.
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0.95px';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(text.toUpperCase(), x, y);
  };

  const scene: Scene = {
    stillAt: 9,
    resize(w, h, ratio, inset) {
      W = w;
      H = h;
      dpr = ratio;
      tall = w / h < 0.9;
      if (tall) {
        scale = 0.62;
        y0 = 214;
        xm = 0.46 * w;
        xe = w - 12;
      } else {
        scale = 1;
        y0 = h - inset - 106;
        xm = 0.56 * w;
        xe = w - 262;
      }
    },
    step(dt) {
      time += dt;
    },
    draw() {
      const t = time % LOOP;
      const all = ramp(t, 0, 0.5) * (1 - ramp(t, 11.3, 12.8));
      const penX = xm * clamp01(t / RELEASE);
      const front = 1 - Math.pow(1 - clamp01((t - RELEASE) / 2.6), 2.2);
      const labels = ramp(t, RELEASE + 1.6, RELEASE + 2.8);
      const since = t - RELEASE;

      // Which prediction the pointer is on, if any.
      let on = -1;
      if (!tall && time - pointer.last < 3 && front > 0.5 && pointer.x > xm) {
        const u = clamp01((pointer.x - xm) / (xe - xm));
        let best = 26;
        LINES.forEach((line, i) => {
          const d = Math.abs(pointer.y - (y0 + offset(line.kind, line.end, u) * scale));
          if (d < best) {
            best = d;
            on = i;
          }
        });
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const top = y0 - 132 * scale;
      const bottom = y0 + 100 * scale;

      // Chart paper: a time axis with ticks, and a faint baseline.
      ctx.globalAlpha = all;
      ctx.strokeStyle = `rgb(${TEXT} / 0.16)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, bottom);
      ctx.lineTo(xe, bottom);
      for (let x = 24; x < xe; x += 48) {
        ctx.moveTo(x, bottom);
        ctx.lineTo(x, bottom - (Math.round(x / 48) % 5 === 0 ? 9 : 5));
      }
      ctx.stroke();
      ctx.strokeStyle = `rgb(${TEXT} / 0.07)`;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(xe, y0);
      ctx.stroke();

      // The moment of release.
      const mark = ramp(t, RELEASE - 0.5, RELEASE);
      ctx.globalAlpha = all * mark;
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = 'rgb(255 186 77 / 0.8)';
      ctx.beginPath();
      ctx.moveTo(xm, top);
      ctx.lineTo(xm, bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      label('Felt release', xm, bottom + 14, 'rgb(255 186 77)', 'center');
      if (since > 0 && since < 2.2) {
        ctx.beginPath();
        ctx.arc(xm, y0, 6 + 70 * (1 - Math.exp(-since * 1.6)), 0, Math.PI * 2);
        ctx.strokeStyle = `rgb(255 186 77 / ${0.7 * Math.exp(-since * 1.5)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // What has been recorded: one line, up to the release.
      ctx.globalAlpha = all;
      const path = (from: number, to: number, y: (x: number) => number) => {
        ctx.beginPath();
        for (let x = from; x <= to; x += 2) {
          if (x === from) ctx.moveTo(x, y(x));
          else ctx.lineTo(x, y(x));
        }
        ctx.lineTo(to, y(to));
      };
      const glow = (colour: string, soft: string, width: number) => {
        ctx.strokeStyle = soft;
        ctx.lineWidth = width + 5;
        ctx.stroke();
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke();
      };
      path(0, penX, (x) => y0 + ripple(x) * scale);
      glow('rgb(140 134 240)', 'rgb(111 104 224 / 0.16)', 1.7);

      // Past it: seven lines, one for each account.
      if (front > 0) {
        const reach = xm + (xe - xm) * front;
        LINES.forEach((line, i) => {
          const dim = on >= 0 && on !== i ? 0.3 : 1;
          const y = (x: number) => {
            const u = (x - xm) / (xe - xm);
            const alive = line.kind === 'silence' ? Math.exp(-u / 0.02) : 1;
            return y0 + (offset(line.kind, line.end, u) + ripple(x) * alive) * scale;
          };
          ctx.globalAlpha = all * dim;
          path(xm, reach, y);
          glow(thermal(line.heat), thermal(line.heat, 0.14), on === i ? 2.6 : 1.7);
          if (front < 1) {
            ctx.beginPath();
            ctx.arc(reach, y(reach), 2.4, 0, Math.PI * 2);
            ctx.fillStyle = thermal(line.heat);
            ctx.fill();
          }
          if (!tall && labels > 0) {
            ctx.globalAlpha = all * labels * dim;
            label(line.label, xe + 14, y0 + line.end * scale, thermal(line.heat), 'left');
          }
        });
        if (!tall && labels > 0) {
          ctx.globalAlpha = all * labels;
          label(
            'A recording would show',
            xe + 14,
            y0 + (LINES[0].end - 30) * scale,
            `rgb(${TEXT} / 0.5)`,
            'left'
          );
        }
      }

      // The pen.
      if (t < RELEASE) {
        ctx.globalAlpha = all;
        ctx.beginPath();
        ctx.arc(penX, y0 + ripple(penX) * scale, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgb(255 237 199)';
        ctx.fill();
      }
      ctx.globalAlpha = all;
      label('Time', 14, bottom + 14, `rgb(${TEXT} / 0.42)`, 'left');
      ctx.globalAlpha = 1;
    },
    pointer(x, y) {
      pointer.x = x;
      pointer.y = y;
      pointer.last = time;
    },
  };

  return play(canvas, scene, options);
};
