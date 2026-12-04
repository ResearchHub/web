import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); the
 * others are for design review: `/megaliths/heroes` shows them side by side
 * at a desktop and a phone size, and `/megaliths?hero=<id>` puts one on the
 * page with a switcher. Production always shows the page's own.
 *
 * Each option is its own file and imports only the shared `paint.ts` and
 * `scene.ts`. Once one is chosen, make it `DEFAULT_HERO` and delete the rest
 * (see `references/hero-options.md` in the skill).
 */
export const HERO_IDS = [
  'joint',
  'pasts',
  'raking',
  'inside',
  'wipe',
  'rewind',
  'capstone',
  'greatstone',
  'interlock',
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
  joint: {
    letter: 'A',
    name: 'The joint',
    idea: 'A fitted Cusco wall; one block at a time draws out of its socket, and a green line sweeps the hidden faces that met inside the joint.',
    pointer:
      'The block under the cursor draws out and stays out; it slides home when the cursor leaves.',
  },
  pasts: {
    letter: 'B',
    name: 'Two pasts',
    idea: 'Two identical blocks on the Giza plateau: one is poured into a timber form, the other split out of bedrock, and both end the same.',
    pointer:
      'Hover a block to replay its past: the cast one fills its form, the carved one sheds its rock.',
  },
  raking: {
    letter: 'C',
    name: 'Raking light',
    idea: 'A Pumapunku block on the altiplano at dawn; low light rakes across it and shows the marks on its faces, in green.',
    pointer:
      'The cursor moves the sun: the lower and more sideways the light, the more marks it shows.',
  },
  inside: {
    letter: 'D',
    name: 'Inside the stone',
    idea: 'One block on the Giza plateau under a lens: the left half shows bedded stone with shells lying flat, as carved; the right, crushed pieces at every angle with air bubbles, as cast.',
    pointer:
      'The lens follows the cursor over the block; across the middle it shows both answers side by side.',
  },
  wipe: {
    letter: 'E',
    name: 'Quarry or form',
    idea: 'One block, two worlds split by a line: on one side it is still being cut from bedrock, its layers running on into the quarry face; on the other it stands in a struck timber form, the boards printed on it.',
    pointer: 'The cursor moves the line, showing more of either world.',
  },
  rewind: {
    letter: 'F',
    name: 'Rewind',
    idea: 'One finished block and a track under it: one way runs its past back to an outcrop of layered bedrock, the other back through its form to a heap of crushed stone and a jar of binder.',
    pointer: 'The cursor scrubs the track, back into either past.',
  },
  capstone: {
    letter: 'G',
    name: 'The last stone',
    idea: 'The top of a Giza pyramid, high over the desert, with someone on a ledge for scale: the white capstone comes down, its tenon finds the socket, and the joint round its foot lights green.',
    pointer:
      'Up and down over the figure the cursor raises and lowers the capstone; across, it swings it off the socket.',
  },
  greatstone: {
    letter: 'H',
    name: 'The great stone',
    idea: 'A Sacsayhuamán terrace wall with someone at its foot: its largest stone stands out of its socket, and as it comes back each of the socket’s many edges, each a neighbour’s, lights green.',
    pointer:
      'Over the wall the stone follows the cursor; brought near its socket, it is drawn in and sits home.',
  },
  interlock: {
    letter: 'I',
    name: 'Interlocking',
    idea: 'A course of Pumapunku andesite on the high plain, joined by stepped, angled profiles: the last block slides in round the tongue it must take, and a metal cramp settles into the slot across the joint.',
    pointer: 'Across the figure the cursor slides the last block out and in.',
  },
};

export const DEFAULT_HERO: HeroId = 'joint';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'joint':
      return (await import('./joint')).createHero;
    case 'pasts':
      return (await import('./pasts')).createHero;
    case 'raking':
      return (await import('./raking')).createHero;
    case 'inside':
      return (await import('./inside')).createHero;
    case 'wipe':
      return (await import('./wipe')).createHero;
    case 'rewind':
      return (await import('./rewind')).createHero;
    case 'capstone':
      return (await import('./capstone')).createHero;
    case 'greatstone':
      return (await import('./greatstone')).createHero;
    case 'interlock':
      return (await import('./interlock')).createHero;
  }
}
