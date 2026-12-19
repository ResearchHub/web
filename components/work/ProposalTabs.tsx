'use client';

import { Sparkles } from 'lucide-react';
import { useActiveBountyAmount } from '@/components/Bounty/lib/useActiveBountyAmount';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { Tabs, type Tab } from '@/components/ui/Tabs';
import { PROPOSAL_TABS_ID, useSelectWorkTab } from '@/components/work/lib/workTabs';
import type { TabType } from '@/components/work/WorkHeader/WorkTabContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { cn } from '@/utils/styles';
import { isDiscussionTab } from './ProposalActivity/ProposalDiscussion';

interface ProposalTabsProps {
  work: Work;
  metadata: WorkMetadata;
  updatesCount: number;
}

/**
 * The reviewers' faces, newest first, once each: the proposal already carries
 * them. Commenters would need the comments, which load with the tab.
 */
function reviewerFaces(work: Work) {
  const seen = new Set<number>();
  const faces: { src: string; alt: string }[] = [];
  // The AI review has a face of its own; only people show here.
  const aiUserId = process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;
  for (const review of [...(work.peerReviews ?? [])].reverse()) {
    const profile = review.createdBy.authorProfile;
    if (!profile || seen.has(profile.id)) continue;
    if (aiUserId && String(review.createdBy.id) === aiUserId) continue;
    seen.add(profile.id);
    faces.push({ src: profile.profileImage ?? '', alt: profile.fullName });
  }
  return faces;
}

/** Faces beside a tab's count, as the consciousness page's tabs show theirs. */
function TabFaces({ faces }: { faces: { src: string; alt: string }[] }) {
  if (faces.length === 0) return null;
  return (
    <>
      {/* Padded so the row, which scrolls sideways, doesn't clip the rings. */}
      <span aria-hidden className="flex py-0.5 pr-0.5 tablet:hidden">
        <AvatarStack
          items={faces}
          size={20}
          maxItems={2}
          spacing={-8}
          showLabel={false}
          disableTooltip
          ringColorClass="ring-white"
        />
      </span>
      <span aria-hidden className="hidden py-0.5 pr-0.5 tablet:flex">
        <AvatarStack
          items={faces}
          size={24}
          maxItems={3}
          spacing={-8}
          showLabel={false}
          disableTooltip
          ringColorClass="ring-white"
        />
      </span>
    </>
  );
}

/**
 * Proposal, Discussion and Updates, over the reading column, stuck to the top
 * as it scrolls; Activity too, below the width where the sidebar shows it. Discussion holds the reviews and the comments together, at
 * the `conversation` address; the old `reviews` one opens it on its reviews.
 * A bounties address still opens its own feed, as a fourth tab while it is
 * open.
 */
export function ProposalTabs({ work, metadata, updatesCount }: ProposalTabsProps) {
  const { activeTab, selectTab } = useSelectWorkTab(work);
  const { showUSD } = useCurrencyPreference();
  const bountyAmount = useActiveBountyAmount(metadata.bounties);
  // The AI's insights get a tab of their own, once it has written them.
  const hasInsightsTab =
    work.aiPeerReview?.status === 'completed' && Boolean(work.aiPeerReview.keyInsight);

  const discussionCount =
    (work.peerReviews?.length ?? 0) + (metadata.metrics.conversationComments ?? 0);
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
      id: 'conversation',
      label: 'Discussion',
      count: discussionCount,
      after: <TabFaces faces={reviewerFaces(work)} />,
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
          activeTab={isDiscussionTab(activeTab) ? 'conversation' : activeTab}
          onTabChange={(tab) => selectTab(tab as TabType)}
          tabs={tabs}
        />
      </div>
    </>
  );
}
