'use client';

import { useMemo } from 'react';
import type { FundingPool } from '@/types/grant';
import type { Work } from '@/types/work';
import type { ID } from '@/types/root';
import type { User } from '@/types/user';
import { canManageGrantPool } from './canManageGrantPool';

export interface AllocateFromFundingPoolOption {
  fundingPool: FundingPool;
  applicationId: ID;
  dafHoldingUsd: number;
  proposalHasNonprofit: boolean;
}

export function getPoolDafHoldingUsd(fundingPool?: FundingPool | null): number {
  return fundingPool?.dafAmountHolding.usd ?? 0;
}

interface UseAllocateFromFundingPoolOptions {
  enabled: boolean;
  work?: Work | null;
  user?: User | null;
  proposalHasNonprofit?: boolean;
}

interface UseAllocateFromFundingPoolResult {
  allocateFromPool: AllocateFromFundingPoolOption | null;
}

/**
 * Reads allocate-from-pool eligibility from the proposal's `linkedGrant`
 * (`fundingPool`, `applicationId`, `createdByUserId` mapped from `grants[0]`).
 */
export function useAllocateFromFundingPool({
  enabled,
  work,
  user,
  proposalHasNonprofit = false,
}: UseAllocateFromFundingPoolOptions): UseAllocateFromFundingPoolResult {
  const allocateFromPool = useMemo((): AllocateFromFundingPoolOption | null => {
    const linked = work?.linkedGrant;
    const fundingPool = linked?.fundingPool;
    const applicationId = linked?.applicationId;

    if (!enabled || !linked || !fundingPool || applicationId == null) {
      return null;
    }

    if (!canManageGrantPool(user, linked.createdByUserId)) {
      return null;
    }

    const dafHoldingUsd = getPoolDafHoldingUsd(fundingPool);
    const hasHolding = (fundingPool.amountHolding.rsc ?? 0) > 0 || dafHoldingUsd > 0;
    if (fundingPool.status !== 'OPEN' || !hasHolding) {
      return null;
    }

    return { fundingPool, applicationId, dafHoldingUsd, proposalHasNonprofit };
  }, [enabled, work?.linkedGrant, user, proposalHasNonprofit]);

  return { allocateFromPool };
}
