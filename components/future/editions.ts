const originalExamples = [
  'Homes that grow their own energy.',
  'A treatment for every rare disease.',
  'An ocean that can heal itself.',
] as const;

interface Plate {
  number: string;
  title: string;
  path: string;
  medium: string;
  opening: string;
  art: string;
  reveal: string;
  // The first three build the artwork; the empty input cycles through all examples.
  examples: readonly [string, string, string, ...string[]];
}

export const plates = {
  orbit: {
    number: '01',
    title: 'Outer orbit',
    path: '/future/orbit',
    medium: 'Orbital study',
    opening: 'An unfinished world, waiting.',
    art: 'Layers of blue rings gather around a planet.',
    reveal: 'Your idea lights the rim of the planet in gold.',
    examples: originalExamples,
  },
  atlas: {
    number: '02',
    title: 'Terra incognita',
    path: '/future/atlas',
    medium: 'Polar survey',
    opening: 'An unfinished world, waiting.',
    art: 'Blue coastlines appear on an unfinished polar atlas.',
    reveal: 'Your idea charts the last island in gold.',
    examples: originalExamples,
  },
  constellation: {
    number: '03',
    title: 'Star sail',
    path: '/future',
    medium: 'Celestial chart',
    opening: 'An unfinished world, waiting.',
    art: 'Blue sails unfold on a vessel drawn as a constellation.',
    reveal: 'Your idea lights the masthead star in gold.',
    examples: [
      'Clean water for everyone.',
      'Longer, healthier lives.',
      'Cities powered by clean energy.',
      'Fresh food in every neighborhood.',
      'A chance for anyone to explore space.',
    ],
  },
  bloom: {
    number: '04',
    title: 'Night bloom',
    path: '/future/bloom',
    medium: 'Botanical cyanotype',
    opening: 'A flower, just beginning to open.',
    art: 'Translucent blue petals unfold on a single flower.',
    reveal: 'Your idea opens the flower’s final petal in gold.',
    examples: [
      'A seed library on every block.',
      'Schoolyards cooled by living shade.',
      'Night gardens alive with pollinators.',
    ],
  },
  keystone: {
    number: '05',
    title: 'Keystone',
    path: '/future/keystone',
    medium: 'Architectural study',
    opening: 'The outline of a place to come.',
    art: 'A blue arch takes shape inside its architectural drawing.',
    reveal: 'Your idea sets a gold keystone into the crown of the arch.',
    examples: [
      'A workshop anyone can walk into.',
      'Concrete that locks away carbon.',
      'Homes that stay cool without power.',
    ],
  },
  tide: {
    number: '06',
    title: 'Turning tide',
    path: '/future/tide',
    medium: 'Ocean woodcut',
    opening: 'One long swell, still gathering.',
    art: 'Bands of blue ink build a single curling wave.',
    reveal: 'Your idea gilds the crest of the wave.',
    examples: [
      'Reefs loud with life again.',
      'Drinking water from a sea breeze.',
      'A river my kids can swim in.',
    ],
  },
  city: {
    number: '07',
    title: 'Blue Hour',
    path: '/future/city',
    medium: 'City of light',
    opening: 'A city on the edge of morning.',
    art: 'Blue light spreads across a waterfront city, from its skybridges and terraces to a tower with an empty beacon.',
    reveal: 'Your idea lights the rooftop beacon in gold above the blue city.',
    examples: [
      'A city everyone can get around.',
      'Green space in every neighborhood.',
      'Clean energy for every home.',
      'Clear air in every city.',
      'More room for discovery.',
    ],
  },
  neon: {
    number: '08',
    title: 'Neon Skyway',
    path: '/future/neon',
    medium: 'Night flight',
    opening: 'Above the rooftops, the night is wide open.',
    art: 'Two flying cars hover above a winding blue skyway between neon towers. The nearer car has an empty drive core.',
    reveal: 'Your idea ignites the lead flying car’s drive core in gold above the neon city.',
    examples: [
      'A better way to get across town.',
      'More time with the people we love.',
      'Clean energy everywhere.',
      'A quieter city at night.',
      'A chance to see more of the world.',
    ],
  },
} as const satisfies Record<string, Plate>;

export type Edition = keyof typeof plates;
