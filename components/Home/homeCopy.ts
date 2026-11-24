/**
 * The homepage's words, in one place so they can change without touching
 * components.
 */

/** Rotated through as the prompt box's placeholder; an empty send uses the one showing. */
export const HOME_PROMPT_EXAMPLES: readonly string[] = [
  'Fund early-career labs testing antivirals for long COVID',
  'Find out why some people age more slowly',
  'Cheap tests for microplastics in tap water',
  'Better early detection for pancreatic cancer',
];

/** Shown with a "wording pending review" mark until legal signs off on it. */
export const HOME_TAX_LINE = 'Contributions can be tax-deductible.';

/** Links to /give, which explains giving from a donor-advised fund through Endaoment. */
export const HOME_DAF_LINE = 'You can also give from a DAF.';

/** What each of the hero's tabs says under it. */
export const HOME_FUNDER_LINE =
  'Describe a question in a sentence. We’ll draft a funding opportunity for scientists to apply to.';
export const HOME_SCIENTIST_LINE = 'Find funding for your research, or start a proposal.';
