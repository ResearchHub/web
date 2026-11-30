import { ApiClient } from './client';
import { DafGrant, DafSponsor, transformDafGrant } from '@/types/dafGrant';
import { ID } from '@/types/root';

export class DafGrantService {
  private static readonly BASE_PATH = '/api/daf_grant';

  /** Opens a grant for the donor to recommend at their DAF sponsor. */
  static async createDafGrant(
    fundraiseId: ID,
    amountCents: number,
    sponsor: DafSponsor
  ): Promise<DafGrant> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/`, {
      fundraise: fundraiseId,
      amount_cents: amountCents,
      sponsor,
    });
    return transformDafGrant(response);
  }

  /** Marks that the donor recommended the grant at their sponsor. */
  static async confirmDafGrant(id: ID): Promise<DafGrant> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/${id}/confirm/`);
    return transformDafGrant(response);
  }

  /** Withdraws a grant the donor did not send. */
  static async cancelDafGrant(id: ID): Promise<DafGrant> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/${id}/cancel/`);
    return transformDafGrant(response);
  }

  /** Fetches the current user's recommended grants to a fundraise. */
  static async getRecommendedDafGrants(fundraiseId: ID): Promise<DafGrant[]> {
    const response = await ApiClient.get<any>(
      `${this.BASE_PATH}/?fundraise=${fundraiseId}&status=RECOMMENDED`
    );
    return response.results.map(transformDafGrant);
  }

  /**
   * Fetches the grants donors say they sent, or any open grant with the given
   * reference code (moderators only).
   */
  static async getPendingDafGrants(referenceCode: string): Promise<DafGrant[]> {
    const filter = referenceCode
      ? `reference_code=${encodeURIComponent(referenceCode)}`
      : 'status=RECOMMENDED';
    const response = await ApiClient.get<any>(`${this.BASE_PATH}/pending/?${filter}`);
    return response.results.map(transformDafGrant);
  }

  /** Records the contribution once Endaoment has received the grant (moderators only). */
  static async receiveDafGrant(id: ID): Promise<DafGrant> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/${id}/receive/`);
    return transformDafGrant(response);
  }
}
