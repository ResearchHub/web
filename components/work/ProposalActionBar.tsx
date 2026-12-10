'use client';

import { useMemo } from 'react';
import { PenLine, Star, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { StickyActionBar } from '@/components/ui/StickyActionBar';
import { getActiveBounties } from '@/components/Bounty/lib/bountyUtil';
import { useActiveBountyAmount } from '@/components/Bounty/lib/useActiveBountyAmount';
import { FundButton } from '@/components/Funding/FundButton';
import {
  awardActionLabel,
  canAwardProposal,
  isAwardMechanism,
} from '@/components/Funding/lib/fundingMechanism';
import { useFundraiseSummary } from '@/components/Funding/lib/useFundraiseSummary';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useUser } from '@/contexts/UserContext';
import type { Bounty } from '@/types/bounty';
import type { Fundraise } from '@/types/funding';
import type { LinkedGrant, Work } from '@/types/work';

/**
 * Fund, for the proposal page wherever its funding card is hidden, laid out
 * like the RFP's bar: raised of the goal with the funders and the time left,
 * a bar for how far the fundraise has come, then the buttons beneath it. An
 * open review bounty adds Review, which opens the Reviews tab. On a prize proposal
 * it is the prize card's button instead: Post update for an author, Award
 * prize for the grant creator.
 */
export function ProposalActionBar({
  work,
  fundraise,
  linkedGrant,
  bounties = [],
}: {
  work: Work;
  fundraise: Fundraise;
  linkedGrant?: LinkedGrant | null;
  /** The proposal's bounties: an open review bounty adds a Review button. */
  bounties?: Bounty[];
}) {
  const { user } = useUser();
  const { showUSD } = useCurrencyPreference();
  const summary = useFundraiseSummary(fundraise);
  const showTab = useShowProposalTab(work);
  const isAward = isAwardMechanism(linkedGrant?.fundingMechanism);
  const openReviewBounties = useMemo(
    () => getActiveBounties(bounties).filter((bounty) => bounty.bountyType === 'REVIEW'),
    [bounties]
  );
  const reviewAmount = useActiveBountyAmount(openReviewBounties);
  // Null when no review is open; '' while an open review's amount is still loading.
  let reviewReward: string | null = null;
  if (openReviewBounties.length > 0) {
    reviewReward = reviewAmount ? (showUSD ? reviewAmount : `${reviewAmount} RSC`) : '';
  }

  if (isAward) {
    if (isWorkAuthor(work.authors, user?.authorProfile?.id)) {
      return (
        <StickyActionBar besideSidebar>
          <Button
            variant="default"
            size="lg"
            onClick={() => showTab('updates')}
            className="w-full gap-2 px-6"
          >
            <PenLine className="h-4 w-4" aria-hidden="true" />
            Post update
          </Button>
        </StickyActionBar>
      );
    }
    if (
      !canAwardProposal({
        userId: user?.id,
        grantCreatorUserId: linkedGrant?.createdByUserId,
        isAward,
        grantOpen: linkedGrant?.status === 'OPEN',
        fundraise,
      })
    ) {
      return null;
    }
    return (
      <StickyActionBar besideSidebar>
        <FundButton size="lg" icon={Trophy} className="w-full px-6">
          {awardActionLabel(fundraise)}
        </FundButton>
      </StickyActionBar>
    );
  }

  if (!summary.isActive) return null;

  return (
    <StickyActionBar besideSidebar>
      {/* As on an RFP: where the fundraise stands, its bar, then the actions
          as a full-width row beneath. */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
            <span className="font-mono text-base font-semibold text-green-700">
              {summary.raised}
            </span>
            <span className="truncate text-[12.5px] text-gray-500">
              of {summary.goal} · {summary.percent}%
            </span>
          </p>
          <p
            suppressHydrationWarning
            className="min-w-0 truncate text-right text-[12.5px] text-gray-500"
          >
            {summary.timeLeft
              ? `${summary.fundersText} · ${summary.timeLeft}`
              : summary.fundersText}
          </p>
        </div>
        <div
          role="img"
          aria-label={`${summary.percent}% of the goal raised`}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200"
        >
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${summary.barPercent}%` }}
          />
        </div>
        <div className="mt-3 flex gap-2">
          {reviewReward !== null && (
            <Button
              variant="outlined"
              size="lg"
              onClick={() => showTab('reviews')}
              className="flex-1 gap-2 px-3"
            >
              <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Review
                {reviewReward && (
                  <span className="font-normal text-gray-500"> · earn {reviewReward}</span>
                )}
              </span>
            </Button>
          )}
          <FundButton size="lg" className="flex-1 px-6">
            Fund
          </FundButton>
        </div>
      </div>
    </StickyActionBar>
  );
}
