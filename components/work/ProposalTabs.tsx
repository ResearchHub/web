'use client';

import { Sparkles } from 'lucide-react';
import { useActiveBountyAmount } from '@/components/Bounty/lib/useActiveBountyAmount';
import { Tabs, type Tab } from '@/components/ui/Tabs';
import { PROPOSAL_TABS_ID, useSelectWorkTab } from '@/components/work/lib/workTabs';
import type { TabType } from '@/components/work/WorkHeader/WorkTabContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { cn } from '@/utils/styles';
import { useProposalDiscussion } from './ProposalActivity/ProposalDiscussion';
import { TabFaces, reviewerFaces } from './TabFaces';

interface ProposalTabsProps {
  work: Work;
  metadata: WorkMetadata;
  updatesCount: number;
}

/**
 * Proposal, Reviews, Discussion and Updates, over the reading column, stuck to
 * the top as it scrolls; AI insights once the AI has written them, and
 * Activity below the width where the sidebar shows it. A bounties address
 * still opens its own feed, as a further tab while it is open.
 */
export function ProposalTabs({ work, metadata, updatesCount }: ProposalTabsProps) {
  const { activeTab, selectTab } = useSelectWorkTab(work);
  const { commenters } = useProposalDiscussion();
  const { showUSD } = useCurrencyPreference();
  const bountyAmount = useActiveBountyAmount(metadata.bounties);
  // The AI's insights get a tab of their own, once it has written them.
  const hasInsightsTab =
    work.aiPeerReview?.status === 'completed' && Boolean(work.aiPeerReview.keyInsight);

  const tabs: Tab[] = [
    { id: 'paper', label: 'Proposal' },
    ...(hasInsightsTab
      ? [
          {
            id: 'insights',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-primary-500" aria-hidden />
                AI insights
              </span>
            ),
          },
        ]
      : []),
    {
      id: 'reviews',
      label: 'Reviews',
      count: work.peerReviews?.length,
      after: <TabFaces faces={reviewerFaces(work.peerReviews)} />,
    },
    {
      id: 'conversation',
      label: 'Discussion',
      count: metadata.metrics.conversationComments,
      after: <TabFaces faces={commenters} />,
    },
    { id: 'updates', label: 'Updates', count: updatesCount },
    // Where the sidebar shows the activity beside the page, it needs no tab.
    { id: 'activity', label: 'Activity', className: 'lg:!hidden' },
  ];
  if (activeTab === 'bounties') {
    tabs.push({
      id: 'bounties',
      label: 'Bounties',
      count: bountyAmount ? (showUSD ? bountyAmount : `${bountyAmount} RSC`) : undefined,
    });
  }

  return (
    <>
      {/* The tabs' own place on the page, which stuck tabs have left: scrolling
          here brings them back to where they started. On phones it clears
          the top bar, which the page scrolls under. */}
      <div
        id={PROPOSAL_TABS_ID}
        aria-hidden="true"
        className="scroll-mt-[var(--top-bar-height)] tablet:!scroll-mt-0"
      />
      <div
        className={cn(
          'sticky z-20 -mx-4 mt-5 bg-white px-4 transition-[top] duration-300 tablet:!mx-0 tablet:!px-0',
          // As WorkPageTabs: under the phone top bar while it shows, at the
          // very top once it slides away, and at the top from tablet up.
          'top-0 group-data-[top-bar-hidden]/shell:top-[calc(var(--top-bar-height)*-1)]',
          'tablet:!top-0'
        )}
      >
        <Tabs
          variant="page"
          activeTab={activeTab}
          onTabChange={(tab) => selectTab(tab as TabType)}
          tabs={tabs}
        />
      </div>
    </>
  );
}
