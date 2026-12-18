'use client';

import { useMemo } from 'react';
import { FOUNDATION_BOUNTY_FLAT_USD } from '@/config/constants';
import { getActiveBounties } from '@/components/Bounty/lib/bountyUtil';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import type { Bounty } from '@/types/bounty';
import { formatCurrency } from '@/utils/currency';

/**
 * What a peer review earns while a work has an open bounty: always $150, or
 * what that is in RSC for readers who see RSC ("1.2K RSC"). Null while no
 * bounty is open, or while the RSC figure's rate is loading. Document
 * metadata sends no bounty type, so any open bounty but an answer one counts.
 */
export function usePeerReviewReward(bounties: Bounty[]): string | null {
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate, isLoading } = useExchangeRate();
  const hasOpenBounty = useMemo(
    () => getActiveBounties(bounties).some((bounty) => bounty.bountyType !== 'ANSWER'),
    [bounties]
  );

  if (!hasOpenBounty) return null;
  if (showUSD) return `$${FOUNDATION_BOUNTY_FLAT_USD}`;
  if (isLoading || exchangeRate <= 0) return null;
  const rsc = formatCurrency({
    amount: FOUNDATION_BOUNTY_FLAT_USD / exchangeRate,
    showUSD: false,
    exchangeRate,
    shorten: true,
  });
  return `${rsc} RSC`;
}
