const originalExamples = [
  'Homes that grow their own energy.',
  'A treatment for every rare disease.',
  'An ocean that can heal itself.',
] as const;

const medicineExamples = [
  'A cure for Alzheimer’s.',
  'Cancer caught years before it spreads.',
  'A treatment for every rare disease.',
  'New organs grown from your own cells.',
  'Antibiotics that outsmart resistance.',
  'Healthy lives well past 100.',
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
    path: '/future/star-sail',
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
    art: 'A blue arch spans a neon city. Tiny cars drift between the towers below its unfinished crest.',
    reveal: 'Your idea completes the arch with a gold span high above the neon city.',
    examples: [
      'A better way to get across town.',
      'More time with the people we love.',
      'Clean energy everywhere.',
      'A quieter city at night.',
      'A chance to see more of the world.',
    ],
  },
  harbor: {
    number: '09',
    title: 'Cloud Harbor',
    path: '/future/harbor',
    medium: 'Alpine architecture',
    opening: 'A harbor above the weather.',
    art: 'A crescent-shaped terrace reaches out over a sea of clouds. Blue light travels from its bridge to an open spillway.',
    reveal: 'Your idea opens a golden spillway, sending light down a waterfall into the clouds.',
    examples: medicineExamples,
  },
  garden: {
    number: '10',
    title: 'Pelagic Garden',
    path: '/future/garden',
    medium: 'Tidal conservatory',
    opening: 'A garden where the land gives way to sea.',
    art: 'Blue light follows the glass ribs of a spiral greenhouse above the ocean toward one empty pane at its heart.',
    reveal: 'Your idea lights the central glass pane of the ocean garden in gold.',
    examples: medicineExamples,
  },
  lift: {
    number: '11',
    title: 'Orbital Lift',
    path: '/future',
    medium: 'Orbital architecture',
    opening: 'One long ascent from the clouds.',
    art: 'A silver station circles a tether above the curve of Earth. Blue light follows the cable to a dark observation gallery.',
    reveal:
      'Your idea opens a golden observation gallery on the orbital station, high above Earth.',
    examples: medicineExamples,
  },
  earthport: {
    number: '12',
    title: 'Earthport',
    path: '/future/earthport',
    medium: 'Elevator terminus',
    opening: 'Every ascent starts in a neighborhood.',
    art: 'A waterfront city gathers around the twin pylons of a space elevator. Three districts light up below an unlit glass lobby.',
    reveal: 'Your idea fills the glass lobby with gold above the waterfront.',
    examples: medicineExamples,
  },
  rimlight: {
    number: '13',
    title: 'Rimlight',
    path: '/future/rimlight',
    medium: 'Lunar settlement',
    opening: 'A whole city built into the curve of a crater.',
    art: 'Blue galleries step down the walls of a lunar crater. A single tilted mirror waits above the terraces.',
    reveal: 'Your idea tips sunlight into the crater, lighting its civic mirror in gold.',
    examples: medicineExamples,
  },
  inward: {
    number: '14',
    title: 'Inward Sky',
    path: '/future/inward',
    medium: 'Cylinder habitat',
    opening: 'Across the river, the city becomes the sky.',
    art: 'Riverfront neighborhoods curve overhead inside an orbital habitat. Blue light reaches a missing panel in the daylight strip.',
    reveal:
      'Your idea lights the overhead panel in gold and casts morning light over the river city.',
    examples: medicineExamples,
  },
} as const satisfies Record<string, Plate>;

export type Edition = keyof typeof plates;
