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
 * The post is the one registered as `megaliths` in
 * `components/RfpLanding/landings.json`: its `productionPostId` on
 * production deploys, `MEGALITHS_RFP_POST_ID` anywhere else, and
 * `?rfp=<post id>` previews any (`?rfp=0` shows the page with no RFP).
 * `next.config.js` reads the same file to send /rfp/<id>/<slug> here.
 */
export function rfpPostId(preview?: string | string[]): number | null {
  return landingRfpPostId('megaliths', preview);
}

/**
 * The page's tabs once its RFP is loaded: the call, the discussion (the RFP
 * post's comments), the letters of intent and, on phones, the activity, each
 * at its own address under /megaliths (the letters at /megaliths/proposals,
 * as on every RFP page).
 */
export const TABS: RfpTabsConfig = {
  base: '/megaliths',
  discussion: DISCUSSION_TAB,
  proposalsLabel: 'Submissions',
};

/**
 * Everything the page shows about the RFP: the amount, the funder,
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

/**
 * The line at the foot of the hero's box and in the contribute panel. It is
 * a claim about this RFP's pool, so it stays only once ResearchHub has said
 * this pool's contributions qualify. It says "qualifying" because only
 * money that reaches the nonprofit fund is deductible, not a ResearchHub
 * balance. Set it to null for a pool that does not qualify.
 *
 * None: nobody has confirmed it for this pool, and the page follows
 * /lostlight, the same funder's other call, which makes no tax claim.
 */
export const TAX_LINE: string | null = null;

/**
 * For a page that raises money toward a goal: the target and the date
 * ResearchHub is collecting toward, and what the money then pays for. They
 * are the campaign's terms, which the RFP does not hold, so they are set
 * here by the requester (say who and when). Null for a page that asks first
 * for applications.
 *
 * With a raise the hero's box leads with what has been raised toward the
 * goal on a two-part track, the fund button comes first and is the filled
 * one, the bar shows the track, and "Talk to us" appears before the FAQs.
 */
export interface Raise {
  goalUsd: number;
  /** The date the raising ends, ISO: "2027-01-31". */
  goalBy: string;
  /** One word for the second phase, what the money pays for: "Experiments". */
  phaseTwo: string;
}

export const RAISE: Raise | null = null;

/** Share of the goal raised, 0 to 100. */
export function raisedPercent(rfp: RfpView, raise: Raise): number {
  return raise.goalUsd > 0 ? Math.min(100, (rfp.raisedUsd / raise.goalUsd) * 100) : 0;
}

/**
 * Where to talk to the team, for larger gifts and questions about how the
 * money is used: a booking link. Null hides "Talk to us"; a raise has one.
 */
export const TALK_TO_TEAM: { bookingUrl: string } | null = null;
