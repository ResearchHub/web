/**
 * The figures for the seven explanations. The page shows `DEFAULT_SEVEN`;
 * the others are candidates kept for design review (`/knots?seven=<id>` shows
 * one and the switcher between them). Each shows the same seven accounts and
 * what a release would show on each; they differ in how.
 */
export const SEVEN_IDS = [
  'tabs',
  'living',
  'recorder',
  'films',
  'list',
  'likenesses',
  'guided',
  'row',
] as const;
export type SevenId = (typeof SEVEN_IDS)[number];

export const SEVEN: Record<
  SevenId,
  {
    letter: string;
    name: string;
    idea: string;
    /** Written for a general reader: plain names, and a plainer headline over it. */
    plain?: boolean;
  }
> = {
  tabs: {
    letter: 'A',
    name: 'Section and trace',
    idea: 'One account at a time: its place lit in a section through the tissue, and a trace that draws itself.',
  },
  living: {
    letter: 'B',
    name: 'The section lets go',
    idea: 'The same section, acting each account out: it holds, then lets go, in step with the trace.',
  },
  recorder: {
    letter: 'C',
    name: 'Seven traces at once',
    idea: 'One recorder, seven lanes, one release: all seven predictions drawn together and parting at the same moment.',
  },
  films: {
    letter: 'D',
    name: 'Seven small films',
    idea: 'A small looping picture of each mechanism holding and letting go, each over its own trace.',
  },
  list: {
    letter: 'E',
    name: 'Plain list',
    idea: 'For a general reader. One row per idea: a picture of it in the body with every part named, beside plain words and an everyday likeness. No charts.',
    plain: true,
  },
  likenesses: {
    letter: 'F',
    name: 'Everyday likenesses',
    idea: 'For a general reader. Seven cards, each led by something familiar that holds and lets go: a kinked hose, a light left on.',
    plain: true,
  },
  guided: {
    letter: 'G',
    name: 'One idea at a time',
    idea: 'For a general reader. A guided walk: one idea at a time, its named picture, its likeness and what would happen when a knot lets go.',
    plain: true,
  },
  row: {
    letter: 'H',
    name: 'One row with icons',
    idea: 'For a general reader. All seven side by side in one row to scroll through, each with a numeral and a small flat icon, as the open problem is on /consciousness.',
    plain: true,
  },
};

/** The one the page shows (Kobe, 2026-11-29); the rest are for design review. */
export const DEFAULT_SEVEN: SevenId = 'row';

export function parseSeven(value: string | string[] | undefined): SevenId {
  const id = Array.isArray(value) ? value[0] : value;
  return (SEVEN_IDS as readonly string[]).includes(id ?? '') ? (id as SevenId) : DEFAULT_SEVEN;
}
