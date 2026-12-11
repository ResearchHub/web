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
  'riso',
  'joint',
  'pasts',
  'raking',
  'inside',
  'wipe',
  'rewind',
  'capstone',
  'greatstone',
  'interlock',
  'ramp',
  'curved',
  'turn',
  'section',
  'rubbing',
  'scan',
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
  riso: {
    letter: 'P',
    name: 'Riso print',
    idea: 'A two-ink risograph print in purple and orange: the sun, a pyramid on the Giza plateau and a wall of fitted stones, each ink a touch off register, the grain re-rolling like stop-motion.',
    pointer: 'The cursor pulls the two inks apart.',
  },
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
  ramp: {
    letter: 'J',
    name: 'Up the ramp',
    idea: 'A Giza pyramid half built, with a mud-brick ramp banked against it: one block on a sledge climbs the ramp, crosses the working level and slides into the next place in the top course.',
    pointer: 'Across the figure the cursor moves the block up the ramp and into its place.',
  },
  curved: {
    letter: 'K',
    name: 'The curved wall',
    idea: 'The rounded end of a Coricancha temple wall in Cusco, seen from above: one block stands forward of its course, its face cut to the curve, and the curve, in green, runs on across it.',
    pointer: 'Lower over the figure the block comes forward; higher, it goes home.',
  },
  turn: {
    letter: 'L',
    name: 'Turn to fit',
    idea: 'A Cusco street wall with a stone of many angles held turned in front of its socket: as it turns true its edges and the socket’s line up in green, and at one angle only it slides home.',
    pointer: 'Across the figure the cursor turns the stone; near true, it is drawn home.',
  },
  section: {
    letter: 'M',
    name: 'The cut',
    idea: 'A fitted wall cut through level like an architect’s model, its top lifted clear: on the cut face the stones have other outlines, because each runs back into the wall in a shape of its own and fits all the way through. One stone is followed in green.',
    pointer: 'Up and down the cursor moves the cut; across, it picks the stone to follow.',
  },
  rubbing: {
    letter: 'N',
    name: 'The rubbing',
    idea: 'A sheet of paper taped over a fitted wall and rubbed with graphite: the stones’ grain comes up grey and every joint stays a clean line, in green, because there is no gap to press the paper into.',
    pointer:
      'Over the paper the cursor is the graphite and rubs where it goes; left alone, the stick works across the sheet in rows.',
  },
  scan: {
    letter: 'O',
    name: 'The scan',
    idea: 'Two stones that met in a joint, opened like a book: a scanning line sweeps out from the hinge across both faces and leaves their relief as contours, in green, the same on each, mirrored, because one face is the other’s negative.',
    pointer: 'Across the figure the cursor moves the scanning line out from the hinge or back.',
  },
};

export const DEFAULT_HERO: HeroId = 'riso';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: Exclude<HeroId, 'riso'>): Promise<HeroStart> {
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
    case 'ramp':
      return (await import('./ramp')).createHero;
    case 'curved':
      return (await import('./curved')).createHero;
    case 'turn':
      return (await import('./turn')).createHero;
    case 'section':
      return (await import('./section')).createHero;
    case 'rubbing':
      return (await import('./rubbing')).createHero;
    case 'scan':
      return (await import('./scan')).createHero;
  }
}
