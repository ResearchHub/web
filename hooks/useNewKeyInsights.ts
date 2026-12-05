'use client';

import { useEffect, useState } from 'react';
import type { ProposalReview } from '@/types/aiPeerReview';

/**
 * `?exp_key_insights` turns the new key insights views on for this browser tab,
 * across the proposal's tabs and pages, until `?exp_key_insights=off`.
 */
export const KEY_INSIGHTS_PARAM = 'exp_key_insights';
const STORAGE_KEY = 'rh-exp-key-insights';

/**
 * Whether to show the new key insights section and AI review card: always when
 * the backend's editor flow is on for this proposal, otherwise only for a
 * browser tab that opened a page with the query param. Reads the URL after
 * mount rather than through `useSearchParams`, so any page can use it.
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

  return aiPeerReview?.editorFlowEnabled === true || isForced;
}
