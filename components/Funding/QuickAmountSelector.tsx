'use client';

import { FC, useCallback, useMemo } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/utils/styles';

const QUICK_AMOUNTS_USD = [100, 1000, 5000, 10000];

const formatQuickAmountLabel = (amount: number) => {
  if (amount >= 1000) {
    return `$${amount / 1000}K`;
  }

  return `$${amount}`;
};

interface QuickAmountSelectorProps {
  /** Currently selected quick amount (in USD) */
  selectedAmount: number | null;
  /** Callback when a quick amount is selected */
  onAmountSelect: (amount: number) => void;
  /** Remaining goal amount in USD */
  remainingGoalUsd: number;
  /** Hide the Remaining button (e.g. unbounded RFP pool contributions) */
  showRemaining?: boolean;
  /** Optional class name */
  className?: string;
}

/**
 * Quick amount selector with preset USD amounts and a button for the rest of the goal.
 * Presets above the remaining goal are hidden so quick selections stay valid.
 */
export const QuickAmountSelector: FC<QuickAmountSelectorProps> = ({
  selectedAmount,
  onAmountSelect,
  remainingGoalUsd,
  showRemaining = true,
  className,
}) => {
  const handleAmountClick = useCallback(
    (amount: number) => {
      onAmountSelect(amount);
    },
    [onAmountSelect]
  );

  const isQuickAmountSelected = (amount: number) => selectedAmount === amount;

  const isRemainingSelected = selectedAmount === Math.round(remainingGoalUsd);

  const handleFundRemaining = useCallback(() => {
    onAmountSelect(Math.round(remainingGoalUsd));
  }, [remainingGoalUsd, onAmountSelect]);

  const visibleAmounts = useMemo(() => {
    return QUICK_AMOUNTS_USD.filter((amount) => amount <= remainingGoalUsd);
  }, [remainingGoalUsd]);

  // If no quick amounts and no remaining, don't render anything
  if (visibleAmounts.length === 0 && remainingGoalUsd <= 0) {
    return null;
  }

  const remaining = Math.round(remainingGoalUsd);

  return (
    <div className={cn('space-y-3', className)}>
      {/* Equal widths, so $100 and $10K read as choices of one kind. */}
      {visibleAmounts.length > 0 && (
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${visibleAmounts.length}, minmax(0, 1fr))` }}
        >
          {visibleAmounts.map((amount) => {
            const isSelected = isQuickAmountSelected(amount);
            return (
              <button
                key={amount}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleAmountClick(amount)}
                className={cn(
                  'h-11 rounded-lg border text-sm font-semibold transition-colors',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                  isSelected
                    ? 'border-primary-500 bg-primary-50/50 text-primary-700 ring-1 ring-primary-500'
                    : 'border-gray-200 text-gray-800 hover:border-gray-300 hover:bg-gray-50'
                )}
              >
                {formatQuickAmountLabel(amount)}
              </button>
            );
          })}
        </div>
      )}

      {/* The gap to the goal, as its real number rather than a word on a chip. */}
      {showRemaining && remaining > 0 && (
        <button
          type="button"
          aria-pressed={isRemainingSelected}
          onClick={handleFundRemaining}
          className={cn(
            'flex items-center gap-1.5 rounded text-sm font-medium transition-colors',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
            isRemainingSelected ? 'text-primary-700' : 'text-primary-600 hover:text-primary-700'
          )}
        >
          {isRemainingSelected && (
            <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          )}
          Fund the remaining{' '}
          {remaining.toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0,
          })}
        </button>
      )}
    </div>
  );
};
