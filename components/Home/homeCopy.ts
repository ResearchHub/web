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

/** Beside Draft it, each with a tooltip that says what it covers. */
export const HOME_TAX_ASSURANCE = 'Tax-deductible';
export const HOME_TAX_FOOTNOTE = 'Only for research connected to a nonprofit.';
export const HOME_DAF_ASSURANCE = 'DAF eligible';
export const HOME_DAF_FOOTNOTE = 'Give from your donor-advised fund:';
/** In the order the DAF picker in PR #4545 lists them. */
export const HOME_DAF_PROVIDERS: readonly string[] = [
  'Fidelity Charitable',
  'Schwab DAFgiving360',
  'Vanguard Charitable',
  'National Philanthropic Trust',
  'Endaoment',
];

/** What each of the hero's tabs says under it. */
export const HOME_FUNDER_LINE =
  'Describe a question in a sentence. We’ll draft a request for proposals (RFP) for scientists to apply to.';
export const HOME_SCIENTIST_LINE = 'Find funding for your research, or start a proposal.';
