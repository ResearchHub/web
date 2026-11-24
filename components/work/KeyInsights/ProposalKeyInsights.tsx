'use client';

import { useMemo } from 'react';
import { isFoundationBounty } from '@/components/Bounty/lib/bountyUtil';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { FOUNDATION_BOUNTY_FLAT_USD } from '@/config/constants';
import type { Bounty } from '@/types/bounty';
import type { Work } from '@/types/work';
import { KeyInsightsSection, KeyInsightsSidebarCard } from './KeyInsightsCards';
import { buildKeyInsightsView, keyInsightsStamp } from './keyInsights';

/** The review bounty's link text: "Review bounty · $150" for the Foundation's. */
export function reviewBountyLabel(bounties: Bounty[], bountyId: number | null): string {
  const bounty = bounties.find((b) => b.id === bountyId);
  return bounty && isFoundationBounty(bounty)
    ? `Review bounty · $${FOUNDATION_BOUNTY_FLAT_USD}`
    : 'Review bounty';
}

interface ProposalKeyInsightsProps {
  work: Work;
  bounties: Bounty[];
  /**
   * `main`: at the top of the tab's content. On the Proposal tab at every width;
   * on the others only below `lg`, where the sidebar is hidden.
   * `sidebar`: the sidebar card, on every tab but Proposal.
   */
  place: 'main' | 'sidebar';
}

/** The AI's key insights on a proposal page, in the place the open tab calls for. */
export function ProposalKeyInsights({ work, bounties, place }: ProposalKeyInsightsProps) {
  const { activeTab } = useWorkTab();
  const showTab = useShowProposalTab(work);
  const review = work.aiPeerReview;
  const view = useMemo(() => buildKeyInsightsView(review), [review]);

  if (!view || !review) return null;
  const isProposalTab = activeTab === 'paper';
  if (place === 'sidebar' && isProposalTab) return null;

  const props = {
    view,
    facts: review.keyInsight?.facts ?? [],
    stamp: keyInsightsStamp(review),
    bountyLabel: reviewBountyLabel(bounties, view.bountyId),
    onShowTab: showTab,
  };

  if (place === 'sidebar') return <KeyInsightsSidebarCard {...props} />;
  return <KeyInsightsSection {...props} className={isProposalTab ? 'mb-4' : 'mb-6 lg:hidden'} />;
}
