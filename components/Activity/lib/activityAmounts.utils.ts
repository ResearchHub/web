import {
  getContribution,
  getFundraiseFullyFundedAmount,
  getGrantAmount,
  getReviewEarning,
  type ActivityGrantAmount,
} from './activityDisplay.utils';
import { getActivityBounty } from './activityWork.utils';
import type { Bounty } from '@/types/bounty';
import type { CurrencyAmount } from '@/utils/currency';
import type { FeedEntry } from '@/types/feed';

export interface ActivityAmounts {
  grantAmount?: ActivityGrantAmount;
  fullyFundedAmount?: CurrencyAmount;
  contribution?: CurrencyAmount;
  reviewEarning?: CurrencyAmount;
  bounty?: Bounty;
}

/** The money an entry is about, shown beside its action. */
export function getActivityAmounts(entry: FeedEntry): ActivityAmounts {
  return {
    grantAmount: getGrantAmount(entry),
    fullyFundedAmount: getFundraiseFullyFundedAmount(entry),
    contribution: getContribution(entry),
    reviewEarning: getReviewEarning(entry),
    bounty: entry.activityAction === 'bounty_opened' ? getActivityBounty(entry) : undefined,
  };
}

export function hasActivityAmount(amounts: ActivityAmounts): boolean {
  return Object.values(amounts).some(Boolean);
}
