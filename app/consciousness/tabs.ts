/**
 * The page's three parts, each with its own address so any of them can be
 * shared: the call itself, people's theories of consciousness, and the
 * proposals. Activity is docked beside the call on wide screens; phones,
 * with no room for that, get it as a fourth tab.
 */
export const TAB_IDS = ['call', 'theories', 'proposals', 'activity'] as const;
export type TabId = (typeof TAB_IDS)[number];

const BASE = '/consciousness';

export const TAB_LABELS: Record<TabId, string> = {
  call: 'The call',
  theories: 'Theories',
  proposals: 'Proposals',
  activity: 'Activity',
};

export function tabHref(tab: TabId): string {
  return tab === 'call' ? BASE : `${BASE}/${tab}`;
}

/** The tab an address asks for (the route's `[[...tab]]` segments), or null when there is none such. */
export function parseTab(segments: string[] | undefined): TabId | null {
  if (!segments || segments.length === 0) return 'call';
  const [segment] = segments;
  return segments.length === 1 && TAB_IDS.includes(segment as TabId) && segment !== 'call'
    ? (segment as TabId)
    : null;
}

export function tabFromPath(pathname: string): TabId {
  const segments = pathname.slice(BASE.length).split('/').filter(Boolean);
  return parseTab(segments) ?? 'call';
}
