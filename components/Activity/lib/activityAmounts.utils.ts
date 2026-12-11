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

/** Money in both currencies, as funding groups sum it. */
export interface CurrencyTotals {
  usd: number;
  rsc: number;
}

/** Fold both buckets into the currency the reader has selected. */
export function toPreferredTotal(
  totals: CurrencyTotals,
  showUSD: boolean,
  exchangeRate: number
): CurrencyAmount {
  if (showUSD) {
    return { amount: totals.usd + totals.rsc * exchangeRate, currency: 'USD' };
  }
  const usdAsRsc = exchangeRate > 0 ? totals.usd / exchangeRate : 0;
  return { amount: totals.rsc + usdAsRsc, currency: 'RSC' };
}

/** Adds an amount to the bucket of its currency. */
export function addToTotals(totals: CurrencyTotals, amount?: CurrencyAmount): void {
  if (!amount) return;
  if (amount.currency === 'USD') totals.usd += amount.amount;
  else totals.rsc += amount.amount;
}
