/** The visitor's headline, in two parts: the plain lead and the emphasised end. */
interface HomeHeadline {
  readonly lead: string;
  readonly em: string;
}

/** Headlines to choose from (`/?headline=ask`); the first is the one shown. */
export const HOME_HEADLINES = {
  meet: { lead: 'Where funders and scientists', em: 'meet.' },
  ask: { lead: 'Funders ask.', em: 'Scientists answer.' },
  bring: { lead: 'Bring a question.', em: 'Or bring the answer.' },
  'fund-or-funded': { lead: 'Fund science.', em: 'Or get funded to do it.' },
  'gets-funded': { lead: 'Where research', em: 'gets funded.' },
} as const satisfies Record<string, HomeHeadline>;

export type HomeHeadlineKey = keyof typeof HOME_HEADLINES;

export const DEFAULT_HOME_HEADLINE: HomeHeadlineKey = 'meet';

export const isHomeHeadlineKey = (key: string | undefined): key is HomeHeadlineKey =>
  key != null && Object.hasOwn(HOME_HEADLINES, key);
