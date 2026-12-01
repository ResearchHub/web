'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { Info, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PinnedFooter, type PinnedFooterContainer } from '@/components/ui/PinnedFooter';
import { cn } from '@/utils/styles';
import { Alert } from '@/components/ui/Alert';
import { AutocompleteSelect, type SelectOption } from '@/components/ui/form/AutocompleteSelect';
import { Tooltip } from '@/components/ui/Tooltip';
import { Logo } from '@/components/ui/Logo';
import { PaymentWidget } from './PaymentWidget';
import { PaymentRequestButton } from './PaymentRequestButton';
import { EndaomentPaymentButton } from '@/components/Endaoment/EndaomentPaymentButton';
import { InsufficientBalanceAlert } from './InsufficientBalanceAlert';
import { EndaomentInsufficientFundsAlert } from '@/components/Endaoment/EndaomentInsufficientFundsAlert';
import type { EndaomentFund } from '@/services/endaoment.service';
import type { DafSponsor } from '@/types/dafGrant';
import {
  usePaymentCalculations,
  getDefaultPaymentMethod,
  type AllocateFromFundingPoolOption,
  type PaymentMethodType,
  type WalletAvailability,
} from './lib';
import type { StripePaymentContext } from './CreditCardForm';
import {
  AWARD_PAYMENT_METHODS,
  DAF_SPONSORS,
  FEATURED_DAF_SPONSORS,
  PAYMENT_FEES,
  PLATFORM_FEE_PERCENTAGE_RSC,
  PAYMENT_PROCESSING_FEE,
  METHODS_WITH_PROCESSING_FEE,
} from './lib/constants';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import type { PaymentIntentTarget } from '@/services/payment.service';

interface PaymentStepProps {
  /** Amount in RSC (before fees) */
  amountInRsc: number;
  /** Amount in USD */
  amountInUsd: number;
  /** Amount display string */
  amountDisplay: string;
  /** User's RSC balance available for funding (available + promotional) */
  rscBalance: number;
  /** User's funding credits balance (excludes promotional RSC) */
  fundingCreditsBalance?: number;
  /**
   * When set, offers allocate-from-RFP-pool.
   */
  allocateFromPool?: AllocateFromFundingPoolOption | null;
  /** Fundraise or funding pool target for Apple Pay / Google Pay */
  paymentTarget: PaymentIntentTarget;
  /** Wallet payment method availability from Stripe (resolved at modal level) */
  walletAvailability: WalletAvailability;
  /** Whether to list the donor-advised fund options (Endaoment and other DAFs) at all */
  offerEndaoment?: boolean;
  /** Whether the fundraise has a non-profit org (enables the Endaoment option) */
  hasNonprofit?: boolean;
  /** Whether the action is being processed */
  isProcessing?: boolean;
  /** Error message to display */
  error?: string | null;
  /** Called when payment is confirmed (excludes the DAF methods, which have separate flows) */
  onConfirmPayment: (
    paymentMethod: Exclude<PaymentMethodType, 'endaoment' | 'daf_grant'>
  ) => void | Promise<void>;
  /** Called when the donor continues to recommend a grant from another DAF */
  onDafGrantStart?: (sponsor: DafSponsor) => void;
  /** Called when Apple Pay/Google Pay payment succeeds */
  onPaymentRequestSuccess?: (paymentMethod?: 'apple_pay' | 'google_pay') => void;
  /** Called when Endaoment payment is confirmed */
  onEndaomentPaymentConfirm?: (fundId: string) => void;
  /** Called when Stripe context is ready for payment confirmation */
  onStripeReady?: (context: StripePaymentContext | null) => void;
  /**
   * False while the amount can't be paid (under the minimum, over the
   * maximum, or empty). Every way to pay waits, the wallet and Endaoment
   * buttons included.
   */
  canPay?: boolean;
  /**
   * Award proposals. RSC, the RFP pool, and Stripe (card, Apple Pay, Google
   * Pay) stay. Donor-advised funds and PayPal stay hidden.
   */
  isAward?: boolean;
  /**
   * Pins the confirm button, with any error or balance alert just above it, to
   * the bottom of the drawer or side panel this step scrolls in.
   */
  pinActionIn?: PinnedFooterContainer;
}

const OTHER_DAF_SPONSORS = (Object.keys(DAF_SPONSORS) as DafSponsor[]).filter(
  (sponsor) => !FEATURED_DAF_SPONSORS.includes(sponsor)
);

