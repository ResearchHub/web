'use client';

import { useState, useCallback, useRef, useEffect, useMemo, type ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import { FundraiseService } from '@/services/fundraise.service';
import { FundingPoolService } from '@/services/funding-pool.service';
import { DafGrantService } from '@/services/dafGrant.service';
import { PaymentService, type PaymentIntentTarget } from '@/services/payment.service';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import AnalyticsService, { LogEvent, type LogEventValue } from '@/services/analytics.service';
import { useUser } from '@/contexts/UserContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { Fundraise } from '@/types/funding';
import { FundingPool } from '@/types/grant';
import type { DafGrant, DafSponsor } from '@/types/dafGrant';
import { Work } from '@/types/work';
import { ArrowLeft, Bell, FlaskConical, Mail, MoveRight, DollarSign, Coins } from 'lucide-react';
import Link from 'next/link';
import {
  PaymentStep,
  FundingImpactPreview,
  QuickAmountSelector,
  StripeProvider,
  useWalletAvailability,
  useAllocateFromFundingPool,
  type PaymentMethodType,
  type StripePaymentContext,
} from '@/components/Funding';
import {
  dafProviderPaymentMethod,
  type DafProvider,
  type PayNowMethod,
} from '@/components/Funding/lib/constants';
import { DafProviderPicker } from '@/components/Funding/DafProviderPicker';
import { DafGrantInstructions } from '@/components/Funding/DafGrantInstructions';
import { WireInstructions } from '@/components/Funding/WireInstructions';
import { AcceptedPaymentMethods } from '@/components/Funding/PaymentMethods';
import { PanelAmountPicker } from '@/components/Funding/PanelAmountPicker';
import { buildFundReturnUrl, type FundPanelResume } from '@/components/Funding/fundPanelResume';
import {
  FundingThankYou,
  type ThankYouShare,
  type ThankYouStep,
} from '@/components/Funding/FundingThankYou';
import { holdWelcome } from '@/components/modals/Welcome/openWelcome';
import { ApiError } from '@/services/types/api';
import { buildPublicSharePath, isPubliclyShareable } from '@/utils/share';
import { Input } from '@/components/ui/form/Input';
import { Button } from '@/components/ui/Button';
import { BaseModal } from '@/components/ui/BaseModal';
import { type PinnedFooterContainer } from '@/components/ui/PinnedFooter';
import { SwipeableDrawer } from '@/components/ui/SwipeableDrawer';
import { SidePanel } from '@/components/ui/SidePanel';
import { cn } from '@/utils/styles';
import { useIsMobile } from '@/hooks/useIsMobile';
import { EndaomentProvider } from '@/contexts/EndaomentContext';
import { getAvailableAndPromotionalRscBalance } from '@/components/ResearchCoin/lib/promotionalBalance';

import AuthContent from '@/components/Auth/AuthContent';

interface ContributeModalCommonProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * Called after a contribution lands. In fundingPool mode, RSC and credit
   * contributions pass back the pool the API returned so the page can update
   * without a refetch; card and wallet payments settle server-side and pass nothing.
   */
  onContributeSuccess?: (updatedPool?: FundingPool) => void;
  /** Title of the proposal / RFP being funded */
  proposalTitle?: string;
  /** Work object containing author information (proposal fundraise only) */
  work?: Work;
  /** Replaces the default heading. */
  headerTitle?: string;
  /** Replaces the `proposalTitle` subtitle. */
  headerSubtitle?: string;
  /**
   * Progress figures to show instead of the fundraise's own (e.g. app/pool campaigns).
   */
  progressOverride?: { currentAmountUsd: number; goalAmountUsd: number };
  /**
   * Award proposals. RSC, the RFP pool, and Stripe (card, Apple Pay, Google
   * Pay) stay: a Stripe charge buys RSC into the escrow. Donor-advised funds
   * and PayPal stay hidden. In fundingPool mode it only names the pool a
   * prize pool; the payment options stay the pool's.
   */
  isAward?: boolean;
  /** Replaces the default contribution success toast. */
  successMessage?: string;
  /**
   * Upper bound on the contribution, in USD. Unset leaves the amount
   * unbounded, which is how single-proposal funding behaves.
   */
  maxAmountUsd?: number;
  /** The amount it opens on, when the funder picked one before opening it. No others are offered. */
  initialAmountUsd?: number;
  /** fundingPool mode: replaces the line on what adding to an RFP's pool does. */
  poolNote?: string;
  /**
   * `modal`, the default: the amount, then the payment, in a centred modal.
   * `panel`: the amount with the payment methods, fees and confirm button right
   * under it, ending on a done screen, in a panel that slides in from the right
   * and runs the window's full height. Phones get the bottom drawer either way.
   */
  variant?: 'modal' | 'panel';
  /**
   * Panel only, not on phones: shown at the top of the panel and its done screen,
   * in place of the title line under the heading (e.g. the RFP's cover card).
   */
  topContent?: ReactNode;
  /** Panel only: the line under "You added $X to the pool" once it lands. */
  successText?: string;
  /** Panel only: replaces "You added $X to the pool"; gets the amount, e.g. "$1,000". */
  successTitle?: (amount: string) => string;
  /** Panel only: opens on this method and amount, back from signing in or connecting Endaoment. */
  resume?: FundPanelResume | null;
  /**
   * For a panel opened from a list: the path of the item's own page. Signing in with Google or X
   * leaves the page, and only the item's own can reopen the panel. Defaults to the page it's on.
   */
  returnPath?: string;
}

export type ContributeToFundraiseModalProps = ContributeModalCommonProps &
  (
    | {
        /** @default 'fundraise' */
        mode?: 'fundraise';
        fundraise: Fundraise;
        fundingPool?: never;
      }
    | {
        mode: 'fundingPool';
        fundingPool: FundingPool;
        fundraise?: never;
      }
  );

type ModalView = 'funding' | 'auth' | 'payment' | 'dafProvider' | 'dafGrant' | 'wire' | 'done';

