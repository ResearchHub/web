import { SEARCH_HISTORY_KEY } from '@/utils/searchHistory';

/** Content types `buildWorkUrl` has pages for; other papers are not listed. */
const LISTED_CONTENT_TYPES = [
  'post',
  'paper',
  'preregistration',
  'question',
  'discussion',
  'funding_request',
];

/** The most rows any Recently visited section shows. */
const MAX_ROWS = 6;

/**
 * Runs in the page before it is painted, so it must stand alone: it is sent as
 * source text and may use only its arguments and browser globals. Counts the
 * visits `useRecentlyVisited` would list, give or take its exact link checks.
 */
function markRecentlyVisited(key: string, contentTypes: string[], max: number) {
  try {
    const visits = JSON.parse(localStorage.getItem(key) || '[]');
    const seen: Record<string, boolean> = {};
    let count = 0;
    for (let i = 0; i < visits.length && count < max; i++) {
      const visit = visits[i];
      if (!visit || visit.id == null) continue;
      if (typeof visit.displayName !== 'string' || !visit.displayName.trim()) continue;
      const kind =
        visit.entityType === 'post'
          ? 'post'
          : visit.entityType === 'paper' && contentTypes.indexOf(visit.contentType || 'paper') >= 0
            ? visit.contentType || 'paper'
            : null;
      if (!kind || seen[kind + visit.id]) continue;
      seen[kind + visit.id] = true;
      count++;
    }
    if (count) document.documentElement.setAttribute('data-recently-visited', String(count));
  } catch {
    // No storage, or history that does not parse: the section stays hidden.
  }
}

const SCRIPT = `(${markRecentlyVisited.toString()})(${JSON.stringify(SEARCH_HISTORY_KEY)},${JSON.stringify(LISTED_CONTENT_TYPES)},${MAX_ROWS})`;

/**
 * Puts `<html data-recently-visited="N">` on the page before the first paint,
 * N being how many documents from this browser's visit history the Recently
 * visited section can list. The section's skeleton is server-rendered and
 * replaced after hydration; rules in `globals.css` hide it when there is no
 * history and draw only N rows when there is some, so the column below it does
 * not move when the real section (or nothing) takes its place.
 * Server-only: it belongs in the root layout's `<head>`.
 */
export function RecentlyVisitedScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
