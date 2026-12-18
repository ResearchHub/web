'use client';

import Link from 'next/link';
import { Check, FileText, PenLine, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FaceStack } from '@/components/ui/FaceStack';
import { StickyActionBar } from '@/components/ui/StickyActionBar';
import { FundButton } from '@/components/Funding/FundButton';
import { formatFundingAmount } from '@/components/Funding/lib/fundingAmounts';
import {
  awardActionLabel,
  canAwardProposal,
  getAwardPhase,
  isAwardMechanism,
} from '@/components/Funding/lib/fundingMechanism';
import { useFundraiseSummary } from '@/components/Funding/lib/useFundraiseSummary';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { useUser } from '@/contexts/UserContext';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Fundraise } from '@/types/funding';
import type { LinkedGrant, Work } from '@/types/work';
import { formatCurrency } from '@/utils/currency';
import { ProposalReviewButton } from './ProposalActivity/ProposalReviewButton';

/** The bar's buttons share its row evenly, at one height. */
const BUTTON = 'h-11 flex-1 px-3';

/**
 * The proposal's actions where the sidebar is hidden, laid out as the
 * consciousness page's dock: who funded it, how much and a bar on one line,
 * then the buttons side by side. Fund while it raises (on a prize proposal,
 * the prize and the prize card's button instead), and Review always. Activity is a tab of
 * its own here. StickyActionBar keeps the bar clear of the home indicator and
 * of X's docked bar.
 */
export function ProposalActionBar({
  work,
  metadata,
  fundraise,
  linkedGrant,
}: {
  work: Work;
  metadata: WorkMetadata;
  fundraise: Fundraise | null;
  linkedGrant?: LinkedGrant | null;
}) {
  const review = <ProposalReviewButton metadata={metadata} className={BUTTON} />;

  if (!fundraise) {
    return (
      <StickyActionBar besideSidebar>
        <div className="flex w-full gap-2">{review}</div>
      </StickyActionBar>
    );
  }

  return (
    <StickyActionBar besideSidebar>
      <div className="w-full">
        {isAwardMechanism(linkedGrant?.fundingMechanism) && linkedGrant ? (
          <PrizeLine fundraise={fundraise} linkedGrant={linkedGrant} />
        ) : (
          <FundingLine fundraise={fundraise} />
        )}
        <div className="mt-2.5 flex gap-2">
          <PrimaryAction work={work} fundraise={fundraise} linkedGrant={linkedGrant} />
          {review}
        </div>
      </div>
    </StickyActionBar>
  );
}

/** Funders' faces, raised of the goal, and the bar, in one line. */
function FundingLine({ fundraise }: { fundraise: Fundraise }) {
  const summary = useFundraiseSummary(fundraise);
  return (
    <div className="flex min-h-7 items-center gap-2.5 text-[12.5px] text-gray-500">
      {summary.funders.length > 0 && (
        <FaceStack faces={summary.funders} size="xxs" ringClassName="ring-white" linked={false} />
      )}
      <span className="shrink-0">
        <span className="font-mono font-semibold text-gray-900">{summary.raised}</span> of{' '}
        {summary.goal}
      </span>
      <div
        role="img"
        aria-label={`${summary.percent}% of the goal raised`}
        className="h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-primary-100"
      >
        <div
          className="h-full rounded-full bg-primary-600"
          style={{ width: `${summary.barPercent}%` }}
        />
      </div>
      {summary.isGoalMet ? (
        <span className="flex shrink-0 items-center gap-1 font-medium text-primary-700">
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
          Funded
        </span>
      ) : (
        summary.timeLeft && (
          <span suppressHydrationWarning className="shrink-0">
            {summary.timeLeft.replace(/^Ends in (.*)$/, '$1 left')}
          </span>
        )
      )}
    </div>
  );
}

/**
 * A prize proposal raises nothing itself, so the line shows the RFP's prize,
 * or what it was awarded, as the sidebar's prize card does.
 */
function PrizeLine({ fundraise, linkedGrant }: { fundraise: Fundraise; linkedGrant: LinkedGrant }) {
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();
  const awarded = getAwardPhase(fundraise) !== 'none';
  const amount = awarded
    ? formatFundingAmount(fundraise.amountRaised, showUSD)
    : formatCurrency({
        amount: linkedGrant.fundingAmount,
        showUSD,
        exchangeRate,
        skipConversion: showUSD,
      });
  return (
    <div className="flex min-h-7 items-center gap-2 text-[12.5px] text-gray-500">
      <Trophy className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden />
      <span>
        <span className="font-mono font-semibold text-gray-900">{amount}</span>{' '}
        {awarded ? 'awarded' : 'prize'}
      </span>
      {awarded ? (
        <span className="ml-auto flex shrink-0 items-center gap-1 font-medium text-primary-700">
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
          Awarded
        </span>
      ) : (
        <span className="ml-auto shrink-0">Competing</span>
      )}
    </div>
  );
}

/** Fund while it raises, then its registered report once there is one; on a prize proposal, Post update for an author and the prize for its giver. */
function PrimaryAction({
  work,
  fundraise,
  linkedGrant,
}: {
  work: Work;
  fundraise: Fundraise;
  linkedGrant?: LinkedGrant | null;
}) {
  const { user } = useUser();
  const summary = useFundraiseSummary(fundraise);
  const showTab = useShowProposalTab(work);
  const isAward = isAwardMechanism(linkedGrant?.fundingMechanism);

  if (!isAward) {
    if (summary.isActive) {
      return (
        <FundButton size="lg" icon={null} className={BUTTON}>
          Fund
        </FundButton>
      );
    }
    // Once funded, the next thing to read is its registered report.
    return work.registeredReportId ? (
      <Link
        href={`/report/${work.registeredReportId}`}
        className={`${BUTTON} flex items-center justify-center gap-2 rounded-lg bg-primary-600 text-sm font-semibold text-white transition-colors hover:bg-primary-700`}
      >
        <FileText className="h-4 w-4" aria-hidden />
        Registered report
      </Link>
    ) : null;
  }
  if (isWorkAuthor(work.authors, user?.authorProfile?.id)) {
    return (
      <Button
        variant="default"
        size="lg"
        onClick={() => showTab('updates')}
        className={`${BUTTON} gap-2`}
      >
        <PenLine className="h-4 w-4" aria-hidden="true" />
        Post update
      </Button>
    );
  }
  const canAward = canAwardProposal({
    userId: user?.id,
    grantCreatorUserId: linkedGrant?.createdByUserId,
    isAward,
    grantOpen: linkedGrant?.status === 'OPEN',
    fundraise,
  });
  return canAward ? (
    <FundButton size="lg" icon={Trophy} className={BUTTON}>
      {awardActionLabel(fundraise)}
    </FundButton>
  ) : null;
}
