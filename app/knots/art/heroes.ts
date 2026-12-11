import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); the
 * rest are for design review: `/knots/heroes` shows them side by side, and
 * `/knots?design=1&hero=<id>` puts one on the page. Once one is chosen, the
 * others and this choice can go.
 */
export const HERO_IDS = ['fibres', 'thermogram', 'roller', 'trace', 'knot'] as const;
export type HeroId = (typeof HERO_IDS)[number];

/**
 * How the hero is composed on wide screens: `centre` sets the text in the
 * middle with the figure all around it; `split` sets the text left and the
 * figure right; `band` sets the text in the middle and the figure along the
 * bottom. On phones the figure is always above the text.
 */
export type HeroLayout = 'centre' | 'split' | 'band';

export interface HeroInfo {
  letter: string;
  name: string;
  /** What the figure is, in a line. */
  idea: string;
  /** What it gets across, and what it costs. */
  note: string;
  layout: HeroLayout;
}

export const HEROES: Record<HeroId, HeroInfo> = {
  fibres: {
    letter: 'A',
    name: 'Fibres',
    idea: 'Tissue from above: a field of fibres, drawn tight into knots that let go.',
    note: 'The most atmospheric, and the most abstract. It reads as a mood before it reads as a body.',
    layout: 'centre',
  },
  thermogram: {
    letter: 'B',
    name: 'Thermogram',
    idea: 'A back, as a thermal camera would show it. Knots are cold spots that flood warm.',
    note: 'The most literal: a body, where knots gather, and warmth returning. It leans toward the blood-flow accounts.',
    layout: 'split',
  },
  roller: {
    letter: 'C',
    name: 'Roller',
    idea: 'Tissue in section, and a roller you move yourself. Knots let go as it passes.',
    note: 'It answers the headline directly, and the visitor does the rolling. Quieter than the others at first glance.',
    layout: 'band',
  },
  trace: {
    letter: 'D',
    name: 'The missing recording',
    idea: 'An instrument’s trace up to the moment of release, then seven predictions fanning out.',
    note: 'It puts the scientific gap first: seven accounts, no recording. It speaks to researchers more than to the body.',
    layout: 'band',
  },
  knot: {
    letter: 'E',
    name: 'One knot',
    idea: 'A single rope of strands tied in a knot, which loosens into straight warm lines.',
    note: 'The boldest and quickest to read as “knot”. It is a figure of speech: the knots meant here are not tied.',
    layout: 'split',
  },
};

export const DEFAULT_HERO: HeroId = 'thermogram';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'thermogram':
      return (await import('./thermogram')).createThermogram;
    case 'roller':
      return (await import('./roller')).createRoller;
    case 'trace':
      return (await import('./trace')).createTrace;
    case 'knot':
      return (await import('./rope')).createRope;
    case 'fibres': {
      const { createField } = await import('./field');
      // The fibres hold no scripted moment: asked for one, they draw their still.
      return (canvas, options) =>
        createField(canvas, { ...options, still: options.still || options.at != null });
    }
  }
}
