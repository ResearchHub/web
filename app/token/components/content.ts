import { TRACK_RECORD } from '@/app/giving/lib/trackRecord';
import { newDraftTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import { EarnIcon, FundIcon, GovernIcon, type MarkIcon, RfpIcon } from './icons';

export const SNAPSHOT_URL = 'https://snapshot.org/#/s:researchhub.eth';

/** The endowment section's anchor, for the first use's link. */
export const ENDOWMENT_ANCHOR = 'endowment';

/** The funding section's anchor, for the second use's link. */
export const FUND_ANCHOR = 'fund-research';

export interface TokenUse {
  readonly title: string;
  readonly line: string;
  readonly href: string;
  readonly icon: MarkIcon;
}

/** What ResearchCoin is for, listed under the coin. */
export const USES: ReadonlyArray<TokenUse> = [
  {
    title: 'Earn Funding Credits',
    line: 'Hold it and earn credits daily to fund science.',
    href: `#${ENDOWMENT_ANCHOR}`,
    icon: EarnIcon,
  },
  {
    title: 'Fund research',
    line: 'Add to open RFPs that scientists apply to.',
    href: `#${FUND_ANCHOR}`,
    icon: FundIcon,
  },
  {
    title: 'Open an RFP',
    line: 'Ask for the science you want, funded with ResearchCoin or not.',
    // The workspace's screen for drafting a new RFP.
    href: workspaceHref(newDraftTarget('fund')),
    icon: RfpIcon,
  },
  {
    title: 'Govern',
    line: 'Vote on how ResearchHub runs.',
    href: SNAPSHOT_URL,
    icon: GovernIcon,
  },
];

/** How the endowment works. */
export const STEPS = [
  {
    word: 'Hold',
    line: 'Keep ResearchCoin in your account. No lockups; withdraw anytime.',
  },
  { word: 'Earn', line: 'Funding Credits arrive every day, like reward points.' },
  { word: 'Use', line: 'Spend credits on research or on an RFP of your own.' },
] as const;

/** The About anchor. */
export const ABOUT_ANCHOR = 'about-researchhub';

const roundDown = (n: number, step: number) => Math.floor(n / step) * step;

/**
 * ResearchHub's record, as the RFP pages' About ResearchHub shows it. The
 * total funded is Kobe's figure (December 2026), ahead of `TRACK_RECORD`'s
 * dated one; the counts are `TRACK_RECORD`'s, floored.
 */
export const RECORD = [
  { value: '$2.2M+', label: 'Funded through ResearchHub' },
  { value: `${TRACK_RECORD.proposalsFunded}+`, label: 'Proposals fully funded' },
  {
    value: `${roundDown(TRACK_RECORD.peerReviews, 100).toLocaleString('en-US')}+`,
    label: 'Peer reviews',
  },
] as const;
