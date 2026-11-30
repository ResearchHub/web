import {
  landingRfpPostId,
  liveRfpView,
  statusLabel,
  type LiveRfpView,
} from '@/components/RfpLanding/liveRfp';
import type { Work } from '@/types/work';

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
 * One funder pays for the studies, so there is no pool or goal to show: the
 * page asks for letters of intent, not contributions, and shows who funds
 * the call, how much they put up, whether it is open and how many letters it
 * has.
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
