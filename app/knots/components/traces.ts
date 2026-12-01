import type { Explanation } from '../data/content';

/**
 * The traces of the seven explanations: what an instrument at the spot would
 * record, on each account, through the moment a knot is felt to let go. The
 * shapes are illustrative, not measurements. Every figure that draws them
 * shares this chart: its own units across, and `release` where the knot lets go.
 */
export const TRACE = { w: 400, h: 150, left: 8, right: 392, top: 14, bottom: 128, release: 150 };

/** How far across the chart the release falls, 0–1. */
export const RELEASE_SHARE = TRACE.release / TRACE.w;

/** A little unevenness, the same on every visit. */
const wobble = (x: number) => 0.012 * Math.sin(x * 0.9) + 0.008 * Math.sin(x * 2.3 + 1);

/** The recorded value at `x`, from 0 (bottom of the chart) to 1 (top). */
export function traceValue(kind: Explanation['trace'], x: number): number {
  // How far past the release, 0–1 across the rest of the chart.
  const u = Math.max(0, (x - TRACE.release) / (TRACE.right - TRACE.release));
  const after = x >= TRACE.release;
  switch (kind) {
    case 'flood': {
      if (!after) return 0.04 + wobble(x) * 0.4;
      const surge = (u / 0.07) * Math.exp(1 - u / 0.07);
      return 0.04 + 0.6 * (1 - Math.exp(-u / 0.03)) + 0.32 * surge + wobble(x);
    }
    case 'slow-rise':
      return 0.36 + (after ? 0.16 * (1 - Math.exp(-u * 2.4)) : 0) + wobble(x);
    case 'slow-fall':
      return 0.8 - (after ? 0.26 * (1 - Math.exp(-u * 2.6)) : 0) + wobble(x);
    case 'unstick':
      return 0.05 + (after ? 0.72 / (1 + Math.exp(-(u - 0.36) * 13)) : 0) + wobble(x) * 0.6;
    case 'dip':
      return 0.68 - (after ? 0.09 * (1 - Math.exp(-u * 3)) : 0) + wobble(x) * 1.6;
    case 'silence': {
      if (after) return 0.08;
      // One motor unit firing: a spike every so often, until it stops.
      const phase = ((x - TRACE.left) % 17) / 17;
      return 0.08 + (phase > 0.42 && phase < 0.58 ? 0.78 : 0);
    }
    case 'flat':
      return 0.46 + 0.035 * Math.sin(x / 21);
  }
}

/** Where the trace sits at `x`, in a chart whose values run from `bottom` up to `top`. */
export function traceY(
  kind: Explanation['trace'],
  x: number,
  top = TRACE.top,
  bottom = TRACE.bottom
): number {
  return bottom - traceValue(kind, x) * (bottom - top);
}

/** The trace from `from` to `to` as an SVG path. */
export function tracePath(
  kind: Explanation['trace'],
  from: number,
  to: number,
  top = TRACE.top,
  bottom = TRACE.bottom
): string {
  const step = kind === 'silence' ? 1 : 3;
  const points: string[] = [];
  for (let x = from; x <= to; x += step) {
    points.push(`${x} ${traceY(kind, x, top, bottom).toFixed(1)}`);
  }
  return `M${points.join('L')}`;
}
