import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); any
 * others are for design review: `/morning/heroes` shows them side by side
 * at a desktop and a phone size, and `/morning?hero=<id>` puts one on the
 * page with a switcher. Production always shows the page's own.
 *
 * To offer another: write it in its own file beside `hero.ts` (it exports
 * `createHero` and fits the same space), then add its id, its entry and its
 * import here. Once one is chosen, make it `DEFAULT_HERO` and delete the
 * rest (see `references/hero-options.md` in the skill).
 */
export const HERO_IDS = ['first'] as const;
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
  first: {
    letter: 'A',
    name: 'Morning traces',
    idea: 'A phone compares motion traces from two mornings at sunrise.',
    pointer: 'Slide across the phone to compare both traces at the same instant.',
  },
};

export const DEFAULT_HERO: HeroId = 'first';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'first':
      return (await import('./hero')).createHero;
  }
}
