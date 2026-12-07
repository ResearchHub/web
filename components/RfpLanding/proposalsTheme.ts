import type { CSSProperties } from 'react';

/** The id of the proposals section further down the page. */
export const PROPOSALS_ANCHOR = 'proposals';

/** The colour names the proposals pieces use, each mapped to one of the page's own CSS values. */
export type ProposalsTheme = Record<
  'text' | 'text-rgb' | 'soft' | 'mute' | 'line' | 'line-2' | 'accent' | 'ground-2',
  string
>;

const NAMES: (keyof ProposalsTheme)[] = [
  'text',
  'text-rgb',
  'soft',
  'mute',
  'line',
  'line-2',
  'accent',
  'ground-2',
];

/**
 * The page's colours under the names the proposals pieces use (`--rp-*`).
 * A page built with the `rfp-landing-page` skill passes its CSS prefix (its
 * colours are all `--<prefix>-text`, `--<prefix>-soft`, ...); a page named
 * otherwise passes a map.
 */
export function themeStyle(theme: string | ProposalsTheme): CSSProperties {
  return Object.fromEntries(
    NAMES.map((name) => [
      `--rp-${name}`,
      typeof theme === 'string' ? `var(--${theme}-${name})` : theme[name],
    ])
  ) as CSSProperties;
}
