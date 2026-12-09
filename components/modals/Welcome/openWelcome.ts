/** Heard by WelcomeModalContainer, which opens the welcome card. */
export const OPEN_WELCOME_EVENT = 'rh:open-welcome';

/** Opens the welcome card (how ResearchHub works), for anyone, whether or not they have seen it. */
export function openWelcome() {
  window.dispatchEvent(new Event(OPEN_WELCOME_EVENT));
}
