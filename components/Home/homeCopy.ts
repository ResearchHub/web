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

/**
 * The members' one-line prompt's placeholder: one example, standing still,
 * short enough to show whole on a phone. An empty send uses it.
 */
export const HOME_MEMBER_PROMPT_EXAMPLE = 'What slows down aging?';

/** What the hero says under its question. */
export const HOME_FUNDER_LINE =
  'Describe a question in a sentence. We’ll draft a request for proposals (RFP) for scientists to apply to.';

/** The heading over the steps. */
export const HOME_STEPS_TITLE = 'The ResearchHub Process';

/** What happens on ResearchHub, in order. Nobody is named as the one with the idea or the money. */
export const HOME_STEPS = [
  { id: 'idea', title: 'Idea', text: 'Anyone can post a question for science.' },
  {
    id: 'proposals',
    title: 'Proposals + peer review',
    text: 'Scientists propose how they’d answer it.',
  },
  { id: 'funding', title: 'Funding', text: 'The strongest proposals get funded.' },
] as const;

export type HomeStepId = (typeof HOME_STEPS)[number]['id'];
