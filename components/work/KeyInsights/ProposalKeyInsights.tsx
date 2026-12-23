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
  KEY_INSIGHTS_ID,
  KeyInsightsLinkCard,
  KeyInsightsOnTheirWay,
  KeyInsightsSection,
} from './KeyInsightsCards';
import type { KeyInsightsBounty } from './KeyInsightsContent';
import { buildKeyInsightsView, isFirstRun, keyInsightsStamp, plural } from './keyInsights';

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
   * `tab`: all of it, as the AI insights tab.
   * `main`: over the content of the other tabs. The card that opens the AI
   * insights tab, below `lg` only, where the sidebar is hidden, and the
   * authors' line on the Proposal tab.
   * `sidebar`: that card in the sidebar.
   */
  place: 'tab' | 'main' | 'sidebar';
}

/** The AI's key insights on a proposal page, in the place the open tab calls for. */
export function ProposalKeyInsights({ work, bounties, place }: ProposalKeyInsightsProps) {
  const { activeTab } = useWorkTab();
  const { user } = useUser();
  const showTab = useShowProposalTab(work);
  const editor = useKeyInsightsEditor(work);
  const pointStates = editor?.pointStates;
  const review = useMemo(
    () =>
      withPointStates(
        work.aiPeerReview,
        pointStates,
        new Set(bounties.filter((b) => b.status !== 'CLOSED').map((b) => b.id))
      ),
    [work.aiPeerReview, pointStates, bounties]
  );
  const view = useMemo(() => buildKeyInsightsView(review), [review]);
  const { canEdit, selectedOrg } = useWorkPermissions(work);
  const isAuthor =
    !!user &&
    (isWorkAuthor(work.authors, user.authorProfile?.id) || work.createdByUserId === user.id);

  if ((activeTab === 'insights') !== (place === 'tab') || !review) return null;

  if (!view) {
    // Nothing to show yet. The authors learn that the first AI review is running.
    const showsOnTheirWay = isFirstRun(review) && isAuthor;
    if (!showsOnTheirWay) return null;
    return <KeyInsightsOnTheirWay className={place === 'main' ? 'mb-4 lg:hidden' : undefined} />;
  }

  const badge = <AiPeerReviewVerdictBadge rating={review.overallRating} />;
  // The authors learn how to fix a concern, and how the last re-check went.
  const authorLine = (className: string) =>
    isAuthor && review.editorFlowEnabled && review.keyInsight ? (
      <KeyInsightsAuthorLine
        keyInsight={review.keyInsight}
        isUpdating={view.isUpdating}
        editHref={
          canEdit && selectedOrg && work.noteId ? workspaceHref(documentTarget(work.noteId)) : null
        }
        className={className}
      />
    ) : null;

  if (place !== 'tab') {
    const isMain = place === 'main';
    return (
      <>
        <KeyInsightsLinkCard
          view={view}
          badge={badge}
          onOpen={() => {
            showTab('insights');
            // The card goes away as the tab opens: focus moves to what it opened.
            requestAnimationFrame(() =>
              document.getElementById(KEY_INSIGHTS_ID)?.focus({ preventScroll: true })
            );
          }}
          className={isMain ? 'mb-4 lg:hidden' : undefined}
        />
        {isMain && activeTab === 'paper' && authorLine('mb-4 rounded-lg border-x')}
      </>
    );
  }

  return (
    <KeyInsightsSection
      view={view}
      facts={keyInsightsFacts(
        work.fundraise?.goalAmount?.usd,
        review.keyInsight?.facts ?? [],
        work.authors.length
      )}
      stamp={keyInsightsStamp(review)}
      bounty={reviewBounty(bounties, view.bountyId)}
      onShowTab={showTab}
      badge={badge}
      editor={editor}
      notice={authorLine('mt-3')}
    />
  );
}
