import { ApiClient } from './client';
import { ID } from '@/types/root';

/** Moderator actions on the Donate.gg coins of RFP pages. */
export class DonateGgCoinService {
  private static readonly BASE_PATH = '/api/donate_gg_coin';

  /** Hide a coin from RFP pages, its money staying in the total, or show it again. */
  static async setHidden(coinId: ID, hidden: boolean): Promise<void> {
    await ApiClient.post(`${this.BASE_PATH}/${coinId}/hide/`, { hidden });
  }
}
