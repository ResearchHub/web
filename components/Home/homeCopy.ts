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

/** How it works, beside the prompt (see HomeSteps). */
export const HOME_STEPS: readonly { readonly title: string; readonly text: string }[] = [
  { title: 'Describe it', text: 'AI drafts the opportunity.' },
  { title: 'Launch it', text: 'Edit it, set the amount, publish.' },
  { title: 'Scientists apply', text: 'Proposals are reviewed in the open.' },
];

/** Shown with a "wording pending review" mark until legal signs off on it. */
export const HOME_TAX_LINE = 'Contributions can be tax-deductible.';

/** How it works for a scientist, beside the funder's HOME_STEPS. */
export const HOME_SCIENTIST_STEPS: readonly { readonly title: string; readonly text: string }[] = [
  { title: 'Find an RFP', text: 'Open funding on a question you work on.' },
  { title: 'Send a proposal', text: 'Your plan, budget and team.' },
  { title: 'Get funded', text: 'The funder picks the plan to back.' },
];

/** The whole idea in one line, under the cleaner heroes' headlines. */
export const HOME_PITCH = 'Describe a question to fund. Scientists send proposals to answer it.';
