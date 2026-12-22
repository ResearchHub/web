/**
 * The prompt's box, wherever it is (the homepage, under the top bar's +, the
 * workspace's start screen): white and softly lifted, with a blue ring while
 * it is typed in.
 */
export const PROMPT_BOX =
  'rounded-2xl border border-gray-300 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-12px_rgba(37,99,235,0.18)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10),0_10px_28px_-12px_rgba(37,99,235,0.22)]';

/** The ring in Get funding's green instead, for a box that takes its side's colour. */
export const PROMPT_BOX_GREEN =
  'focus-within:border-emerald-300 focus-within:shadow-[0_0_0_4px_rgba(5,150,105,0.10),0_10px_28px_-12px_rgba(5,150,105,0.22)]';
