import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { Globe, Lock, Megaphone, Trophy } from 'lucide-react';
import type { ChoiceOption } from './Choice';

/** The words on the page. Most come in two versions: for funders (`fund`) and for scientists (`need_funding`). */

export type Side = FundingIntent;
export const SIDES: readonly Side[] = ['fund', 'need_funding'];

export const TITLE = ['Fund science.', 'Effectively.'] as const;

/** The switch on the square. */
export const SIDE_NAME: Record<Side, string> = { fund: 'Funders', need_funding: 'Scientists' };

/** Beside the square on the first screen. */
export const PITCH: Record<Side, string> = {
  fund: 'AI agents source and vet the researchers. Scientists peer review every proposal.',
  need_funding: 'AI drafts your proposal from one sentence. You do the science.',
};

export interface Prompt {
  /** The start of the sentence; the visitor finishes it. */
  readonly start: string;
  /** Shown one after another where the visitor's own words go. */
  readonly ideas: readonly string[];
  readonly action: string;
}

export const PROMPT: Record<Side, Prompt> = {
  fund: {
    start: 'I want science to solve',
    ideas: ['how consciousness arises', 'what flashed in the 1950 sky', 'hair loss', 'aging'],
    action: 'Build my strategy',
  },
  need_funding: {
    start: 'I need funding to study',
    ideas: ['anesthesia and microtubules', 'old photographic sky plates', 'tendon healing'],
    action: 'Draft my proposal',
  },
};

export const SENDING = 'Opening…';
export const EMPTY = 'Finish the sentence first';
/** The longest wish that fits in the square. */
export const LONGEST = 150;

/** A funder's first screen, on the right: three facts about giving, a line each. */
export const GIVING = {
  tax: 'Tax deductible',
  taxWhy:
    'We focus on institutions with a nonprofit entity, so your gift can reduce your tax burden.',
  taxStrategy: 'Make it part of your strategy, and we only source labs with a nonprofit entity.',
  daf: 'Supports DAFs',
  /** On a short phone, where the three must share one line. */
  dafShort: 'DAFs',
  /** On hover: every donor-advised fund the fund panel takes. */
  dafTitle: 'Give from any of these',
  dafOther: 'Or any other DAF.',
  matching: 'Matching eligible',
  matchingShort: 'Matching',
  matchingWhy: 'Funding calls (RFPs) are eligible for community contributions.',
} as const;

/** Over the open RFPs beside the square, on both tabs. */
export const OPEN_CALLS = 'Open calls';

/** On the square while one of those is pointed at. */
export const PREVIEW = { by: 'By' } as const;

export interface Step {
  readonly word: string;
  readonly title: string;
  readonly text: string;
}

export const STEPS: Record<Side, readonly Step[]> = {
  fund: [
    {
      word: 'Ask',
      title: 'Tell us what you want to fund',
      text: 'One sentence is enough. You don’t need a science background.',
    },
    {
      word: 'Plan',
      title: 'AI builds your funding strategy',
      text: 'It reads the field, then splits your budget across directions or into prizes. Change anything, then launch it.',
    },
    {
      word: 'Source',
      title: 'AI agents source elite researchers',
      text: 'Search papers, labs and invite people best fit to do the work.',
    },
    {
      word: 'Review',
      title: 'AI and scientists review every proposal',
      text: 'AI reviews methods, budgets and claims. Independent scientists score the science. You see both.',
    },
  ],
  need_funding: [
    {
      word: 'Ask',
      title: 'Tell us what you study',
      text: 'One sentence is enough. Add papers and details later.',
    },
    {
      word: 'Match',
      title: 'AI finds funding that matches your work',
      text: 'It reads every open RFP and shows how well each one fits what you do.',
    },
    {
      word: 'Draft',
      title: 'AI drafts your proposal',
      text: 'It follows what the RFP asks for and splits your budget. Change anything, then submit.',
    },
    {
      word: 'Review',
      title: 'AI and scientists review it',
      text: 'AI reviews methods, budget and claims. Independent scientists score the science. Funders see both.',
    },
  ],
};

