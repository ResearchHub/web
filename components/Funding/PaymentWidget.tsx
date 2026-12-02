'use client';

import { useState, useEffect, useId } from 'react';
import { CreditCard, Plus, Minus, Check, Coins, HandHeart, Landmark } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faApplePay, faGooglePay, faPaypal } from '@fortawesome/free-brands-svg-icons';
import { ResearchCoinIcon } from '@/components/ui/icons/ResearchCoinIcon';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';
import {
  usePaymentMethod,
  usePaymentCalculations,
  AWARD_PAYMENT_METHODS,
  HIDDEN_PAYMENT_METHODS,
  type AllocateFromFundingPoolOption,
  type PaymentMethodType,
  type WalletAvailability,
} from './lib';
import { isDafPaymentMethod, type DafProvider } from './lib/constants';
import { DafProviderLogo, VISIBLE_DAF_PROVIDERS, dafProviderName } from './DafProviderPicker';
import { CreditCardForm, type StripePaymentContext } from './CreditCardForm';
import { useEndaoment } from '@/contexts/EndaomentContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { EndaomentFundSelector } from '@/components/Endaoment/EndaomentFundSelector';
import { useDisconnectEndaoment } from '@/components/Endaoment/lib/hooks/useDisconnectEndaoment';
import { EndaomentFund } from '@/services/endaoment.service';
import { formatUsdValue } from '@/utils/number';

/**
 * Opens and closes its children by animating their height, so what sits below them glides
 * instead of jumping. Spacing belongs inside the children: margins outside would still jump.
 */
