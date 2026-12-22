/** Heard by WelcomeModalContainer, which opens the welcome card. */
export const OPEN_WELCOME_EVENT = 'rh:open-welcome';

/** Opens the welcome card (how ResearchHub works), for anyone, whether or not they have seen it. */
export function openWelcome() {
  window.dispatchEvent(new Event(OPEN_WELCOME_EVENT));
}

let isHeld = false;

/**
 * Keeps the welcome card from opening on its own until the page is next loaded, so it never
 * covers someone in the middle of paying. It isn't recorded as seen: their next visit shows it.
 */
export function holdWelcome() {
  isHeld = true;
}

export function isWelcomeHeld(): boolean {
  return isHeld;
}
