'use client';

import { useEffect, useState } from 'react';
import { useFundPanel } from '@/components/Funding/FundPanelContext';
import { HIDDEN_PAYMENT_METHODS } from '@/components/Funding/lib/constants';
import { useUser } from '@/contexts/UserContext';
import { DafGrantService } from '@/services/dafGrant.service';
import type { DafGrant } from '@/types/dafGrant';
import type { ID } from '@/types/root';

/**
 * The signed-in donor's grants to a fundraise that are on their way from
 * another DAF, fetched only while `isShown`. Fetched again each time the fund
 * panel closes, so a grant just recommended there shows at once.
 */
export function useRecommendedDafGrants(fundraiseId: ID, isShown: boolean) {
  const { user } = useUser();
  const { isFundPanelOpen } = useFundPanel();
  const [dafGrants, setDafGrants] = useState<DafGrant[]>([]);

  useEffect(() => {
    if (!isShown || !user || isFundPanelOpen || HIDDEN_PAYMENT_METHODS.includes('daf_grant')) {
      return;
    }
    DafGrantService.getRecommendedDafGrants(fundraiseId)
      .then(setDafGrants)
      .catch((error) => console.error('Failed to load DAF grants:', error));
  }, [isShown, user?.id, isFundPanelOpen, fundraiseId]);

  const cancelDafGrant = async (grant: DafGrant) => {
    await DafGrantService.cancelDafGrant(grant.id);
    setDafGrants((grants) => grants.filter(({ id }) => id !== grant.id));
  };

  return { dafGrants, cancelDafGrant };
}
