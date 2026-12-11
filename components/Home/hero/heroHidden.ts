/**
 * A member can close the hero band on their homepage for good: a cookie, kept
 * a year in this browser. The server reads it (`app/page.tsx`), so a reload
 * draws the page without the band, never with it for a moment. Not a client
 * module: the server page imports the name.
 */
export const HERO_HIDDEN_COOKIE = 'rh_home_hero_hidden';

const YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/** Remembers in this browser that the band was closed. */
export function rememberHeroHidden() {
  document.cookie = `${HERO_HIDDEN_COOKIE}=1; path=/; max-age=${YEAR_IN_SECONDS}; samesite=lax`;
}

/**
 * Whether this browser has closed the band. False on the server, which reads
 * the request's cookie itself; checked in the browser too, as the router can
 * show `/` from a copy it fetched before the band was closed.
 */
export function heroHiddenHere(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split('; ').some((pair) => pair.startsWith(`${HERO_HIDDEN_COOKIE}=`));
}
