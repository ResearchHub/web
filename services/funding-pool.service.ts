import { ApiClient } from './client';
import { roundRscAmount } from './lib/serviceUtils';
import {
  FundingPool,
  FundingPoolRefundPreview,
  transformFundingPool,
  transformFundingPoolRefundPreview,
} from '@/types/grant';
import { ID } from '@/types/root';

export interface CreateFundingPoolContributionParams {
  amount: number;
  useCredits?: boolean;
}

export interface DistributeFundingPoolDafParams {
  amountCents: number;
  applicationId: ID;
}

export interface DistributeFundingPoolParams {
  amount: number;
  applicationId: ID;
}

/**
 * Service for RFP community FundingPool APIs.
 */
export class FundingPoolService {
  private static readonly POOL_BASE_PATH = '/api/funding_pool';

  /**
   * Contribute RSC (wallet balance or funding credits) into the pool.
   * Donor-advised fund gifts go through `createEndaomentContribution`.
   *
   * @param poolId - Funding pool id
   * @param params - Contribution amount and whether to use funding credits
   * @returns The updated funding pool
   */
  static async createContribution(
    poolId: ID,
    params: CreateFundingPoolContributionParams
  ): Promise<FundingPool> {
    const response = await ApiClient.post<any>(
      `${this.POOL_BASE_PATH}/${poolId}/create_contribution/`,
      {
        amount: roundRscAmount(params.amount),
        amount_currency: 'RSC',
        use_credits: params.useCredits ?? false,
      }
    );
    return transformFundingPool(response);
  }

  /**
   * Allocate pool holdings into an open proposal fundraise via its grant application.
   *
   * @param poolId - Funding pool id
   * @param params - RSC amount and application id
   * @returns The updated funding pool
   */
  static async distribute(poolId: ID, params: DistributeFundingPoolParams): Promise<FundingPool> {
    const response = await ApiClient.post<any>(`${this.POOL_BASE_PATH}/${poolId}/distribute/`, {
      amount: roundRscAmount(params.amount),
      application_id: params.applicationId,
    });
    return transformFundingPool(response);
  }

  /**
   * Give to the pool from a donor-advised fund via Endaoment.
   * The backend adds the 9% fee on top of the amount.
   *
   * @param poolId - Funding pool id
   * @param originFundId - The Endaoment fund to pay from
   * @param amountCents - Gift amount in whole US cents, before the fee
   * @returns The updated funding pool
   */
  static async createEndaomentContribution(
    poolId: ID,
    originFundId: string,
    amountCents: number
  ): Promise<FundingPool> {
    const response = await ApiClient.post<any>(
      `${this.POOL_BASE_PATH}/${poolId}/create_contribution/`,
      {
        amount: Math.round(amountCents),
        amount_currency: 'USD',
        origin_fund_id: originFundId,
      }
    );
    return transformFundingPool(response);
  }

  /**
   * Allocate donor-advised fund dollars from the pool to a nonprofit proposal.
   * Records the allocation only; staff pay it out when the proposal completes.
   *
   * @param poolId - Funding pool id
   * @param params - Amount in whole US cents and the proposal's application id
   * @returns The updated funding pool
   */
  static async distributeDaf(
    poolId: ID,
    params: DistributeFundingPoolDafParams
  ): Promise<FundingPool> {
    const response = await ApiClient.post<any>(`${this.POOL_BASE_PATH}/${poolId}/distribute_daf/`, {
      amount_cents: Math.round(params.amountCents),
      application_id: params.applicationId,
    });
    return transformFundingPool(response);
  }

  /**
   * Moderators only: what a refund would return to each contributor.
   * Changes nothing.
   *
   * @param poolId - Funding pool id
   */
  static async getRefundPreview(poolId: ID): Promise<FundingPoolRefundPreview> {
    const response = await ApiClient.get<any>(`${this.POOL_BASE_PATH}/${poolId}/refund_preview/`);
    return transformFundingPoolRefundPreview(response);
  }

  /**
   * Moderators only: close the pool and return its unallocated money to
   * contributors. Takes no input; the backend works out who gets what.
   *
   * @param poolId - Funding pool id
   * @returns The updated funding pool
   */
  static async refund(poolId: ID): Promise<FundingPool> {
    const response = await ApiClient.post<any>(`${this.POOL_BASE_PATH}/${poolId}/refund/`, {});
    return transformFundingPool(response);
  }

  /**
   * Moderators only: CSV of refunded donor-advised fund gifts, for staff to
   * return through Endaoment.
   *
   * @param poolId - Funding pool id
   */
  static async getDafRefundsCsv(poolId: ID): Promise<Blob> {
    return ApiClient.getBlob(`${this.POOL_BASE_PATH}/${poolId}/daf_refunds.csv/`);
  }
}
