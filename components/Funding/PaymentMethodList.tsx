'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ChevronRight, Coins } from 'lucide-react';
import { ResearchCoinIcon } from '@/components/ui/icons/ResearchCoinIcon';
import { cn } from '@/utils/styles';
import { useEndaoment } from '@/contexts/EndaomentContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import type { EndaomentFund } from '@/services/endaoment.service';
import type { AllocateFromFundingPoolOption, PaymentMethodType, WalletAvailability } from './lib';
import { isDafPaymentMethod, PLATFORM_FEE_PERCENTAGE_RSC, type DafProvider } from './lib/constants';
import { getPaymentFees } from './lib/fees';
import { DafProviderLogo, dafProviderName } from './DafProviderPicker';
import { EndaomentPayFrom } from './EndaomentPayFrom';
import { PAYMENT_METHOD_LOOKS, isPaymentMethodOffered } from './PaymentMethods';
import { MethodRadio } from './MethodRadio';
import { InfoTip } from './InfoTip';

const ICON_SIZE = 22;

interface PaymentMethodListProps {
  amountInUsd: number;
  amountInRsc: number;
  /** RSC available to fund with (available + promotional). */
  rscBalance: number;
  fundingCreditsBalance: number;
  allocateFromPool: AllocateFromFundingPoolOption | null;
  selectedMethod: PaymentMethodType | null;
  onSelect: (method: PaymentMethodType) => void;
  /** False shows every method, with balances replaced by "Sign in to use". */
  isSignedIn: boolean;
  walletAvailability: WalletAvailability;
  /** Whether a donor-advised fund or a wire is offered: only with a nonprofit to receive it. */
  offerDaf: boolean;
  isAward: boolean;
  dafProvider: DafProvider | null;
  onChangeDafProvider?: () => void;
  /** Shown under the card row while the card is picked: the card field, or what happens next. */
  cardDetails?: ReactNode;
  onEndaomentFundSelected?: (fund: EndaomentFund | null) => void;
  /** Placeholder rows while the methods or the default are still loading. */
  isLoading?: boolean;
  /** The method the list opens on, moved to the top (ResearchCoin and credits move as a pair). */
  topMethod?: PaymentMethodType | null;
}

/** The two balances on ResearchHub always sit together, whichever leads. */
const PAIRED_METHODS: Partial<Record<PaymentMethodType, PaymentMethodType[]>> = {
  rsc: ['rsc', 'funding_credits'],
  funding_credits: ['funding_credits', 'rsc'],
};

/** Moves the opening method (and its pair) to the top, keeping the rest in order. */
function leadWith<T extends { id: PaymentMethodType }>(
  rows: T[],
  topMethod: PaymentMethodType | null
): T[] {
  if (!topMethod || !rows.some((row) => row.id === topMethod)) return rows;
  const lead = PAIRED_METHODS[topMethod] ?? [topMethod];
  return [
    ...lead.flatMap((id) => rows.filter((row) => row.id === id)),
    ...rows.filter((row) => !lead.includes(row.id)),
  ];
}

/** Grey rows in the list's shape, shown until it knows every method it will hold. */
function PaymentMethodListSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading ways to pay"
      className="overflow-hidden rounded-xl border border-gray-200"
    >
      {[0.4, 0.5, 0.36, 0.55].map((width, index) => (
        <div
          key={index}
          className={cn(
            'flex items-center gap-3 px-4 py-3.5',
            index > 0 && 'border-t border-gray-200'
          )}
        >
          <span className="h-5 w-5 shrink-0 animate-pulse rounded-full bg-gray-200" />
          <span className="h-[22px] w-6 shrink-0 animate-pulse rounded-md bg-gray-200" />
          <span
            className="h-4 animate-pulse rounded bg-gray-200"
            style={{ width: `${width * 100}%` }}
          />
        </div>
      ))}
    </div>
  );
}

const formatWhole = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });

/**
 * Every way to pay in one list that never changes shape: the instant ones as radio rows, and the
 * slower ones for bigger gifts last. The total for the picked one shows by the button; the card's
 * field opens under its row.
 */
