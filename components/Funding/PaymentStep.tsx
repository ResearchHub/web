'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { PinnedFooter, type PinnedFooterContainer } from '@/components/ui/PinnedFooter';
import { cn } from '@/utils/styles';
import { Alert } from '@/components/ui/Alert';
import { PaymentWidget } from './PaymentWidget';
import { PaymentMethodList } from './PaymentMethodList';
import { PlatformFeeNote } from './PlatformFeeNote';
import { buildFundReturnUrl } from './fundPanelResume';
import { CreditCardForm } from './CreditCardForm';
import { getPaymentFees } from './lib/fees';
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
  PLATFORM_FEE_PERCENTAGE_RSC,
  PAYMENT_PROCESSING_FEE,
  dafProviderPaymentMethod,
  isDafPaymentMethod,
  type DafProvider,
  type PayNowMethod,
} from './lib/constants';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import type { PaymentIntentTarget } from '@/services/payment.service';

/** The longest the payment list waits for its methods before showing what it has. */
const METHODS_WAIT_MS = 4000;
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
  /** Whether to offer the donor-advised fund option (Endaoment and other DAFs) at all */
  offerEndaoment?: boolean;
  /** Something that adds a payment method or picks the default is still loading. */
  isLoadingMethods?: boolean;
  /** Whether the action is being processed */
  isProcessing?: boolean;
  /** Error message to display */
  error?: string | null;
  /** Called when payment is confirmed (not for the DAF methods or a wire, which have screens of their own) */
  onConfirmPayment: (paymentMethod: PayNowMethod) => void | Promise<void>;
  /** Called when the donor picks a wire, which has a screen of its own */
  onWireStart?: () => void;
  /** Called when the donor continues to recommend a grant from another DAF */
  onDafGrantStart?: (sponsor: DafSponsor) => void;
  /** The DAF the donor picked on the "Choose your DAF" screen, which the caller keeps */
  dafProvider?: DafProvider | null;
  /** Opens the "Choose your DAF" screen */
  onChooseDafProvider?: () => void;
  /** Called when Apple Pay/Google Pay payment succeeds */
  onPaymentRequestSuccess?: (paymentMethod?: 'apple_pay' | 'google_pay') => void;
  /** Called with why an Apple Pay/Google Pay payment didn't go through */
  onPaymentRequestError?: (message: string, paymentMethod: 'apple_pay' | 'google_pay') => void;
  /** Called when the funder picks another method, so an error about the last one can go */
  onMethodChange?: () => void;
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
  /**
   * `dropdown`, the default: the picked method in a box that opens into the list, with the line
   * items above the button. `list`: the wallet button first, then every method as a row with its
   * own total, and the total in one line by the button.
   */
  layout?: 'dropdown' | 'list';
  /**
   * List layout, signed out: every method shows, and paying signs in first. Gets the method the
   * funder was about to pay with.
   */
  onSignInToPay?: (method: PaymentMethodType) => void;
  /** List layout: the method to start on, e.g. the one picked before signing in. */
  initialMethod?: PaymentMethodType | null;
  /** The page Endaoment comes back to once connected; the current one when left out. */
  returnPath?: string;
}

