import {
  METHODS_WITH_PROCESSING_FEE,
  PAYMENT_FEES,
  PAYMENT_PROCESSING_FEE,
  PLATFORM_FEE_PERCENTAGE_RSC,
  type PaymentMethodType,
} from './constants';

export interface PaymentFees {
  /** The platform fee's rate, in percent. */
  platformFeePercentage: number;
  platformFeeUsd: number;
  /** Card processing, for the methods Stripe charges; 0 for the rest. */
  processingFeeUsd: number;
  /** What the funder pays: the amount plus both fees. */
  totalDueUsd: number;
}

/**
 * What paying `amountUsd` one way costs. The fees are added on top of the amount, so all of it
 * reaches the research. Allocating from an RFP's pool costs nothing.
 */
export function getPaymentFees(method: PaymentMethodType | null, amountUsd: number): PaymentFees {
  const isPoolAllocation = method === 'funding_pool' || method === 'funding_pool_daf';
  const platformFeePercentage =
    method && method in PAYMENT_FEES
      ? PAYMENT_FEES[method as keyof typeof PAYMENT_FEES]
      : PLATFORM_FEE_PERCENTAGE_RSC;
  const platformFeeUsd = isPoolAllocation ? 0 : amountUsd * (platformFeePercentage / 100);
  const processingFeeUsd =
    method && !isPoolAllocation && METHODS_WITH_PROCESSING_FEE.includes(method)
      ? amountUsd * (PAYMENT_PROCESSING_FEE.percentage / 100) +
        PAYMENT_PROCESSING_FEE.fixedCents / 100
      : 0;
  return {
    platformFeePercentage,
    platformFeeUsd,
    processingFeeUsd,
    totalDueUsd: amountUsd + platformFeeUsd + processingFeeUsd,
  };
}
