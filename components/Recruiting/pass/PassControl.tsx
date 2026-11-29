'use client';

import { useState, type ReactNode } from 'react';
import { AlertTriangle, Loader2, Sparkles, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { paymentFailed, type RecruitingPlan } from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { ManageBillingButton } from './ManageBilling';
import { formatPassDate } from './passFormat';
import { useRecruitingPass } from './RecruitingPassContext';

interface PassSummary {
  readonly label: string;
  readonly warning?: boolean;
  readonly body: ReactNode;
}

const Strong = ({ children }: { readonly children: ReactNode }) => (
  <span className="font-medium text-gray-900">{children}</span>
);

/** What the bar says about the account's pass; null when there is none to speak of. */
function passSummary(plan: RecruitingPlan): PassSummary | null {
  const { subscription, passExpiresAt } = plan;
  if (subscription != null) {
    if (paymentFailed(subscription)) {
      return {
        label: 'Payment failed',
        warning: true,
        body: plan.extended
          ? 'Your last payment didn’t go through. Update your card to keep the pass.'
          : 'Your last payment didn’t go through, so your pass is on hold. Update your card to get it back.',
      };
    }
    const end = subscription.currentPeriodEnd ?? passExpiresAt;
    const shortEnd = end ? formatPassDate(end) : '';
    if (!end || !shortEnd) return { label: 'Pass', body: 'You’re subscribed to the pass.' };
    const fullEnd = <Strong>{formatPassDate(end, true)}</Strong>;
    return subscription.cancelAtPeriodEnd
      ? {
          label: `Pass until ${shortEnd}`,
          body: <>Your subscription is cancelled. You have the pass until {fullEnd}.</>,
        }
      : {
          label: `Pass renews ${shortEnd}`,
          body: <>Your subscription renews on {fullEnd}. You can cancel any time before then.</>,
        };
  }
  // Granted by hand: it ends by itself, and there is nothing to manage.
  const shortEnd = passExpiresAt ? formatPassDate(passExpiresAt) : '';
  if (!plan.extended || !passExpiresAt || !shortEnd) return null;
  return {
    label: `Pass until ${shortEnd}`,
    body: (
      <>
        You have the pass until <Strong>{formatPassDate(passExpiresAt, true)}</Strong>.
      </>
    ),
  };
}

/**
 * The top bar's plan control, before the account menu: "Upgrade" without the
 * larger allowance, the subscription with one (or whose payment failed), and
 * nothing for an account that has the allowance without a pass (staff, or
 * granted by hand). Nothing either until the plan is known.
 */
export function PassControl() {
  const { plan, activating, openUpgrade } = useRecruitingPass();
  const [open, setOpen] = useState(false);

  if (plan == null) return null;

  const summary = passSummary(plan);
  if (summary == null) {
    if (plan.extended) return null;
    if (activating) {
      return (
        <span className="flex h-8 items-center gap-1.5 px-2 text-xs text-gray-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span className="sr-only tablet:not-sr-only">Activating pass…</span>
        </span>
      );
    }
    return (
      <Button variant="outlined" size="sm" onClick={openUpgrade} className="gap-1.5 px-2.5">
        <Sparkles className="hidden h-4 w-4 text-primary-600 tablet:block" aria-hidden="true" />
        Upgrade
      </Button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
            summary.warning
              ? 'text-amber-800 hover:bg-amber-50 data-[state=open]:bg-amber-50'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 data-[state=open]:bg-gray-100'
          )}
        >
          {summary.warning ? (
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
          ) : (
            <Ticket className="h-4 w-4 text-gray-500" aria-hidden="true" />
          )}
          {/* On a phone the bar has room for the icon only. */}
          <span className="sr-only tablet:not-sr-only">{summary.label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[260px]" aria-label="Your pass">
        <p className="text-sm text-gray-700">{summary.body}</p>
        {plan.subscription != null && <ManageBillingButton className="mt-3" />}
      </PopoverContent>
    </Popover>
  );
}
