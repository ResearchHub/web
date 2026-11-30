'use client';

import { useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { usePassCheckout } from '@/hooks/useRecruitingPass';
import { paymentFailed, RECRUITING_PASS_PRICE_USD, type RecruitingPlan } from '@/types/recruiting';
import { ManageBillingButton } from '@/components/Recruiting/pass/ManageBilling';
import { formatPassPrice } from '@/components/Recruiting/pass/passFormat';
import { currentReturnPath } from '@/components/Recruiting/pass/returnPath';

interface UpgradeDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /** Null while `access/` has not answered: the price falls back to the constant. */
  readonly plan: RecruitingPlan | null;
  /** A payment came back and its pass has not shown yet. */
  readonly activating: boolean;
  /** The server says the account is subscribed, which `plan` does not show. */
  readonly onPlanOutdated: () => void;
}

/**
 * What the pass is, exactly, and the way to subscribe: a button that opens
 * Stripe's checkout. An account that is subscribed already (its payment
 * failed, say) is sent to its billing instead of paying twice.
 */
export function UpgradeDialog({
  isOpen,
  onClose,
  plan,
  activating,
  onPlanOutdated,
}: UpgradeDialogProps) {
  const { starting, error, start, clearError } = usePassCheckout(onPlanOutdated);
  const continueRef = useRef<HTMLButtonElement>(null);

  const price = formatPassPrice(plan?.passPriceUsd ?? RECRUITING_PASS_PRICE_USD);
  const subscription = plan?.subscription ?? null;

  const close = () => {
    if (starting) return;
    clearError();
    onClose();
  };

  if (subscription != null) {
    const failed = paymentFailed(subscription);
    return (
      <BaseModal
        isOpen={isOpen}
        onClose={close}
        title={failed ? 'Update your payment' : 'You’re subscribed to the pass'}
        size="sm"
      >
        <p className="text-sm leading-relaxed text-gray-600">
          {failed
            ? 'Your last payment didn’t go through. Once you update your card and the payment succeeds, you have the pass again.'
            : 'Your card, your invoices and cancelling are on your billing page.'}
        </p>
        <ManageBillingButton className="mt-4" />
      </BaseModal>
    );
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={close}
      initialFocus={continueRef}
      title="Subscribe to the pass"
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outlined" size="sm" onClick={close} disabled={starting}>
            Cancel
          </Button>
          <Button
            ref={continueRef}
            size="sm"
            onClick={() => void start(currentReturnPath(), plan?.passExpiresAt ?? null)}
            disabled={starting}
            className="gap-1.5"
          >
            {starting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {starting ? 'Opening checkout…' : 'Continue to payment'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 text-sm leading-relaxed text-gray-600">
        <p>
          The pass is <span className="font-medium text-gray-900">{price} a month</span>. With it
          you get:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-gray-700">
          <li>the full list for every search, including ones you have already run</li>
          <li>as many searches as you like, within a larger daily allowance</li>
          <li>filters you can change, and follow-up messages to refine a search</li>
          <li>email lookup for the people on your lists</li>
        </ul>
        <p>
          You’re charged {price} today, and it{' '}
          <span className="font-medium text-gray-900">renews every month until you cancel</span>.
          You can cancel any time from Manage billing, and you keep the pass to the end of the month
          you’ve paid for.
        </p>
        <p>When it ends, the lists you built with it stay yours to view and export.</p>
        <p className="text-xs text-gray-500">
          Payment is handled by Stripe, and you come back here afterwards.
        </p>
        {activating && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Your payment is still being activated. Give it a minute and reload the page before
            trying again.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    </BaseModal>
  );
}
