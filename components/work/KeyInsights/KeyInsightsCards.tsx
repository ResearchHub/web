'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, Sparkles } from 'lucide-react';
import { SidePanel } from '@/components/ui/SidePanel';
import type { KeyInsightFact } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import {
  KeyInsightsDetails,
  KeyInsightsHeader,
  KeyInsightsSummary,
  type KeyInsightsTab,
} from './KeyInsightsContent';
import { shownCount, type KeyInsightsView } from './keyInsights';

export interface KeyInsightsCardProps {
  view: KeyInsightsView;
  facts: KeyInsightFact[];
  stamp: string;
  bountyLabel: string;
  onShowTab: (tab: KeyInsightsTab) => void;
  /** Starts opened; for tests and links that open the insights. */
  defaultOpen?: boolean;
  /** A slim strip above the title, such as the editors' "Proposal edited" notice. */
  notice?: ReactNode;
  className?: string;
}

const CARD = 'overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm';
const HEADER_BUTTON =
  'inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white pl-2.5 pr-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

/**
 * The key insights at the top of the Proposal tab: closed, the purpose, the
 * balance bar and the counts; "Show all" opens the rest in place.
 */
export function KeyInsightsSection({
  defaultOpen = false,
  className,
  notice,
  ...props
}: KeyInsightsCardProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const detailsId = useId();
  const total = shownCount(props.view);
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <section aria-label="Key insights" className={cn(CARD, className)}>
      {notice}
      <KeyInsightsHeader
        action={
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={detailsId}
            onClick={() => setIsOpen((open) => !open)}
            className={HEADER_BUTTON}
          >
            {isOpen ? 'Hide' : total > 0 ? `Show all ${total}` : 'Show all'}
            <Chevron aria-hidden="true" className="h-4 w-4" />
          </button>
        }
      />
      <KeyInsightsSummary view={props.view} />
      {/* Kept in the page while closed, so "Show all" has something to point at. */}
      <KeyInsightsDetails {...props} id={detailsId} hidden={!isOpen} />
    </section>
  );
}

/**
 * The key insights in the sidebar, on the tabs other than Proposal: the same
 * summary, and "Open" for the rest in a side panel.
 */
export function KeyInsightsSidebarCard({
  defaultOpen = false,
  className,
  onShowTab,
  notice,
  ...props
}: KeyInsightsCardProps) {
  const [isPanelOpen, setIsPanelOpen] = useState(defaultOpen);

  // A link in the panel opens a tab behind it, so the panel steps aside.
  const showTab = (tab: KeyInsightsTab) => {
    setIsPanelOpen(false);
    onShowTab(tab);
  };

  return (
    <section aria-label="Key insights" className={cn(CARD, className)}>
      {notice}
      <KeyInsightsHeader
        action={
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={isPanelOpen}
            onClick={() => setIsPanelOpen(true)}
            className={HEADER_BUTTON}
          >
            Open
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        }
      />
      <KeyInsightsSummary view={props.view} size="side" />

      <SidePanel
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Sparkles aria-hidden="true" className="h-[18px] w-[18px] text-primary-600" />
            Key insights
          </span>
        }
        widthClassName="w-full tablet:max-w-[440px]"
      >
        <div className="pt-1">
          <KeyInsightsSummary view={props.view} />
          <KeyInsightsDetails {...props} onShowTab={showTab} />
        </div>
      </SidePanel>
    </section>
  );
}
