'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecruitingAccessService } from '@/services/recruitingAccess.service';
import type { RecruitingAccessStatus } from '@/types/recruiting';

export type RecruitingAccessState =
  /** Not asked yet (signed out, or still finding out), or asking. */
  | 'loading'
  /** The access check failed; `retry` asks again. */
  | 'error'
  | RecruitingAccessStatus;

export interface UseRecruitingAccessResult {
  readonly status: RecruitingAccessState;
  readonly retry: () => void;
}

/**
 * Whether the signed-in account can use Scientist Finder. Asks once `enabled`
 * (the session is signed in).
 */
export function useRecruitingAccess(enabled: boolean): UseRecruitingAccessResult {
  const [status, setStatus] = useState<RecruitingAccessState>('loading');
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setStatus('loading');
    try {
      const access = await RecruitingAccessService.getAccess();
      if (seq !== seqRef.current) return;
      setStatus(access.status);
    } catch {
      if (seq !== seqRef.current) return;
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (enabled) void load();
    return () => {
      seqRef.current += 1;
    };
  }, [enabled, load]);

  return { status, retry: load };
}
