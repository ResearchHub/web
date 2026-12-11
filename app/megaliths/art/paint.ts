/**
 * What every hero option shares and none edits: the box the layout leaves
 * the figure, and a few colour helpers for mixing the page's own colours.
 */

/** Where a figure may stand, in CSS pixels of the canvas. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  phone: boolean;
}

/**
 * From tablet up: right of the text column (which ends at 58%), running to
 * the right edge, over most of the height; the bottom fades into the page.
 * On a phone: across the top of the first screen (`screen`, not the
 * canvas, which runs on below the fold), above where the text starts.
 */
export function figureBox(width: number, height: number, screen: number): Box {
  if (width < 768) {
    const top = Math.max(56, 0.075 * screen);
    return { x: 0.04 * width, y: top, w: 0.92 * width, h: 0.38 * screen - top, phone: true };
  }
  const x = 0.56 * width;
  return { x, y: 0.1 * height, w: width - x, h: 0.8 * height, phone: false };
}

export type Rgb = [number, number, number];

/** A page colour (`#rrggbb` or `rgb(…)`) as three channels. */
export function rgb(colour: string): Rgb {
  const c = colour.trim();
  if (c.startsWith('#')) {
    const hex =
      c.length === 4
        ? c
            .slice(1)
            .split('')
            .map((x) => x + x)
            .join('')
        : c.slice(1, 7);
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
  }
  const parts = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

/** `a` blended toward `b` by `t` (0 is `a`). */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** A colour for the canvas, with an optional alpha. */
export function css(c: Rgb, alpha = 1): string {
  const [r, g, b] = c.map((x) => Math.round(Math.min(255, Math.max(0, x))));
  return alpha >= 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${alpha})`;
}

export const WHITE: Rgb = [255, 255, 255];
export const BLACK: Rgb = [0, 0, 0];

/** Eases a value toward its target: about 95% of the way in `1 / rate` seconds. */
export function approach(value: number, target: number, rate: number, dt: number): number {
  return value + (target - value) * (1 - Math.exp(-dt * rate * 3));
}
