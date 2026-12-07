'use client';

import { useMemo } from 'react';
import { isFoundationBounty } from '@/components/Bounty/lib/bountyUtil';
import { AiPeerReviewVerdictBadge } from '@/components/work/AiPeerReviewCard/AiPeerReviewVerdictBadge';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { FOUNDATION_BOUNTY_FLAT_USD } from '@/config/constants';
import { useUser } from '@/contexts/UserContext';
import { useKeyInsightsEditor, withPointStates } from '@/hooks/useKeyInsightsEditor';
import { documentTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import { useWorkPermissions } from '@/components/work/WorkHeader/WorkHeaderHooks';
import { KeyInsightsAuthorLine } from './KeyInsightsAuthorLine';
import type { KeyInsightFact } from '@/types/aiPeerReview';
import type { Bounty } from '@/types/bounty';
import type { Work } from '@/types/work';
import {
  KeyInsightsOnTheirWay,
  KeyInsightsSection,
  KeyInsightsSidebarCard,
} from './KeyInsightsCards';
import type { KeyInsightsBounty } from './KeyInsightsContent';
import { buildKeyInsightsView, keyInsightsStamp, plural } from './keyInsights';

/**
 * The review bounty the points in review belong to, with its real amount;
 * `null` when it is closed or not on the page, so the strip hides.
 */
export function reviewBounty(
  bounties: Bounty[],
  bountyId: number | null
): KeyInsightsBounty | null {
  const bounty = bounties.find((b) => b.id === bountyId);
  if (!bounty || bounty.status === 'CLOSED') return null;
  if (isFoundationBounty(bounty)) {
    return { label: `Review bounty · $${FOUNDATION_BOUNTY_FLAT_USD}` };
  }
  const rsc = Math.round(Number(bounty.totalAmount || bounty.amount));
  return {
    label: rsc > 0 ? `Review bounty · ${rsc.toLocaleString('en-US')} RSC` : 'Review bounty',
  };
}

/**
 * The facts boxes: "Asks" from the proposal's funding goal, the AI's Runs and
 * Tests, and "Team" from the authors.
 */
export function keyInsightsFacts(
  goalUsd: number | null | undefined,
  aiFacts: KeyInsightFact[],
  authorCount: number
): KeyInsightFact[] {
  const facts: KeyInsightFact[] = [];
  if (goalUsd && goalUsd > 0) {
    facts.push({ label: 'Asks', value: `$${Math.round(goalUsd).toLocaleString('en-US')}` });
  }
  for (const label of ['Runs', 'Tests']) {
    const fact = aiFacts.find((f) => f.label === label);
    if (fact) facts.push(fact);
  }
  if (authorCount > 0) {
    facts.push({ label: 'Team', value: plural(authorCount, 'author', 'authors') });
  }
  return facts;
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
  const showTab = useShowProposalTab(work);
  const editor = useKeyInsightsEditor(work);
  const pointStates = editor?.pointStates;
  const review = useMemo(
    () => withPointStates(work.aiPeerReview, pointStates),
    [work.aiPeerReview, pointStates]
  );
  const view = useMemo(() => buildKeyInsightsView(review), [review]);
  const { canEdit, selectedOrg } = useWorkPermissions(work);
  const isAuthor =
    !!user &&
    (isWorkAuthor(work.authors, user.authorProfile?.id) || work.createdByUserId === user.id);

  const isProposalTab = activeTab === 'paper';
  if (place === 'sidebar' && isProposalTab) return null;
  const className = place === 'sidebar' ? undefined : isProposalTab ? 'mb-4' : 'mb-6 lg:hidden';

  if (!review) return null;
  if (!view) {
    // Nothing to show yet. The authors learn that the first AI review is running.
    const isRunning = review.status === 'pending' || review.status === 'processing';
    return isRunning && isAuthor ? <KeyInsightsOnTheirWay className={className} /> : null;
  }

  const props = {
    view,
    facts: keyInsightsFacts(
      work.fundraise?.goalAmount?.usd,
      review.keyInsight?.facts ?? [],
      work.authors.length
    ),
    stamp: keyInsightsStamp(review),
    bounty: reviewBounty(bounties, view.bountyId),
    onShowTab: showTab,
    badge: <AiPeerReviewVerdictBadge rating={review.overallRating} />,
  };

  if (place === 'sidebar') return <KeyInsightsSidebarCard {...props} editor={editor} />;

  // The authors learn how to fix a weakness, and how the last re-check went.
  const authorLine =
    isAuthor && review.editorFlowEnabled && review.keyInsight ? (
      <KeyInsightsAuthorLine
        keyInsight={review.keyInsight}
        isUpdating={view.isUpdating}
        editHref={
          canEdit && selectedOrg && work.noteId ? workspaceHref(documentTarget(work.noteId)) : null
        }
      />
    ) : null;
  return (
    <KeyInsightsSection {...props} editor={editor} notice={authorLine} className={className} />
  );
}