function Reveal({ show, children }: Readonly<{ show: boolean; children: React.ReactNode }>) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.25, ease: [0.4, 0, 0.2, 1] }}
          style={{ overflow: 'hidden' }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface PaymentOption {
  id: PaymentMethodType;
  title: string;
  description?: React.ReactNode;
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
  /** Whether to offer the donor-advised fund option (Endaoment and other DAFs) at all */
  offerEndaoment?: boolean;
  /** The DAF picked under the donor-advised fund option, which the caller keeps */
  dafProvider?: DafProvider | null;
  /** Opens the screen where the donor picks another DAF */
  onChangeDafProvider?: () => void;
  /**
   * Whether the fundraise has a non-profit org attached. Without one the
   * DAF options are listed but disabled.
   */
  hasNonprofit?: boolean;
  /**
   * Award proposals. RSC, the RFP pool, and Stripe (card, Apple Pay, Google
   * Pay) stay. A Stripe charge is an RSC purchase that lands in the escrow.
   */
  isAward?: boolean;
}

const NO_NONPROFIT_REASON =
  "This proposal isn't linked to a nonprofit, so it can't accept donor-advised fund donations.";
const NO_NONPROFIT_WIRE_REASON =
  "This proposal isn't linked to a nonprofit, so it can't accept donations by wire.";

/** Endaoment's second line, by connection state. */
function getEndaomentDescription(connected: boolean, fund: EndaomentFund | null): string {
  if (!connected) return 'Connect your fund and pay now';
  if (!fund) return 'Select a fund';
  return `Balance: ${formatUsdValue(fund.usdcBalance, 0, false)}`;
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
  dafProvider = null,
  onChangeDafProvider,
  hasNonprofit = false,
  isAward = false,
}: PaymentWidgetProps) {
  const selectedMethod = selectedPaymentMethod ?? null;
  // Endaoment and the other DAFs are all the one donor-advised fund option.
  const selectedOptionId: PaymentMethodType | null = isDafPaymentMethod(selectedMethod)
    ? 'daf'
    : selectedMethod;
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

  const endaomentDescription = getEndaomentDescription(connected, selectedEndaomentFund);
  const getDafDescription = () => {
    if (!hasNonprofit) return 'Not available for this proposal';
    if (!dafProvider) return 'Endaoment, Fidelity, Schwab and more';
    if (dafProvider === 'ENDAOMENT' && connected) return `Endaoment · ${endaomentDescription}`;
    return dafProviderName(dafProvider);
  };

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
      icon: <Coins className="h-[22px] w-[22px] text-primary-600" />,
      badge: 'No fee',
    },
    {
      id: 'funding_pool_daf',
      title: 'Funding pool (DAF)',
      description: `$${formatWhole(fundingPoolDafHoldingUsd)} available`,
      disabledReason: allocateFromPool?.proposalHasNonprofit
        ? undefined
        : 'Only for nonprofit proposals',
      icon: <Coins className="h-[22px] w-[22px] text-primary-600" />,
      badge: 'No fee',
    },
    {
      id: 'funding_credits',
      title: 'Funding Credits',
      description: renderRscBalance(fundingCreditsBalance),
      icon: <ResearchCoinIcon size={22} variant="green" outlined />,
    },
    {
      id: 'rsc',
      title: 'ResearchCoin',
      description: renderRscBalance(rscBalance),
      icon: <ResearchCoinIcon size={22} />,
    },
    {
      id: 'daf',
      title: 'Donor-advised fund',
      description: getDafDescription(),
      disabledReason: hasNonprofit ? undefined : NO_NONPROFIT_REASON,
      icon:
        hasNonprofit && dafProvider ? (
          <DafProviderLogo provider={dafProvider} className="h-[22px] w-[22px] rounded-sm" />
        ) : (
          <HandHeart className="h-[22px] w-[22px] text-gray-600" />
        ),
    },
    {
      id: 'wire',
      title: 'Wire transfer',
      description: 'From your bank account',
      disabledReason: hasNonprofit ? undefined : NO_NONPROFIT_WIRE_REASON,
      icon: <Landmark className="h-[22px] w-[22px] text-gray-600" />,
    },
    {
      id: 'credit_card',
      title: 'Credit Card',
      icon: <CreditCard className="h-[22px] w-[22px] text-gray-600" />,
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
      icon: <FontAwesomeIcon icon={faPaypal} className="h-[22px] w-[22px] text-[#003087]" />,
    },
  ];

  // Filter payment methods based on actual device capabilities from Stripe.
  // - Hide Funding pool unless the user can allocate from the linked RFP pool
  // - Hide the donor-advised fund option unless the caller offers it
  //   (disabled, not hidden, when the fundraise has no associated non-profit)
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
    if (option.id === 'daf') {
      return offerEndaoment && VISIBLE_DAF_PROVIDERS.length > 0;
    }
    // A wire goes to the same fund as a DAF gift, so it's offered where they are.
    if (option.id === 'wire') return offerEndaoment;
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
  const selectedOption = paymentOptions.find((opt) => opt.id === selectedOptionId);
  const canChangeDaf =
    selectedOptionId === 'daf' && !!dafProvider && !isExpanded && !!onChangeDafProvider;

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
      <div>
        {/* Payment Method Selector - unified dropdown container */}
        <div
          className={cn(
            // `isolate` makes WebKit clip the rows' backgrounds to the rounded corners.
            'isolate rounded-xl border overflow-hidden transition-colors duration-200',
            isExpanded ? 'border-primary-500' : 'border-gray-200'
          )}
        >
          {/* Header - click to expand/collapse */}
          <div className="relative">
            <button
              type="button"
              onClick={toggleExpanded}
              className={cn(
                'w-full py-3 px-4 transition-colors duration-200',
                'flex items-center justify-between',
                'hover:bg-gray-50',
                // 11px is the box's 12px corner inside its 1px border, so the focus ring follows it.
                'rounded-t-[11px] focus:outline-none',
                !isExpanded &&
                  'rounded-b-[11px] focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset',
                isExpanded ? 'bg-primary-50/30' : 'bg-white'
              )}
            >
              <div className={cn('flex min-w-0 items-center gap-2.5', canChangeDaf && 'mr-16')}>
                {selectedOption ? (
                  <>
                    <div className="flex-shrink-0 w-6 flex items-center justify-center">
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
                    <div className="flex-shrink-0 w-6 flex items-center justify-center">
                      <CreditCard className="h-[22px] w-[22px] text-gray-400" />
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
            {/* Beside the header, not inside it: a button can't hold another. */}
            {canChangeDaf && (
              <button
                type="button"
                onClick={onChangeDafProvider}
                className="absolute right-12 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-sm font-medium text-primary-600 hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                Change
              </button>
            )}
          </div>

          {/* Expanded payment options - compact single-line layout */}
          <Reveal show={isExpanded}>
            <div className="border-t border-gray-200">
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
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset',
                      index === visiblePaymentOptions.length - 1
                        ? 'rounded-b-[11px]'
                        : 'border-b border-gray-200',
                      isDisabled ? 'cursor-not-allowed' : 'hover:bg-primary-50',
                      !isDisabled && selectedOptionId === option.id ? 'bg-primary-50' : 'bg-white'
                    )}
                  >
                    {/* Icon - no circular container */}
                    <div
                      className={cn(
                        'flex-shrink-0 w-6 flex items-center justify-center',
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
                    {!isDisabled && selectedOptionId === option.id && (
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
          </Reveal>
        </div>

        {/* Endaoment Fund Selector - appears below widget when Endaoment is selected and connected */}
        <Reveal show={selectedMethod === 'endaoment' && !isExpanded && connected}>
          <div className="pt-4">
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
        </Reveal>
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
