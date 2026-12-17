import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import {
  landingRfpPostId,
  liveRfpView,
  statusLabel,
  type LiveRfpView,
} from '@/components/RfpLanding/liveRfp';
import type { Work } from '@/types/work';
import type { ProposalsTheme } from '@/components/RfpLanding/proposalsTheme';
import type { RfpTabsTheme } from '@/components/RfpLanding/tabs/theme';
import { DISCUSSION_TAB, type RfpTabsConfig } from '@/components/RfpLanding/tabs/tabs';

/**
 * The Knots of Existence RFP: which ResearchHub post it is, and what the page
 * shows from it.
 *
 * The post is the one registered as `knots` in
 * `components/RfpLanding/landings.json`: its `productionPostId` (33889, the
 * live RFP) on production deploys, `KNOTS_RFP_POST_ID` anywhere else, and
 * `?rfp=<post id>` previews any. `next.config.js` reads the same file to send
 * /rfp/<id>/<slug> here.
 */
export function rfpPostId(preview?: string | string[]): number | null {
  return landingRfpPostId('knots', preview);
}

/**
 * The page's tabs once its RFP is loaded: the call, the discussion (the RFP
 * post's comments), the submissions (the letters of intent, at
 * /knots/proposals as on every RFP page) and, on phones, the activity, each
 * at its own address under /knots.
 */
export const TABS: RfpTabsConfig = {
  base: '/knots',
  discussion: DISCUSSION_TAB,
  proposalsLabel: 'Submissions',
};

/**
 * The page asks first for letters of intent. The RFP also has a funding
 * pool, so the hero shows what has been raised (the funder's amount and what
 * others have added), who put it up, and a way to add to it.
 */
export type RfpView = LiveRfpView;

/** The page's live figures from the RFP post, or a call that has not opened. */
export function rfpView(work: Work | null): RfpView {
  return liveRfpView(work);
}

/**
 * "Open", "Opening soon" or "Closed". Letters are read as they arrive and the
 * call sets no deadline, so the far-off end date the grant carries is not
 * shown.
 */
export function callStatus(rfp: RfpView): string {
  return rfp.status === 'OPEN' ? 'Open' : statusLabel(rfp);
}

/**
 * The pool's tax wording, as on /consciousness (Kobe, 2026-11-30). It says
 * "qualifying" because only money that reaches the nonprofit fund is
 * deductible, not a ResearchHub balance.
 */
export const TAX_DEDUCTIBLE_LINE = 'Tax deductible on qualifying contributions';

/** The contribute panel's words, opened by "Fund the research". */
export const FUND_PANEL: FundPanelCopy = {
  headerTitle: 'Fund the research',
  successTitle: 'You put {amount} toward the research',
  successText: 'Thank you for backing the studies under this call.',
  taxLine: TAX_DEDUCTIBLE_LINE,
};

/** The proposals pieces (`components/RfpLanding/RfpProposals.tsx`) in the page's thermal colours. */
export const PROPOSALS_THEME: ProposalsTheme = {
  text: 'var(--k-text)',
  'text-rgb': 'var(--k-text-rgb)',
  soft: 'var(--k-soft)',
  mute: 'var(--k-mute)',
  line: 'var(--k-line)',
  'line-2': 'var(--k-line-2)',
  accent: 'var(--k-amber)',
  'ground-2': 'var(--k-night-2)',
};

/**
 * The tabs, the activity and the discussion in the page's thermal colours:
 * the night for the ground, heat where money comes in, cool for a letter.
 */
export const TABS_THEME: RfpTabsTheme = {
  ground: 'var(--k-night)',
  'ground-rgb': 'var(--k-night-rgb)',
  panel: 'var(--k-night-2)',
  text: 'var(--k-text)',
  'text-rgb': 'var(--k-text-rgb)',
  soft: 'var(--k-soft)',
  mute: 'var(--k-mute)',
  line: 'var(--k-line)',
  'line-2': 'var(--k-line-2)',
  accent: 'var(--k-warm)',
  'on-accent': '#1c0f06',
  mark: 'var(--k-amber)',
  live: 'var(--k-warm)',
  money: 'var(--k-amber)',
  proposal: 'var(--k-cold)',
  radius: '9999px',
};
