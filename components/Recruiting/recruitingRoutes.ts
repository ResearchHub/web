import { safeRelativePath } from '@/utils/authReturn';

/**
 * Where ResearchHub Recruiting lives:
 *
 * - `/recruiting` — the public landing page.
 * - `/recruiting/start` — signed in: sends the user on to the tool or to
 *   onboarding, whichever their account is ready for.
 * - `/recruiting/onboarding` — the one-screen onboarding.
 * - `/recruiting/search` — a new search (the centred chat box).
 * - `/recruiting/search/<id>` — one search, its chat and its list.
 */
export const RECRUITING_HOME_PATH = '/recruiting';
export const RECRUITING_START_PATH = '/recruiting/start';
export const RECRUITING_ONBOARDING_PATH = '/recruiting/onboarding';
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
 * Drops trailing slashes. An index walk rather than `/\/+$/`, which backtracks
 * over every run of slashes it cannot end on.
 */
function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') end--;
  return value.slice(0, end);
}

/** Drops leading and trailing slashes. */
function trimSlashes(value: string): string {
  return trimTrailingSlashes(value).replace(/^\/+/, '');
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

/** Onboarding, coming back to `next` (a path in the tool) once it is done. */
export const onboardingHref = (next?: string | null): string =>
  next
    ? `${RECRUITING_ONBOARDING_PATH}?next=${encodeURIComponent(next)}`
    : RECRUITING_ONBOARDING_PATH;

/**
 * Where onboarding may send the user on to: a relative path under
 * `/recruiting/` other than onboarding itself, else null.
 */
export function safeRecruitingNext(next: string | null | undefined): string | null {
  const path = safeRelativePath(next);
  if (!path?.startsWith(`${RECRUITING_HOME_PATH}/`)) return null;
  const pathname = trimTrailingSlashes(path.split(/[?#]/, 1)[0]);
  return pathname === RECRUITING_ONBOARDING_PATH ? null : path;
}
