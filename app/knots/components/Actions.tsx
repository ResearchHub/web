'use client';

import type { ReactNode } from 'react';
import { ArrowDown, ArrowRight, MessageCircle, Plus } from 'lucide-react';
import { useRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { DISCUSSION_COPY } from '@/components/RfpLanding/tabs/discussion/copy';
import { useOptionalRfpTabs } from '@/components/RfpLanding/tabs/RfpTabsContext';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { cn } from '@/utils/styles';
import { HOW_TO_APPLY_ID, WRITE_LETTER_LABEL } from '../data/content';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-[14px]',
  lg: 'h-[52px] px-7 text-[15.5px]',
};

/**
 * The page's main action: start a letter of intent, drafted in the AI
 * workspace with the call's guide beside it.
 */
export function WriteLetterButton({
  size = 'md',
  label = WRITE_LETTER_LABEL,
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
      className={cn('k-btn k-btn-warm', SIZES[size], className)}
    >
      {label}
      <ArrowRight aria-hidden className="h-4 w-4" strokeWidth={2.4} />
    </button>
  );
}

/** The same action as words inside a sentence, such as a FAQ answer. */
export function WriteLetterLink({ children }: { children: ReactNode }) {
  const { submitProposal } = useRfpActions();
  return (
    <button
      type="button"
      onClick={submitProposal}
      className="font-medium text-[var(--k-text)] underline decoration-[color:var(--k-warm)] underline-offset-4 transition-colors hover:text-[var(--k-amber)]"
    >
      {children}
    </button>
  );
}

/** Adds to the RFP's funding pool: opens the contribute panel. */
export function FundButton({
  size = 'md',
  label = 'Fund the research',
  className,
}: {
  size?: Size;
  label?: string;
  className?: string;
}) {
  const { addToPool } = useRfpActions();
  return (
    <button
      type="button"
      onClick={addToPool}
      className={cn('k-btn k-btn-line', SIZES[size], className)}
    >
      <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
      {label}
    </button>
  );
}

/**
 * Opens the Discussion tab with its box ready to type in: lined like the
 * fund button, or plain words (`quiet`) in the bar. Only with the tabs,
 * which the page has once its RFP is loaded.
 */
export function DiscussButton({
  size = 'md',
  label = DISCUSSION_COPY.start,
  quiet = false,
  className,
}: {
  size?: Size;
  label?: string;
  quiet?: boolean;
  className?: string;
}) {
  const tabs = useOptionalRfpTabs();
  if (!tabs?.config.discussion) return null;
  return (
    <button
      type="button"
      onClick={tabs.startDiscussion}
      className={cn('k-btn', quiet ? 'k-btn-ghost' : 'k-btn-line', SIZES[size], className)}
    >
      <MessageCircle aria-hidden className="h-4 w-4" strokeWidth={2.2} />
      {label}
    </button>
  );
}

/**
 * A quiet link down to "How to apply". `placement` says where on the page it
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
        AnalyticsService.logEvent(LogEvent.RFP_HOW_TO_APPLY_CLICKED, { page: 'knots', placement })
      }
      className={cn(
        'inline-flex items-center gap-1 text-[13.5px] font-medium text-[var(--k-soft)] underline decoration-[color:var(--k-line-2)] underline-offset-4 transition-colors hover:text-[var(--k-text)]',
        className
      )}
    >
      How to apply
      <ArrowDown aria-hidden className="h-3.5 w-3.5" strokeWidth={2.2} />
    </a>
  );
}
