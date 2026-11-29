'use client';

import { useMemo, useState } from 'react';
import { isFoundationBounty } from '@/components/Bounty/lib/bountyUtil';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { FOUNDATION_BOUNTY_FLAT_USD } from '@/config/constants';
import { useUser } from '@/contexts/UserContext';
import { AiPeerReviewService } from '@/services/aiPeerReview.service';
import type { KeyInsightFact } from '@/types/aiPeerReview';
import type { Bounty } from '@/types/bounty';
import type { Work } from '@/types/work';
import { KeyInsightsSection, KeyInsightsSidebarCard } from './KeyInsightsCards';
import { KeyInsightsEditedNotice, type KeyInsightsRerunState } from './KeyInsightsEditedNotice';
import { buildKeyInsightsView, keyInsightsStamp } from './keyInsights';

/** The review bounty's link text: "Review bounty · $150" for the Foundation's. */
export function reviewBountyLabel(bounties: Bounty[], bountyId: number | null): string {
  const bounty = bounties.find((b) => b.id === bountyId);
  return bounty && isFoundationBounty(bounty)
    ? `Review bounty · $${FOUNDATION_BOUNTY_FLAT_USD}`
    : 'Review bounty';
}

/**
 * The facts boxes: "Asks" from the proposal's funding goal, then the AI's
 * facts (any "Asks" of its own is dropped, so the goal wins).
 */
export function keyInsightsFacts(
  goalUsd: number | null | undefined,
  aiFacts: KeyInsightFact[]
): KeyInsightFact[] {
  const others = aiFacts.filter((f) => f.label.trim().toLowerCase() !== 'asks');
  if (!goalUsd || goalUsd <= 0) return others;
  return [{ label: 'Asks', value: `$${Math.round(goalUsd).toLocaleString('en-US')}` }, ...others];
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
  const { user } = useUser();
  const [rerunState, setRerunState] = useState<KeyInsightsRerunState>('idle');
  const showTab = useShowProposalTab(work);
  const review = work.aiPeerReview;
  const view = useMemo(() => buildKeyInsightsView(review), [review]);

  if (!view || !review) return null;

  // Editors and moderators; the endpoint checks again.
  const canRerun =
    (!!user?.isModerator || !!user?.authorProfile?.isHubEditor) &&
    review.unifiedDocumentId !== null;
  const rerun = async () => {
    if (review.unifiedDocumentId === null) return;
    setRerunState('sending');
    try {
      await AiPeerReviewService.rerunProposalReview(review.unifiedDocumentId, review.grantId);
      setRerunState('started');
    } catch {
      setRerunState('failed');
    }
  };
  const notice =
    canRerun && (review.proposalEditedSince || rerunState === 'started') ? (
      <KeyInsightsEditedNotice
        editedSince={review.proposalEditedSince}
        rerunState={rerunState}
        onRerun={rerun}
      />
    ) : null;
  const isProposalTab = activeTab === 'paper';
  if (place === 'sidebar' && isProposalTab) return null;

  const props = {
    view,
    facts: keyInsightsFacts(work.fundraise?.goalAmount?.usd, review.keyInsight?.facts ?? []),
    stamp: keyInsightsStamp(review),
    bountyLabel: reviewBountyLabel(bounties, view.bountyId),
    onShowTab: showTab,
    notice,
  };

  if (place === 'sidebar') return <KeyInsightsSidebarCard {...props} />;
  return <KeyInsightsSection {...props} className={isProposalTab ? 'mb-4' : 'mb-6 lg:hidden'} />;
}
