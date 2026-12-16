import { DAF_SPONSORS } from '@/components/Funding/lib/constants';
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

/** How many donor-advised funds' logos follow "Supports DAFs": the largest. */
const DAF_LOGOS = 5;

/** A funder's first screen, on the right: three facts about giving, a line each. */
export const GIVING = {
  tax: 'Tax deductible',
  taxWhy:
    'We focus on institutions with a nonprofit entity, so your gift can reduce your tax burden.',
  taxStrategy: 'Make it part of your strategy, and we only source labs with a nonprofit entity.',
  daf: 'Supports DAFs',
  /** On hover: every donor-advised fund the fund panel takes. */
  dafTitle: 'Give from any of these',
  dafOther: 'Or any other DAF.',
  matching: 'Matching eligible',
  matchingWhy: 'Funding calls (RFPs) are eligible for community contributions.',
  sponsors: Object.values(DAF_SPONSORS)
    .filter(({ logo }) => logo != null)
    .slice(0, DAF_LOGOS),
} as const;

/** A scientist's first screen: RFPs open now, from the live feed. */
export const OPEN_NOW = 'Open for proposals';

/** A funder's first screen: the real RFPs the steps can follow; a row walks through one. */
export const EXAMPLES = 'Examples';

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
      text: 'They search papers, labs and track records, then invite the people best placed to do the work.',
    },
    {
      word: 'Review',
      title: 'AI and scientists review every proposal',
      text: 'AI reviews methods, budgets and claims. Independent scientists score the science. You see both.',
    },
    {
      word: 'Fund',
      title: 'You approve the funding',
      text: 'You get a short recommendation: who, how much, why, and what could go wrong. Give from your DAF or by card.',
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
      title: 'AI finds the RFPs that fit your work',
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
    {
      word: 'Win',
      title: 'Get funded',
      text: 'Funders read the reviews and back the plans they trust. Post updates as the work goes.',
    },
  ],
};

/** Both sides have as many steps, so the page scrolls alike for both. */
export const STEP_COUNT = 5;

/** At the foot of the first screen: that there is more below. */
export const CUE = 'See how it works';

/** Under the square from the second step on: the RFP the steps follow. */
export const REAL = { label: 'Real example:', see: 'See it' } as const;

/** What the two people in the review are. */
export const REVIEWERS = ['AI', 'Scientists'] as const;

/** The last square's button. */
export const DECIDE: Record<Side, string> = { fund: 'Approve', need_funding: 'Accept' };

/** The open RFPs, after the last step. */
export const JOIN: Record<Side, { cue: string; word: string; title: string; text: string }> = {
  fund: {
    cue: 'Or join one',
    word: 'Join',
    title: 'Or add to one that is open',
    text: 'Others have already started these. Pick one, read what it funds, and add to it.',
  },
  need_funding: {
    cue: 'Or apply to one',
    word: 'Apply',
    title: 'Or apply to one that is open',
    text: 'Funders have already started these. Pick one, read what it asks for, and apply.',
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

/** A scientist's Draft step: who sees the draft. */
export type Privacy = 'private' | 'public';
export const PRIVACY: readonly ChoiceOption<Privacy>[] = [
  {
    id: 'private',
    label: 'Private',
    text: 'Only you, and people you share it with, see it until you submit.',
    icon: Lock,
  },
  {
    id: 'public',
    label: 'Public',
    text: 'Share it as you write and get feedback early.',
    icon: Globe,
  },
];
export const PRIVACY_LABEL = 'Who sees your draft';

/** A scientist's Match step: where their papers can be loaded from. */
export const CONNECT = {
  title: 'Load your work from',
  text: 'Connect one, and AI reads your papers to find better fits.',
} as const;

/** The badge on an RFP that pays prizes. */

/** At the top right, before Log in and Sign up. */
export const HEADER = {
  agents: { label: 'Agents', href: '/agents' },
  /** Funders only: a call with a person. */
  talk: 'Talk to us',
} as const;

export const ENDING = {
  title: 'Start with one sentence.',
  action: 'Write mine',
  /** Funders only: a call with a person first. */
  talk: 'Or talk to us first',
} as const;
