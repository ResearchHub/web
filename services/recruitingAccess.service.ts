import { ApiClient } from './client';
import {
  transformRecruitingAccess,
  type RecruitingAccessApi,
  type RecruitingCheckoutApi,
  type RecruitingOnboardingInput,
  type RecruitingPortalApi,
  type TransformedRecruitingAccess,
} from '@/types/recruiting';

const BASE_PATH = '/api/research_ai/recruiting';

/**
 * Whether the signed-in account may use ResearchHub Recruiting and on which
 * plan, the one-screen onboarding that opens it, and subscribing to the pass. The chats themselves
 * are in `recruitingChat.service.ts`.
 */
export class RecruitingAccessService {
  /** `ready`, `needs_onboarding` or `unavailable`, with the profile once onboarded. */
  static async getAccess(): Promise<TransformedRecruitingAccess> {
    const raw = await ApiClient.get<RecruitingAccessApi>(`${BASE_PATH}/access/`);
    return transformRecruitingAccess(raw);
  }

  /**
   * Saves the recruiter's company and hiring focus and their acceptance of
   * the terms. Throws `ApiError` 400 with DRF field errors, or 403
   * (`recruiting_unavailable`) when the account may not onboard.
   */
  static async completeOnboarding(
    input: RecruitingOnboardingInput
  ): Promise<TransformedRecruitingAccess> {
    const raw = await ApiClient.post<RecruitingAccessApi>(`${BASE_PATH}/onboarding/`, {
      company: input.company,
      hiring_focus: input.hiringFocus,
      accept_terms: input.acceptTerms,
    });
    return transformRecruitingAccess(raw);
  }

  /**
   * Opens a Stripe checkout for the subscription and returns the Stripe-hosted page to
   * send the browser to. Stripe sends the user back to `returnPath` (a
   * relative path under `/recruiting/`) with `?pass=success` or
   * `?pass=cancelled`; the pass itself is granted by a webhook, so it can
   * show in `getAccess()`'s plan a little after the return. Throws `ApiError`
   * 409 (`recruiting_already_subscribed`) for an account that is subscribed,
   * or 502 (`recruiting_checkout_failed`) when it could not be opened.
   */
  static async startPassCheckout(returnPath: string): Promise<string> {
    const raw = await ApiClient.post<RecruitingCheckoutApi>(`${BASE_PATH}/pass/checkout/`, {
      return_path: returnPath,
    });
    return raw?.checkout_url ?? '';
  }

  /**
   * Opens Stripe's billing page, where the subscription is managed and
   * cancelled, and returns its URL. Works without access to the tool. Stripe
   * sends the user back to `returnPath`. Throws `ApiError` 404
   * (`recruiting_no_billing`) for an account with nothing to manage, or 502
   * when it could not be opened.
   */
  static async openBillingPortal(returnPath: string): Promise<string> {
    const raw = await ApiClient.post<RecruitingPortalApi>(`${BASE_PATH}/pass/portal/`, {
      return_path: returnPath,
    });
    return raw?.portal_url ?? '';
  }
}
