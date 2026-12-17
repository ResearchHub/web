import type { CSSProperties } from 'react';

/**
 * The colour names the tabs, the activity and the discussion use (`--rt-*`),
 * each mapped to one of the page's own CSS values.
 */
export type RfpTabsTheme = Record<
  | 'ground'
  | 'ground-rgb'
  /** The surface the activity and the composer sit on, a step off the ground. */
  | 'panel'
  | 'text'
  | 'text-rgb'
  | 'soft'
  | 'mute'
  | 'line'
  | 'line-2'
  /** The filled button, and what is written on it. */
  | 'accent'
  | 'on-accent'
  /** Link underlines and hovers: the page's quieter mark. */
  | 'mark'
  /** The pulsing "live" dot beside Activity. */
  | 'live'
  /** The marks on an activity face: money given, a proposal sent. */
  | 'money'
  | 'proposal'
  /** The corners of buttons and fields: a pill, or the page's squarer edge. */
  | 'radius',
  string
> & {
  /** The discussion's writing box and fields, when not the panel (/consciousness: white). */
  field?: string;
};

const NAMES = [
  'ground',
  'ground-rgb',
  'panel',
  'text',
  'text-rgb',
  'soft',
  'mute',
  'line',
  'line-2',
  'accent',
  'on-accent',
  'mark',
  'live',
  'money',
  'proposal',
  'radius',
] as const satisfies readonly (keyof RfpTabsTheme)[];

/**
 * A page built with the `rfp-landing-page` skill names its colours
 * `--<prefix>-ground`, `--<prefix>-text`, ...; this is how they map.
 */
function fromPrefix(p: string): RfpTabsTheme {
  return {
    ground: `var(--${p}-ground)`,
    'ground-rgb': `var(--${p}-ground-rgb)`,
    // A little of the ground in white: lighter than the page, and of it.
    panel: `color-mix(in srgb, var(--${p}-ground) 30%, #fff)`,
    text: `var(--${p}-text)`,
    'text-rgb': `var(--${p}-text-rgb)`,
    soft: `var(--${p}-soft)`,
    mute: `var(--${p}-mute)`,
    line: `var(--${p}-line)`,
    'line-2': `var(--${p}-line-2)`,
    accent: `var(--${p}-accent)`,
    'on-accent': `var(--${p}-on-accent)`,
    mark: `var(--${p}-mark)`,
    // "Open" is one of the accent's own places, and live is the same claim.
    live: `var(--${p}-accent)`,
    money: `var(--${p}-mark)`,
    proposal: `var(--${p}-soft)`,
    radius: '9999px',
  };
}

/**
 * The page's colours under the names the tabs use. A page built with the
 * skill passes its CSS prefix; a page named otherwise passes a full map.
 */
export function tabsThemeStyle(theme: string | RfpTabsTheme): CSSProperties {
  const values = typeof theme === 'string' ? fromPrefix(theme) : theme;
  return {
    ...Object.fromEntries(NAMES.map((name) => [`--rt-${name}`, values[name]])),
    '--rt-field': values.field ?? values.panel,
  } as CSSProperties;
}
