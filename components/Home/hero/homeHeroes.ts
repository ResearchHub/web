/** The signed-out hero's variations, to agree on one: `/?hero=doors`. The first is today's. */
export const HOME_HEROES = {
  question: 'The question',
  'ask-answer': 'Ask & answer',
  doors: 'Two doors',
  live: 'Live numbers',
} as const;

export type HomeHeroKey = keyof typeof HOME_HEROES;

export const DEFAULT_HOME_HERO: HomeHeroKey = 'question';

export const isHomeHeroKey = (key: string | undefined): key is HomeHeroKey =>
  key != null && Object.hasOwn(HOME_HEROES, key);
