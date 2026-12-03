'use client';

import type { ReactNode } from 'react';
import { ArrowDown, ArrowRight, Plus } from 'lucide-react';
import { useRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { cn } from '@/utils/styles';
import { APPLY_LABEL, FUND_LABEL, HOW_TO_APPLY_ID, HOW_TO_APPLY_LABEL } from '../data/content';
import { RAISE } from '../data/rfp';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-4 text-[13.5px]',
  md: 'h-11 px-5 text-[14.5px]',
  lg: 'h-[52px] px-7 text-[16px]',
};

/**
 * Which of the two buttons is the filled one: apply, unless the page raises
 * toward a goal, where giving comes first.
 */
const MAIN = 'll-btn ll-btn-main';
const LINE = 'll-btn ll-btn-line';
const APPLY_STYLE = RAISE ? LINE : MAIN;
const FUND_STYLE = RAISE ? MAIN : LINE;

/**
 * Start an application, drafted in the AI workspace with the call's guide
 * beside it.
 */
export function ApplyButton({
  size = 'md',
  label = APPLY_LABEL,
  className,
}: {
  size?: Size;
  label?: string;
  className?: string;
}) {
  const { submitProposal } = useRfpActions();
  return (
    <button
      type="button"
      onClick={submitProposal}
      className={cn(APPLY_STYLE, SIZES[size], className)}
    >
      {label}
      <ArrowRight aria-hidden className="h-4 w-4" strokeWidth={2.4} />
    </button>
  );
}

/** The same action as words inside a sentence, such as a FAQ answer. */
export function ApplyLink({ children }: { children: ReactNode }) {
  const { submitProposal } = useRfpActions();
  return (
    <button
      type="button"
      onClick={submitProposal}
      className="font-medium text-[var(--ll-text)] underline decoration-[color:var(--ll-mark)] underline-offset-4 transition-colors hover:text-[var(--ll-mark)]"
    >
      {children}
    </button>
  );
}

/** Adds to the RFP's funding pool: opens the contribute panel. */
export function FundButton({
  size = 'md',
  label = FUND_LABEL,
  className,
}: {
  size?: Size;
  label?: string;
  className?: string;
}) {
  const { addToPool } = useRfpActions();
  return (
    <button type="button" onClick={addToPool} className={cn(FUND_STYLE, SIZES[size], className)}>
      <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
      {label}
    </button>
  );
}

/**
 * A quiet link down to "How to enter". `placement` says where on the page it
 * was clicked, for the funnel.
 */
export function HowToApplyLink({
  placement,
  className,
}: {
  placement: 'hero' | 'dock';
  className?: string;
}) {
  return (
    <a
      href={`#${HOW_TO_APPLY_ID}`}
      onClick={() =>
        AnalyticsService.logEvent(LogEvent.RFP_HOW_TO_APPLY_CLICKED, {
          page: 'lostlight',
          placement,
        })
      }
      className={cn(
        'inline-flex items-center gap-1 text-[13.5px] font-medium text-[var(--ll-soft)] underline decoration-[color:var(--ll-line-2)] underline-offset-4 transition-colors hover:text-[var(--ll-text)]',
        className
      )}
    >
      {HOW_TO_APPLY_LABEL}
      <ArrowDown aria-hidden className="h-3.5 w-3.5" strokeWidth={2.2} />
    </a>
  );
}
