import { ApiClient } from './client';
import {
  transformRecruitingAccess,
  type RecruitingAccessApi,
  type RecruitingCheckoutApi,
  type RecruitingOnboardingInput,
  type TransformedRecruitingAccess,
} from '@/types/recruiting';

const BASE_PATH = '/api/research_ai/recruiting';

/**
 * Whether the signed-in account may use ResearchHub Recruiting and on which
 * plan, the one-screen onboarding that opens it, and buying the pass. The chats themselves are in
 * `recruitingChat.service.ts`.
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
   * Opens a Stripe checkout for the pass and returns the Stripe-hosted page to
   * send the browser to. Stripe sends the user back to `returnPath` (a
   * relative path under `/recruiting/`) with `?pass=success` or
   * `?pass=cancelled`; the pass itself is granted by a webhook, so it can
   * show in `getAccess()`'s plan a little after the return. Throws `ApiError`
   * 502 (`recruiting_checkout_failed`) when the checkout could not be opened.
   */
  static async startPassCheckout(returnPath: string): Promise<string> {
    const raw = await ApiClient.post<RecruitingCheckoutApi>(`${BASE_PATH}/pass/checkout/`, {
      return_path: returnPath,
    });
    return raw?.checkout_url ?? '';
  }
}
