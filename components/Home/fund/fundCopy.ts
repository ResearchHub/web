import { DAF_GRANT_PAYEE } from '@/components/Funding/lib/constants';

/** The words on /fund, in the order the page shows them. */
export const FUND_HERO = {
  title: 'Fund the questions science should answer.',
  lead: 'Give to an open RFP, or straight to a scientist who is raising now. You follow the work after it is funded.',
} as const;

export const FEATURED_RFP = {
  label: 'Featured RFP',
  raising: 'Raising funds',
  fund: 'Fund this RFP',
  reviewed: 'Peer reviewed',
  /** On hover, as /start explains its review step. */
  reviewedWhy:
    'AI reviews methods, budgets and claims. Independent scientists score the science. You see both.',
} as const;

export interface WhyGiveTile {
  readonly key: 'tax' | 'daf' | 'fee' | 'review';
  readonly title: string;
  readonly text: string;
}

/**
 * Why give here, as /give states it: only DAF, wire and check gifts go
 * through Endaoment and are tax deductible; card and RSC gifts are not.
 */
export const WHY_GIVE: readonly WhyGiveTile[] = [
  {
    key: 'tax',
    title: 'Tax deductible',
    text: `Give by DAF, wire or check through ${DAF_GRANT_PAYEE.name}, a 501(c)(3). ${DAF_GRANT_PAYEE.name} sends your receipt.`,
  },
  {
    key: 'daf',
    title: 'From any DAF',
    text: 'Fidelity, Schwab, Vanguard, Daffy and any other donor-advised fund.',
  },
  {
    key: 'fee',
    title: 'All of it reaches the work',
    text: 'Our fee is added on top of DAF and wire gifts, so scientists get the full amount you choose.',
  },
  {
    key: 'review',
    title: 'Reviewed in public',
    text: 'Every proposal gets an AI review and scores from independent scientists. You see both before you give.',
  },
];

export const WHY_GIVE_TITLE = 'Why give here';

/** Shown in December only. */
export const YEAR_END = {
  title: 'Giving before December 31?',
  text: (year: number) => `A wire or check sent by then can count toward your ${year} taxes.`,
  waysToGive: 'Ways to give',
  talk: 'Talk to us',
} as const;

export const FUND_SECTIONS = {
  rfps: 'More open RFPs',
  proposals: 'Scientists raising now',
  proposalsLead: 'Each proposal is peer reviewed in public. Give to one directly.',
  past: 'Past RFPs',
} as const;
