/** Ways to switch the visitor's hero between funders and scientists, to pick one: `/?switch=cards`. */
export const HOME_SIDE_SWITCHES = {
  underline: 'Underlined tabs',
  cards: 'Choice cards',
  sentence: 'Sentence',
  link: 'Link under the box',
} as const;

export type HomeSideSwitchKey = keyof typeof HOME_SIDE_SWITCHES;

export const DEFAULT_HOME_SIDE_SWITCH: HomeSideSwitchKey = 'underline';

export const isHomeSideSwitchKey = (key: string | undefined): key is HomeSideSwitchKey =>
  key != null && Object.hasOwn(HOME_SIDE_SWITCHES, key);
