/**
 * Where ResearchHub Recruiting lives. `/recruiting` itself is left for the
 * product's landing page; the tool is under `/recruiting/search`:
 *
 * - `/recruiting/search` — a new search (the centred chat box).
 * - `/recruiting/search/<id>` — one search, its chat and its list.
 */
export const RECRUITING_SEARCH_PATH = '/recruiting/search';

export const newSearchHref = (): string => RECRUITING_SEARCH_PATH;

export const searchHref = (chatId: number): string => `${RECRUITING_SEARCH_PATH}/${chatId}`;

/**
 * What a path under the tool opens: a new search, one search by id, or
 * `invalid` for a path that cannot name one (a missing search to the user).
 */
export type SearchRoute =
  | { readonly kind: 'new' }
  | { readonly kind: 'search'; readonly chatId: number }
  | { readonly kind: 'invalid' };

/**
 * Drops leading and trailing slashes. An index walk rather than a regex, whose
 * trailing `\/+$` backtracks over every run of slashes it cannot end on.
 */
function trimSlashes(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === '/') start++;
  while (end > start && value[end - 1] === '/') end--;
  return value.slice(start, end);
}

export function parseSearchPath(pathname: string | null): SearchRoute {
  const rest = trimSlashes((pathname ?? '').slice(RECRUITING_SEARCH_PATH.length));
  if (rest === '') return { kind: 'new' };
  if (!/^\d+$/.test(rest)) return { kind: 'invalid' };
  const chatId = Number(rest);
  return Number.isSafeInteger(chatId) && chatId > 0
    ? { kind: 'search', chatId }
    : { kind: 'invalid' };
}

/** The sign-in page, coming back to `returnTo` afterwards. */
export const signInHref = (returnTo: string): string =>
  `/auth/signin?callbackUrl=${encodeURIComponent(returnTo)}`;
