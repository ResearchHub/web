'use client';

import { type ReactNode, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Clock, FileText } from 'lucide-react';
import { ContributorModal } from '@/components/modals/ContributorModal';
import { FaceStack } from '@/components/ui/FaceStack';
import { BackersTip, FundingBar } from '@/components/Funding/FundingCard';
import { FundButton } from '@/components/Funding/FundButton';
import { RecommendedDafGrants } from '@/components/Funding/RecommendedDafGrants';
import { useFundraiseSummary } from '@/components/Funding/lib/useFundraiseSummary';
import type { Fundraise } from '@/types/funding';
import { cn } from '@/utils/styles';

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

/** Four stops over the card: those reached filled, the current one named in bold. */
function StageRail({ stage }: { stage: ProposalStage }) {
  const at = STAGES.findIndex((s) => s.id === stage);
  return (
    <div role="img" aria-label={`Stage: ${STAGES[at].label}`}>
      <div className="flex gap-1">
        {STAGES.map((s, i) => (
          <div
            key={s.id}
            className={cn('h-1 flex-1 rounded-full', i <= at ? 'bg-primary-600' : 'bg-primary-100')}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px]">
        {STAGES.map((s, i) => (
          <span
            key={s.id}
            className={i === at ? 'font-semibold text-primary-700' : 'text-gray-400'}
          >
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * The proposal's registered report, under the stage it moved the proposal to.
 * `/report/<id>` finds the report's own address.
 */
function ReportLink({ reportId }: { reportId: number }) {
  return (
    <Link
      href={`/report/${reportId}`}
      className="group mt-3 flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-[13px] ring-1 ring-inset ring-primary-100 transition-colors hover:ring-primary-300"
    >
      <FileText className="h-3.5 w-3.5 shrink-0 text-primary-600" aria-hidden />
      <span className="min-w-0 flex-1 truncate font-medium text-gray-900">Registered report</span>
      <span className="flex shrink-0 items-center gap-1 text-primary-700">
        Read
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </span>
    </Link>
  );
}

/**
 * The right end of the funders row: how long is left while it raises, and
 * "Funded" once the goal is met, when the deadline no longer matters.
 */
function Closing({ summary }: { summary: Summary }) {
  if (summary.isGoalMet) {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-primary-700">
        <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
        Funded
      </span>
    );
  }
  if (!summary.timeLeft) {
    return <span className="font-mono font-semibold text-primary-700">{summary.percent}%</span>;
  }
  return (
    // Counted from the server's clock first; the browser's can tip it over.
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-1 whitespace-nowrap text-gray-500"
    >
      <Clock className="h-3.5 w-3.5" aria-hidden />
      {summary.timeLeft.replace(/^Ends in (.*)$/, '$1 left')}
    </span>
  );
}

/**
 * A proposal's fundraise as the light blue card at the top of its sidebar:
 * where the proposal is (Raising, Funded, In progress, Results), with its
 * registered report under the stages once there is one, what it has
 * raised against its goal, the bar, whose hover lists the funders, their
 * faces, which open the full list, how long is left, Fund, and any `actions`
 * under it.
 */
export function ProposalFundingCard({
  fundraise,
  actions,
  updatesCount,
  registeredReportId,
}: {
  fundraise: Fundraise;
  /** More buttons under Fund, such as Review. */
  actions?: ReactNode;
  /** The authors' updates, which move a funded proposal to In progress. */
  updatesCount?: number;
  /** The proposal's registered report, once it has one. */
  registeredReportId?: number | null;
}) {
  const summary = useFundraiseSummary(fundraise);
  const [isFundersListOpen, setIsFundersListOpen] = useState(false);
  const hasFunders = summary.funders.length > 0;

  return (
    <div
      data-testid="proposal-funding"
      className="rounded-xl bg-gradient-to-b from-primary-50 to-white p-4 ring-1 ring-inset ring-primary-100"
    >
      <StageRail stage={proposalStage(summary, updatesCount, Boolean(registeredReportId))} />
      {registeredReportId && <ReportLink reportId={registeredReportId} />}

      <p className="mt-4 flex items-baseline gap-2">
        <span className="font-mono text-[28px] font-semibold tracking-tight text-gray-900">
          {summary.raised}
        </span>
        <span className="text-sm text-gray-500">of {summary.goal}</span>
      </p>

      <FundingBar
        label={`${summary.percent}% of the goal raised`}
        trackClassName="bg-primary-100"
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

      <div className="mt-0.5 flex items-center justify-between gap-3 text-[13px]">
        {hasFunders ? (
          <button
            type="button"
            onClick={() => setIsFundersListOpen(true)}
            className="flex min-w-0 items-center gap-2 text-gray-600 transition-colors hover:text-gray-900"
          >
            <FaceStack faces={summary.funders} ringClassName="ring-primary-50" linked={false} />
            <span className="truncate">{summary.fundersText}</span>
          </button>
        ) : (
          <span className="truncate text-gray-500">
            {summary.isActive ? 'Be the first funder' : 'No funders'}
          </span>
        )}
        <Closing summary={summary} />
      </div>

      <RecommendedDafGrants fundraiseId={fundraise.id} onLight />

      {(summary.isActive || actions) && (
        <div className="mt-4 flex flex-col gap-2">
          {summary.isActive && (
            <FundButton data-testid="proposal-fund" icon={null} className="w-full font-semibold">
              Fund
            </FundButton>
          )}
          {actions}
        </div>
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
    </div>
  );
}
