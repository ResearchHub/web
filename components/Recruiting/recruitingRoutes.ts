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

export function parseSearchPath(pathname: string | null): SearchRoute {
  const rest = (pathname ?? '').slice(RECRUITING_SEARCH_PATH.length).replace(/^\/+|\/+$/g, '');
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
