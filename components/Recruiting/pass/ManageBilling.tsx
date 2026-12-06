'use client';

import { CreditCard, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useBillingPortal } from '@/hooks/useRecruitingPass';
import { currentReturnPath, PASS_OUTCOME_MANAGED } from './returnPath';

interface ManageBillingButtonProps {
  readonly className?: string;
}

/** Opens Stripe's billing page: the card, the invoices, and cancelling or resuming. */
export function ManageBillingButton({ className }: ManageBillingButtonProps) {
  const { starting, error, open } = useBillingPortal();
  return (
    <div className={className}>
      <Button
        variant="outlined"
        size="sm"
        className="w-full gap-1.5"
        disabled={starting}
        onClick={() => void open(currentReturnPath(PASS_OUTCOME_MANAGED))}
      >
        {starting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <CreditCard className="h-4 w-4" aria-hidden="true" />
        )}
        {starting ? 'Opening billing…' : 'Manage billing'}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
