import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); the
 * rest are for design review: `/connectome/heroes` shows them side by side,
 * and `/connectome?hero=<id>` puts one on the page. Once one is chosen, the
 * others and this choice can go. All four are one scene (`art/hero.ts`),
 * the same animal and brain seen from four places.
 */
export const HERO_IDS = [
  'above',
  'whole',
  'profile',
  'face',
  'sitting',
  'asleep',
  'peeking',
] as const;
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
  sitting: {
    letter: 'E',
    name: 'Sitting up',
    idea: 'A small round shrew sitting up, paws on its belly, with a glass head like a snow globe and its brain alight inside.',
    pointer: 'The cursor traces the cells near it, and the shrew turns its head to look at it.',
  },
  asleep: {
    letter: 'F',
    name: 'Asleep',
    idea: 'The same small shrew curled up asleep, its brain still alight in its glass head, as if dreaming.',
    pointer:
      'The cursor traces the cells near it; come close and an ear flicks and one eye half opens.',
  },
  peeking: {
    letter: 'G',
    name: 'Peeking',
    idea: 'Only its glass head and two pink paws show over a ledge, nose first.',
    pointer: 'The cursor traces the cells near it, and the shrew follows it with its nose.',
  },
};

export const DEFAULT_HERO: HeroId = 'above';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads the figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  return (await import('./hero')).heroFrom(id);
}
