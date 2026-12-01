import type { HeroStart } from './scene';

/**
 * The hero's candidate figures. One is the page's own (`DEFAULT_HERO`); the
 * rest are for design review: `/lostlight/heroes` shows them side by side,
 * and `/lostlight?design=1&hero=<id>` puts one on the page. Once one is
 * chosen, the others and this choice can go.
 */
export const HERO_IDS = [
  'domes',
  'divide',
  'trails',
  'orbit',
  'drawer',
  'darkroom',
  'assistant',
  'hilltop',
  'poster',
  'blink',
  'planisphere',
  'cyanotype',
  'engraving',
  'geometric',
  'plate',
  'television',
  'arcade',
  'spot',
  'diorama',
  'board',
  'cartoon',
  'lightbox',
  'underdome',
  'catwalk',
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
  domes: {
    letter: 'Now',
    name: 'Domes',
    idea: 'Observatory domes under a turning sky; the open one’s telescope follows nine glints.',
    pointer: 'Aims the telescope; resting on the sky brings the next glints there.',
  },
  divide: {
    letter: 'A',
    name: 'Then and now',
    idea: 'One sky split in two: 1950 on one side, clean but for nine glints; today on the other, crossed by satellites.',
    pointer: 'Drags the line between the two skies.',
  },
  trails: {
    letter: 'B',
    name: 'Long exposure',
    idea: 'A telescope’s long exposure: the stars draw arcs about the pole, and the nine flashes stay points.',
    pointer: 'Sets how long the shutter has been open.',
  },
  orbit: {
    letter: 'C',
    name: 'In the sunlight',
    idea: 'Earth from high above, half in night; something flat in orbit glints only where the sun reaches it.',
    pointer: 'Moves the object along its orbit, into and out of Earth’s shadow.',
  },
  drawer: {
    letter: 'D',
    name: 'The archive',
    idea: 'A drawer of old glass plates under a desk lamp; one lifted to the light shows its sky and nine points.',
    pointer: 'Lifts the plate under it to the lamp.',
  },
  darkroom: {
    letter: 'E',
    name: 'Darkroom',
    idea: 'A plate developing in a tray under a red safelight: stars come up, then nine points no other plate has.',
    pointer: 'Rocks the tray, and the developer washes over the plate.',
  },
  assistant: {
    letter: 'F',
    name: 'Night assistant',
    idea: 'Inside the dome in 1950: an observer in a coat by a great riveted telescope, a red lamp, and the Milky Way in the open slit.',
    pointer: 'Turns the dome and the telescope to where it points.',
  },
  hilltop: {
    letter: 'G',
    name: 'Hilltop, 1950',
    idea: 'Two people on a hill beside an old car, under a sky with nothing in orbit, watching nine points of light go by.',
    pointer: 'One of them points where it points, and a glint follows.',
  },
  poster: {
    letter: 'H',
    name: 'Mid-century print',
    idea: 'The observatory on its mountain as a 1950s screen print: flat bands of dusk, rays behind the peak, grain.',
    pointer: 'Moves the night on: dusk deepens, the stars come out, then the nine points.',
  },
  blink: {
    letter: 'I',
    name: 'Blink comparator',
    idea: 'The brass instrument astronomers used to compare two plates of one sky; the nine points blink on one and not the other.',
    pointer: 'Blinks between the two plates.',
  },
  planisphere: {
    letter: 'J',
    name: 'Star wheel',
    idea: 'A worn 1950s cardboard star wheel; turn it to a night in 1950 and the nine points appear in its window.',
    pointer: 'Turns the wheel.',
  },
  cyanotype: {
    letter: 'K',
    name: 'Cyanotype',
    idea: 'The sky as a sun print: Prussian blue paper, white stars and a white line drawing of the telescope, the nine points exposed last.',
    pointer: 'Exposes the paper where it passes, and the image comes up.',
  },
  engraving: {
    letter: 'L',
    name: 'Engraving',
    idea: 'An observatory and its sky cut as a fine line engraving, all hatching and cross-hatching, like a plate in an old atlas.',
    pointer: 'A reading glass over the engraving; under it, the nine points.',
  },
  geometric: {
    letter: 'M',
    name: 'Swiss geometric',
    idea: 'Mid-century modernist shapes on a grid: a half circle of a dome, a bar of a telescope, a disc of sky, nine circles in a row.',
    pointer: 'Turns the disc of sky; the nine circles light as it lines up.',
  },
  plate: {
    letter: 'N',
    name: 'The plate',
    idea: 'One glass plate, lit like a product shot: thick glass, a bevelled edge, the 1950 sky in its emulsion and nine points.',
    pointer: 'Tilts the plate in the light.',
  },
  television: {
    letter: 'O',
    name: 'On the set',
    idea: 'A 1950s television in a dark room, its round-cornered screen showing the night sky in grey scan lines, the nine points flickering.',
    pointer: 'Turns the tuning dial: static clears into the picture.',
  },
  arcade: {
    letter: 'P',
    name: 'Pixel arcade',
    idea: 'A pixel-art night over a pixel observatory, played like an arcade game: flashes pop in the sky and the score counts the nine.',
    pointer: 'Moves the crosshair; a click or tap catches a flash.',
  },
  spot: {
    letter: 'Q',
    name: 'Spot the difference',
    idea: 'Two plates of one sky, 1950 and later, as a puzzle game: find the nine points the later plate does not have.',
    pointer: 'Tap a point that is only on the 1950 plate to circle it.',
  },
  diorama: {
    letter: 'R',
    name: 'Island observatory',
    idea: 'A low-poly isometric island floating in the night, with an observatory on top, like a puzzle game level.',
    pointer: 'Tap the dome: it turns, opens and the telescope finds the nine.',
  },
  board: {
    letter: 'S',
    name: 'Board game',
    idea: 'The challenge as a tabletop game: a board path from an old plate to the prize, a pawn, dice and star tokens.',
    pointer: 'Tap to roll; the pawn moves along the path.',
  },
  cartoon: {
    letter: 'T',
    name: 'Cartoon telescope',
    idea: 'A chunky, bouncy cartoon telescope on a hill, in the style of a casual mobile game, that snaps plates of the sky.',
    pointer: 'Aims the telescope; tap to take a plate, and it pops out with what it caught.',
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

export const DEFAULT_HERO: HeroId = 'domes';

export function parseHero(value: string | string[] | undefined | null): HeroId {
  return typeof value === 'string' && (HERO_IDS as readonly string[]).includes(value)
    ? (value as HeroId)
    : DEFAULT_HERO;
}

/** Loads a figure's drawing code, on its own, when the hero needs it. */
export async function loadHero(id: HeroId): Promise<HeroStart> {
  switch (id) {
    case 'domes':
      return (await import('./hero')).createHero;
    case 'divide':
      return (await import('./divide')).createDivide;
    case 'trails':
      return (await import('./trails')).createTrails;
    case 'orbit':
      return (await import('./orbit')).createOrbit;
    case 'drawer':
      return (await import('./drawer')).createDrawer;
    case 'darkroom':
      return (await import('./darkroom')).createDarkroom;
    case 'assistant':
      return (await import('./assistant')).createAssistant;
    case 'hilltop':
      return (await import('./hilltop')).createHilltop;
    case 'poster':
      return (await import('./poster')).createPoster;
    case 'blink':
      return (await import('./blink')).createBlink;
    case 'planisphere':
      return (await import('./planisphere')).createPlanisphere;
    case 'cyanotype':
      return (await import('./cyanotype')).createCyanotype;
    case 'engraving':
      return (await import('./engraving')).createEngraving;
    case 'geometric':
      return (await import('./geometric')).createGeometric;
    case 'plate':
      return (await import('./plate')).createPlate;
    case 'television':
      return (await import('./television')).createTelevision;
    case 'arcade':
      return (await import('./arcade')).createArcade;
    case 'spot':
      return (await import('./spot')).createSpot;
    case 'diorama':
      return (await import('./diorama')).createDiorama;
    case 'board':
      return (await import('./board')).createBoard;
    case 'cartoon':
      return (await import('./cartoon')).createCartoon;
    case 'lightbox':
      return (await import('./lightbox')).createLightbox;
    case 'underdome':
      return (await import('./underdome')).createUnderdome;
    case 'catwalk':
      return (await import('./catwalk')).createCatwalk;
  }
}