export function PaymentMethodList({
  amountInUsd,
  amountInRsc,
  rscBalance,
  fundingCreditsBalance,
  allocateFromPool,
  selectedMethod,
  onSelect,
  isSignedIn,
  walletAvailability,
  offerDaf,
  isAward,
  dafProvider,
  onChangeDafProvider,
  cardDetails,
  onEndaomentFundSelected,
  isLoading = false,
  topMethod = null,
}: Readonly<PaymentMethodListProps>) {
  const { exchangeRate } = useExchangeRate();
  const { funds } = useEndaoment();
  const context = { isAward, offerDaf, walletAvailability };

  // The Endaoment fund to pay from: the one with the most in it until another is picked.
  const [endaomentFundId, setEndaomentFundId] = useState<string | null>(null);
  useEffect(() => {
    if (funds.length > 0 && !endaomentFundId) {
      const richest = funds.reduce((best, fund) =>
        (parseFloat(fund.usdcBalance) || 0) > (parseFloat(best.usdcBalance) || 0) ? fund : best
      );
      setEndaomentFundId(richest.id);
    }
  }, [funds, endaomentFundId]);
  const endaomentFund = funds.find((f) => f.id === endaomentFundId) ?? null;
  useEffect(() => {
    onEndaomentFundSelected?.(endaomentFund);
  }, [endaomentFund, onEndaomentFundSelected]);

  const rscNeeded = amountInRsc * (1 + PLATFORM_FEE_PERCENTAGE_RSC / 100);
  const balanceLine = (rsc: number) => {
    const usd = exchangeRate ? rsc * exchangeRate : 0;
    return `$${formatWhole(usd)} · ${formatWhole(rsc)} RSC`;
  };

  const poolHoldingRsc = allocateFromPool?.fundingPool.amountHolding.rsc ?? 0;
  const poolDafHoldingUsd = allocateFromPool?.dafHoldingUsd ?? 0;

  type Row = {
    id: PaymentMethodType;
    title: string;
    icon: ReactNode;
    /** Says what's wrong with picking it, on a line under the title. */
    warning?: string;
    /** A balance to pay from, shown only once the row is picked; amber when it falls short. */
    balance?: { text: string; isShort: boolean };
    disabledReason?: string;
    /** Picked: true for a DAF row whichever fund the funder chose. Default: its id is the method. */
    isSelected?: boolean;
    /** Picking it opens its own steps (a wire, the DAF picker), so it carries a chevron. */
    opensSteps?: boolean;
    /** A short neutral tag beside the title, such as "Lowest fees". */
    tag?: string;
    /** A sentence on what the method is, behind an info icon beside the title. */
    hint?: string;
    /** Shown under the row while it's picked. */
    details?: ReactNode;
  };
  const rows: Row[] = [];
  if (isSignedIn && allocateFromPool && poolHoldingRsc > 0) {
    rows.push({
      id: 'funding_pool',
      title: isAward ? 'Prize pool' : poolDafHoldingUsd > 0 ? 'Funding pool (RSC)' : 'Funding pool',
      icon: <Coins className="h-[22px] w-[22px] text-primary-600" />,
      warning: amountInRsc > poolHoldingRsc ? 'More than the pool holds' : undefined,
    });
  }
  if (isSignedIn && allocateFromPool && poolDafHoldingUsd > 0) {
    rows.push({
      id: 'funding_pool_daf',
      title: 'Funding pool (DAF)',
      icon: <Coins className="h-[22px] w-[22px] text-primary-600" />,
      disabledReason: allocateFromPool.proposalHasNonprofit
        ? undefined
        : 'Only for nonprofit proposals',
      warning: amountInUsd > poolDafHoldingUsd ? 'More than the pool holds' : undefined,
    });
  }
  // The device's wallet, when it has one: only Apple Pay on Apple devices, Google Pay elsewhere.
  for (const wallet of ['apple_pay', 'google_pay'] as const) {
    if (isPaymentMethodOffered(wallet, context)) {
      rows.push({
        id: wallet,
        title: wallet === 'apple_pay' ? 'Apple Pay' : 'Google Pay',
        icon: PAYMENT_METHOD_LOOKS[wallet].icon(ICON_SIZE),
      });
    }
  }
  if (isPaymentMethodOffered('credit_card', context)) {
    rows.push({
      id: 'credit_card',
      title: 'Card',
      icon: PAYMENT_METHOD_LOOKS.credit_card.icon(ICON_SIZE),
    });
  }
  if (isPaymentMethodOffered('rsc', context)) {
    rows.push({
      id: 'rsc',
      title: 'ResearchCoin',
      icon: PAYMENT_METHOD_LOOKS.rsc.icon(ICON_SIZE),
      tag: 'Lowest fees',
      balance: isSignedIn
        ? { text: balanceLine(rscBalance), isShort: rscBalance < rscNeeded }
        : undefined,
    });
  }
  // Listed even at a zero balance, so funders learn the option exists.
  if (isSignedIn && isPaymentMethodOffered('funding_credits', context)) {
    rows.push({
      id: 'funding_credits',
      title: 'Funding credits',
      icon: <ResearchCoinIcon size={ICON_SIZE} variant="green" outlined />,
      hint: 'Earn funding credits by holding ResearchCoin',
      balance: {
        text: balanceLine(fundingCreditsBalance),
        isShort: fundingCreditsBalance < rscNeeded,
      },
    });
  }

  // The slower ways for bigger gifts close the list.
  if (isPaymentMethodOffered('daf', context)) {
    const isDafSelected = isDafPaymentMethod(selectedMethod);
    rows.push({
      id: 'daf',
      // Once picked, the DAF goes by its own name.
      title: dafProvider ? dafProviderName(dafProvider) : 'Donor-advised fund',
      icon: dafProvider ? (
        <DafProviderLogo provider={dafProvider} className="h-[22px] w-[22px]" />
      ) : (
        PAYMENT_METHOD_LOOKS.daf.icon(ICON_SIZE)
      ),
      isSelected: isDafSelected,
      opensSteps: true,
      details: isDafSelected && dafProvider && (
        <div className="space-y-3">
          {onChangeDafProvider && (
            <button
              type="button"
              onClick={onChangeDafProvider}
              className="text-sm font-medium text-gray-600 underline-offset-2 hover:text-gray-900 hover:underline"
            >
              Change DAF
            </button>
          )}
          {selectedMethod === 'endaoment' && (
            <EndaomentPayFrom
              selectedFundId={endaomentFundId}
              onSelectFund={setEndaomentFundId}
              requiredUsd={getPaymentFees('endaoment', amountInUsd).totalDueUsd}
            />
          )}
        </div>
      ),
    });
  }
  if (isPaymentMethodOffered('wire', context)) {
    rows.push({
      id: 'wire',
      title: 'Wire transfer',
      icon: PAYMENT_METHOD_LOOKS.wire.icon(ICON_SIZE),
      opensSteps: true,
    });
  }

  if (isLoading) return <PaymentMethodListSkeleton />;

  return (
    <div className="flex flex-col gap-5">
      <div
        role="radiogroup"
        aria-label="How you'll pay"
        className="isolate overflow-hidden rounded-xl border border-gray-200"
      >
        {leadWith(rows, topMethod).map((row, index) => {
          const isSelected = row.isSelected ?? selectedMethod === row.id;
          const details = row.id === 'credit_card' ? cardDetails : row.details;
          const isDisabled = !!row.disabledReason;
          return (
            <div
              key={row.id}
              className={cn(index > 0 && 'border-t border-gray-200', isSelected && 'bg-gray-50')}
            >
              <div className="flex items-center">
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-disabled={isDisabled || undefined}
                  onClick={() => !isDisabled && onSelect(row.id)}
                  className={cn(
                    'flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
                    isDisabled ? 'cursor-not-allowed opacity-50' : !isSelected && 'hover:bg-gray-50'
                  )}
                >
                  <MethodRadio checked={isSelected} />
                  <span className="flex w-6 shrink-0 items-center justify-center">{row.icon}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-semibold text-gray-900">
                        {row.title}
                      </span>
                      {row.hint && (
                        <InfoTip
                          text={row.hint}
                          label={`What ${row.title.toLowerCase()} are`}
                          width="w-56"
                        />
                      )}
                      {row.tag && (
                        <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {row.tag}
                        </span>
                      )}
                    </span>
                    {/* A second line only for a problem, or the balance of the picked row. */}
                    {row.disabledReason || row.warning ? (
                      <span
                        className={cn(
                          'truncate text-xs',
                          row.warning ? 'text-amber-700' : 'text-gray-500'
                        )}
                      >
                        {row.disabledReason ?? row.warning}
                      </span>
                    ) : (
                      isSelected &&
                      row.balance && (
                        <span
                          className={cn(
                            'truncate text-xs',
                            row.balance.isShort ? 'text-amber-700' : 'text-gray-500'
                          )}
                        >
                          Balance: {row.balance.text}
                        </span>
                      )
                    )}
                  </span>
                  {row.opensSteps && (
                    <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                  )}
                </button>
              </div>
              {isSelected && details && <div className="px-4 pb-4">{details}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
