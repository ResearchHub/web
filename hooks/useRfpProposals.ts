'use client';

import { useEffect } from 'react';
import { rfpProposals, type RfpProposal } from '@/components/RfpLanding/liveRfp';
import { useCachedState } from '@/hooks/useCachedState';
import { GrantService } from '@/services/grant.service';

/** Moving between proposals to the same RFP reuses the list for this long. */
const FRESH_FOR_MS = 5 * 60 * 1000;

/**
 * Requests under way, by grant, so two components asking at once (the
 * proposal header renders for phones and wider screens) share one.
 */
const inFlight = new Map<number, Promise<RfpProposal[]>>();

function loadRfpProposals(grantId: number): Promise<RfpProposal[]> {
  let request = inFlight.get(grantId);
  if (!request) {
    request = GrantService.getGrant(grantId)
      .then(rfpProposals)
      .finally(() => inFlight.delete(grantId));
    inFlight.set(grantId, request);
  }
  return request;
}

/**
 * Every proposal sent to an RFP, ranked as its page shows them, fetched
 * after the page has rendered. Null while loading, and when it fails (the
 * page then shows nothing for it).
 */
export function useRfpProposals(grantId: number | null | undefined) {
  const [proposals, setProposals] = useCachedState<RfpProposal[] | null>(
    `rfp-proposals:${grantId ?? ''}`,
    null,
    { freshFor: FRESH_FOR_MS }
  );
  useEffect(() => {
    if (grantId == null || proposals !== null) return;
    let cancelled = false;
    loadRfpProposals(grantId)
      .then((list) => {
        if (!cancelled) setProposals(list);
      })
      .catch((error) => {
        console.error('Failed to load the RFP proposals', error);
      });
    return () => {
      cancelled = true;
    };
  }, [grantId, proposals, setProposals]);

  return proposals;
}
