/**
 * An RFP landing page's tabs, each with its own address so any of them can be
 * shared: the call itself, an optional tab where anyone can write (comments on
 * the RFP post: "Discussion", or a name of the page's own such as
 * /consciousness's "Theories"), and the proposals. Activity is docked beside
 * the call on wide screens; phones, with no room for that, get it as a last
 * tab.
 *
 * Plain data and plain functions, so a server page and the client tabs read
 * the same config.
 */
export const RFP_TAB_IDS = ['call', 'discussion', 'proposals', 'activity'] as const;
export type RfpTabId = (typeof RFP_TAB_IDS)[number];

export interface RfpTabsConfig {
  /** The page's own route: "/knots". */
  base: string;
  /** The tab anyone can write in, or null for none. */
  discussion: { segment: string; label: string } | null;
  /**
   * The proposals tab's name, for a call with a word of its own for them
   * ("Submissions"). Its address stays /<slug>/proposals.
   */
  proposalsLabel?: string;
}

/** The plain discussion tab, at /<slug>/discussion. */
export const DISCUSSION_TAB: NonNullable<RfpTabsConfig['discussion']> = {
  segment: 'discussion',
  label: 'Discussion',
};

const LABELS: Record<Exclude<RfpTabId, 'discussion'>, string> = {
  call: 'The call',
  proposals: 'Proposals',
  activity: 'Activity',
};

/** The page's tabs, in order. */
export function rfpTabIds(config: RfpTabsConfig): RfpTabId[] {
  return RFP_TAB_IDS.filter((id) => id !== 'discussion' || config.discussion != null);
}

export function rfpTabLabel(config: RfpTabsConfig, id: RfpTabId): string {
  if (id === 'discussion') return config.discussion?.label ?? '';
  if (id === 'proposals') return config.proposalsLabel ?? LABELS.proposals;
  return LABELS[id];
}

function segmentOf(config: RfpTabsConfig, id: RfpTabId): string {
  if (id === 'call') return '';
  return id === 'discussion' ? (config.discussion?.segment ?? 'discussion') : id;
}

export function rfpTabHref(config: RfpTabsConfig, id: RfpTabId): string {
  const segment = segmentOf(config, id);
  return segment ? `${config.base}/${segment}` : config.base;
}

/** The tab an address asks for (the route's `[[...tab]]` segments), or null when there is none such. */
export function parseRfpTab(
  config: RfpTabsConfig,
  segments: string[] | undefined
): RfpTabId | null {
  if (!segments || segments.length === 0) return 'call';
  if (segments.length !== 1) return null;
  return (
    rfpTabIds(config).find((id) => id !== 'call' && segmentOf(config, id) === segments[0]) ?? null
  );
}

export function rfpTabFromPath(config: RfpTabsConfig, pathname: string): RfpTabId {
  const segments = pathname.slice(config.base.length).split('/').filter(Boolean);
  return parseRfpTab(config, segments) ?? 'call';
}

/**
 * Marks a button the pinned bar repeats: the hero's, and the first button on
 * the Proposals tab. The bar waits until the one on screen has scrolled away
 * (`useActionDock`).
 */
export const HERO_CTA_ATTR = 'data-rfp-hero-cta';
