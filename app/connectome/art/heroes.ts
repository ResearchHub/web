import type { HeroStart } from './scene';

/** Keep the original dark studies in the preview picker for comparison. */
export const DAYLIGHT = ['lens', 'slides', 'atlas'] as const;
export type DaylightId = (typeof DAYLIGHT)[number];
export const HERO_IDS = ['above', 'whole', 'profile', 'face', 'map', ...DAYLIGHT] as const;
export type HeroId = (typeof HERO_IDS)[number];

export interface HeroInfo {
  letter: string;
  name: string;
  /** What the figure is, in a line. */
  idea: string;
  /** What the pointer does. */
  pointer: string;
}

export const HEROES: Record<HeroId, HeroInfo> = {
  above: {
    letter: 'A',
    name: 'From above',
    idea: 'The shrew’s head in glass, seen from above, with its brain inside; cells light up as they are traced.',
    pointer: 'The cursor traces the cells near it, and the nose turns toward it.',
  },
  whole: {
    letter: 'B',
    name: 'Whole animal',
    idea: 'The whole shrew in glass, coming toward you: its head nearest, its body, feet and tail behind, the brain bright in its head.',
    pointer: 'The cursor traces the cells near it, and the animal turns its head toward it.',
  },
  profile: {
    letter: 'C',
    name: 'Profile',
    idea: 'The head from the side: the long whiskered snout, an eye, the ears, and the brain inside the skull.',
    pointer:
      'The cursor traces the cells near it, and the animal lifts or drops its nose toward it.',
  },
  face: {
    letter: 'D',
    name: 'Face on',
    idea: 'The animal facing you, its nose and whiskers nearest, its brain behind its eyes and between its ears.',
    pointer: 'The cursor traces the cells near it, and the animal looks at it.',
  },
  map: {
    letter: 'H',
    name: 'Its own map',
    idea: 'A small soft shrew, whole and curious, sits looking up at the map of its own brain: the wires alone, drawn in light, floating beside it.',
    pointer:
      'The cursor traces cells in the map; the shrew looks at the cursor, sniffs, and flicks an ear when a cell lights.',
  },
  lens: {
    letter: 'I',
    name: 'Tracing lens',
    idea: 'A porcelain shrew looks up at a magnified map of its brain.',
    pointer: 'Point to a connection to trace its path through the lens.',
  },
  slides: {
    letter: 'J',
    name: 'Glass slides',
    idea: 'The map comes into focus as a stack of glass sections lines up.',
    pointer: 'Move across the glass to reveal the traced connections.',
  },
  atlas: {
    letter: 'K',
    name: 'Field atlas',
    idea: 'The shrew sits beside a foldout map of its brain.',
    pointer: 'Point to a route to draw it in ink across the paper.',
  },
};

export const DEFAULT_HERO: HeroId = 'slides';

export function isDaylight(id: HeroId): id is DaylightId {
  return DAYLIGHT.some((option) => option === id);
}

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads the figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  if (isDaylight(id)) return (await import('./daylight')).daylightHero(id);
  return (await import('./hero')).heroFrom(id);
}
