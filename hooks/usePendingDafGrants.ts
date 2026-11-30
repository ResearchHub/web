'use client';

import { useEffect, useState } from 'react';
import { DafGrantService } from '@/services/dafGrant.service';
import type { DafGrant } from '@/types/dafGrant';

/** Every DAF grant still waiting for its money, for staff to match and receive. */
export function usePendingDafGrants() {
  const [dafGrants, setDafGrants] = useState<DafGrant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    void DafGrantService.getPendingDafGrants()
      .then(setDafGrants)
      .catch(setError)
      .finally(() => setIsLoading(false));
  }, []);

  const receiveDafGrant = async (grant: DafGrant) => {
    await DafGrantService.receiveDafGrant(grant.id);
    setDafGrants((grants) => grants.filter(({ id }) => id !== grant.id));
  };

  return { dafGrants, isLoading, error, receiveDafGrant };
}
