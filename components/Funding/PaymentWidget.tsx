'use client';

import { useState, useEffect, useId } from 'react';
import { CreditCard, Plus, Minus, Check, Coins } from 'lucide-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faApplePay, faGooglePay, faPaypal } from '@fortawesome/free-brands-svg-icons';
import { ResearchCoinIcon } from '@/components/ui/icons/ResearchCoinIcon';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';
import Image from 'next/image';
import {
  usePaymentMethod,
  usePaymentCalculations,
  AWARD_PAYMENT_METHODS,
  HIDDEN_PAYMENT_METHODS,
  type AllocateFromFundingPoolOption,
  type PaymentMethodType,
  type WalletAvailability,
} from './lib';
import { PAYMENT_FEES } from './lib/constants';
import { CreditCardForm, type StripePaymentContext } from './CreditCardForm';
import { useEndaoment } from '@/contexts/EndaomentContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { EndaomentFundSelector } from '@/components/Endaoment/EndaomentFundSelector';
import { useDisconnectEndaoment } from '@/components/Endaoment/lib/hooks/useDisconnectEndaoment';
import { EndaomentFund } from '@/services/endaoment.service';
import { formatUsdValue } from '@/utils/number';
import type { DafProviderChoice } from '@/types/dafPledge';
import { DafProviderPicker } from './daf/DafProviderPicker';
import { getDafProvider } from './daf/dafProviders';

interface PaymentOption {
  id: PaymentMethodType;
  title: string;
  description?: React.ReactNode; // Optional - only for RSC and Endaoment
  icon: React.ReactNode;
  badge?: string;
  /** When set, the option is shown but can't be picked; shown on hover */
  disabledReason?: string;
}

interface PaymentWidgetProps {
  /** Amount in RSC for payment calculations */
  amountInRsc: number;
  /** Amount in USD for DAF account comparison */
  amountInUsd: number;
  /** Amount display string (e.g., "$100.00") */
  amountDisplay: string;
  /** User's RSC balance available for funding (available + promotional) */
  rscBalance: number;
  /** User's funding credits balance (excludes promotional RSC) */
  fundingCreditsBalance?: number;
  /**
   * When set, shows allocate-from-RFP-pool as a payment option for grant
   */
  allocateFromPool?: AllocateFromFundingPoolOption | null;
  /** Called when user clicks "Preview Payment" (for payment methods with preview) */
  onPreviewTransaction: (paymentMethod: Exclude<PaymentMethodType, 'endaoment' | 'other'>) => void;
  /** Called when user clicks "Login to Endaoment" */
  onEndaomentLogin?: () => void;
  /** Whether the CTA button should be disabled */
  isButtonDisabled?: boolean;
  /** The selected payment method, which the caller keeps */
  selectedPaymentMethod?: PaymentMethodType | null;
  /** Callback when payment method changes (for lifting state) */
  onPaymentMethodChange?: (method: PaymentMethodType | null) => void;
  /** Callback when credit card completeness changes */
  onCreditCardCompleteChange?: (isComplete: boolean) => void;
  /** Callback when an Endaoment fund is selected (or deselected) */
  onEndaomentFundSelected?: (fund: EndaomentFund | null) => void;
  /** Callback when Stripe context is ready for payment confirmation */
  onStripeReady?: (context: StripePaymentContext | null) => void;
  /** Whether to hide the CTA button (when used inside PaymentStep) */
  hideButton?: boolean;
  /** Wallet payment method availability from Stripe */
  walletAvailability: WalletAvailability;
  /** Whether to list the Endaoment (DAF) option at all */
  offerEndaoment?: boolean;
  /**
   * Whether the fundraise has a non-profit org attached. Without one the
   * Endaoment option is listed but disabled.
   */
  hasNonprofit?: boolean;
  /**
   * Award proposals. RSC, the RFP pool, and Stripe (card, Apple Pay, Google
   * Pay) stay. A Stripe charge is an RSC purchase that lands in the escrow.
   */
  isAward?: boolean;
  /**
   * Where the donor's DAF is, once the DAF option is picked. Endaoment pays
   * through its connection; any other provider gives a grant by hand.
   */
  dafProvider?: DafProviderChoice | null;
  onDafProviderChange?: (provider: DafProviderChoice) => void;
}

