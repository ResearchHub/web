'use client';

import { AlertTriangle } from 'lucide-react';
import { PAYMENT_FEES } from '@/components/Funding/lib/constants';
import { cn } from '@/utils/styles';

interface EndaomentInsufficientFundsAlertProps {
  className?: string;
}

/**
 * Alert displayed when the selected DAF account can't cover the amount plus the platform fee.
 * Prompts user to select a different account or add funds via Endaoment.
 */
export function EndaomentInsufficientFundsAlert({
  className,
}: EndaomentInsufficientFundsAlertProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3',
        className
      )}
    >
      <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
      <p className="flex-1 text-sm text-amber-800">
        This fund doesn't cover the amount plus the {PAYMENT_FEES.endaoment}% fee. Select a
        different fund or add funds via Endaoment.
      </p>
    </div>
  );
}
