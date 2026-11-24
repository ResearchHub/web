import { ApiClient } from './client';
import { DafPledge, DafProvider, transformDafPledge } from '@/types/dafPledge';
import { ID } from '@/types/root';

/** Grants from donor-advised funds outside Endaoment, to the ResearchHub Charitable Fund. */
export class DafPledgeService {
  private static readonly BASE_PATH = '/api/daf_grant_pledge';

  /** The signed-in user's confirmed pledges for a fundraise (never anyone else's). */
  static async listMine(fundraiseId: ID): Promise<DafPledge[]> {
    const response = await ApiClient.get<any[]>(
      `${this.BASE_PATH}/?fundraise_id=${encodeURIComponent(String(fundraiseId))}`
    );
    return response.map(transformDafPledge);
  }

  /**
   * Issues the reference code and grant fields. Calling again with the same
   * fundraise, provider and amount returns the same unconfirmed pledge.
   */
  static async start(
    fundraiseId: ID,
    amountCents: number,
    provider: DafProvider
  ): Promise<DafPledge> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/`, {
      fundraise_id: fundraiseId,
      amount_cents: amountCents,
      provider,
    });
    return transformDafPledge(response);
  }

  /** The donor says they recommended the grant at their provider. */
  static async confirm(pledgeId: ID): Promise<DafPledge> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/${pledgeId}/confirm/`);
    return transformDafPledge(response);
  }

  /** The donor withdraws a pledge that hasn't arrived. */
  static async cancel(pledgeId: ID): Promise<DafPledge> {
    const response = await ApiClient.post<any>(`${this.BASE_PATH}/${pledgeId}/cancel/`);
    return transformDafPledge(response);
  }
}
