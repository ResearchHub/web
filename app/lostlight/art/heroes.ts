import type { HeroStart } from './scene';

/**
 * The hero's candidate figures, all of the 1950 and later plates side by
 * side. One is the page's own (`DEFAULT_HERO`); the rest are for design
 * review: `/lostlight/heroes` shows them together, and
 * `/lostlight?design=1&hero=<id>` puts one on the page. Once one is chosen,
 * the others and this choice can go.
 */
export const HERO_IDS = ['spot', 'lightbox', 'underdome', 'catwalk'] as const;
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
  spot: {
    letter: 'Q',
    name: 'Spot the difference',
    idea: 'Two plates of one sky, 1950 and later, as a puzzle game: find the nine points the later plate does not have.',
    pointer: 'Tap a point that is only on the 1950 plate to circle it.',
  },
  lightbox: {
    letter: 'U',
    name: 'Plate room',
    idea: 'The 1950 and 1952 plates side by side on a light box in an observatory plate room at night, nine points ringed in grease pencil.',
    pointer: 'Leans the room a little; the ring nearest the pointer brightens.',
  },
  underdome: {
    letter: 'V',
    name: 'Under the dome',
    idea: 'The two plates on a desk inside the dome, the slit open to the Milky Way behind them, nine points ringed.',
    pointer: 'Leans the room a little; the ring nearest the pointer brightens.',
  },
  catwalk: {
    letter: 'W',
    name: 'Held to the sky',
    idea: 'The two plates on a stand on the observatory catwalk, under the open night sky they were taken of, nine points ringed.',
    pointer: 'Leans the scene a little; the ring nearest the pointer brightens.',
  },
};

export const DEFAULT_HERO: HeroId = 'lightbox';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'spot':
      return (await import('./spot')).createSpot;
    case 'lightbox':
      return (await import('./lightbox')).createLightbox;
    case 'underdome':
      return (await import('./underdome')).createUnderdome;
    case 'catwalk':
      return (await import('./catwalk')).createCatwalk;
  }
}
