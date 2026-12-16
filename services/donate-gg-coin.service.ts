import { ApiClient } from './client';
import { ID } from '@/types/root';

/** Moderator actions on the Donate.gg coins RFP pages name. */
export class DonateGgCoinService {
  private static readonly BASE_PATH = '/api/donate_gg_coin';

  /** Mask a coin's name wherever RFP pages show it, or show it again. */
  static async setCensored(coinId: ID, censored: boolean): Promise<void> {
    await ApiClient.post(`${this.BASE_PATH}/${coinId}/censor/`, { censored });
  }
}