/** A sponsor as a search result. */
const toSponsorOption = (sponsor: DafSponsor): SelectOption<DafSponsor> => ({
  value: sponsor,
  label: DAF_SPONSORS[sponsor].name,
  data: sponsor,
});

/** The sponsors that aren't cards whose name matches, then always "Another provider". */
const searchOtherDafSponsors = (query: string) =>
  Promise.resolve(
    OTHER_DAF_SPONSORS.filter(
      (sponsor) =>
        sponsor === 'OTHER' ||
        DAF_SPONSORS[sponsor].name.toLowerCase().includes(query.toLowerCase())
    ).map(toSponsorOption)
  );

/**
 * Payment step component combining payment method selection with receipt-style line items.
 * This is the second step in the funding flow.
 */
export function PaymentStep({
  amountInRsc,
  amountInUsd,
  amountDisplay,
  rscBalance,
  fundingCreditsBalance = 0,
  allocateFromPool = null,
  paymentTarget,
  walletAvailability,
  offerEndaoment = false,
  hasNonprofit = false,
  isProcessing = false,
  error,
  onConfirmPayment,
  onPaymentRequestSuccess,
  onEndaomentPaymentConfirm,
  onDafGrantStart,
  onStripeReady,
  canPay = true,
  isAward = false,
  pinActionIn,
}: PaymentStepProps) {
  const fundingPoolHoldingRsc = allocateFromPool?.fundingPool.amountHolding.rsc ?? null;
  const fundingPoolDafHoldingUsd = allocateFromPool?.dafHoldingUsd ?? 0;
  const fundingPoolDaf =
    allocateFromPool?.proposalHasNonprofit && fundingPoolDafHoldingUsd > 0
      ? { holdingUsd: fundingPoolDafHoldingUsd, amountUsd: amountInUsd }
      : null;

  const defaultPaymentMethod = useMemo(() => {
    const method = getDefaultPaymentMethod(
      rscBalance,
      fundingCreditsBalance,
      amountInRsc,
      PLATFORM_FEE_PERCENTAGE_RSC,
      walletAvailability,
      fundingPoolHoldingRsc,
      fundingPoolDaf
    );
    if (!isAward || (method != null && AWARD_PAYMENT_METHODS.includes(method))) return method;
    return 'rsc';
  }, [
    rscBalance,
    fundingCreditsBalance,
    amountInRsc,
    walletAvailability,
    fundingPoolHoldingRsc,
    fundingPoolDaf?.holdingUsd,
    isAward,
  ]);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType | null>(
    defaultPaymentMethod
  );

  // Until the user picks a method (or starts on a card), the default follows
  // what it waits on: the wallet check and the balances. Not the amount:
  // switching methods as someone types would reload the card form or the
  // wallet button under them.
  const [hasPickedMethod, setHasPickedMethod] = useState(false);
  useEffect(() => {
    if (!hasPickedMethod && defaultPaymentMethod !== null) {
      setSelectedMethod(defaultPaymentMethod);
    }
  }, [
    walletAvailability.checking,
    walletAvailability.applePay,
    walletAvailability.googlePay,
    rscBalance,
    fundingCreditsBalance,
    fundingPoolHoldingRsc,
    fundingPoolDaf?.holdingUsd,
    hasPickedMethod,
  ]);

  const [isCreditCardComplete, setIsCreditCardComplete] = useState(false);
  const [selectedEndaomentFund, setSelectedEndaomentFund] = useState<EndaomentFund | null>(null);
  const [dafSponsor, setDafSponsor] = useState<DafSponsor>('FIDELITY_CHARITABLE');

  // Balance check uses the balance that matches the selected method
  // (pool holding for funding_pool, funding credits, or available + promotional RSC).
  const balanceForSelectedMethod =
    selectedMethod === 'funding_pool'
      ? (fundingPoolHoldingRsc ?? 0)
      : selectedMethod === 'funding_credits'
        ? fundingCreditsBalance
        : rscBalance;
  const { insufficientBalance } = usePaymentCalculations({
    amountInRsc,
    rscBalance: balanceForSelectedMethod,
    paymentMethod:
      selectedMethod === 'funding_credits'
        ? 'funding_credits'
        : selectedMethod === 'funding_pool'
          ? 'funding_pool'
          : 'rsc',
  });

  // Calculate fees in USD - fees are ADDED on top of user's input
  // Fee percentage depends on the selected payment method
  const currentFeePercentage =
    selectedMethod && selectedMethod in PAYMENT_FEES
      ? PAYMENT_FEES[selectedMethod as keyof typeof PAYMENT_FEES]
      : PLATFORM_FEE_PERCENTAGE_RSC;
  const isFundingPoolDafMethod = selectedMethod === 'funding_pool_daf';
  const isFundingPoolMethod = selectedMethod === 'funding_pool' || isFundingPoolDafMethod;
  const platformFeeUsd = isFundingPoolMethod ? 0 : amountInUsd * (currentFeePercentage / 100);

  // Payment processing fee only for non-RSC methods
  const hasProcessingFee =
    selectedMethod && !isFundingPoolMethod && METHODS_WITH_PROCESSING_FEE.includes(selectedMethod);
  const processingFeeUsd = hasProcessingFee
    ? amountInUsd * (PAYMENT_PROCESSING_FEE.percentage / 100) +
      PAYMENT_PROCESSING_FEE.fixedCents / 100
    : 0;

  const totalDueUsd = amountInUsd + platformFeeUsd + processingFeeUsd;

  const formatUsd = (amount: number) =>
    `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const isRscInsufficientBalance =
    (selectedMethod === 'rsc' ||
      selectedMethod === 'funding_credits' ||
      selectedMethod === 'funding_pool') &&
    insufficientBalance;
  const isPoolDafInsufficientBalance =
    isFundingPoolDafMethod && amountInUsd > fundingPoolDafHoldingUsd;

  // Check if selected Endaoment fund has insufficient balance
  const isEndaomentInsufficientBalance = Boolean(
    selectedMethod === 'endaoment' &&
    selectedEndaomentFund &&
    (parseFloat(selectedEndaomentFund.usdcBalance) || 0) < totalDueUsd
  );

  // Check if credit card is selected but not complete
  const isCreditCardIncomplete = selectedMethod === 'credit_card' && !isCreditCardComplete;

  const isDafGrantMethod = selectedMethod === 'daf_grant';
  const dafMinimumGrantUsd = DAF_SPONSORS[dafSponsor].minimumGrantUsd ?? 0;
  const isBelowDafMinimum = isDafGrantMethod && totalDueUsd < dafMinimumGrantUsd;

  const isDisabled =
    !canPay ||
    isProcessing ||
    !selectedMethod ||
    isRscInsufficientBalance ||
    isPoolDafInsufficientBalance ||
    isCreditCardIncomplete ||
    isBelowDafMinimum;
  let confirmLabel = isFundingPoolMethod ? 'Confirm & Allocate' : 'Confirm & Pay';
  if (isDafGrantMethod) confirmLabel = 'Continue';

  const handleConfirm = useCallback(() => {
    // Endaoment uses a separate flow (handleEndaomentConfirm).
    if (selectedMethod === 'daf_grant') {
      onDafGrantStart?.(dafSponsor);
    } else if (selectedMethod && selectedMethod !== 'endaoment') {
      onConfirmPayment(selectedMethod);
    }
  }, [selectedMethod, onConfirmPayment, onDafGrantStart, dafSponsor]);

  const handleEndaomentConfirm = useCallback(() => {
    if (selectedEndaomentFund && onEndaomentPaymentConfirm) {
      onEndaomentPaymentConfirm(selectedEndaomentFund.id);
    }
  }, [selectedEndaomentFund, onEndaomentPaymentConfirm]);

  const handleCreditCardCompleteChange = useCallback((isComplete: boolean) => {
    setIsCreditCardComplete(isComplete);
    // Card details typed in keep the card, whatever the amount does next.
    if (isComplete) setHasPickedMethod(true);
  }, []);

  // Handle payment method selection from widget
  const handlePaymentMethodChange = useCallback(
    (method: PaymentMethodType | null) => {
      setSelectedMethod(method);
      setHasPickedMethod(method !== null);
      // Reset credit card completeness when changing methods
      if (method !== 'credit_card') {
        setIsCreditCardComplete(false);
      }
      // Track payment method selection
      if (method) {
        AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_METHOD_SELECTED, {
          ...('fundingPoolId' in paymentTarget
            ? { funding_pool_id: paymentTarget.fundingPoolId }
            : { fundraise_id: paymentTarget.fundraiseId }),
          payment_method: method,
          amount_usd: amountInUsd,
        });
      }
    },
    [paymentTarget, amountInUsd]
  );

  // Dummy handlers for PaymentWidget (we handle the action in this component)
  const handlePreviewTransaction = useCallback(() => {
    // No-op - we use the confirm button below instead
  }, []);

  const alerts = (
    <>
      {/* Insufficient balance alert for RSC / pool */}
      {(isRscInsufficientBalance || isPoolDafInsufficientBalance) &&
        (isFundingPoolMethod ? (
          <Alert variant="error">
            Amount exceeds the funding pool balance available to allocate.
          </Alert>
        ) : (
          <InsufficientBalanceAlert />
        ))}

      {/* Insufficient balance alert for Endaoment */}
      {isEndaomentInsufficientBalance && <EndaomentInsufficientFundsAlert />}

      {/* Error Alert */}
      {error && <Alert variant="error">{error}</Alert>}
    </>
  );

  const actionButton = (
    <>
      {!canPay ? (
        <Button type="button" variant="default" disabled className="w-full h-12 text-base">
          {confirmLabel}
        </Button>
      ) : selectedMethod === 'apple_pay' || selectedMethod === 'google_pay' ? (
        <PaymentRequestButton
          amountCents={Math.round(totalDueUsd * 100)}
          amountInRsc={amountInRsc}
          paymentTarget={paymentTarget}
          label="Fund Research"
          unavailableText={
            selectedMethod === 'apple_pay'
              ? 'Apple Pay not available on this device'
              : 'Google Pay not available on this device'
          }
          onSuccess={() => onPaymentRequestSuccess?.(selectedMethod)}
          onError={(err) => console.error('Payment request error:', err)}
        />
      ) : selectedMethod === 'endaoment' ? (
        <EndaomentPaymentButton
          isProcessing={isProcessing}
          selectedFund={selectedEndaomentFund}
          hasSufficientFunds={!isEndaomentInsufficientBalance}
          onConfirm={handleEndaomentConfirm}
        />
      ) : (
        <Button
          type="button"
          variant="default"
          disabled={isDisabled}
          className="w-full h-12 text-base"
          onClick={handleConfirm}
        >
          {isProcessing ? 'Processing...' : confirmLabel}
        </Button>
      )}
    </>
  );

  return (
    <div className={cn('flex flex-col', pinActionIn ? 'flex-1' : 'h-full')}>
      {/* Content area */}
      <div className="space-y-6 flex-1">
        {/* Payment Method Selector */}
        <PaymentWidget
          amountInRsc={amountInRsc}
          amountInUsd={amountInUsd}
          amountDisplay={amountDisplay}
          rscBalance={rscBalance}
          fundingCreditsBalance={fundingCreditsBalance}
          allocateFromPool={allocateFromPool}
          onPreviewTransaction={handlePreviewTransaction}
          selectedPaymentMethod={selectedMethod}
          onPaymentMethodChange={handlePaymentMethodChange}
          onCreditCardCompleteChange={handleCreditCardCompleteChange}
          onEndaomentFundSelected={setSelectedEndaomentFund}
          onStripeReady={onStripeReady}
          hideButton
          walletAvailability={walletAvailability}
          offerEndaoment={offerEndaoment}
          hasNonprofit={hasNonprofit}
          isAward={isAward}
        />

        {isDafGrantMethod && (
          <div>
            <p className="text-sm font-medium text-gray-700">Where is your DAF?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {FEATURED_DAF_SPONSORS.map((sponsor) => {
                const { name, logo, isWordmark, minimumGrantUsd } = DAF_SPONSORS[sponsor];
                return (
                  <button
                    key={sponsor}
                    type="button"
                    aria-pressed={sponsor === dafSponsor}
                    onClick={() => setDafSponsor(sponsor)}
                    className={cn(
                      'flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition-colors',
                      sponsor === dafSponsor
                        ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                        : 'border-gray-200 hover:border-gray-300'
                    )}
                  >
                    <span className="flex h-7 max-w-full items-center gap-2">
                      <img
                        src={logo!}
                        alt={isWordmark ? name : ''}
                        className={isWordmark ? 'h-full max-w-full object-contain' : 'h-6 w-6'}
                      />
                      {!isWordmark && (
                        <span className="text-sm font-medium leading-tight text-gray-900">
                          {name}
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-gray-500">${minimumGrantUsd} minimum</span>
                  </button>
                );
              })}
            </div>
            <AutocompleteSelect<DafSponsor>
              className="mt-2"
              placeholder="Search other DAF providers"
              value={
                FEATURED_DAF_SPONSORS.includes(dafSponsor) ? null : toSponsorOption(dafSponsor)
              }
              onChange={(option) => setDafSponsor(option?.data ?? 'FIDELITY_CHARITABLE')}
              onSearch={searchOtherDafSponsors}
              minSearchLength={1}
              debounceMs={0}
              renderOption={(option, { focus }) => (
                <li
                  className={cn(
                    'flex cursor-pointer list-none items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-900',
                    focus && 'bg-gray-100'
                  )}
                >
                  <span className="flex w-20 shrink-0">
                    {DAF_SPONSORS[option.data!].logo ? (
                      <img
                        src={DAF_SPONSORS[option.data!].logo!}
                        alt=""
                        className="h-5 max-w-full object-contain"
                      />
                    ) : (
                      <Landmark className="h-5 w-5 text-gray-400" />
                    )}
                  </span>
                  {option.label}
                </li>
              )}
            />
            <p className="mt-3 rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
              Next you&apos;ll get the fields to paste into {DAF_SPONSORS[dafSponsor].name}. The
              grant goes to Endaoment for the ResearchHub Charitable Fund, so there&apos;s no
              processing fee.
            </p>
            {isBelowDafMinimum && (
              <p className="mt-1.5 text-xs text-amber-700">
                {DAF_SPONSORS[dafSponsor].name} grants start at {formatUsd(dafMinimumGrantUsd)}.
              </p>
            )}
          </div>
        )}

        {/* Receipt-style line items */}
        {selectedMethod && (
          <div className="space-y-4">
            {/* Line items */}
            <div className="space-y-1">
              {/* Funding contribution (amount going to fundraise) */}
              <div className="py-1.5 flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {isFundingPoolMethod
                    ? 'Allocation from pool'
                    : isAward
                      ? 'Prize'
                      : 'Funding contribution'}
                </span>
                <span className="text-sm text-gray-900">{formatUsd(amountInUsd)}</span>
              </div>

              {/* Platform fee with tooltip — omitted for funding-pool allocate (0%). */}
              {!isFundingPoolMethod && (
                <div className="py-1.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm text-gray-600">
                      Platform fee ({currentFeePercentage}%)
                    </span>
                    <Tooltip
                      content={
                        <div className="text-left space-y-3 py-1">
                          {/* Header with logo */}
                          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                            <Logo noText size={32} />
                            <span className="text-base font-medium text-gray-800">
                              Platform Fee
                            </span>
                          </div>

                          {/* Fee breakdown */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">ResearchHub Inc</span>
                              <span className="font-medium text-gray-800">
                                {currentFeePercentage - 2}%
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">ResearchHub Foundation</span>
                              <span className="font-medium text-gray-800">2%</span>
                            </div>
                          </div>

                          {/* Footer note */}
                          <p className="text-xs text-gray-600 pt-1 border-t border-gray-100">
                            Supports open science infrastructure
                          </p>
                        </div>
                      }
                      width="w-64"
                    >
                      <Info className="h-4 w-4 text-gray-500 cursor-help" />
                    </Tooltip>
                    {(selectedMethod === 'rsc' || selectedMethod === 'funding_credits') && (
                      <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-700">
                        Lowest fee
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-gray-600">{formatUsd(platformFeeUsd)}</span>
                </div>
              )}

              {/* Payment processing fee - only for non-RSC methods */}
              {hasProcessingFee && (
                <div className="py-1.5 flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Payment processing ({PAYMENT_PROCESSING_FEE.percentage}% + $0.30)
                  </span>
                  <span className="text-sm text-gray-600">{formatUsd(processingFeeUsd)}</span>
                </div>
              )}

              {/* Total due with divider */}
              <div className="pt-3 mt-2 flex items-start justify-between border-t border-gray-200">
                <span className="text-base font-semibold text-gray-900">
                  {isDafGrantMethod ? 'Grant to recommend' : 'Total Due'}
                </span>
                <div className="flex flex-col items-end">
                  <span className="text-lg font-bold text-gray-900">{formatUsd(totalDueUsd)}</span>
                  {(selectedMethod === 'rsc' ||
                    selectedMethod === 'funding_credits' ||
                    selectedMethod === 'funding_pool') && (
                    <span className="text-xs text-gray-500">
                      {(amountInRsc * (1 + currentFeePercentage / 100)).toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })}{' '}
                      RSC
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!pinActionIn && alerts}
          </div>
        )}

        {/* Prompt to select payment method */}
        {!selectedMethod && (
          <p className="text-sm text-gray-500 text-center">
            Select a payment method above to continue
          </p>
        )}
      </div>

      {/* Payment Button - pinned to bottom */}
      {selectedMethod &&
        (pinActionIn ? (
          <PinnedFooter container={pinActionIn} className="space-y-3">
            {alerts}
            {actionButton}
          </PinnedFooter>
        ) : (
          <div className="pt-6">{actionButton}</div>
        ))}
    </div>
  );
}