const DEFAULT_AMOUNT_USD = 1000;

const CARD_PROBLEM = "We couldn't charge your card. Try again, or pick another way to pay.";

/**
 * Outer wrapper that lazily provides StripeProvider context.
 *
 * StripeProvider (and Stripe.js) are only mounted the first time the modal
 * opens. Once mounted, they stay mounted so the wallet availability check
 * persists across open/close cycles and exit animations still work.
 *
 * This prevents unnecessary Stripe.js loading and API calls on pages
 * where the modal is rendered but never opened.
 */
export function ContributeToFundraiseModal(props: ContributeToFundraiseModalProps) {
  // State, not a ref: React can throw away the render that first opens the modal (the page is
  // still hydrating) and start it over, which undoes a state update but not a write to a ref.
  const [hasBeenOpened, setHasBeenOpened] = useState(props.isOpen);
  if (props.isOpen && !hasBeenOpened) setHasBeenOpened(true);

  // Before modal has ever been opened, render nothing.
  // BaseModal/SwipeableDrawer aren't needed when isOpen has never been true.
  if (!hasBeenOpened) return null;

  const inner = <ContributeToFundraiseModalInner {...props} />;

  return (
    <StripeProvider>
      <EndaomentProvider>{inner}</EndaomentProvider>
    </StripeProvider>
  );
}

