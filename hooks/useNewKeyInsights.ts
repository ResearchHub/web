'use client';

import { useEffect, useState } from 'react';
import type { ProposalReview } from '@/types/aiPeerReview';

/**
 * `?exp_key_insights` lets this browser tab see the new key insights views where
 * the backend's editor flow is on, across the proposal's tabs and pages, until
 * `?exp_key_insights=off`.
 */
export const KEY_INSIGHTS_PARAM = 'exp_key_insights';
const STORAGE_KEY = 'rh-exp-key-insights';

/**
 * Whether to show the new key insights section and AI review card: only when
 * the backend's editor flow is on for this proposal and this browser tab
 * opened a page with the query param. Reads the URL after mount rather than
 * through `useSearchParams`, so any page can use it.
 */
export function useNewKeyInsights(aiPeerReview: ProposalReview | null | undefined): boolean {
  const [isForced, setIsForced] = useState(false);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get(KEY_INSIGHTS_PARAM);
    try {
      if (param === 'off') {
        sessionStorage.removeItem(STORAGE_KEY);
      } else if (param !== null) {
        sessionStorage.setItem(STORAGE_KEY, '1');
      }
      setIsForced(sessionStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      setIsForced(param !== null && param !== 'off');
    }
  }, []);

  return aiPeerReview?.editorFlowEnabled === true && isForced;
}
