import {
  landingRfpPostId,
  liveRfpView,
  statusLabel,
  type LiveRfpView,
} from '@/components/RfpLanding/liveRfp';
import { DISCUSSION_TAB, type RfpTabsConfig } from '@/components/RfpLanding/tabs/tabs';
import type { Work } from '@/types/work';

/**
 * Which ResearchHub post this page stands in for, what the page shows from
 * it, and the few terms the post does not hold. It imports nothing from
 * `content.ts`, so the words there may quote a term from here.
 *
 * The post is the one registered as `fanzor` in
 * `components/RfpLanding/landings.json`: its `productionPostId` on
 * production deploys, `FANZOR_RFP_POST_ID` anywhere else, and
 * `?rfp=<post id>` previews any (`?rfp=0` shows the page with no RFP).
 * `next.config.js` reads the same file to send /rfp/<id>/<slug> here.
 */
export function rfpPostId(preview?: string | string[]): number | null {
  return landingRfpPostId('fanzor', preview);
}

/**
 * The page's tabs once its RFP is loaded: the call, the discussion (the RFP
 * post's comments), the proposals and, on phones, the activity, each at its
 * own address under /fanzor.
 */
export const TABS: RfpTabsConfig = { base: '/fanzor', discussion: DISCUSSION_TAB };

/**
 * Everything the page shows about the RFP: the amount raised, the funder,
 * the backers, the status and the counts all come from the live post, so a
 * change made on the RFP shows here with no change to the page.
 */
export type RfpView = LiveRfpView;

/** The page's live figures from the RFP post, or a call that has not opened. */
export function rfpView(work: Work | null): RfpView {
  return liveRfpView(work);
}

/**
 * "Open", "Opening soon" or "Closed" for the bar at the bottom. A grant
 * often carries a far-off end date though the call has no deadline, so the
 * date is not shown; for a call with a real deadline, use `statusLabel(rfp)`
 * as it is ("Open until 31 March 2027").
 */
export function callStatus(rfp: RfpView): string {
  return rfp.status === 'OPEN' ? 'Open' : statusLabel(rfp);
}

// Confirmed for this pool by Kobe on 17 December 2026.
export const TAX_LINE: string | null = 'Tax deductible on qualifying contributions';