function ContributeToFundraiseModalInner(props: Readonly<ContributeToFundraiseModalProps>) {
  const {
    isOpen,
    onClose,
    onContributeSuccess,
    proposalTitle,
    work,
    headerTitle,
    headerSubtitle,
    progressOverride,
    successMessage,
    maxAmountUsd,
    initialAmountUsd,
    poolNote,
    variant = 'modal',
    topContent: topContentProp,
    successText,
    successTitle,
    resume,
    returnPath,
    isAward: isAwardProp = false,
  } = props;

  const isPanel = variant === 'panel';
  // The screen with the payment methods: the panel shows them under the amount.
  const paymentView: ModalView = isPanel ? 'funding' : 'payment';

  const isPoolMode = props.mode === 'fundingPool';
  const fundraise = !isPoolMode ? props.fundraise : undefined;
  const fundingPool = isPoolMode ? props.fundingPool : undefined;
  // Every proposal takes DAF gifts; an RFP pool says whether it does (all but award RFPs).
  const allowDafPayment = isPoolMode ? !!fundingPool?.acceptsDaf : true;
  const isAward = !isPoolMode && isAwardProp;
  const poolName = isPoolMode && isAwardProp ? 'prize pool' : 'funding pool';

  const { user, refreshUser, isLoading: isUserLoading, error: accountError } = useUser();
  const { status: sessionStatus } = useSession();
  const isSignedIn = !!user;
  // The account can still be on its way with a session in place, as right after signing in here.
  const isAccountLoading =
    isUserLoading || (sessionStatus === 'authenticated' && !user && !accountError);
  const walletAvailability = useWalletAvailability();
  const { exchangeRate } = useExchangeRate();
  const isMobile = useIsMobile();
  // The drawer leaves little room above the amount, so a phone gets the title line instead.
  const topContent = isMobile ? undefined : topContentProp;

  // Grant creators/mods can allocate from the linked RFP pool on proposal fundraises.
  const { allocateFromPool } = useAllocateFromFundingPool({
    enabled: isOpen && !isPoolMode && !!work?.linkedGrant,
    work,
    user,
  });
  // DAF gifts and wires land in the ResearchHub Charitable Fund at Endaoment, whether or not the
  // proposal has a nonprofit, so they're listed wherever DAF is allowed.
  const offerEndaoment = allowDafPayment;
  const contributionSuccessMessage =
    successMessage ??
    (isPoolMode
      ? `Your contribution has been added to the RFP ${poolName}.`
      : 'Your contribution has been successfully added to the fundraise.');
  const dafSuccessMessage =
    successMessage ?? 'Your gift is on its way from your donor-advised fund.';
  const wireSuccessMessage =
    successMessage ?? "Thanks. We'll add your gift once the wire reaches our fund.";
  // Opens on the usual amount, or on what's left when a cap is lower, so the
  // first amount shown can be paid.
  const usualAmountUsd = initialAmountUsd ?? DEFAULT_AMOUNT_USD;
  const startAmountUsd =
    maxAmountUsd != null && maxAmountUsd < usualAmountUsd
      ? Math.floor(maxAmountUsd)
      : usualAmountUsd;
  const startQuickAmount = startAmountUsd === DEFAULT_AMOUNT_USD ? DEFAULT_AMOUNT_USD : null;
  const [amountUsd, setAmountUsd] = useState(startAmountUsd);
  const [isContributing, setIsContributing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);
  const [currentView, setCurrentView] = useState<ModalView>('funding');
  /** What the panel's done screen says was added, and whether it came out of the RFP's pool. */
  const [paid, setPaid] = useState<{
    usd: number;
    fromPool: boolean;
    /** How it was paid, for the receipt line; null for a DAF grant or a wire. */
    method: PayNowMethod | 'endaoment' | null;
    /** The fundraise's total and funders before this gift, kept as they were when it landed. */
    raisedBeforeUsd: number;
    fundersBefore: number | null;
  }>({ usd: 0, fromPool: false, method: null, raisedBeforeUsd: 0, fundersBefore: null });
  /** The method the funder was about to pay with when sent to sign in, to start on once back. */
  const [pendingMethod, setPendingMethod] = useState<PaymentMethodType | null>(null);
  const [selectedQuickAmount, setSelectedQuickAmount] = useState<number | null>(startQuickAmount);
  const [isSliderControlled, setIsSliderControlled] = useState(false);
  /** The grant the donor is recommending from another DAF, once started. */
  const [dafGrant, setDafGrant] = useState<DafGrant | null>(null);
  /** The DAF picked on the "Choose your DAF" screen. Kept here, as the payment step it
   * belongs to is gone while that screen and a grant's instructions show. */
  const [dafProvider, setDafProvider] = useState<DafProvider | null>(null);
  /** Whether the donor said their wire is sent. A wire has no record: staff credit it by hand. */
  const [isWireSent, setIsWireSent] = useState(false);

  // Each opening starts fresh. Resetting as it opens rather than as it closes
  // keeps the closing panel on the screen it showed (the done screen) while it
  // slides out.
  // A panel that mounts already open to resume a payment still runs the reset below, which
  // is what applies the resume.
  const [wasOpen, setWasOpen] = useState(isOpen && !resume);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setCurrentView('funding');
      setSelectedQuickAmount(startQuickAmount);
      setAmountUsd(startAmountUsd);
      setError(null);
      setAmountError(undefined);
      setIsSliderControlled(false);
      setDafGrant(null);
      setDafProvider(null);
      setIsWireSent(false);
      setPendingMethod(null);
      // Back from signing in or connecting Endaoment: the same method, at the same amount.
      if (isPanel && resume) {
        if (resume.method === 'endaoment') setDafProvider('ENDAOMENT');
        else setPendingMethod(resume.method);
        if (resume.amountUsd) {
          setAmountUsd(resume.amountUsd);
          setSelectedQuickAmount(resume.amountUsd);
        }
      }
    }
  }

  // Store Stripe context for credit card payments
  const stripeContextRef = useRef<StripePaymentContext | null>(null);

  const paymentTarget: PaymentIntentTarget = useMemo(() => {
    if (isPoolMode && fundingPool) {
      return { fundingPoolId: fundingPool.id };
    }
    return { fundraiseId: fundraise!.id };
  }, [isPoolMode, fundingPool, fundraise]);

  const analyticsTarget = useMemo(() => {
    if (isPoolMode && fundingPool) {
      return { funding_pool_id: fundingPool.id };
    }
    return { fundraise_id: fundraise!.id };
  }, [isPoolMode, fundingPool, fundraise]);

  // Handle Stripe context updates from CreditCardForm
  const handleStripeReady = useCallback((context: StripePaymentContext | null) => {
    stripeContextRef.current = context;
  }, []);

  // ResearchCoin available for funding includes withdrawable and promotional RSC.
  const rscBalance = getAvailableAndPromotionalRscBalance(user);
  // Funding credits are a separate payment pool from promotional RSC.
  const fundingCreditsBalance = user?.fundingCredits ?? 0;

  // Calculate conversions
  const usdToRsc = (usd: number) => (exchangeRate ? usd / exchangeRate : 0);

  // Get amount in RSC (derived from USD amount)
  const amountInRsc = usdToRsc(amountUsd);

  const minAmountUsd = 1;

  /** Why an amount can't be paid, with the reason analytics logs; null when it can. */
  const getAmountProblem = (usd: number): { message: string; reason: string } | null => {
    if (usd < minAmountUsd) {
      return {
        message: `Minimum contribution is $${minAmountUsd}`,
        reason: 'Amount below minimum',
      };
    }
    if (maxAmountUsd != null && usd > maxAmountUsd) {
      const max = maxAmountUsd.toLocaleString('en-US', { maximumFractionDigits: 0 });
      return { message: `Maximum contribution is $${max}`, reason: 'Amount above maximum' };
    }
    return null;
  };
  // Every way to pay waits on this, including the wallet and Endaoment
  // buttons, which the panel shows right under the amount.
  const canPay = !amountError && getAmountProblem(amountUsd) === null;

  // Format helpers
  const formatUsd = (amount: number) => {
    return `$${amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };
  /** "1,250", or "1,250.5" with cents only when there are any. */
  const formatDollars = (usd: number) => usd.toLocaleString('en-US', { maximumFractionDigits: 2 });

  /** A step of the contribution funnel, with what is being funded and how much. */
  const logFunnelStep = useCallback(
    (event: LogEventValue, properties?: Record<string, string>) => {
      AnalyticsService.logEvent(event, {
        ...analyticsTarget,
        amount_usd: amountUsd,
        amount_rsc: amountInRsc,
        // The panel shows the amount and the payment methods on one screen,
        // so its amount and payment steps fire together.
        flow: isPanel ? 'one_step' : 'two_step',
        ...properties,
      });
    },
    [analyticsTarget, amountUsd, amountInRsc, isPanel]
  );

  // Handlers
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/[^0-9.]/g, '');
    const numValue = parseFloat(rawValue);

    if (!isNaN(numValue)) {
      setAmountUsd(numValue);
      setSelectedQuickAmount(null);
      setIsSliderControlled(false); // Input sets scaled visual mode
      setAmountError(getAmountProblem(numValue)?.message);
    } else {
      setAmountUsd(0);
      setAmountError('Please enter a valid amount');
    }
  };

  const getFormattedInputValue = () => (amountUsd === 0 ? '' : formatDollars(amountUsd));

  // Track when modal/drawer opens
  useEffect(() => {
    if (isOpen) logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_AMOUNT_STEP);
    // Only fire when isOpen changes to true, not when amounts change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Signed in with the panel open: from the start, by signing in here or in another tab, or once
  // the page knows the funder again after a round trip. That is the payment step, on the method
  // they had picked; a wire and a DAF go on to their own screens.
  useEffect(() => {
    if (!isOpen || !isSignedIn) return;
    const isSigningIn = currentView === 'auth';
    if (isPanel || isSigningIn) {
      logFunnelStep(
        LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_STEP,
        resume ? { resumed: 'true' } : undefined
      );
    }
    if (pendingMethod === 'wire' || pendingMethod === 'daf') {
      setPendingMethod(null);
      if (pendingMethod === 'wire') handleWireStart();
      else setCurrentView('dafProvider');
    } else if (isSigningIn) {
      setCurrentView(paymentView);
    }
    // Only when the funder opens the panel or signs in, not when amounts or screens change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isSignedIn]);

  // Signed out, paying starts by signing in; the panel comes back on the same method.
  const goToSignIn = useCallback(
    (method: PaymentMethodType | null) => {
      logFunnelStep(
        LogEvent.FUNDRAISE_CONTRIBUTION_SIGN_IN_STEP,
        method ? { payment_method: method } : undefined
      );
      holdWelcome();
      setPendingMethod(method);
      setCurrentView('auth');
    },
    [logFunnelStep]
  );

  const handleContinueToPayment = useCallback(() => {
    if (!user) {
      goToSignIn(null);
    } else {
      logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_STEP);
      setCurrentView('payment');
    }
  }, [user, logFunnelStep, goToSignIn]);

  // Signed in here. The new session loads the user by itself, and the effect above takes over
  // once it has; until then the payment methods show as loading.
  const handleAuthSuccess = useCallback(() => {
    if (!isPanel) logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_STEP);
    setCurrentView(paymentView);
  }, [isPanel, logFunnelStep, paymentView]);

  // A payment in flight finishes on the panel that started it.
  const handleClose = () => {
    if (!isContributing) onClose();
  };

  // Calculate amounts in USD for display.
  const poolRaisedUsd = fundingPool?.amountRaised.usd ?? 0;
  const currentAmountUsd = isPoolMode
    ? poolRaisedUsd
    : (progressOverride?.currentAmountUsd ?? fundraise?.amountRaised?.usd ?? 0);
  const goalAmountUsd = isPoolMode
    ? 0
    : (progressOverride?.goalAmountUsd ?? fundraise?.goalAmount?.usd ?? 0);
  const remainingGoalUsd = Math.max(0, goalAmountUsd - currentAmountUsd);
  // An award escrow has no goal, so the amount is not capped at what is left.
  const hasGoal = !isPoolMode && goalAmountUsd > 0;
  // Funders so far, when the fundraise's own figures are the ones shown.
  const funderCount =
    !isPoolMode && !progressOverride ? (fundraise?.contributors?.numContributors ?? null) : null;
  const quickAmountCeilingUsd = hasGoal ? remainingGoalUsd : 10000;

  // Every way of paying ends here once the money has landed: the panel turns
  // to its done screen, and the modal closes on a toast.
  const finishSuccess = useCallback(
    (
      message: string,
      updatedPool?: FundingPool,
      fromPool = false,
      method: PayNowMethod | 'endaoment' | null = null
    ) => {
      refreshUser?.();
      onContributeSuccess?.(updatedPool);
      if (isPanel) {
        setPaid({
          usd: amountUsd,
          fromPool,
          method,
          raisedBeforeUsd: currentAmountUsd,
          fundersBefore: funderCount,
        });
        setCurrentView('done');
      } else {
        toast.success(message);
        onClose();
      }
    },
    [refreshUser, onContributeSuccess, isPanel, amountUsd, onClose, currentAmountUsd, funderCount]
  );

  const handleConfirmPayment = async (paymentMethod: PayNowMethod) => {
    try {
      const amountProblem = getAmountProblem(amountUsd);
      if (amountProblem) {
        setError(amountProblem.message);
        AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
          ...analyticsTarget,
          payment_method: paymentMethod,
          error_type: 'validation',
          error_message: amountProblem.reason,
        });
        return;
      }

      setIsContributing(true);
      setError(null);

      let updatedPool: FundingPool | undefined;
      let toastMessage = contributionSuccessMessage;

      if (paymentMethod === 'funding_pool') {
        if (!allocateFromPool) {
          setError('Funding pool is not available for allocation.');
          setIsContributing(false);
          return;
        }

        const holdingRsc = allocateFromPool.fundingPool.amountHolding.rsc;
        if (amountInRsc > holdingRsc) {
          setError('Amount exceeds the funding pool balance available to allocate.');
          AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
            ...analyticsTarget,
            payment_method: paymentMethod,
            error_type: 'validation',
            error_message: 'Amount exceeds funding pool holding',
          });
          setIsContributing(false);
          return;
        }

        updatedPool = await FundingPoolService.distribute(allocateFromPool.fundingPool.id, {
          amount: amountInRsc,
          applicationId: allocateFromPool.applicationId,
        });
        toastMessage = 'Allocated to proposal';
      } else if (paymentMethod === 'funding_pool_daf') {
        if (!allocateFromPool || amountUsd > allocateFromPool.dafHoldingUsd) {
          setError('Amount exceeds the funding pool balance available to allocate.');
          setIsContributing(false);
          return;
        }
        updatedPool = await FundingPoolService.distributeDaf(allocateFromPool.fundingPool.id, {
          amountCents: Math.round(amountUsd * 100),
          applicationId: allocateFromPool.applicationId,
        });
        toastMessage = 'Allocated to proposal';
      } else if (paymentMethod === 'rsc' || paymentMethod === 'funding_credits') {
        // The backend draws from funding credits only when that payment method
        // is selected. Otherwise it draws from available and promotional RSC.
        if (isPoolMode && fundingPool) {
          updatedPool = await FundingPoolService.createContribution(fundingPool.id, {
            amount: amountInRsc,
            useCredits: paymentMethod === 'funding_credits',
          });
        } else if (fundraise) {
          await FundraiseService.contributeToFundraise(
            fundraise.id,
            amountInRsc,
            'rsc',
            paymentMethod === 'funding_credits'
          );
        }
      } else if (paymentMethod === 'credit_card') {
        // Credit card payment flow:
        // 1. Create payment intent (backend adds fees)
        // 2. Confirm payment with Stripe
        // 3. On success, create contribution

        const stripeContext = stripeContextRef.current;
        if (!stripeContext) {
          setError('Payment form is not ready. Please try again.');
          AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
            ...analyticsTarget,
            payment_method: paymentMethod,
            error_type: 'stripe',
            error_message: 'Payment form not ready',
          });
          setIsContributing(false);
          return;
        }

        const { stripe, cardElement } = stripeContext;

        // Step 1: Create payment intent (backend adds fees and handles contribution)
        const { clientSecret } = await PaymentService.createPaymentIntent(
          amountInRsc,
          paymentTarget
        );

        // Step 2: Confirm payment with Stripe
        const { error: stripeError, paymentIntent: stripePaymentIntent } =
          await stripe.confirmCardPayment(clientSecret, {
            payment_method: {
              card: cardElement,
            },
          });

        if (stripeError) {
          // Stripe's words for what the funder can fix: a declined or expired card, a wrong code.
          const isCardProblem =
            stripeError.type === 'card_error' || stripeError.type === 'validation_error';
          setError((isCardProblem && stripeError.message) || CARD_PROBLEM);
          AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
            ...analyticsTarget,
            payment_method: paymentMethod,
            error_type: 'stripe',
            error_message: 'Card payment failed',
            error_code: stripeError.decline_code ?? stripeError.code,
          });
          setIsContributing(false);
          return;
        }

        if (stripePaymentIntent?.status !== 'succeeded') {
          setError(CARD_PROBLEM);
          AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
            ...analyticsTarget,
            payment_method: paymentMethod,
            error_type: 'stripe',
            error_message: 'Payment not succeeded',
          });
          setIsContributing(false);
          return;
        }

        // Payment succeeded - backend handles contribution automatically
      } else if (paymentMethod === 'paypal') {
        // PayPal not yet implemented
        toast.error('PayPal is not yet available. Please use Credit Card or ResearchCoin.');
        setIsContributing(false);
        return;
      }
      // Note: apple_pay and google_pay are handled by PaymentRequestButton

      logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_SUCCESSFUL, {
        payment_method: paymentMethod,
      });
      finishSuccess(
        toastMessage,
        updatedPool,
        paymentMethod === 'funding_pool' || paymentMethod === 'funding_pool_daf',
        paymentMethod
      );
    } catch (err) {
      console.error('Failed to contribute:', err);
      AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
        ...analyticsTarget,
        payment_method: paymentMethod,
        error_type: 'api',
        error_message: 'Request failed',
      });
      if (paymentMethod === 'credit_card' && !(err instanceof ApiError)) {
        setError(CARD_PROBLEM);
      } else {
        setError(extractApiErrorMessage(err, 'Something went wrong. Please try again.'));
      }
    } finally {
      setIsContributing(false);
    }
  };

  // Handle quick amount selection
  const handleQuickAmountSelect = useCallback((amount: number) => {
    setSelectedQuickAmount(amount);
    setAmountUsd(amount);
    setAmountError(undefined);
    setIsSliderControlled(false); // Quick buttons set scaled visual mode
  }, []);

  const handleEndaomentPaymentConfirm = useCallback(
    async (originFundId: string) => {
      if (!fundraise && !fundingPool) return;

      const amountProblem = getAmountProblem(amountUsd);
      if (amountProblem) {
        setError(amountProblem.message);
        AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
          ...analyticsTarget,
          payment_method: 'endaoment',
          error_type: 'validation',
          error_message: amountProblem.reason,
        });
        return;
      }

      try {
        setIsContributing(true);
        setError(null);

        const amountCents = Math.round(amountUsd * 100);
        let updatedPool: FundingPool | undefined;
        if (fundingPool) {
          updatedPool = await FundingPoolService.createEndaomentContribution(
            fundingPool.id,
            originFundId,
            amountCents
          );
        } else if (fundraise) {
          await FundraiseService.createEndaomentContribution(
            fundraise.id,
            originFundId,
            amountCents
          );
        }

        logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_SUCCESSFUL, {
          payment_method: 'endaoment',
        });
        finishSuccess(dafSuccessMessage, updatedPool, false, 'endaoment');
      } catch (err) {
        console.error('Failed to contribute via Endaoment:', err);
        AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
          ...analyticsTarget,
          payment_method: 'endaoment',
          error_type: 'api',
          error_message: 'Request failed',
        });
        setError(
          extractApiErrorMessage(
            err,
            'Something went wrong with your Endaoment payment. Please try again.'
          )
        );
      } finally {
        setIsContributing(false);
      }
    },
    [
      fundraise,
      fundingPool,
      analyticsTarget,
      amountUsd,
      maxAmountUsd,
      logFunnelStep,
      finishSuccess,
      dafSuccessMessage,
    ]
  );

  const handleDafGrantStart = async (sponsor: DafSponsor) => {
    try {
      setIsContributing(true);
      setError(null);
      setDafGrant(
        await DafGrantService.createDafGrant(paymentTarget, Math.round(amountUsd * 100), sponsor)
      );
      logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_DAF_GRANT_STARTED, { sponsor });
      setCurrentView('dafGrant');
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Something went wrong. Please try again.'));
    } finally {
      setIsContributing(false);
    }
  };

  const handleDafGrantBack = () => {
    if (dafGrant) {
      // The donor hasn't sent it; withdrawn so a second Continue doesn't leave two grants open.
      DafGrantService.cancelDafGrant(dafGrant.id).catch((err) =>
        console.error('Failed to withdraw DAF grant:', err)
      );
    }
    setDafGrant(null);
    setError(null);
    setCurrentView(paymentView);
  };

  const handleDafProviderSelect = (provider: DafProvider) => {
    setDafProvider(provider);
    logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_DAF_PROVIDER_SELECTED, {
      daf_provider: provider,
      payment_method: dafProviderPaymentMethod(provider),
    });
    setCurrentView(paymentView);
  };

  const handleWireStart = () => {
    logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_WIRE_STARTED);
    setCurrentView('wire');
  };

  const handleWireSent = () => {
    setIsWireSent(true);
    logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_WIRE_SENT);
    finishSuccess(wireSuccessMessage);
  };

  const logCallBooking = (from: 'daf_grant' | 'wire') =>
    logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_CALL_BOOKING_OPENED, { from });

  const handleDafGrantConfirm = async () => {
    try {
      setIsContributing(true);
      setError(null);
      setDafGrant(await DafGrantService.confirmDafGrant(dafGrant!.id));
      logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_DAF_GRANT_RECOMMENDED, {
        sponsor: dafGrant!.sponsor,
      });
      finishSuccess(dafSuccessMessage);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Something went wrong. Please try again.'));
    } finally {
      setIsContributing(false);
    }
  };

  // Handle Apple Pay / Google Pay success
  const handlePaymentRequestSuccess = useCallback(
    (paymentMethod?: 'apple_pay' | 'google_pay') => {
      logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_SUCCESSFUL, {
        payment_method: paymentMethod || 'payment_request',
      });
      finishSuccess(contributionSuccessMessage, undefined, false, paymentMethod ?? 'apple_pay');
    },
    [logFunnelStep, finishSuccess, contributionSuccessMessage]
  );

  const handlePaymentRequestError = useCallback(
    (message: string, paymentMethod: 'apple_pay' | 'google_pay') => {
      setError(message);
      void AnalyticsService.logEvent(LogEvent.FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR, {
        ...analyticsTarget,
        payment_method: paymentMethod,
        error_type: 'stripe',
        error_message: message,
      });
    },
    [analyticsTarget]
  );

  const defaultTitle = isPoolMode
    ? `Add to the ${poolName}`
    : isAward
      ? 'Award prize'
      : 'Fund this proposal';

  // Get title based on current view
  const getTitle = () => {
    switch (currentView) {
      case 'funding':
        return headerTitle ?? defaultTitle;
      case 'auth':
        return isPanel ? 'Sign in to fund' : 'Sign in to continue';
      case 'payment':
        return 'Select payment method';
      case 'dafProvider':
        return 'Choose your DAF';
      case 'dafGrant':
        return 'Recommend your grant';
      case 'wire':
        return 'Send a wire';
      case 'done':
        return isPoolMode && !dafGrant ? 'Added to the pool' : 'Thank you';
      default:
        return headerTitle ?? defaultTitle;
    }
  };

  // Get subtitle - show proposal/RFP title on funding and payment screens,
  // unless the top content (the RFP's cover card) already shows it.
  const getSubtitle = () => {
    if (topContent && currentView !== 'auth') return undefined;
    if (currentView === 'funding' || currentView === 'payment' || currentView === 'auth') {
      return headerSubtitle ?? proposalTitle;
    }
    return undefined;
  };

  // Locked while a payment goes through, so the amount on screen is the one charged.
  const amountFields = (
    <fieldset disabled={isContributing} className="min-w-0 space-y-3">
      <Input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={getFormattedInputValue()}
        onChange={handleAmountChange}
        icon={<DollarSign className="h-5 w-5 text-gray-500" />}
        error={amountError}
        // The $ in the field already says the currency.
        label={isPanel ? 'Amount' : 'Amount in USD'}
        className="text-lg"
      />
      {initialAmountUsd == null && (
        <QuickAmountSelector
          selectedAmount={selectedQuickAmount}
          onAmountSelect={handleQuickAmountSelect}
          remainingGoalUsd={quickAmountCeilingUsd}
          showRemaining={hasGoal}
        />
      )}
    </fieldset>
  );

  // Signed out, the payment methods can't show yet; this says which there will be.
  const acceptedPaymentMethods = !user && (
    <AcceptedPaymentMethods
      isAward={isAward}
      offerDaf={offerEndaoment}
      walletAvailability={walletAvailability}
    />
  );

  const paymentStep = (
    pinActionIn?: PinnedFooterContainer,
    listOptions?: { onSignInToPay?: (method: PaymentMethodType) => void }
  ) => (
    <PaymentStep
      layout={listOptions ? 'list' : 'dropdown'}
      onSignInToPay={listOptions?.onSignInToPay}
      initialMethod={pendingMethod}
      amountInRsc={amountInRsc}
      amountInUsd={amountUsd}
      amountDisplay={formatUsd(amountUsd)}
      rscBalance={rscBalance}
      fundingCreditsBalance={fundingCreditsBalance}
      allocateFromPool={allocateFromPool}
      paymentTarget={paymentTarget}
      isProcessing={isContributing}
      error={error}
      walletAvailability={walletAvailability}
      offerEndaoment={offerEndaoment}
      // The list waits for what picks a row (the balances), so it appears once, whole.
      isLoadingMethods={isAccountLoading}
      isAward={isAward}
      onConfirmPayment={handleConfirmPayment}
      onPaymentRequestSuccess={handlePaymentRequestSuccess}
      onPaymentRequestError={handlePaymentRequestError}
      onMethodChange={() => setError(null)}
      onEndaomentPaymentConfirm={handleEndaomentPaymentConfirm}
      onDafGrantStart={handleDafGrantStart}
      onWireStart={handleWireStart}
      dafProvider={dafProvider}
      onChooseDafProvider={() => setCurrentView('dafProvider')}
      onStripeReady={handleStripeReady}
      canPay={canPay}
      pinActionIn={pinActionIn}
      returnPath={returnPath}
    />
  );

  // The panel's bottom bar runs edge to edge along the drawer or side panel it scrolls in.
  const footerContainer: PinnedFooterContainer = isMobile ? 'drawer' : 'panel';

  // Render content based on current view
  // A new screen starts at its top. The drawer or panel it scrolls in keeps the last screen's
  // scroll, which would open the DAF list with its search scrolled out of sight.
  const contentTopRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    contentTopRef.current?.scrollIntoView({ block: 'nearest' });
  }, [currentView]);

  // The done screen. A DAF grant or a wire hasn't landed yet, and an allocation or a prize isn't
  // the funder's own gift, so only a gift paid on the spot counts toward the goal here.
  const proposalAuthor = work?.authors?.[0]?.authorProfile;
  const authorName = proposalAuthor?.fullName?.trim() || null;
  const fundedTitle = headerSubtitle ?? proposalTitle ?? null;
  const isOwnGiftNow = !paid.fromPool && !dafGrant && !isWireSent && !isAward;
  const isFirstFunder = isOwnGiftNow && !isPoolMode && paid.fundersBefore === 0;
  const raisedAfterUsd = paid.raisedBeforeUsd + (isOwnGiftNow ? paid.usd : 0);

  const doneHeadline = (paidDisplay: string) => {
    if (paid.fromPool) return `You allocated ${paidDisplay} from the pool`;
    if (dafGrant) return `Your ${paidDisplay} is on its way`;
    if (isWireSent) return `Your ${paidDisplay} wire is on its way`;
    if (successTitle) return successTitle(paidDisplay);
    if (isFirstFunder) return 'You’re the first funder';
    if (isPoolMode) return `You added ${paidDisplay} to the pool`;
    if (isAward) return `You awarded ${paidDisplay}`;
    return `You funded ${paidDisplay}`;
  };

  const doneBody = (paidDisplay: string): ReactNode => {
    if (dafGrant) {
      return isPoolMode
        ? `It's added to the ${poolName} once it reaches our fund, usually in 1–3 weeks.`
        : "Only you can see it for now. It's added to this proposal's total once it reaches our fund, usually in 1–3 weeks.";
    }
    if (isWireSent) {
      return isPoolMode
        ? `We add it to the ${poolName} once it reaches our fund.`
        : "We add it to this proposal's total once it reaches our fund.";
    }
    // The page's line is about the funder's own money, which an allocation isn't.
    if (paid.fromPool) return undefined;
    if (isOwnGiftNow && !isPoolMode && fundedTitle) {
      return authorName
        ? `${paidDisplay} is now on ${authorName}’s proposal, “${fundedTitle}”.`
        : `${paidDisplay} is now on “${fundedTitle}”.`;
    }
    return successText;
  };

  const doneProgress =
    isOwnGiftNow && hasGoal
      ? {
          raisedUsd: raisedAfterUsd,
          goalUsd: goalAmountUsd,
          funderCount: paid.fundersBefore != null ? paid.fundersBefore + 1 : undefined,
        }
      : undefined;

  const doneSteps: ThankYouStep[] = [];
  if (isOwnGiftNow && !isPoolMode) {
    // The backend tells the proposal's authors about every contribution as it lands.
    doneSteps.push({
      icon: <Bell className="h-4 w-4" aria-hidden="true" />,
      text: `${authorName ?? 'The author'} hears about your gift today.`,
    });
    doneSteps.push({
      icon: <FlaskConical className="h-4 w-4" aria-hidden="true" />,
      text: (
        <>
          {authorName ? 'Their' : 'The'} updates and results show up in{' '}
          <Link href="/my-funding" className="font-medium text-primary-600 hover:underline">
            My Funding
          </Link>
          .
        </>
      ),
    });
  }
  if (
    paid.method === 'credit_card' ||
    paid.method === 'apple_pay' ||
    paid.method === 'google_pay'
  ) {
    doneSteps.push({
      icon: <Mail className="h-4 w-4" aria-hidden="true" />,
      text: 'Your receipt is on its way to your email.',
    });
  }

  // Asking for the next funder: for a gift of the funder's own, from a page anyone can open.
  let doneShare: ThankYouShare | undefined;
  if (!paid.fromPool && !isAward && typeof window !== 'undefined') {
    const remainingAfterUsd = hasGoal ? Math.max(0, goalAmountUsd - raisedAfterUsd) : 0;
    const stillNeeds =
      remainingAfterUsd > 0
        ? ` It needs $${formatDollars(Math.round(remainingAfterUsd))} more.`
        : '';
    if (!isPoolMode && work && isPubliclyShareable(work)) {
      const whose = authorName ? `${authorName}’s proposal` : 'the proposal';
      doneShare = {
        url: `${window.location.origin}${buildPublicSharePath(work)}`,
        message: `I just funded ${whose} “${work.title}” on ResearchHub.${stillNeeds}`,
        analytics: { ...analyticsTarget, amount_usd: paid.usd },
      };
    } else if (isPoolMode && fundedTitle) {
      // A pool is funded from its own page: the RFP's page or its landing page.
      doneShare = {
        url: `${window.location.origin}${window.location.pathname}`,
        message: `I just funded “${fundedTitle}” on ResearchHub.`,
        analytics: { ...analyticsTarget, amount_usd: paid.usd },
      };
    }
  }

  const renderContent = () => {
    const paidDisplay = `$${formatDollars(paid.usd)}`;

    if (currentView === 'dafProvider') {
      return <DafProviderPicker selected={dafProvider} onSelect={handleDafProviderSelect} />;
    }

    if (currentView === 'dafGrant' && dafGrant) {
      return (
        <DafGrantInstructions
          grant={dafGrant}
          isConfirming={isContributing}
          error={error}
          onConfirm={handleDafGrantConfirm}
          onBookCall={() => logCallBooking('daf_grant')}
        />
      );
    }

    if (currentView === 'wire') {
      return (
        <WireInstructions
          amountUsd={amountUsd}
          paymentTarget={paymentTarget}
          onReveal={() => logFunnelStep(LogEvent.FUNDRAISE_CONTRIBUTION_WIRE_DETAILS_REVEALED)}
          onSent={handleWireSent}
          onBookCall={() => logCallBooking('wire')}
        />
      );
    }

    if (isPanel && currentView === 'done') {
      return (
        <FundingThankYou
          headline={doneHeadline(paidDisplay)}
          body={doneBody(paidDisplay)}
          imageUrl={work?.image || undefined}
          progress={doneProgress}
          steps={doneSteps}
          share={doneShare}
          onDone={onClose}
          footerContainer={footerContainer}
          isMobile={isMobile}
        />
      );
    }

    if (isPanel && currentView === 'funding') {
      return (
        <div className="flex flex-1 flex-col gap-6">
          {/* Signed in, the payment methods show at once, so the cover gives them the room. */}
          {!user && !isAccountLoading && topContent}
          <PanelAmountPicker
            value={getFormattedInputValue()}
            amountUsd={amountUsd}
            onChange={handleAmountChange}
            selectedPreset={selectedQuickAmount}
            onPresetSelect={handleQuickAmountSelect}
            error={amountError}
            disabled={isContributing}
            maxAmountUsd={maxAmountUsd}
            fullAmountUsd={
              hasGoal && !isAward && remainingGoalUsd > 0
                ? // Rounded up to whole dollars so the chip reads cleanly and still meets the goal.
                  Math.ceil(remainingGoalUsd)
                : undefined
            }
            isAward={isAward}
            goal={
              hasGoal && !isAward
                ? {
                    currentUsd: currentAmountUsd,
                    goalUsd: goalAmountUsd,
                    funderCount: funderCount ?? undefined,
                  }
                : undefined
            }
          />
          {paymentStep(footerContainer, {
            onSignInToPay: user ? undefined : goToSignIn,
          })}
        </div>
      );
    }

    switch (currentView) {
      case 'payment':
        return paymentStep();
      case 'auth':
        return (
          <AuthContent
            onSuccess={handleAuthSuccess}
            modalView={true}
            showHeader={false}
            reason={`Log in or sign up. You'll come straight back to your $${formatDollars(amountUsd)} contribution.`}
            callbackUrl={buildFundReturnUrl({ method: pendingMethod, amountUsd }, returnPath)}
          />
        );

      case 'funding':
      default:
        return (
          <div className="flex flex-col h-full">
            {/* Content area */}
            <div className="space-y-10 flex-1">
              {/* Amount Input + Quick Amount Selector grouped together */}
              <div className="space-y-6">
                {amountFields}
                {acceptedPaymentMethods}
              </div>

              {/* What a pool contribution does, under the amount. */}
              {isPoolMode && (
                <div className="flex gap-3 rounded-lg border border-primary-100 bg-primary-50 px-4 py-3 text-sm leading-snug text-primary-900">
                  <Coins className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
                  <p>
                    {poolNote ??
                      (isAwardProp
                        ? 'Adding to the prize pool grows the prize and lets the funder award more to the best results.'
                        : 'Adding to the funding pool increases the funder’s funding budget and allows more funds to be allocated towards the best research proposals.')}
                  </p>
                </div>
              )}

              {/* Goal progress + slider — proposal fundraises only (pool has no goal). */}
              {!isPoolMode && goalAmountUsd > 0 && (
                <FundingImpactPreview
                  currentAmountUsd={currentAmountUsd}
                  goalAmountUsd={goalAmountUsd}
                  previewAmountUsd={amountUsd}
                  isSliderControlled={isSliderControlled}
                  onAmountChange={(amount) => {
                    setAmountUsd(amount);
                    // Auto-select "Remaining" button if slider is at the end
                    if (amount === Math.round(remainingGoalUsd)) {
                      setSelectedQuickAmount(amount);
                    } else {
                      setSelectedQuickAmount(null);
                    }
                    setAmountError(undefined);
                    setIsSliderControlled(true); // Slider sets linear visual mode
                  }}
                  authors={work?.authors.map((a) => a.authorProfile)}
                />
              )}
            </div>

            {/* Continue to Payment Button - pinned to bottom */}
            <div className="pt-6">
              <Button
                type="button"
                variant="default"
                disabled={!canPay}
                className="w-full h-12 text-base"
                onClick={handleContinueToPayment}
              >
                Continue to Payment
                <MoveRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </div>
        );
    }
  };

  // Back to the amount, from the payment methods or sign-in; back to the
  // payment methods from the DAF list or a grant's instructions.
  const goBack =
    currentView === 'payment' || currentView === 'auth'
      ? () => setCurrentView('funding')
      : currentView === 'dafProvider' || currentView === 'wire'
        ? () => setCurrentView(paymentView)
        : currentView === 'dafGrant'
          ? handleDafGrantBack
          : null;
  const headerAction = goBack ? (
    <button
      type="button"
      aria-label="Back"
      className="p-1 -ml-1 text-gray-400 hover:text-gray-600 transition-colors"
      onClick={goBack}
    >
      <ArrowLeft className="h-5 w-5" />
    </button>
  ) : undefined;

  // Custom title element with optional subtitle
  const subtitle = getSubtitle();
  const modalTitle = (
    <span className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <span className="text-lg font-semibold text-gray-900">{getTitle()}</span>
      {/* Wraps rather than cuts off, so the whole title of what is funded shows.
          The side panel's heading is semibold; its subtitle stays regular. */}
      {subtitle && (
        <span className={cn('break-words text-sm text-gray-500', isPanel && 'font-normal')}>
          {subtitle}
        </span>
      )}
    </span>
  );

  const contentTop = <div ref={contentTopRef} aria-hidden="true" />;

  return (
    <>
      {isMobile ? (
        <SwipeableDrawer
          isOpen={isOpen}
          onClose={handleClose}
          // As tall as the screen it shows, with the page in sight above it; a
          // long one (the DAF list) scrolls inside.
          height="auto"
          maxHeight="85dvh"
          showCloseButton={true}
          header={
            <div className="flex items-center gap-2 pb-3 border-b border-gray-200">
              {headerAction}
              {modalTitle}
            </div>
          }
        >
          <div className="flex flex-col h-full">
            <div className="flex-1 flex flex-col">
              {contentTop}
              {renderContent()}
            </div>
          </div>
        </SwipeableDrawer>
      ) : isPanel ? (
        <SidePanel
          isOpen={isOpen}
          onClose={handleClose}
          widthClassName="w-full tablet:max-w-[440px]"
          title={
            <span className="flex min-w-0 items-center gap-2">
              {headerAction}
              {modalTitle}
            </span>
          }
        >
          {contentTop}
          <div className="flex min-h-full flex-col p-6">{renderContent()}</div>
        </SidePanel>
      ) : (
        <BaseModal
          isOpen={isOpen}
          onClose={handleClose}
          title={modalTitle}
          maxWidth="max-w-md"
          headerAction={headerAction}
          className="md:min-w-[400px]"
        >
          {contentTop}
          {renderContent()}
        </BaseModal>
      )}
    </>
  );
}
