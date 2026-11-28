'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecruitingAccessService } from '@/services/recruitingAccess.service';
import { ApiError } from '@/services/types/api';
import type { RecruitingPlan } from '@/types/recruiting';

export interface UseRecruitingPlanResult {
  /** Null until `access/` has answered with one (or when it failed). */
  readonly plan: RecruitingPlan | null;
  /**
   * Asks `access/` again and resolves with the plan it gives (the last known
   * one when the request fails). A call while one is in flight joins it.
   */
  readonly recheck: () => Promise<RecruitingPlan | null>;
}

/**
 * The account's plan (whether it is on the larger daily allowance, and its
 * pass), read from `access/` once on mount. The tool learns whether it may be
 * used at all from its chat listing; only the plan needs this request.
 */
export function useRecruitingPlan(): UseRecruitingPlanResult {
  const [plan, setPlan] = useState<RecruitingPlan | null>(null);
  const planRef = useRef<RecruitingPlan | null>(null);
  const inflightRef = useRef<Promise<RecruitingPlan | null> | null>(null);
  const mountedRef = useRef(true);

  const recheck = useCallback((): Promise<RecruitingPlan | null> => {
    if (inflightRef.current) return inflightRef.current;
    const request = (async () => {
      try {
        const access = await RecruitingAccessService.getAccess();
        if (access.plan != null) {
          planRef.current = access.plan;
          if (mountedRef.current) setPlan(access.plan);
        }
      } catch {
        // Keep whatever was known; the controls that need the plan wait for it.
      } finally {
        inflightRef.current = null;
      }
      return planRef.current;
    })();
    inflightRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void recheck();
    return () => {
      mountedRef.current = false;
    };
  }, [recheck]);

  return { plan, recheck };
}

// ---- checkout ----

const BEFORE_CHECKOUT_KEY = 'recruiting-pass-before-checkout';

/**
 * Remembers, for the return from Stripe, when the pass ended before this
 * checkout: an extension shows as a new end date, not as a pass appearing.
 */
function rememberBeforeCheckout(passExpiresAt: string | null) {
  try {
    window.sessionStorage.setItem(BEFORE_CHECKOUT_KEY, JSON.stringify({ passExpiresAt }));
  } catch {
    // Without it the return treats any pass as the new one.
  }
}

/**
 * What {@link rememberBeforeCheckout} kept, cleared once read: the pass's
 * end before the checkout (null without a pass), or undefined when nothing
 * was kept (another tab, or storage blocked).
 */
export function takeBeforeCheckout(): string | null | undefined {
  try {
    const stored = window.sessionStorage.getItem(BEFORE_CHECKOUT_KEY);
    window.sessionStorage.removeItem(BEFORE_CHECKOUT_KEY);
    if (stored == null) return undefined;
    const value = (JSON.parse(stored) as { passExpiresAt?: unknown }).passExpiresAt;
    return typeof value === 'string' ? value : null;
  } catch {
    return undefined;
  }
}

/** Only Stripe's own pages over HTTPS; anything else is treated as a failure. */
function isCheckoutUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export interface UsePassCheckoutResult {
  /** The checkout is being opened, or the browser is on its way there. */
  readonly starting: boolean;
  /** Why the last attempt failed, ready to show; null otherwise. */
  readonly error: string | null;
  /**
   * Opens a checkout coming back to `returnPath`, then sends the browser to
   * it. `passExpiresAt` is the pass's current end, if any.
   */
  readonly start: (returnPath: string, passExpiresAt: string | null) => Promise<void>;
  readonly clearError: () => void;
}

const CHECKOUT_FAILED = 'Couldn’t open the checkout. Please try again.';

/** Starts buying (or extending) the pass: one attempt at a time. */
export function usePassCheckout(): UsePassCheckoutResult {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  // Back from Stripe's page through the browser's cache: the page is as it
  // was left, spinner and all, so let it be used again.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      busyRef.current = false;
      setStarting(false);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const start = useCallback(async (returnPath: string, passExpiresAt: string | null) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setStarting(true);
    setError(null);
    try {
      const url = await RecruitingAccessService.startPassCheckout(returnPath);
      if (!isCheckoutUrl(url)) throw new Error('No checkout URL');
      rememberBeforeCheckout(passExpiresAt);
      // Stays "starting" while the browser leaves for the checkout.
      window.location.assign(url);
    } catch (caught) {
      busyRef.current = false;
      setStarting(false);
      const detail =
        caught instanceof ApiError
          ? (caught.errors as Record<string, unknown> | undefined)?.detail
          : null;
      setError(typeof detail === 'string' && detail ? detail : CHECKOUT_FAILED);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { starting, error, start, clearError };
}
