'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { SidePanel } from '@/components/ui/SidePanel';
import type { KeyInsightsEditor } from '@/hooks/useKeyInsightsEditor';
import type { KeyInsightFact } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import {
  KeyInsightsDetails,
  KeyInsightsHeader,
  KeyInsightsSummary,
  type KeyInsightsBounty,
  type KeyInsightsTab,
} from './KeyInsightsContent';
import { shownCount, type KeyInsightsView } from './keyInsights';

export interface KeyInsightsCardProps {
  view: KeyInsightsView;
  facts: KeyInsightFact[];
  stamp: string;
  bounty: KeyInsightsBounty | null;
  onShowTab: (tab: KeyInsightsTab) => void;
  /** Beside the title, such as the AI review's verdict. */
  badge?: ReactNode;
  editor?: KeyInsightsEditor | null;
  /** A line under the title, such as the author's note on fixing weaknesses. */
  notice?: ReactNode;
  className?: string;
}

const CARD = 'overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm';
const HEADER_BUTTON =
  'inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white pl-2.5 pr-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

/**
 * The key insights at the top of the Proposal tab: closed, the summary, the
 * balance bar and the counts; "Show all" opens the rest in place.
 */
export function KeyInsightsSection({ className, badge, notice, ...props }: KeyInsightsCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = useId();
  const total = shownCount(props.view);
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <section aria-label="Key insights" className={cn(CARD, className)}>
      <KeyInsightsHeader
        badge={badge}
        isUpdating={props.view.isUpdating}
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
      {notice}
      <KeyInsightsSummary view={props.view} />
      {/* Kept in the page while closed, so "Show all" has something to point at. */}
      <KeyInsightsDetails {...props} id={detailsId} hidden={!isOpen} />
    </section>
  );
}

/**
 * The key insights in the sidebar, on the tabs other than Proposal: the same
 * summary, and "Open" for the rest in a side panel, with the same editor
 * actions as the Proposal tab.
 */
export function KeyInsightsSidebarCard({
  className,
  badge,
  onShowTab,
  ...props
}: KeyInsightsCardProps) {
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // A link in the panel opens a tab behind it, so the panel steps aside.
  const showTab = (tab: KeyInsightsTab) => {
    setIsPanelOpen(false);
    onShowTab(tab);
  };

  return (
    <section aria-label="Key insights" className={cn(CARD, className)}>
      <KeyInsightsHeader
        badge={badge}
        isUpdating={props.view.isUpdating}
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
        title={<span className="flex min-w-0 items-center gap-2">Key insights{badge}</span>}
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

/** For the proposal's authors while the first AI review runs: the section has nothing yet. */
export function KeyInsightsOnTheirWay({ className }: { className?: string }) {
  return (
    <section aria-label="Key insights" className={cn(CARD, 'px-4 py-3.5', className)}>
      <h2 className="text-base font-semibold text-gray-900">Key insights</h2>
      <p className="mt-1 text-[13px] leading-[18px] text-gray-700">
        The AI review is on its way. Its key insights show here when it is done.
      </p>
    </section>
  );
}
