'use client';

import { useState } from 'react';
import { ContributorModal } from '@/components/modals/ContributorModal';
import { FaceStack } from '@/components/ui/FaceStack';
import {
  BackersTip,
  FundingBar,
  FundingCard,
  FundingTotal,
} from '@/components/Funding/FundingCard';
import { FundButton } from '@/components/Funding/FundButton';
import { RecommendedDafGrants } from '@/components/Funding/RecommendedDafGrants';
import { useFundraiseSummary } from '@/components/Funding/lib/useFundraiseSummary';
import type { Fundraise } from '@/types/funding';

/**
 * A proposal's fundraise as the navy card at the top of its sidebar, in the
 * RFP pool card's style: what it has raised against its goal, the bar, whose
 * hover lists the funders, their faces, which open the full list, and Fund.
 */
export function ProposalFundingCard({ fundraise }: { fundraise: Fundraise }) {
  const summary = useFundraiseSummary(fundraise);
  const [isFundersListOpen, setIsFundersListOpen] = useState(false);
  const hasFunders = summary.funders.length > 0;

  return (
    <FundingCard
      label="Funding"
      status={summary.statusLabel}
      aside={
        summary.timeLeft && (
          // Counted from the server's clock first; the browser's can tip it over.
          <span suppressHydrationWarning className="text-xs text-white/60">
            {summary.timeLeft}
          </span>
        )
      }
      testId="proposal-funding"
    >
      <FundingTotal amount={summary.raised} goal={summary.goal} />

      <FundingBar
        label={`${summary.percent}% of the goal raised`}
        parts={[
          {
            percent: summary.barPercent,
            colorClassName: 'bg-emerald-400',
            tipWidth: 'w-64',
            tip: (
              <BackersTip
                heading={
                  <>
                    {summary.fundersText} gave <span className="font-mono">{summary.raised}</span>
                  </>
                }
                backers={summary.funders}
                total={summary.funderCount}
              />
            ),
          },
        ]}
      />

      <div className="mt-1 flex items-center justify-between gap-3 text-[13px]">
        {hasFunders ? (
          <button
            type="button"
            onClick={() => setIsFundersListOpen(true)}
            className="flex min-w-0 items-center gap-2 text-white/80 transition-colors hover:text-white"
          >
            <span className="truncate">{summary.fundersText}</span>
            <FaceStack faces={summary.funders} ringClassName="ring-navy" linked={false} />
          </button>
        ) : (
          <span className="truncate text-white/80">
            {summary.isActive ? 'Be the first funder' : 'No funders'}
          </span>
        )}
        <span className="font-mono font-semibold tabular-nums text-emerald-300">
          {summary.percent}%
        </span>
      </div>

      <RecommendedDafGrants fundraiseId={fundraise.id} />

      {summary.isActive && (
        <FundButton data-testid="proposal-fund" className="mt-4 w-full font-semibold">
          Fund
        </FundButton>
      )}

      {hasFunders && (
        <ContributorModal
          isOpen={isFundersListOpen}
          onClose={() => setIsFundersListOpen(false)}
          contributors={fundraise.contributors.topContributors.map((contributor) => ({
            profile: contributor.authorProfile,
            amounts: contributor.totalContribution,
          }))}
          isCompleted={summary.isCompleted}
          rscToUsdRate={summary.rscToUsdRate}
        />
      )}
    </FundingCard>
  );
}
