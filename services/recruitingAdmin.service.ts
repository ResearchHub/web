import { ApiClient } from './client';
import {
  transformRecruitingAdminAccount,
  transformRecruitingAdminAccountsPage,
  transformRecruitingGrantResult,
  transformRecruitingPassInvite,
  type RecruitingAdminAccount,
  type RecruitingAdminAccountsPage,
  type RecruitingGrantResult,
  type RecruitingPassInvite,
} from '@/types/recruitingAdmin';

const BASE_PATH = '/api/research_ai/recruiting/admin';

/** Scientist Finder accounts and hand-granted passes (moderators and hub editors only). */
export class RecruitingAdminService {
  /** Accounts that used Scientist Finder or had a pass, most recently active first. */
  static async getAccounts(query: string, page: number): Promise<RecruitingAdminAccountsPage> {
    const params = new URLSearchParams({ q: query, page: String(page) });
    const raw = await ApiClient.get<any>(`${BASE_PATH}/accounts/?${params}`);
    return transformRecruitingAdminAccountsPage(raw);
  }

  /** Grants that nobody has claimed by signing up yet. */
  static async getInvites(): Promise<RecruitingPassInvite[]> {
    const raw = await ApiClient.get<any>(`${BASE_PATH}/invites/`);
    return (raw?.results ?? []).map(transformRecruitingPassInvite);
  }

  /**
   * Grants a pass of `days` to an account, or to whoever signs up with `email`.
   * An email that belongs to an account grants that account now. Throws
   * `ApiError` 409 when several accounts have the email.
   */
  static async grant(
    target: { userId: number } | { email: string },
    days: number
  ): Promise<RecruitingGrantResult> {
    const body =
      'userId' in target ? { user_id: target.userId, days } : { email: target.email, days };
    const raw = await ApiClient.post<any>(`${BASE_PATH}/grants/`, body);
    return transformRecruitingGrantResult(raw);
  }

  /** Ends the account's hand-granted passes now; a subscription is untouched. */
  static async revoke(userId: number): Promise<RecruitingAdminAccount> {
    const raw = await ApiClient.post<any>(`${BASE_PATH}/accounts/${userId}/revoke/`);
    return transformRecruitingAdminAccount(raw.account);
  }

  /** Withdraws an invite nobody has claimed. */
  static async withdrawInvite(inviteId: number): Promise<void> {
    await ApiClient.deleteNoContent(`${BASE_PATH}/invites/${inviteId}/`);
  }
}
