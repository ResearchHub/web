import { CAMPAIGN as AUDIT_CAMPAIGN } from '@/app/audit/data/rfp';
import auditRfp from '@/app/audit/data/rfp.config.json';
import { CAMPAIGN as CONSCIOUSNESS_CAMPAIGN } from '@/app/consciousness/data/rfp';
import consciousnessRfp from '@/app/consciousness/data/rfp.config.json';
import { FANZOR_GOAL_USD, FANZOR_POST_ID } from '@/app/fanzor/data/campaign';

/** BPC-157's RFP post, which has no landing page of its own to hold a goal. */
const BPC_157_POST_ID = 33941;

/**
 * What each RFP raising its money aims to raise, by its post id. The grant
 * holds no goal, so an RFP with a landing page lends that page's, and the
 * rest are set here: BPC-157's $300k on 2026-12-04.
 */
const RAISING_GOALS_USD: Readonly<Record<number, number>> = {
  [consciousnessRfp.productionPostId]: CONSCIOUSNESS_CAMPAIGN.goalUsd,
  [auditRfp.productionPostId]: AUDIT_CAMPAIGN.goalUsd,
  ...(FANZOR_POST_ID != null ? { [FANZOR_POST_ID]: FANZOR_GOAL_USD } : {}),
  [BPC_157_POST_ID]: 300_000,
};

/** The goal an RFP raises toward, in dollars, or null when it has none. */
export function getRaisingGoalUsd(postId: number): number | null {
  return RAISING_GOALS_USD[postId] ?? null;
}
