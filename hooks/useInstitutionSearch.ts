'use client';

import { useEffect, useRef, useState } from 'react';
import { RecruitingChatService } from '@/services/recruitingChat.service';
import type { RecruitingInstitutionMatch } from '@/types/recruiting';

/** The shortest query the server searches for. */
export const INSTITUTION_QUERY_MIN = 2;
const DEBOUNCE_MS = 250;

export interface InstitutionSearch {
  readonly results: RecruitingInstitutionMatch[];
  /** A request for the current query is pending. */
  readonly loading: boolean;
  /** The last request failed. */
  readonly failed: boolean;
  /** `results` answer the current query (not an older one). */
  readonly settled: boolean;
}

/**
 * Search-as-you-type over OpenAlex institutions for the recruiting filters'
 * pickers: one request per pause in typing, from two characters, and only
 * the newest answer lands.
 */
export function useInstitutionSearch(query: string, enabled = true): InstitutionSearch {
  const trimmed = query.trim();
  const active = enabled && trimmed.length >= INSTITUTION_QUERY_MIN;
  const [state, setState] = useState<{
    query: string;
    results: RecruitingInstitutionMatch[];
    failed: boolean;
  }>({ query: '', results: [], failed: false });
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;
    if (!active) return;
    const timer = setTimeout(() => {
      RecruitingChatService.searchInstitutions(trimmed)
        .then((results) => {
          if (seq === seqRef.current) setState({ query: trimmed, results, failed: false });
        })
        .catch(() => {
          if (seq === seqRef.current) setState({ query: trimmed, results: [], failed: true });
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [trimmed, active]);

  if (!active) return { results: [], loading: false, failed: false, settled: false };
  const settled = state.query === trimmed;
  return {
    // The previous query's matches stay up while the next ones load.
    results: state.results,
    loading: !settled,
    failed: settled && state.failed,
    settled,
  };
}