/** Both sides have as many steps, so the page scrolls alike for both. */
export const STEP_COUNT = 4;

/** At the foot of the first screen: that there is more below. */
export const CUE = 'See how it works';

/** Beside the square from the second step on (under it on a phone): the RFP the steps follow. */
export const REAL = 'Example';

/** What the two people in the review are. */
export const REVIEWERS = ['AI', 'Scientists'] as const;

/** What the screen after the steps says: its word (also the cue to it), its title and its text. */
export interface JoinWords {
  readonly word: string;
  readonly title: string;
  readonly text: string;
}

/**
 * The open RFPs, after the last step, by `?join=` while the word is picked:
 * now, a Explore, b Contribute (a scientist's stays Apply, the site's own verbs).
 */
/** On each RFP of the last screen: what its link leads to doing, on the RFP's own page. */
export const JOIN_CTA: Record<Side, string> = { fund: 'Contribute', need_funding: 'Apply' };

export const JOIN: Record<'now' | 'a' | 'b', Record<Side, JoinWords>> = {
  now: {
    fund: {
      word: 'Join',
      title: 'Add to one that is open',
      text: 'Others have already started these. Pick one, read what it funds, and add to it.',
    },
    need_funding: {
      word: 'Apply',
      title: 'Apply to one that is open',
      text: 'Funders have already started these. Pick one, read what it asks for, and apply.',
    },
  },
  a: {
    fund: {
      word: 'Explore',
      title: 'See what others are funding',
      text: 'Real RFPs, open now. Pick one, read what it funds, and add to it.',
    },
    need_funding: {
      word: 'Explore',
      title: 'See what funders are asking for',
      text: 'Real RFPs, open now. Pick one, read what it asks for, and apply.',
    },
  },
  b: {
    fund: {
      word: 'Contribute',
      title: 'Add to one that is open',
      text: 'Others have already started these. Pick one, read what it funds, and add to it.',
    },
    need_funding: {
      word: 'Apply',
      title: 'Apply to one that is open',
      text: 'Funders have already started these. Pick one, read what it asks for, and apply.',
    },
  },
};
export const ALL_RFPS = 'See all RFPs';

/**
 * The two kinds of RFP: an open call funds proposals, a prize pays the best
 * results. Picked on a funder's Plan step, and each has a badge.
 */
export type RfpKind = 'open' | 'prize';
export const RFP_KINDS: readonly ChoiceOption<RfpKind>[] = [
  {
    id: 'open',
    label: 'Open call',
    icon: Megaphone,
  },
  {
    id: 'prize',
    label: 'Prize',
    text: 'Pay 1st, 2nd and 3rd place for the best results.',
    icon: Trophy,
  },
];
export const RFP_KIND_LABEL = 'Kind of RFP';

/** A prize's three places, first to third. */
export const PLACES = ['1st place', '2nd place', '3rd place'] as const;

/** Who sees a scientist's proposal: picked in the square, shown again on the Draft step. */
export type Privacy = 'private' | 'public';
export const PRIVACY: readonly ChoiceOption<Privacy>[] = [
  {
    id: 'private',
    label: 'Private',
    text: 'Only you and peer reviewers see it.',
    icon: Lock,
  },
  {
    id: 'public',
    label: 'Public',
    text: 'Anyone can read it and help fund it.',
    icon: Globe,
  },
];
export const PRIVACY_LABEL = 'Who sees your proposal';

/** A scientist's first screen, in the square: their ORCID, connected once they have signed in. */
export const ORCID = {
  verb: 'Connect',
  name: 'ORCID',
  why: 'After you sign in, we connect it, so the AI drafts from your own papers.',
} as const;

/** The badge on an RFP that pays prizes. */

/** At the top right, before Log in and Sign up. */
export const HEADER = {
  agents: { label: 'Agents', href: '/agents' },
  /** Funders only: a call with a person. */
  talk: 'Talk to us',
} as const;
