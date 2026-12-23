'use client';

import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import type { KeyInsightsEditor } from '@/hooks/useKeyInsightsEditor';
import type { KeyInsightFact } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { CheckingDot } from './CheckingDot';
import {
  KeyInsightsCounts,
  KeyInsightsDetails,
  KeyInsightsHeader,
  KeyInsightsSummary,
  type KeyInsightsBounty,
  type KeyInsightsTab,
} from './KeyInsightsContent';
import type { KeyInsightsView } from './keyInsights';

/** The insights on their tab, which the card on the other tabs moves focus to. */
export const KEY_INSIGHTS_ID = 'key-insights';

const CARD = 'overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm';

/** The AI insights tab: the summary, the balance bar, then the facts and every point. */
export function KeyInsightsSection({
  className,
  badge,
  notice,
  view,
  ...details
}: {
  view: KeyInsightsView;
  facts: KeyInsightFact[];
  stamp: string;
  bounty: KeyInsightsBounty | null;
  onShowTab: (tab: KeyInsightsTab) => void;
  /** Beside the title, such as the AI review's verdict. */
  badge?: ReactNode;
  editor?: KeyInsightsEditor | null;
  /** A line under the title, such as the author's note on fixing concerns. */
  notice?: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={KEY_INSIGHTS_ID}
      tabIndex={-1}
      aria-label="Key insights"
      className={cn(CARD, 'focus:outline-none', className)}
    >
      <KeyInsightsHeader badge={badge} isUpdating={view.isUpdating} />
      {notice}
      <KeyInsightsSummary view={view} />
      <KeyInsightsDetails view={view} {...details} />
    </section>
  );
}

/**
 * The key insights on the other tabs, in the sidebar or over the content on
 * narrow screens: the first sentence and the counts. All of it opens the
 * AI insights tab.
 */
export function KeyInsightsLinkCard({
  view,
  badge,
  onOpen,
  className,
}: {
  view: KeyInsightsView;
  badge?: ReactNode;
  onOpen: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        CARD,
        'block w-full shrink-0 text-left transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        className
      )}
    >
      <KeyInsightsHeader
        as="span"
        badge={badge}
        isUpdating={view.isUpdating}
        action={<ChevronRight aria-hidden="true" className="h-4 w-4 text-gray-500" />}
      />
      <span className="flex flex-col gap-2 px-4 pb-3.5 pt-2">
        {view.summaryFirst && (
          <span className="line-clamp-2 text-[13.5px] leading-[19px] text-gray-700">
            {view.summaryFirst}
          </span>
        )}
        <KeyInsightsCounts view={view} className="justify-start" />
      </span>
    </button>
  );
}

/** For the proposal's authors while the first AI review runs: there is nothing to show yet. */
export function KeyInsightsOnTheirWay({ className }: { className?: string }) {
  return (
    <section aria-label="Key insights" className={cn(CARD, 'px-4 py-3.5', className)}>
      <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
        Key insights
        <CheckingDot />
      </h2>
      <p role="status" className="mt-1 text-[13px] leading-[18px] text-gray-700">
        The AI is reviewing your proposal. Its key insights show here when it is done.
      </p>
    </section>
  );
}
