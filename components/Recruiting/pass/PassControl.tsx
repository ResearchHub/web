'use client';

import { useState } from 'react';
import { CalendarPlus, Loader2, Sparkles, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { formatPassDate, passDaysLabel } from './passFormat';
import { useRecruitingPass } from './RecruitingPassContext';

/**
 * The top bar's plan control, before the account menu: "Upgrade" without the
 * larger allowance, the pass's end date with one (which offers an
 * extension), and nothing for an account that has it without a pass (staff,
 * or granted by hand). Nothing either until the plan is known.
 */
export function PassControl() {
  const { plan, activating, openUpgrade } = useRecruitingPass();
  const [open, setOpen] = useState(false);

  if (plan == null) return null;

  if (!plan.extended) {
    if (activating) {
      return (
        <span className="flex h-8 items-center gap-1.5 px-2 text-xs text-gray-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Activating pass…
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

  if (!plan.passExpiresAt) return null;
  const shortEnd = formatPassDate(plan.passExpiresAt);
  const fullEnd = formatPassDate(plan.passExpiresAt, true);
  if (!shortEnd) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 data-[state=open]:bg-gray-100"
        >
          <Ticket className="hidden h-4 w-4 text-gray-500 tablet:block" aria-hidden="true" />
          Pass until {shortEnd}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[260px]" aria-label="Your pass">
        <p className="text-sm text-gray-700">
          Your pass is active until <span className="font-medium text-gray-900">{fullEnd}</span>. It
          isn’t renewed.
        </p>
        <Button
          variant="outlined"
          size="sm"
          className="mt-3 w-full gap-1.5"
          onClick={() => {
            setOpen(false);
            openUpgrade();
          }}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          Extend by {passDaysLabel(plan.passDays)}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
