import { ApiClient } from './client';
import { DafGrant, DafGrantDonor, DafSponsor, transformDafGrant } from '@/types/dafGrant';
import { ID } from '@/types/root';
import type { PaymentIntentTarget } from './payment.service';

export class DafGrantService {
  private static readonly BASE_PATH = '/api/daf_grant';

  /** Opens a grant to a proposal or RFP pool for the donor to recommend at their DAF sponsor. */
  static async createDafGrant(
    target: PaymentIntentTarget,
    amountCents: number,
    sponsor: DafSponsor
  ): Promise<DafGrant> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/`, {
      fundraise: target.fundraiseId,
      funding_pool: target.fundingPoolId,
      amount_cents: amountCents,
      sponsor,
    });
    return transformDafGrant(response);
  }

  /** Marks that the donor recommended the grant, saving their name and address. */
  static async confirmDafGrant(id: ID, donor: DafGrantDonor): Promise<DafGrant> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/${id}/confirm/`, {
      first_name: donor.firstName,
      last_name: donor.lastName,
      address_line1: donor.addressLine1,
      city: donor.city,
    });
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

  /** Fetches every open grant, or the one with the given reference code (moderators only). */
  static async getPendingDafGrants(referenceCode: string): Promise<DafGrant[]> {
    const response = await ApiClient.get<any>(
      `${this.BASE_PATH}/pending/?reference_code=${encodeURIComponent(referenceCode)}`
    );
    return response.results.map(transformDafGrant);
  }

  /** Records the contribution once Endaoment has received the grant (moderators only). */
  static async receiveDafGrant(id: ID): Promise<DafGrant> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/${id}/receive/`);
    return transformDafGrant(response);
  }
}
