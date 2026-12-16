import type { Side } from './content';

/** Where the three pieces of the square lie at each step, in percent of the square. */

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Where the cut between the pieces is: how far across, then how far down the right side. */
export interface Cut {
  readonly across: number;
  readonly down: number;
}

/** Half, three tenths and a fifth of the budget. */
export const FIRST_CUT: Cut = { across: 0.5, down: 0.6 };

const GAP = 1.6;

/** The many that the three are picked out of. */
export const FIELD = 7;
export const FIELD_GAP = 2.2;
const CELL = (100 - FIELD_GAP * (FIELD - 1)) / FIELD;
/** The first is the one the box points at; the box lies right of it, clear of the other two. */
const PICKED = [
  { column: 1, row: 2 },
  { column: 5, row: 0 },
  { column: 4, row: 5 },
] as const;

const cell = ({ column, row }: { readonly column: number; readonly row: number }): Box => ({
  left: column * (CELL + FIELD_GAP),
  top: row * (CELL + FIELD_GAP),
  width: CELL,
  height: CELL,
});

/** Where one of the field's squares lies, by its place in reading order. */
export const fieldCell = (index: number): Box =>
  cell({ column: index % FIELD, row: Math.floor(index / FIELD) });

/** The picked squares' places in reading order: the best fit first. */
export const PICKED_CELLS: readonly number[] = PICKED.map(
  ({ column, row }) => row * FIELD + column
);

/** The first piece covers the other two, so the whole has no seams. Drawing back, it uncovers the cuts. */
const WHOLE: readonly Box[] = [
  { left: 0, top: 0, width: 100, height: 100 },
  { left: 50, top: 0, width: 50, height: 60 },
  { left: 50, top: 60, width: 50, height: 40 },
];

function split({ across, down }: Cut): readonly Box[] {
  const x = across * 100;
  const y = down * 100;
  const half = GAP / 2;
  return [
    { left: 0, top: 0, width: x - half, height: 100 },
    { left: x + half, top: 0, width: 100 - x - half, height: y - half },
    { left: x + half, top: y + half, width: 100 - x - half, height: 100 - y - half },
  ];
}

/**
 * A prize's three places as a podium: first in the middle and tallest,
 * second on the left, third on the right.
 */
const PLACE = (100 - 2 * GAP) / 3;
const PODIUM: readonly Box[] = [
  { left: PLACE + GAP, top: 0, width: PLACE, height: 100 },
  { left: 0, top: 30, width: PLACE, height: 70 },
  { left: 2 * (PLACE + GAP), top: 48, width: PLACE, height: 52 },
];

const RIGHT_HALF: Box = { left: 50 + GAP / 2, top: 0, width: 50 - GAP / 2, height: 100 };
const HALVES: readonly Box[] = [
  { left: 0, top: 0, width: 50 - GAP / 2, height: 100 },
  RIGHT_HALF,
  RIGHT_HALF,
];

/**
 * What the square is at a step: one whole, cut in three, a prize's podium,
 * three out of many, or two halves.
 */
export type Shape = 'whole' | 'split' | 'podium' | 'field' | 'halves';

/**
 * A funder asks, plans (cut), sources (field), reviews (halves) and funds; a
 * scientist asks, finds RFPs (field), drafts (cut), is reviewed and is funded.
 */
export const SHAPES: Record<Side, readonly Shape[]> = {
  fund: ['whole', 'split', 'field', 'halves', 'whole'],
  need_funding: ['whole', 'field', 'split', 'halves', 'whole'],
};

export function boxesAt(shape: Shape, cut: Cut): readonly Box[] {
  if (shape === 'split') return split(cut);
  if (shape === 'podium') return PODIUM;
  if (shape === 'field') return PICKED.map(cell);
  if (shape === 'halves') return HALVES;
  return WHOLE;
}

/** The picked square the box points at, and where the box starts, in percent of the square. */
export const FOUND = cell(PICKED[0]);
export const BOX = { left: 3 * (CELL + FIELD_GAP) - FIELD_GAP / 2, top: 1.5 * (CELL + FIELD_GAP) };

/** What each piece is worth: its area, to the nearest thousand, adding up to the budget. */
export function amountsFor({ across, down }: Cut, budget: number): readonly number[] {
  const round = (share: number) => Math.round((budget * share) / 1000) * 1000;
  const first = round(across);
  const second = round((1 - across) * down);
  return [first, second, budget - first - second];
}

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(most, value));

/** The cut under the pointer. No piece gets too small to read. */
export const cutAt = (x: number, y: number): Cut => ({
  across: between(x, 0.36, 0.64),
  down: between(y, 0.32, 0.68),
});
