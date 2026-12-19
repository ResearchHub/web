'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { ContributorModal } from '@/components/modals/ContributorModal';
import { BackersTip, FundingBar } from '@/components/Funding/FundingCard';
import { FundButton } from '@/components/Funding/FundButton';
import { RecommendedDafGrants } from '@/components/Funding/RecommendedDafGrants';
import { useFundraiseSummary } from '@/components/Funding/lib/useFundraiseSummary';
import { Avatar } from '@/components/ui/Avatar';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Fundraise } from '@/types/funding';
import type { Work } from '@/types/work';
import { cn } from '@/utils/styles';
import { ProposalReviewButton } from './ProposalActivity/ProposalReviewButton';

type Summary = ReturnType<typeof useFundraiseSummary>;

type ProposalStage = 'raising' | 'funded' | 'progress' | 'results';

const STAGES: { id: ProposalStage; label: string }[] = [
  { id: 'raising', label: 'Raising' },
  { id: 'funded', label: 'Funded' },
  { id: 'progress', label: 'In progress' },
  { id: 'results', label: 'Results' },
];

/**
 * Where a proposal is: raising until its goal is met, then funded, then in
 * progress once its authors post an update or its registered report is out.
 * Nothing marks results yet.
 */
function proposalStage(summary: Summary, updatesCount = 0, hasReport = false): ProposalStage {
  if (!summary.isGoalMet) return 'raising';
  return updatesCount > 0 || hasReport ? 'progress' : 'funded';
}

/** The card's buttons, at one height, slightly rounded as the site's own. */
const PILL =
  'flex h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-semibold';
const PILL_OUTLINE =
  'h-11 rounded-lg border border-gray-300 bg-white px-4 text-[14px] font-semibold text-gray-900 transition-colors hover:bg-gray-50';

interface ProposalFundingCardProps {
  work: Work;
  metadata: WorkMetadata;
  fundraise: Fundraise;
  /** The authors' updates: one moves a funded proposal on to "In progress". */
  updatesCount?: number;
  className?: string;
}

/**
 * The sidebar's funding card: raised over the goal, the bar (its hover lists
 * the funders) and where the proposal stands, Fund and Review, then the top
 * three funders; See all opens the rest. The signed-in donor's DAF gifts on
 * their way show under it.
 */
export function ProposalFundingCard({
  work,
  metadata,
  fundraise,
  updatesCount,
  className,
}: ProposalFundingCardProps) {
  const summary = useFundraiseSummary(fundraise);
  const stage = proposalStage(summary, updatesCount, Boolean(work.registeredReportId));
  const [isFundersListOpen, setIsFundersListOpen] = useState(false);
  const stageLabel = STAGES.find((s) => s.id === stage)?.label;
  const timeLeft = summary.timeLeft?.replace(/^Ends in (.*)$/, '$1 left');

  return (
    <section
      aria-label="Fund this proposal"
      className={cn('shrink-0 rounded-lg bg-primary-50 p-4', className)}
    >
      <div className="flex items-end justify-between gap-4">
        <p className="min-w-0 font-mono text-[20px] font-semibold leading-tight tracking-tight text-primary-700">
          {summary.raised}
        </p>
        <p className="min-w-0 pb-0.5 text-right text-[13px] text-gray-600">
          of <span className="font-mono font-semibold text-gray-900">{summary.goal}</span>
        </p>
      </div>
      <div className="mt-1">
        <FundingBar
          label={`${summary.percent}% of the goal raised`}
          trackClassName="bg-white"
          parts={[
            {
              percent: summary.barPercent,
              colorClassName: 'bg-primary-600',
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
      </div>
      <div className="flex items-center justify-between gap-3 text-[12.5px] text-gray-600">
        {summary.isGoalMet ? (
          <span className="inline-flex items-center gap-1 font-semibold text-primary-700">
            <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
            {stageLabel}
          </span>
        ) : (
          <span suppressHydrationWarning>{timeLeft ?? stageLabel}</span>
        )}
        <span>{summary.percent}% raised</span>
      </div>

      <div className="mt-4 flex gap-2">
        {summary.isActive && (
          <FundButton
            data-testid="proposal-fund"
            icon={null}
            size="lg"
            className={cn(PILL, 'h-11 flex-1 text-[15px]')}
          >
            Fund
          </FundButton>
        )}
        <ProposalReviewButton
          metadata={metadata}
          className={cn(PILL_OUTLINE, 'flex-1 whitespace-nowrap px-3')}
        />
      </div>
      {work.registeredReportId && (
        <div className="mt-3 flex justify-center">
          <Link
            href={`/report/${work.registeredReportId}`}
            className="group flex items-center gap-1 text-[13px] font-medium text-primary-700 hover:text-primary-800"
          >
            Registered report
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      <div className="mt-4 border-t border-primary-100 pt-3">
        {summary.funders.length > 0 ? (
          <>
            <ul className="flex flex-col gap-2">
              {summary.funders.slice(0, 3).map((funder) => (
                <li key={funder.id} className="flex items-center gap-2.5">
                  <div className="shrink-0">
                    <Avatar
                      src={funder.image}
                      alt={funder.name}
                      size="xs"
                      authorId={funder.authorId}
                    />
                  </div>
                  <p className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-gray-900">
                    {funder.name}
                  </p>
                  <p className="shrink-0 font-mono text-[13px] font-semibold text-gray-700">
                    {funder.amount}
                  </p>
                </li>
              ))}
            </ul>
            {/* The rest, past the three shown. */}
            {summary.funderCount > 3 && (
              <button
                type="button"
                onClick={() => setIsFundersListOpen(true)}
                className="mt-2 text-[13px] font-semibold text-primary-700 hover:text-primary-800"
              >
                See all {summary.funderCount}
              </button>
            )}
          </>
        ) : (
          <p className="text-[13px] text-gray-600">
            {summary.isActive ? 'No funders yet. Be the first.' : 'No funders'}
          </p>
        )}
      </div>

      <RecommendedDafGrants fundraiseId={fundraise.id} onLight />

      {summary.funders.length > 0 && (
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
    </section>
  );
}
