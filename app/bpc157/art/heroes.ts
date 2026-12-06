import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); any
 * others are for design review: `/bpc157/heroes` shows them side by side
 * at a desktop and a phone size, and `/bpc157?hero=<id>` puts one on the
 * page with a switcher. Production always shows the page's own.
 *
 * To offer another: write it in its own file beside `hero.ts` (it exports
 * `createHero` and fits the same space), then add its id, its entry and its
 * import here. Once one is chosen, make it `DEFAULT_HERO` and delete the
 * rest (see `references/hero-options.md` in the skill).
 */
export const HERO_IDS = ['balance', 'rats', 'leg', 'vials', 'steady', 'mobile', 'seesaw'] as const;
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
  balance: {
    letter: 'A',
    name: 'The balance',
    idea: 'A steel two-pan balance on a lab bench weighs Benefits against Risks, with a vial of BPC-157 glowing at its foot; each pan is a deep bowl with its name engraved across the front and holds four steel weights with knobs, and the beam rocks gently from side to side without settling.',
    pointer:
      'Hover or tap a pan and it presses down a little, rising back when the cursor leaves; hover the vial and the peptide glows brighter.',
  },
  rats: {
    letter: 'B',
    name: 'Two rats',
    idea: 'Two porcelain rats with bandaged hind legs run in matching wheels on a lab bench, one given BPC-157 and one a control; a dial at each hub counts how far, and the dosed rat tends to get a little further, by a margin that changes each round.',
    pointer:
      'Hover or tap a wheel and its rat perks up and runs at once while its dial counts from zero; the other stays calm. Hover the vial and the peptide glows brighter.',
  },
  leg: {
    letter: 'C',
    name: 'The glass leg',
    idea: 'A frosted-glass lower leg on a plinth, its Achilles tendon torn, stands beside a glowing vial of BPC-157; warm light leaves the vial and the tear knits closed, then the mend thickens into a scar and a few small red vessels grow from it before it eases back.',
    pointer:
      'Hover or tap the leg and the peptide goes to the tear at once and the repair runs; hover the vial and it glows and sends the peptide.',
  },
  vials: {
    letter: 'D',
    name: 'What is in the vial',
    idea: 'Three vials labelled BPC-157 stand on an inspection light box; in turn the light shows what is really inside (one clear amber, one cloudy with flecks settled at the bottom, one pale and thin), then all three light together and go back to looking alike.',
    pointer:
      'Hover or tap a vial and it lifts and lights at once, staying lit a few seconds after the cursor leaves; lifting the cloudy one stirs its flecks, which settle slowly.',
  },
  steady: {
    letter: 'E',
    name: 'A steadier balance',
    idea: 'The balance as a heavy instrument: a fitted steel case of weights sits open on the bench, and one at a time a weight rises from its slot, arcs over and is set down softly in the Benefits or Risks pan; the beam leans slowly with no bounce and the needle reads it, it comes to rest level, then the weights go home to the case one by one.',
    pointer:
      'Hover or tap a pan and it presses down a little at once while the next weight from the case travels to it; hover the case and its weights lift in their slots; hover the vial and the peptide glows brighter.',
  },
  mobile: {
    letter: 'F',
    name: 'The mobile',
    idea: 'A mobile of steel wire and frosted-glass and steel discs hangs before the window from a vial of BPC-157, Benefits (discs etched +) on one side and Risks (etched −) on the other; it turns slowly, and now and then a disc swells and its arm tips softly that way, then one on the other side swells and it comes back towards level.',
    pointer:
      'Moving across the figure stirs the air and turns the mobile with the cursor; hovering a disc lights and swells it at once, tipping its arm; hovering the vial makes the peptide glow brighter.',
  },
  seesaw: {
    letter: 'G',
    name: 'The see-saw',
    idea: 'A heavy steel lever balances on the knife edge of a slender A-frame on a lab bench, its ends named Benefits and Risks, with a glass bead of glowing BPC-157 rolling on it and a vial of BPC-157 beside the stand; the lever deliberates, leaning one way so the bead rolls that way, then back, and every cycle comes level with the bead resting in a notch at the centre.',
    pointer:
      'Move along the beam and it leans towards that end, so the bead rolls to where you point; let go and the lever brings it home to the middle. Hover the bead or the vial and the peptide glows brighter.',
  },
};

export const DEFAULT_HERO: HeroId = 'balance';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'balance':
      return (await import('./hero')).createHero;
    case 'rats':
      return (await import('./rats')).createHero;
    case 'leg':
      return (await import('./leg')).createHero;
    case 'vials':
      return (await import('./vials')).createHero;
    case 'steady':
      return (await import('./steady')).createHero;
    case 'mobile':
      return (await import('./mobile')).createHero;
    case 'seesaw':
      return (await import('./seesaw')).createHero;
  }
}
