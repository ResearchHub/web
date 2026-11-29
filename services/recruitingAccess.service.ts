import { ApiClient } from './client';
import {
  transformRecruitingAccess,
  type RecruitingAccessApi,
  type RecruitingOnboardingInput,
  type TransformedRecruitingAccess,
} from '@/types/recruiting';

const BASE_PATH = '/api/research_ai/recruiting';

/**
 * Whether the signed-in account may use ResearchHub Recruiting, and the
 * one-screen onboarding that opens it. The chats themselves are in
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
}