/** Subtitle for the DAF option, by availability, provider and connection state. */
function getDafDescription(
  hasNonprofit: boolean,
  provider: DafProviderChoice | null,
  connected: boolean,
  fund: EndaomentFund | null
): string {
  if (!hasNonprofit) return 'Not available for this proposal';
  if (provider && provider !== 'ENDAOMENT') return getDafProvider(provider).name;
  if (provider !== 'ENDAOMENT') return 'Fidelity, Schwab, Vanguard, Endaoment and more';
  if (!connected) return 'Via Endaoment';
  if (!fund) return 'Select a fund';
  return `Balance:  ${formatUsdValue(fund.usdcBalance, 0, false)}`;
}

/**
 * Payment method selection widget.
 * Click header to expand/collapse. Selection auto-collapses.
 * CC form appears below widget when Credit Card is selected.
 */
export function PaymentWidget({
  amountInRsc,
  amountInUsd,
  amountDisplay,
  rscBalance,
  fundingCreditsBalance = 0,
  allocateFromPool = null,
  onPreviewTransaction,
  onEndaomentLogin,
  isButtonDisabled = false,
  selectedPaymentMethod,
  onPaymentMethodChange,
  onCreditCardCompleteChange,
  onEndaomentFundSelected,
  onStripeReady,
  hideButton = false,
  walletAvailability,
  offerEndaoment = false,
  hasNonprofit = false,
  isAward = false,
  dafProvider = null,
  onDafProviderChange,
}: PaymentWidgetProps) {
  const selectedMethod = selectedPaymentMethod ?? null;
  const { isExpanded, toggleExpanded, selectMethod } = usePaymentMethod({
    onMethodChange: onPaymentMethodChange,
  });

  // Endaoment connection status and funds from context
  const { connected, funds } = useEndaoment();
  const { disconnect, isDisconnecting } = useDisconnectEndaoment();

  // State for selected DAF fund (Endaoment)
  const [selectedDafAccountId, setSelectedDafAccountId] = useState<string | null>(null);

  // State for credit card completeness
  const [isCreditCardComplete, setIsCreditCardComplete] = useState(false);

  // Handler for credit card completeness that also notifies parent
  const handleCreditCardComplete = (isComplete: boolean) => {
    setIsCreditCardComplete(isComplete);
    onCreditCardCompleteChange?.(isComplete);
  };

  // Calculate if RSC balance is insufficient (only when RSC is selected)
  const { insufficientBalance } = usePaymentCalculations({
    amountInRsc,
    rscBalance,
    paymentMethod: 'rsc', // Always calculate for RSC to check balance
  });

  // Preselect the DAF with highest balance
  useEffect(() => {
    if (funds.length > 0 && !selectedDafAccountId) {
      const fundWithHighestBalance = funds.reduce((best, fund) => {
        const bestBalance = parseFloat(best.usdcBalance) || 0;
        const fundBalance = parseFloat(fund.usdcBalance) || 0;
        return fundBalance > bestBalance ? fund : best;
      }, funds[0]);
      setSelectedDafAccountId(fundWithHighestBalance.id);
    }
  }, [funds, selectedDafAccountId]);

  // Resolve the selected Endaoment fund and notify parent
  const selectedEndaomentFund = funds.find((f) => f.id === selectedDafAccountId) ?? null;

  useEffect(() => {
    onEndaomentFundSelected?.(selectedEndaomentFund);
  }, [selectedEndaomentFund, onEndaomentFundSelected]);

  const disabledReasonIdPrefix = useId();
  const { exchangeRate } = useExchangeRate();
  const formatWhole = (amount: number) =>
    amount.toLocaleString(undefined, { maximumFractionDigits: 0 });
  const renderRscBalance = (rsc: number) => {
    const usd = exchangeRate ? rsc * exchangeRate : 0;
    return (
      <>
        <span className="text-gray-700 font-medium">${formatWhole(usd)}</span>
        <span className="text-gray-500"> · {formatWhole(rsc)} RSC</span>
      </>
    );
  };

  const fundingPoolHoldingRsc = allocateFromPool?.fundingPool.amountHolding.rsc ?? 0;
  const fundingPoolDafHoldingUsd = allocateFromPool?.dafHoldingUsd ?? 0;
  const showPoolRsc = !!allocateFromPool && fundingPoolHoldingRsc > 0;
  const showPoolDaf = !!allocateFromPool && fundingPoolDafHoldingUsd > 0;

  const paymentOptions: PaymentOption[] = [
    {
      id: 'funding_pool',
      // Paying a prize comes out of the RFP's prize pool.
      title: isAward ? 'Prize pool' : showPoolDaf ? 'Funding pool (RSC)' : 'Funding pool',
      description: renderRscBalance(fundingPoolHoldingRsc),
      icon: <Coins className="h-[18px] w-[18px] text-primary-600" />,
      badge: 'No fee',
    },
    {
      id: 'funding_pool_daf',
      title: 'Funding pool (DAF)',
      description: `$${formatWhole(fundingPoolDafHoldingUsd)} available`,
      disabledReason: allocateFromPool?.proposalHasNonprofit
        ? undefined
        : 'Only for nonprofit proposals',
      icon: <Coins className="h-[18px] w-[18px] text-primary-600" />,
      badge: 'No fee',
    },
    {
      id: 'funding_credits',
      title: 'Funding Credits',
      description: renderRscBalance(fundingCreditsBalance),
      icon: <ResearchCoinIcon size={18} variant="green" outlined />,
    },
    {
      id: 'rsc',
      title: 'ResearchCoin',
      description: renderRscBalance(rscBalance),
      icon: <ResearchCoinIcon size={18} />,
    },
    {
      id: 'endaoment',
      title: 'Donor-Advised Fund (DAF)',
      description: getDafDescription(hasNonprofit, dafProvider, connected, selectedEndaomentFund),
      disabledReason: hasNonprofit
        ? undefined
        : "This proposal isn't linked to a nonprofit, so it can't accept donor-advised fund donations.",
      icon: (
        <Image
          src="/logos/endaoment_color.svg"
          alt="Endaoment"
          width={18}
          height={18}
          className="object-contain"
        />
      ),
    },
    {
      id: 'credit_card',
      title: 'Credit Card',
      icon: <CreditCard className="h-[18px] w-[18px] text-gray-600" />,
    },
    {
      id: 'apple_pay',
      title: 'Apple Pay',
      icon: <FontAwesomeIcon icon={faApplePay} className="h-6 w-6 text-gray-800" />,
    },
    {
      id: 'google_pay',
      title: 'Google Pay',
      icon: <FontAwesomeIcon icon={faGooglePay} className="h-6 w-6 text-gray-600" />,
    },
    {
      id: 'paypal',
      title: 'PayPal',
      icon: <FontAwesomeIcon icon={faPaypal} className="h-[18px] w-[18px] text-[#003087]" />,
    },
  ];

  // Filter payment methods based on actual device capabilities from Stripe.
  // - Hide Funding pool unless the user can allocate from the linked RFP pool
  // - Hide Endaoment unless the caller offers it (disabled, not hidden, when
  //   the fundraise has no associated non-profit)
  // - Hide Apple Pay if not available on this device
  // - Hide Google Pay if not available OR if Apple Pay is available
  //   (Stripe's PaymentRequestButtonElement renders Apple Pay preferentially
  //   on Apple devices, so showing Google Pay would be misleading)
  // - While still checking, hide both wallet options to avoid showing
  //   options that may not be available
  const visiblePaymentOptions = paymentOptions.filter((option) => {
    if (HIDDEN_PAYMENT_METHODS.includes(option.id)) return false;
    if (isAward && !AWARD_PAYMENT_METHODS.includes(option.id)) return false;
    if (option.id === 'funding_pool') return showPoolRsc;
    if (option.id === 'funding_pool_daf') return showPoolDaf;
    if (option.id === 'funding_credits') {
      return fundingCreditsBalance > 0;
    }
    if (option.id === 'endaoment') {
      return offerEndaoment;
    }
    if (option.id === 'apple_pay') {
      return !walletAvailability.checking && walletAvailability.applePay;
    }
    if (option.id === 'google_pay') {
      return (
        !walletAvailability.checking && walletAvailability.googlePay && !walletAvailability.applePay
      );
    }
    return true;
  });

  // Get the selected payment option details
  const selectedOption = paymentOptions.find((opt) => opt.id === selectedMethod);

  // Check if RSC is selected and balance is insufficient
  const isRscInsufficientBalance = selectedMethod === 'rsc' && insufficientBalance;

  // Determine CTA button text and action based on selected method
  const getButtonConfig = (): {
    text: string;
    onClick: () => void;
    disabled: boolean;
    icon?: React.ReactNode;
  } => {
    switch (selectedMethod) {
      case 'funding_pool':
        return {
          text: 'Preview Payment',
          onClick: () => onPreviewTransaction('funding_pool'),
          disabled: isButtonDisabled || amountInRsc > fundingPoolHoldingRsc,
        };
      case 'funding_pool_daf':
        return {
          text: 'Preview Payment',
          onClick: () => onPreviewTransaction('funding_pool_daf'),
          disabled: isButtonDisabled || amountInUsd > fundingPoolDafHoldingUsd,
        };
      case 'rsc':
      case 'funding_credits':
        return {
          text: 'Preview Payment',
          onClick: () => onPreviewTransaction(selectedMethod),
          disabled: isButtonDisabled || isRscInsufficientBalance,
        };
      case 'credit_card':
        return {
          text: 'Preview Payment',
          onClick: () => onPreviewTransaction(selectedMethod),
          disabled: isButtonDisabled || !isCreditCardComplete,
        };
      case 'apple_pay':
      case 'google_pay':
      case 'paypal':
        return {
          text: 'Preview Payment',
          onClick: () => onPreviewTransaction(selectedMethod),
          disabled: isButtonDisabled,
        };
      case 'endaoment':
        return {
          text: 'Preview Payment',
          onClick: () => onEndaomentLogin?.(),
          disabled: isButtonDisabled || !onEndaomentLogin || !selectedDafAccountId,
        };
      default:
        return {
          text: 'Preview Payment',
          onClick: () => {},
          disabled: true,
        };
    }
  };

  const buttonConfig = getButtonConfig();

  return (
    <div className="space-y-4">
      {/* Payment Method Selector - unified dropdown container */}
      <div
        className={cn(
          'rounded-xl border overflow-hidden transition-all duration-200',
          isExpanded ? 'border-primary-500' : 'border-gray-200'
        )}
      >
        {/* Header - click to expand/collapse */}
        <button
          type="button"
          onClick={toggleExpanded}
          className={cn(
            'w-full py-3 px-4 transition-all duration-200',
            'flex items-center justify-between',
            'hover:bg-gray-50',
            'focus:outline-none',
            !isExpanded && 'focus:ring-2 focus:ring-primary-500 focus:ring-inset',
            isExpanded ? 'bg-primary-50/30' : 'bg-white'
          )}
        >
          <div className="flex items-center gap-2.5">
            {selectedOption ? (
              <>
                <div className="flex-shrink-0 w-5 flex items-center justify-center">
                  {selectedOption.icon}
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-medium text-gray-900">{selectedOption.title}</span>
                  {selectedOption.description && (
                    <span className="text-xs text-gray-500">{selectedOption.description}</span>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex-shrink-0 w-5 flex items-center justify-center">
                  <CreditCard className="h-[18px] w-[18px] text-gray-400" />
                </div>
                <span className="font-medium text-gray-700">Select payment option</span>
              </>
            )}
          </div>
          <div className="flex-shrink-0">
            {isExpanded ? (
              <Minus className="h-5 w-5 text-gray-400" />
            ) : (
              <Plus className="h-5 w-5 text-gray-400" />
            )}
          </div>
        </button>

        {/* Expanded payment options - compact single-line layout */}
        {isExpanded && (
          <div className="border-t border-gray-200 animate-in slide-in-from-top-2 duration-200">
            {visiblePaymentOptions.map((option, index) => {
              const isDisabled = !!option.disabledReason;
              const disabledReasonId = `${disabledReasonIdPrefix}-${option.id}-reason`;
              const row = (
                <button
                  key={option.id}
                  type="button"
                  // aria-disabled rather than disabled: a disabled button gets
                  // no pointer events, so its tooltip would never open.
                  aria-disabled={isDisabled || undefined}
                  // The tooltip is visual only, so the reason is also given
                  // to screen readers as the button's description.
                  aria-describedby={isDisabled ? disabledReasonId : undefined}
                  onClick={() => {
                    if (!isDisabled) selectMethod(option.id);
                  }}
                  className={cn(
                    'w-full py-2.5 px-3 transition-all duration-200',
                    'flex items-center gap-2.5',
                    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-inset',
                    index !== visiblePaymentOptions.length - 1 && 'border-b border-gray-200',
                    isDisabled ? 'cursor-not-allowed' : 'hover:bg-primary-50',
                    !isDisabled && selectedMethod === option.id ? 'bg-primary-50' : 'bg-white'
                  )}
                >
                  {/* Icon - no circular container */}
                  <div
                    className={cn(
                      'flex-shrink-0 w-5 flex items-center justify-center',
                      isDisabled && 'opacity-50 grayscale'
                    )}
                  >
                    {option.icon}
                  </div>

                  {/* Title and optional description */}
                  <div className="flex-1 flex flex-col text-left min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'font-medium text-sm',
                          isDisabled ? 'text-gray-400' : 'text-gray-900'
                        )}
                      >
                        {option.title}
                      </span>
                      {option.badge && (
                        <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-700 whitespace-nowrap">
                          {option.badge}
                        </span>
                      )}
                    </div>
                    {option.description && (
                      <span
                        className={cn('text-xs', isDisabled ? 'text-gray-400' : 'text-gray-500')}
                      >
                        {option.description}
                      </span>
                    )}
                  </div>

                  {isDisabled && (
                    <span id={disabledReasonId} hidden>
                      {option.disabledReason}
                    </span>
                  )}

                  {/* Checkmark for selected option */}
                  {!isDisabled && selectedMethod === option.id && (
                    <div className="flex-shrink-0">
                      <Check className="h-4 w-4 text-primary-600" />
                    </div>
                  )}
                </button>
              );

              return isDisabled ? (
                <Tooltip
                  key={option.id}
                  content={option.disabledReason}
                  position="top"
                  width="w-72"
                  wrapperClassName="flex w-full h-auto"
                >
                  {row}
                </Tooltip>
              ) : (
                row
              );
            })}
          </div>
        )}
      </div>

      {/* Credit Card Form - appears below widget when CC is selected */}
      {selectedMethod === 'credit_card' && !isExpanded && (
        <div className="animate-in slide-in-from-top-2 duration-200">
          <CreditCardForm
            amountDisplay={amountDisplay}
            isSubmitting={false}
            hideSubmitButton
            onCardComplete={handleCreditCardComplete}
            onStripeReady={onStripeReady}
          />
        </div>
      )}

      {/* Where the donor's DAF is, once the DAF option is picked */}
      {selectedMethod === 'endaoment' && !isExpanded && onDafProviderChange && (
        <div className="animate-in slide-in-from-top-2 duration-200 space-y-3">
          <DafProviderPicker
            selected={dafProvider}
            onSelect={onDafProviderChange}
            grantAmountUsd={amountInUsd * (1 + PAYMENT_FEES.endaoment / 100)}
          />
          {dafProvider && dafProvider !== 'ENDAOMENT' && (
            <p className="text-sm leading-relaxed text-gray-600">
              Next you&apos;ll get three fields to paste into{' '}
              {dafProvider === 'OTHER' ? 'your provider' : getDafProvider(dafProvider).name}. The
              grant goes to Endaoment for the ResearchHub Charitable Fund, so there&apos;s no card
              processing fee.
            </p>
          )}
        </div>
      )}

      {/* Endaoment Fund Selector - appears below widget when Endaoment is picked and connected */}
      {selectedMethod === 'endaoment' &&
        !isExpanded &&
        connected &&
        (!onDafProviderChange || dafProvider === 'ENDAOMENT') && (
          <div className="animate-in slide-in-from-top-2 duration-200">
            <EndaomentFundSelector
              funds={funds}
              selectedFundId={selectedDafAccountId}
              onSelectFund={setSelectedDafAccountId}
              requiredAmountUsd={amountInUsd}
            />
            <div className="mt-2 text-center text-sm text-gray-500">
              <span>Connected to Endaoment</span>
              <span className="mx-1">&middot;</span>
              <button
                type="button"
                onClick={disconnect}
                disabled={isDisconnecting}
                className="text-gray-400 hover:text-gray-600 hover:underline disabled:opacity-50"
              >
                {isDisconnecting ? 'Disconnecting...' : 'Disconnect'}
              </button>
            </div>
          </div>
        )}

      {/* CTA Button - hidden when used inside PaymentStep */}
      {!hideButton && (
        <Button
          type="button"
          variant="default"
          disabled={buttonConfig.disabled}
          className="w-full h-12 text-base"
          onClick={buttonConfig.onClick}
        >
          {buttonConfig.icon && <span className="mr-2 flex items-center">{buttonConfig.icon}</span>}
          {buttonConfig.text}
        </Button>
      )}
    </div>
  );
}