const formatUsd = (amount: number) =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "$1,000", or "$1,000.50" with cents only when there are any. */
const formatDollars = (amount: number) =>
  `$${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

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
  isLoadingMethods = false,
  isProcessing = false,
  error,
  onConfirmPayment,
  onPaymentRequestSuccess,
  onPaymentRequestError,
  onMethodChange,
  onEndaomentPaymentConfirm,
  onDafGrantStart,
  onWireStart,
  dafProvider = null,
  onChooseDafProvider,
  onStripeReady,
  canPay = true,
  isAward = false,
  pinActionIn,
  layout = 'dropdown',
  onSignInToPay,
  initialMethod = null,
  returnPath,
}: PaymentStepProps) {
  const isList = layout === 'list';
  const isSignedOut = isList && !!onSignInToPay;
  const fundingPoolHoldingRsc = allocateFromPool?.fundingPool.amountHolding.rsc ?? null;
  const fundingPoolDafHoldingUsd = allocateFromPool?.dafHoldingUsd ?? 0;
  const fundingPoolDaf =
    fundingPoolDafHoldingUsd > 0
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
    // Signed out there are no balances yet: a card is what anyone can pay with.
    if (isSignedOut) return 'credit_card';
    if (!isAward || (method != null && AWARD_PAYMENT_METHODS.includes(method))) return method;
    return 'rsc';
  }, [
    isSignedOut,
    rscBalance,
    fundingCreditsBalance,
    amountInRsc,
    walletAvailability,
    fundingPoolHoldingRsc,
    fundingPoolDaf?.holdingUsd,
    isAward,
  ]);

  const startMethod = isList ? initialMethod : null;
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType | null>(
    dafProvider ? dafProviderPaymentMethod(dafProvider) : (startMethod ?? defaultPaymentMethod)
  );

  // Until the user picks a method (or starts on a card), the default follows
  // what it waits on: the wallet check and the balances. Not the amount:
  // switching methods as someone types would reload the card form or the
  // wallet button under them.
  const [hasPickedMethod, setHasPickedMethod] = useState(
    dafProvider !== null || startMethod !== null
  );
  useEffect(() => {
    // Someone back from signing in on another device may have picked a wallet this one lacks.
    const isMissingWallet =
      !walletAvailability.checking &&
      ((selectedMethod === 'apple_pay' && !walletAvailability.applePay) ||
        (selectedMethod === 'google_pay' && !walletAvailability.googlePay));
    if ((!hasPickedMethod || isMissingWallet) && defaultPaymentMethod !== null) {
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

  // The list shows placeholder rows until every method it may hold is known and the default is
  // picked, then appears once instead of filling in. A few seconds at most: a Stripe that never
  // loads (an ad blocker) shouldn't hold the card and ResearchCoin back.
  const [hasWaitedLongEnough, setHasWaitedLongEnough] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setHasWaitedLongEnough(true), METHODS_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  const isListLoading =
    isList && !hasWaitedLongEnough && (isLoadingMethods || walletAvailability.checking);

  // The method the list opens on leads it, chosen once the list is ready and again after signing
  // in, not as the amount changes, so rows don't move while someone types.
  const [topMethod, setTopMethod] = useState<{
    isSignedIn: boolean;
    method: PaymentMethodType | null;
  } | null>(null);
  if (isList && !isListLoading && topMethod?.isSignedIn !== !isSignedOut) {
    setTopMethod({ isSignedIn: !isSignedOut, method: defaultPaymentMethod });
  }

  const [isCreditCardComplete, setIsCreditCardComplete] = useState(false);
  const [selectedEndaomentFund, setSelectedEndaomentFund] = useState<EndaomentFund | null>(null);
  const dafSponsor: DafSponsor | null =
    dafProvider && dafProvider !== 'ENDAOMENT' ? dafProvider : null;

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
  const {
    platformFeePercentage: currentFeePercentage,
    platformFeeUsd,
    processingFeeUsd,
    totalDueUsd,
  } = getPaymentFees(selectedMethod, amountInUsd);
  const isFundingPoolDafMethod = selectedMethod === 'funding_pool_daf';
  const isFundingPoolMethod = selectedMethod === 'funding_pool' || isFundingPoolDafMethod;
  const hasProcessingFee = processingFeeUsd > 0;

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

  const isDafGrantMethod = selectedMethod === 'daf_grant' && dafSponsor !== null;
  const dafMinimumGrantUsd = (dafSponsor && DAF_SPONSORS[dafSponsor].minimumGrantUsd) ?? 0;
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
    if (selectedMethod === 'daf_grant' && dafSponsor) {
      onDafGrantStart?.(dafSponsor);
    } else if (selectedMethod && !isDafPaymentMethod(selectedMethod) && selectedMethod !== 'wire') {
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

  const analyticsTarget = useMemo(
    () =>
      'fundingPoolId' in paymentTarget
        ? { funding_pool_id: paymentTarget.fundingPoolId }
        : { fundraise_id: paymentTarget.fundraiseId },
    [paymentTarget]
  );

  // Handle payment method selection from widget
  const handlePaymentMethodChange = useCallback(
    (method: PaymentMethodType | null) => {
      onMethodChange?.();
      // Back on the donor-advised fund option, the DAF picked before stays picked.
      // With none picked yet, the option opens the screen to pick one. A wire has nothing to
      // pick, so it always opens its own screen, and Back finds the method picked before.
      // Signed out, a DAF or a wire starts by signing in: both are tied to the funder's account.
      if (isSignedOut && (method === 'daf' || method === 'wire')) {
        onSignInToPay?.(method);
      } else if (method === 'daf' && !dafProvider) {
        onChooseDafProvider?.();
      } else if (method === 'wire') {
        onWireStart?.();
      } else {
        setSelectedMethod(
          method === 'daf' && dafProvider ? dafProviderPaymentMethod(dafProvider) : method
        );
        setHasPickedMethod(method !== null);
      }
      // Reset credit card completeness when changing methods
      if (method !== 'credit_card') {
        setIsCreditCardComplete(false);
      }
      // Track payment method selection
      if (method) {
        AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_METHOD_SELECTED, {
          ...analyticsTarget,
          payment_method: method,
          amount_usd: amountInUsd,
        });
      }
    },
    [
      analyticsTarget,
      amountInUsd,
      dafProvider,
      onChooseDafProvider,
      onWireStart,
      isSignedOut,
      onSignInToPay,
      onMethodChange,
    ]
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

  // What the donor pays, read with the button that pays it rather than under the methods.
  const lineItems = (
    <div>
      {/* Funding contribution (amount going to fundraise) */}
      <div className="py-0.5 flex items-center justify-between">
        <span className="text-sm text-gray-600">
          {isFundingPoolMethod
            ? 'Allocation from pool'
            : isAward
              ? 'Prize'
              : 'Funding contribution'}
        </span>
        <span className="text-sm text-gray-900">{formatUsd(amountInUsd)}</span>
      </div>

      {/* Platform fee with what it pays for — omitted for funding-pool allocate (0%). */}
      {!isFundingPoolMethod && (
        <PlatformFeeNote
          percentage={currentFeePercentage}
          className="py-0.5"
          trailing={<span className="text-sm text-gray-600">{formatUsd(platformFeeUsd)}</span>}
        >
          <span className="text-sm text-gray-600">Platform fee ({currentFeePercentage}%)</span>
          {(selectedMethod === 'rsc' || selectedMethod === 'funding_credits') && (
            <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-700">
              Lowest fee
            </span>
          )}
        </PlatformFeeNote>
      )}

      {/* Payment processing fee - only for non-RSC methods */}
      {hasProcessingFee && (
        <div className="py-0.5 flex items-center justify-between">
          <span className="text-sm text-gray-600">
            Payment processing ({PAYMENT_PROCESSING_FEE.percentage}% + $0.30)
          </span>
          <span className="text-sm text-gray-600">{formatUsd(processingFeeUsd)}</span>
        </div>
      )}

      {/* Total due with divider */}
      <div className="pt-2 mt-1.5 flex items-start justify-between border-t border-gray-200">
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
          onError={(message) => onPaymentRequestError?.(message, selectedMethod)}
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

  if (isList) {
    const feesUsd = platformFeeUsd + processingFeeUsd;
    const isRscMethod =
      selectedMethod === 'rsc' ||
      selectedMethod === 'funding_credits' ||
      selectedMethod === 'funding_pool';
    const amountText = formatDollars(amountInUsd);

    let listConfirmLabel = isAward ? `Award ${amountText}` : `Fund ${amountText}`;
    if (isFundingPoolMethod) listConfirmLabel = `Allocate ${amountText}`;
    if (isDafGrantMethod) listConfirmLabel = 'Continue';
    // Not while the page is still finding out who is signed in, as right after signing in.
    if (isSignedOut && !isLoadingMethods) listConfirmLabel = 'Continue to fund';

    // Signed out, the card's field waits until after sign-in.
    const cardDetails = isSignedOut ? undefined : (
      <CreditCardForm
        amountDisplay={amountDisplay}
        isSubmitting={false}
        hideSubmitButton
        onCardComplete={handleCreditCardCompleteChange}
        onStripeReady={onStripeReady}
      />
    );

    const summaryLine = isFundingPoolMethod ? (
      'From the pool · no fees'
    ) : isDafGrantMethod ? (
      'Grant to recommend, with fees'
    ) : (
      <span>
        {amountText}
        {/* A phone keeps the line to one row. */}
        <span className="hidden sm:inline"> to the {isAward ? 'prize' : 'research'}</span>
        {` + ${formatUsd(feesUsd)} fees`}
      </span>
    );
    const summaryTotal = (
      <span className="flex flex-col items-end">
        <span className="text-lg font-bold tabular-nums text-gray-900">
          {formatUsd(totalDueUsd)}
        </span>
        {isRscMethod && (
          <span className="text-xs text-gray-500">
            {(amountInRsc * (1 + currentFeePercentage / 100)).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}{' '}
            RSC
          </span>
        )}
      </span>
    );
    const summary = isFundingPoolMethod ? (
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm text-gray-600">{summaryLine}</span>
        {summaryTotal}
      </div>
    ) : (
      <PlatformFeeNote
        percentage={currentFeePercentage}
        processing={hasProcessingFee ? `${PAYMENT_PROCESSING_FEE.percentage}% + $0.30` : undefined}
        trailing={summaryTotal}
      >
        <span className="text-sm text-gray-600">{summaryLine}</span>
      </PlatformFeeNote>
    );

    const isWalletMethod = selectedMethod === 'apple_pay' || selectedMethod === 'google_pay';
    const walletName = selectedMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay';

    // While the list is still loading, the footer holds only a disabled button: its total and
    // note belong to a method that isn't settled yet.
    const showsPlaceholderList = isListLoading || topMethod?.isSignedIn !== !isSignedOut;

    const listButton = showsPlaceholderList ? (
      <Button type="button" className="h-12 w-full text-base" disabled>
        {listConfirmLabel}
      </Button>
    ) : !isSignedOut && isWalletMethod ? (
      canPay && !isProcessing ? (
        <PaymentRequestButton
          amountCents={Math.round(totalDueUsd * 100)}
          amountInRsc={amountInRsc}
          paymentTarget={paymentTarget}
          label={isAward ? 'Prize' : 'Fund research'}
          unavailableText={`${walletName} not available on this device`}
          onSuccess={() => onPaymentRequestSuccess?.(selectedMethod)}
          onError={(message) => onPaymentRequestError?.(message, selectedMethod)}
        />
      ) : (
        <button
          type="button"
          disabled
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-black text-base font-semibold text-white opacity-40"
        >
          {isProcessing ? 'Processing...' : `Pay with ${walletName}`}
        </button>
      )
    ) : !isSignedOut && canPay && selectedMethod === 'endaoment' ? (
      <EndaomentPaymentButton
        isProcessing={isProcessing}
        selectedFund={selectedEndaomentFund}
        hasSufficientFunds={!isEndaomentInsufficientBalance}
        onConfirm={handleEndaomentConfirm}
        connectLabel="Continue to Endaoment"
        confirmLabel={listConfirmLabel}
        // Back from Endaoment, the panel reopens on it at this amount.
        getReturnUrl={() =>
          buildFundReturnUrl({ method: 'endaoment', amountUsd: amountInUsd }, returnPath)
        }
      />
    ) : (
      <Button
        type="button"
        variant="default"
        disabled={isSignedOut ? !canPay || !selectedMethod : isDisabled}
        className="w-full h-12 text-base"
        onClick={() =>
          isSignedOut ? selectedMethod && onSignInToPay?.(selectedMethod) : handleConfirm()
        }
      >
        {isProcessing ? 'Processing...' : listConfirmLabel}
      </Button>
    );

    const footnote =
      !isSignedOut && (selectedMethod === 'credit_card' || isWalletMethod)
        ? 'Paid securely through Stripe'
        : null;

    const footer = selectedMethod && (
      <>
        {!showsPlaceholderList && summary}
        {!showsPlaceholderList && alerts}
        {listButton}
        {!showsPlaceholderList && footnote && (
          <p className="text-center text-xs text-gray-500">{footnote}</p>
        )}
      </>
    );

    return (
      <div className={cn('flex flex-col', pinActionIn ? 'flex-1' : 'h-full')}>
        <div className="flex flex-1 flex-col gap-5">
          <PaymentMethodList
            isLoading={showsPlaceholderList}
            topMethod={topMethod?.method ?? null}
            amountInUsd={amountInUsd}
            amountInRsc={amountInRsc}
            rscBalance={rscBalance}
            fundingCreditsBalance={fundingCreditsBalance}
            allocateFromPool={allocateFromPool}
            selectedMethod={selectedMethod}
            onSelect={handlePaymentMethodChange}
            isSignedIn={!isSignedOut}
            walletAvailability={walletAvailability}
            offerDaf={offerEndaoment}
            isAward={isAward}
            dafProvider={dafProvider}
            onChangeDafProvider={onChooseDafProvider}
            cardDetails={cardDetails}
            onEndaomentFundSelected={setSelectedEndaomentFund}
          />
          {isBelowDafMinimum && dafSponsor && (
            <p className="text-xs text-amber-700">
              {DAF_SPONSORS[dafSponsor].name} grants start at {formatUsd(dafMinimumGrantUsd)}.
            </p>
          )}
        </div>
        {footer &&
          (pinActionIn ? (
            <PinnedFooter container={pinActionIn} className="space-y-3">
              {footer}
            </PinnedFooter>
          ) : (
            <div className="space-y-3 pt-6">{footer}</div>
          ))}
      </div>
    );
  }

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
          dafProvider={dafProvider}
          onChangeDafProvider={onChooseDafProvider}
          isAward={isAward}
        />

        {isBelowDafMinimum && dafSponsor && (
          <p className="text-xs text-amber-700">
            {DAF_SPONSORS[dafSponsor].name} grants start at {formatUsd(dafMinimumGrantUsd)}.
          </p>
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
            {lineItems}
            {alerts}
            {actionButton}
          </PinnedFooter>
        ) : (
          <div className="space-y-4 pt-6">
            {lineItems}
            {alerts}
            {actionButton}
          </div>
        ))}
    </div>
  );
}
