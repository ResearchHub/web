'use client';

import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@/contexts/UserContext';
import { DafPledgeService } from '@/services/dafPledge.service';
import type { DafPledge } from '@/types/dafPledge';
import type { ID } from '@/types/root';

const CHANGED_EVENT = 'rh:daf-pledges-changed';

/**
 * One request per fundraise at a time, so the sidebar card and its phone copy
 * share it. Cleared when a pledge changes.
 */
const inFlight = new Map<string, Promise<DafPledge[]>>();

function fetchPledges(fundraiseId: ID): Promise<DafPledge[]> {
  const key = String(fundraiseId);
  let request = inFlight.get(key);
  if (!request) {
    request = DafPledgeService.listMine(fundraiseId).finally(() => inFlight.delete(key));
    inFlight.set(key, request);
  }
  return request;
}

/** Tells every `useMyDafPledges` on the page to load again, after a pledge is made or changed. */
export function notifyDafPledgesChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/**
 * The signed-in user's DAF grants on their way to a fundraise: confirmed by
 * them, not yet received. Nothing is requested for signed-out visitors.
 */
export function useMyDafPledges(fundraiseId: ID | undefined) {
  const { user } = useUser();
  const userId = user?.id;
  const [pledges, setPledges] = useState<DafPledge[]>([]);

  const load = useCallback(async () => {
    if (!userId || fundraiseId == null) {
      setPledges([]);
      return;
    }
    try {
      setPledges(await fetchPledges(fundraiseId));
    } catch (error) {
      // The card is extra; the page works without it.
      console.error('Failed to load DAF pledges:', error);
    }
  }, [userId, fundraiseId]);

  useEffect(() => {
    load();
    window.addEventListener(CHANGED_EVENT, load);
    return () => window.removeEventListener(CHANGED_EVENT, load);
  }, [load]);

  const pending = pledges.filter((pledge) => pledge.status === 'PENDING');
  return { pending, reload: load };
}
