import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); the
 * rest are for design review: `/longevity/heroes` shows them side by side,
 * and `/longevity?hero=<id>` puts one on the page. Once one is chosen, the
 * others and this choice can go.
 */
export const HERO_IDS = [
  'blueprint',
  'hourglass',
  'rings',
  'kintsugi',
  'human',
  'stairs',
  'sundial',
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
  blueprint: {
    letter: 'A',
    name: 'Blueprint',
    idea: 'A human drawn as an engineer’s blueprint. A hand of light sweeps round and warms what it passes.',
    pointer: 'Whatever is near the cursor turns warm.',
  },
  hourglass: {
    letter: 'B',
    name: 'Hourglass',
    idea: 'A glass hourglass. The sand runs down; every so often it turns gold and runs back up.',
    pointer: 'Hold the cursor near it and the sand keeps rising until the top is nearly full.',
  },
  human: {
    letter: 'E',
    name: 'Human hourglass',
    idea: 'A standing figure in clear glass whose torso is the hourglass: sand runs from the chest through the waist and piles in the hips. Every so often it turns gold and runs back up.',
    pointer:
      'Hold the cursor near the figure and the sand keeps rising; the figure turns to face the cursor.',
  },
  stairs: {
    letter: 'F',
    name: 'More steps',
    idea: 'The glass figure climbs a stair of pale slabs to a post that marks where it used to end. Past it, new slabs arrive in gold one by one and the figure steps onto them.',
    pointer:
      'Point at the stair ahead of the figure: the next gold slab flies from the cursor into place, and the figure climbs faster.',
  },
  sundial: {
    letter: 'G',
    name: 'Human sundial',
    idea: 'The glass figure is the pointer of a sundial: its shadow sweeps the twelve hours marked on the floor, and past the last one the light turns gold and new hours appear.',
    pointer:
      'Over the dial the cursor moves the light and the shadow swings to it; carried past the last mark it brings out gold hours.',
  },
  rings: {
    letter: 'C',
    name: 'Growth rings',
    idea: 'A cut slab with one growth ring for every year of a life. Its edge is ring 122, the longest life on record; the rings drawn on past it are the question.',
    pointer: 'The cursor picks a ring and shows its age, past 122 too.',
  },
  kintsugi: {
    letter: 'D',
    name: 'Kintsugi',
    idea: 'A porcelain bowl, cracked by time and mended with gold.',
    pointer: 'Touch an open crack and gold runs along it.',
  },
};

export const DEFAULT_HERO: HeroId = 'blueprint';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'hourglass':
      return (await import('./hourglass')).createHero;
    case 'human':
      return (await import('./human')).createHero;
    case 'stairs':
      return (await import('./stairs')).createHero;
    case 'sundial':
      return (await import('./sundial')).createHero;
    case 'rings':
      return (await import('./rings')).createHero;
    case 'kintsugi':
      return (await import('./kintsugi')).createHero;
    case 'blueprint':
      return (await import('./hero')).createHero;
  }
}
