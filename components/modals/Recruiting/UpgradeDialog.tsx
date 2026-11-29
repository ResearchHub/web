'use client';

import { useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { usePassCheckout } from '@/hooks/useRecruitingPass';
import {
  RECRUITING_PASS_DAYS,
  RECRUITING_PASS_PRICE_USD,
  type RecruitingPlan,
} from '@/types/recruiting';
import {
  RECRUITING_HOME_PATH,
  RECRUITING_SEARCH_PATH,
} from '@/components/Recruiting/recruitingRoutes';
import {
  formatPassDate,
  formatPassPrice,
  passDaysLabel,
} from '@/components/Recruiting/pass/passFormat';

interface UpgradeDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /** Null while `access/` has not answered: the price and length fall back to the constants. */
  readonly plan: RecruitingPlan | null;
  /** A payment came back and its pass has not shown yet. */
  readonly activating: boolean;
}

/** Where Stripe sends the user back to: this page, without a previous `?pass=`. */
function currentReturnPath(): string {
  const params = new URLSearchParams(window.location.search);
  params.delete('pass');
  const query = params.toString();
  const path = `${window.location.pathname}${query ? `?${query}` : ''}`;
  return path.startsWith(`${RECRUITING_HOME_PATH}/`) ? path : RECRUITING_SEARCH_PATH;
}

/**
 * What the pass is, exactly, and the way to buy it: a button that opens
 * Stripe's checkout. With a pass already, the same dialog extends it.
 */
export function UpgradeDialog({ isOpen, onClose, plan, activating }: UpgradeDialogProps) {
  const { starting, error, start, clearError } = usePassCheckout();
  const continueRef = useRef<HTMLButtonElement>(null);

  const price = formatPassPrice(plan?.passPriceUsd ?? RECRUITING_PASS_PRICE_USD);
  const dayCount = plan?.passDays ?? RECRUITING_PASS_DAYS;
  const days = passDaysLabel(dayCount);
  const passEnd =
    plan?.extended && plan.passExpiresAt ? formatPassDate(plan.passExpiresAt, true) : '';
  const extending = passEnd !== '';

  const close = () => {
    if (starting) return;
    clearError();
    onClose();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={close}
      initialFocus={continueRef}
      title={extending ? 'Extend your pass' : `Get the ${dayCount}-day pass`}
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
        {extending ? (
          <p>
            Your pass runs until <span className="font-medium text-gray-900">{passEnd}</span>.
            Another payment of <span className="font-medium text-gray-900">{price}</span> adds{' '}
            {days} to it.
          </p>
        ) : (
          <>
            <p>
              One payment of <span className="font-medium text-gray-900">{price}</span> for {days}.
              For those {days} you get:
            </p>
            <ul className="list-disc space-y-1 pl-5 text-gray-700">
              <li>the full list for every search, including ones you have already run</li>
              <li>as many searches as you like, within a larger daily allowance</li>
              <li>filters you can change, and follow-up messages to refine a search</li>
              <li>email lookup for the people on your lists</li>
            </ul>
          </>
        )}
        <p>It isn’t renewed: nothing more is charged after this payment.</p>
        {!extending && (
          <p>When it ends, the lists you built with it stay yours to view and export.</p>
        )}
        <p className="text-xs text-gray-500">
          Payment is handled by Stripe, and you come back here afterwards.
        </p>
        {activating && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Your last payment is still being activated. Give it a minute and reload the page before
            paying again.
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
