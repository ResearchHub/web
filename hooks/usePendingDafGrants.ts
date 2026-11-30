'use client';

import { useEffect, useState } from 'react';
import { DafGrantService } from '@/services/dafGrant.service';
import type { DafGrant } from '@/types/dafGrant';

/**
 * The DAF grants donors say they sent, or the open grant with `referenceCode`,
 * for staff to match and receive.
 */
export function usePendingDafGrants(referenceCode: string) {
  const [dafGrants, setDafGrants] = useState<DafGrant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    void DafGrantService.getPendingDafGrants(referenceCode)
      .then(setDafGrants)
      .catch(setError)
      .finally(() => setIsLoading(false));
  }, [referenceCode]);

  const receiveDafGrant = async (grant: DafGrant) => {
    await DafGrantService.receiveDafGrant(grant.id);
    setDafGrants((grants) => grants.filter(({ id }) => id !== grant.id));
  };

  return { dafGrants, isLoading, error, receiveDafGrant };
}
