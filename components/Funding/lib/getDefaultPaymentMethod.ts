import { type PaymentMethodType } from './constants';
import { type WalletAvailability } from './useWalletAvailability';

/**
 * Determine the default payment method based on the user's balances and
 * actual wallet availability (from Stripe's canMakePayment check).
 *
 * Priority:
 * 1. Funding pool — grant creators/mods allocating from RFP holdings (no fees):
 *    RSC when it covers the amount, else donor-advised fund dollars when the
 *    proposal is at a nonprofit and they cover it
 * 2. Funding Credits — if the user's funding credits cover the contribution
 * 3. RSC - if available + promotional RSC covers the contribution
 * 4. Apple Pay - if available on this device
 * 5. Google Pay - if available on this device
 * 6. Credit Card - fallback
 *
 * Returns `null` when wallet availability is still being checked and neither
 * RSC-based method can cover the amount.
 */
export function getDefaultPaymentMethod(
  rscBalance: number,
  fundingCreditsBalance: number,
  amountInRsc: number,
  platformFeePercent: number,
  walletAvailability: WalletAvailability,
  fundingPoolHoldingRsc?: number | null,
  fundingPoolDaf?: { holdingUsd: number; amountUsd: number } | null
): PaymentMethodType | null {
  if (
    fundingPoolHoldingRsc != null &&
    fundingPoolHoldingRsc > 0 &&
    fundingPoolHoldingRsc >= amountInRsc
  ) {
    return 'funding_pool';
  }
  if (fundingPoolDaf && fundingPoolDaf.holdingUsd >= fundingPoolDaf.amountUsd) {
    return 'funding_pool_daf';
  }

  const rscAmountWithFees = amountInRsc * (1 + platformFeePercent / 100);

  if (fundingCreditsBalance >= rscAmountWithFees) {
    return 'funding_credits';
  }

  if (rscBalance >= rscAmountWithFees) {
    return 'rsc';
  }

  if (walletAvailability.checking) {
    return null;
  }

  if (walletAvailability.applePay) {
    return 'apple_pay';
  }

  if (walletAvailability.googlePay) {
    return 'google_pay';
  }

  return 'credit_card';
}
