'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecruitingAccessService } from '@/services/recruitingAccess.service';
import { ApiError } from '@/services/types/api';
import {
  RECRUITING_REFUSAL_CODES,
  type RecruitingAccessStatus,
  type RecruitingOnboardingInput,
  type RecruitingProfile,
} from '@/types/recruiting';

export type RecruitingAccessState =
  /** Not asked yet (signed out, or still finding out), or asking. */
  | 'loading'
  /** The access check failed; `retry` asks again. */
  | 'error'
  | RecruitingAccessStatus;

export interface UseRecruitingAccessResult {
  readonly status: RecruitingAccessState;
  readonly profile: RecruitingProfile | null;
  readonly retry: () => void;
  /** Takes an answer that arrived another way (onboarding's response). */
  readonly setAccess: (status: RecruitingAccessStatus, profile: RecruitingProfile | null) => void;
}

interface AccessState {
  readonly status: RecruitingAccessState;
  readonly profile: RecruitingProfile | null;
}

/**
 * Whether the signed-in account can use Scientist Finder now, must onboard first,
 * or cannot use it yet. Asks once `enabled` (the session is signed in).
 */
export function useRecruitingAccess(enabled: boolean): UseRecruitingAccessResult {
  const [state, setState] = useState<AccessState>({ status: 'loading', profile: null });
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setState((prev) => (prev.status === 'loading' ? prev : { status: 'loading', profile: null }));
    try {
      const access = await RecruitingAccessService.getAccess();
      if (seq !== seqRef.current) return;
      setState({ status: access.status, profile: access.profile });
    } catch {
      if (seq !== seqRef.current) return;
      setState({ status: 'error', profile: null });
    }
  }, []);

  useEffect(() => {
    if (enabled) void load();
    return () => {
      seqRef.current += 1;
    };
  }, [enabled, load]);

  const setAccess = useCallback(
    (status: RecruitingAccessStatus, profile: RecruitingProfile | null) => {
      seqRef.current += 1;
      setState({ status, profile });
    },
    []
  );

  return { status: state.status, profile: state.profile, retry: load, setAccess };
}

export type RecruitingOnboardingField = 'company' | 'hiringFocus' | 'acceptTerms';

export type RecruitingOnboardingErrors = Partial<Record<RecruitingOnboardingField, string>>;

export type RecruitingOnboardingOutcome =
  | { readonly ok: true; readonly status: RecruitingAccessStatus }
  /** The server refused some fields (400); each message goes under its field. */
  | {
      readonly ok: false;
      readonly reason: 'invalid';
      readonly fieldErrors: RecruitingOnboardingErrors;
    }
  /** This account may not onboard (403). */
  | { readonly ok: false; readonly reason: 'unavailable' }
  | { readonly ok: false; readonly reason: 'error'; readonly message: string | null };

const API_FIELDS: Record<string, RecruitingOnboardingField> = {
  company: 'company',
  hiring_focus: 'hiringFocus',
  accept_terms: 'acceptTerms',
};

const firstMessage = (value: unknown): string | null => {
  if (typeof value === 'string' && value) return value;
  if (Array.isArray(value)) {
    const found = value.find((entry): entry is string => typeof entry === 'string' && !!entry);
    return found ?? null;
  }
  return null;
};

/** What a failed onboarding submission tells the screen: refused, invalid fields, or an error. */
function onboardingFailure(error: unknown): RecruitingOnboardingOutcome {
  if (!(error instanceof ApiError)) return { ok: false, reason: 'error', message: null };
  const body = (error.errors ?? {}) as Record<string, unknown>;
  if (error.status === 403) {
    if (body.code === RECRUITING_REFUSAL_CODES.unavailable || body.code == null) {
      return { ok: false, reason: 'unavailable' };
    }
    return { ok: false, reason: 'error', message: firstMessage(body.detail) };
  }
  if (error.status === 400) {
    const fieldErrors: RecruitingOnboardingErrors = {};
    for (const [key, field] of Object.entries(API_FIELDS)) {
      const message = firstMessage(body[key]);
      if (message) fieldErrors[field] = message;
    }
    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, reason: 'invalid', fieldErrors };
    }
    return {
      ok: false,
      reason: 'error',
      message: firstMessage(body.non_field_errors) ?? firstMessage(body.detail),
    };
  }
  return { ok: false, reason: 'error', message: null };
}

/** Sends the onboarding screen; at most one submission at a time. */
export function useRecruitingOnboarding(
  onAccess: (status: RecruitingAccessStatus, profile: RecruitingProfile | null) => void
) {
  const [submitting, setSubmitting] = useState(false);
  const busyRef = useRef(false);

  const submit = useCallback(
    async (input: RecruitingOnboardingInput): Promise<RecruitingOnboardingOutcome> => {
      if (busyRef.current) return { ok: false, reason: 'error', message: null };
      busyRef.current = true;
      setSubmitting(true);
      try {
        const access = await RecruitingAccessService.completeOnboarding(input);
        onAccess(access.status, access.profile);
        return { ok: true, status: access.status };
      } catch (error) {
        return onboardingFailure(error);
      } finally {
        busyRef.current = false;
        setSubmitting(false);
      }
    },
    [onAccess]
  );

  return { submitting, submit };
}
