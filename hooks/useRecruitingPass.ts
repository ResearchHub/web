'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecruitingAccessService } from '@/services/recruitingAccess.service';
import { ApiError } from '@/services/types/api';
import { RECRUITING_ALREADY_SUBSCRIBED_CODE, type RecruitingPlan } from '@/types/recruiting';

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

// ---- Stripe's pages ----

/** Only Stripe's own pages over HTTPS; anything else is treated as a failure. */
function isStripePageUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** A field of the body of a refused request, when it is text. */
function refusalField(error: unknown, field: 'code' | 'detail'): string | null {
  if (!(error instanceof ApiError)) return null;
  const value = (error.errors as Record<string, unknown> | undefined)?.[field];
  return typeof value === 'string' && value ? value : null;
}

/** Sends the browser to a page of Stripe's that has to be asked for first: one attempt at a time. */
function useStripePage(failedText: string) {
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

  /** Resolves with why it failed (an `ApiError`, say), or null once the browser is leaving. */
  const go = useCallback(
    async (requestUrl: () => Promise<string>, beforeLeaving?: () => void): Promise<unknown> => {
      if (busyRef.current) return null;
      busyRef.current = true;
      setStarting(true);
      setError(null);
      try {
        const url = await requestUrl();
        if (!isStripePageUrl(url)) throw new Error('No URL');
        beforeLeaving?.();
        // Stays "starting" while the browser leaves.
        window.location.assign(url);
        return null;
      } catch (caught) {
        busyRef.current = false;
        setStarting(false);
        setError(refusalField(caught, 'detail') ?? failedText);
        return caught;
      }
    },
    [failedText]
  );

  const clearError = useCallback(() => setError(null), []);

  return { starting, error, go, clearError };
}

// ---- checkout ----

const BEFORE_CHECKOUT_KEY = 'recruiting-pass-before-checkout';

/**
 * Remembers, for the return from Stripe, when the pass ended before this
 * checkout: the new one shows as another end date.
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

/**
 * Starts subscribing to the pass. `onAlreadySubscribed` runs when the server
 * says the account is subscribed, which the plan on screen did not.
 */
export function usePassCheckout(onAlreadySubscribed: () => void): UsePassCheckoutResult {
  const { starting, error, go, clearError } = useStripePage(
    'Couldn’t open the checkout. Please try again.'
  );
  const start = useCallback(
    async (returnPath: string, passExpiresAt: string | null) => {
      const failure = await go(
        () => RecruitingAccessService.startPassCheckout(returnPath),
        () => rememberBeforeCheckout(passExpiresAt)
      );
      if (refusalField(failure, 'code') === RECRUITING_ALREADY_SUBSCRIBED_CODE) {
        onAlreadySubscribed();
      }
    },
    [go, onAlreadySubscribed]
  );
  return { starting, error, start, clearError };
}

// ---- billing ----

export interface UseBillingPortalResult {
  readonly starting: boolean;
  readonly error: string | null;
  /** Sends the browser to Stripe's billing page, coming back to `returnPath`. */
  readonly open: (returnPath: string) => Promise<void>;
}

export function useBillingPortal(): UseBillingPortalResult {
  const { starting, error, go } = useStripePage(
    'Couldn’t open your billing page. Please try again.'
  );
  const open = useCallback(
    async (returnPath: string) => {
      await go(() => RecruitingAccessService.openBillingPortal(returnPath));
    },
    [go]
  );
  return { starting, error, open };
}
