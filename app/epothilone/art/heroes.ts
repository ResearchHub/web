import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); the
 * rest are for design review: `/epothilone/heroes` shows them side by side,
 * and `/epothilone?hero=<id>` puts one on the page. Once one is chosen, the
 * others and this choice can go.
 */
export const HERO_IDS = ['microtubule', 'dock', 'glow', 'mice'] as const;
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
  microtubule: {
    letter: 'A',
    name: 'Microtubule',
    idea: 'One microtubule, the tube of protein the drug binds. A violet veil of anesthetic passes along it; the band where the drug is bound stays lit.',
    pointer: 'The stretch under the cursor is dosed and stays lit.',
  },
  dock: {
    letter: 'B',
    name: 'Docking',
    idea: 'Epothilone B, drawn atom for atom, settles into its pocket on a glass protein. Anesthetic molecules land and the glass goes dark; with the drug in its pocket, it keeps its light.',
    pointer: 'The cursor carries the drug; bring it to the pocket and it binds.',
  },
  glow: {
    letter: 'C',
    name: 'Glow',
    idea: 'A frosted-glass form with a light inside. Each violet bead of anesthetic that settles on it dims the light until it goes out; with the gold piece in its notch, the light holds.',
    pointer: 'The cursor carries the gold piece; drop it in the notch and the light stays on.',
  },
  mice: {
    letter: 'D',
    name: 'Two mice',
    idea: 'The experiment itself: two mice under glass. Violet vapor puts the plain one to sleep in about two seconds; the one given the drug, in marigold, holds out about three times as long.',
    pointer: 'Hover or tap a jar to run the anesthetic in it, and watch what that mouse does.',
  },
};

export const DEFAULT_HERO: HeroId = 'mice';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'dock':
      return (await import('./dock')).createHero;
    case 'glow':
      return (await import('./glow')).createHero;
    case 'mice':
      return (await import('./mice')).createHero;
    case 'microtubule':
      return (await import('./hero')).createHero;
  }
}
