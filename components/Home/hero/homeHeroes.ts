interface HomeHero {
  readonly label: string;
  /** Sits in the left column, with Activity beside it from the top, rather than across the page. */
  readonly inColumn?: boolean;
}

/** The signed-out hero's variations, to agree on one: `/?hero=centered`. The first is today's. */
export const HOME_HEROES = {
  question: { label: 'The question' },
  'ask-answer': { label: 'Ask & answer' },
  doors: { label: 'Two doors' },
  live: { label: 'Live numbers' },
  centered: { label: 'Centered' },
  column: { label: 'Beside Activity', inColumn: true },
  toggle: { label: 'Fund or apply', inColumn: true },
} as const satisfies Record<string, HomeHero>;

export type HomeHeroKey = keyof typeof HOME_HEROES;

export const DEFAULT_HOME_HERO: HomeHeroKey = 'question';

export const isHomeHeroKey = (key: string | undefined): key is HomeHeroKey =>
  key != null && Object.hasOwn(HOME_HEROES, key);

export const heroSitsInColumn = (key: HomeHeroKey): boolean =>
  (HOME_HEROES[key] as HomeHero).inColumn === true;
