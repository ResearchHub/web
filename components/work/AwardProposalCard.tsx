'use client';

import type { ReactNode } from 'react';
import { Check, PenLine, Trophy } from 'lucide-react';
import { FundButton } from '@/components/Funding/FundButton';
import { Button } from '@/components/ui/Button';
import { formatFundingAmount } from '@/components/Funding/lib/fundingAmounts';
import {
  awardActionLabel,
  canAwardProposal,
  getAwardPhase,
} from '@/components/Funding/lib/fundingMechanism';
import { isFundraiseActive } from '@/components/Fund/lib/fundraiseUtils';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { useUser } from '@/contexts/UserContext';
import type { Fundraise } from '@/types/funding';
import type { LinkedGrant, Work } from '@/types/work';
import { formatCurrency } from '@/utils/currency';
import { formatTimestamp } from '@/utils/date';
import { cn } from '@/utils/styles';

interface TimelineStep {
  readonly key: string;
  readonly label: string;
  /** When it happened, beside the label. */
  readonly date?: string;
  /** The line under the label: what was awarded, what is waited on. */
  readonly detail?: ReactNode;
  readonly done: boolean;
  /** It can no longer happen: the RFP closed or the proposal expired. */
  readonly disabled: boolean;
}

/**
 * A prize proposal's sidebar card, light blue like the funding card other
 * proposals get. It shows the RFP's prize and that nobody
 * fundraises on the proposal. Once money is in, the amount is what it received
 * and Awarded is done, even while the payout is still waiting. Its last step
 * is the authors' updates. The button is whoever is looking's next move: an
 * author posts an update; the grant creator awards the prize while the RFP is
 * open and the proposal has not expired.
 */
export function AwardProposalCard({
  work,
  fundraise,
  linkedGrant,
  publishedDate,
  updatesCount = 0,
  latestUpdateDate,
  actions,
}: {
  work: Work;
  fundraise: Fundraise;
  linkedGrant: LinkedGrant;
  publishedDate?: string;
  /** The authors' updates on the proposal, from the page's own fetch of them. */
  updatesCount?: number;
  latestUpdateDate?: string;
  /** More buttons under the card's own, such as Review. */
  actions?: ReactNode;
}) {
  const { user } = useUser();
  const showTab = useShowProposalTab(work);
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();
  const phase = getAwardPhase(fundraise);
  // Money in escrow counts. The payout can still be waiting.
  const awarded = phase !== 'none';
  const grantOpen = linkedGrant.status === 'OPEN';
  const stillOpen = grantOpen && isFundraiseActive(fundraise);
  const canFund = canAwardProposal({
    userId: user?.id,
    grantCreatorUserId: linkedGrant.createdByUserId,
    isAward: true,
    grantOpen,
    fundraise,
  });
  const headline =
    phase === 'none'
      ? formatCurrency({
          amount: linkedGrant.fundingAmount,
          showUSD,
          exchangeRate,
          skipConversion: showUSD,
        })
      : formatFundingAmount(fundraise.amountRaised, showUSD);
  const headlineLabel = awarded ? 'awarded' : 'prize';
  // An author who also opened the RFP is a candidate here: they post, not award.
  const isAuthor = isWorkAuthor(work.authors, user?.authorProfile?.id);
  const hasUpdates = updatesCount > 0;

  // The award is the funder's payment into the fundraise: its first
  // contribution dates it.
  const awardedDate = awarded ? firstContributionDate(fundraise) : undefined;

  const steps: TimelineStep[] = [
    {
      // The RFP itself is the card under this one.
      key: 'rfp',
      label: 'Applied',
      // Publishing the proposal is what submits it to the RFP.
      date: publishedDate,
      done: true,
      disabled: false,
    },
    {
      key: 'awarded',
      label: 'Awarded',
      date: awardedDate,
      detail: !awarded && !stillOpen ? 'The prize has closed' : undefined,
      done: awarded,
      disabled: !awarded && !stillOpen,
    },
    {
      key: 'update',
      label: 'Update posted',
      date: hasUpdates ? latestUpdateDate : undefined,
      // With none, the empty circle says so; only an author gets a nudge.
      detail: hasUpdates ? (
        <button
          type="button"
          onClick={() => showTab('updates')}
          className="underline decoration-gray-300 underline-offset-2 transition-colors hover:text-gray-900 hover:decoration-gray-500"
        >
          {updatesCount === 1 ? '1 update' : `${updatesCount} updates`}
        </button>
      ) : isAuthor ? (
        'Share your progress and results.'
      ) : undefined,
      done: hasUpdates,
      disabled: false,
    },
  ];

  return (
    <div
      data-testid="proposal-award"
      className="rounded-xl bg-gradient-to-b from-primary-50 to-white p-4 ring-1 ring-inset ring-primary-100"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-700">
          Competitor
        </span>
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-100 text-primary-700">
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">Prize</span>
        </span>
      </div>
      <p className="mt-2 flex items-baseline gap-2 leading-none">
        <span className="font-mono text-[28px] font-semibold tracking-tight text-gray-900 tabular-nums">
          {headline}
        </span>
        <span className="text-sm text-gray-500">{headlineLabel}</span>
      </p>
      <ol className="mt-4">
        {steps.map((step, index) => {
          // Every step still to come reads at full strength; only one that can
          // no longer happen fades.
          const isOpen = !step.done && !step.disabled;
          const isLast = index === steps.length - 1;
          return (
            <li key={step.key} className={cn('relative flex gap-3', !isLast && 'pb-4')}>
              {/* The rail to the next step, blue while both ends are done. */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute bottom-0 left-[9px] top-5 w-px',
                    step.done && steps[index + 1].done ? 'bg-primary-300' : 'bg-gray-200'
                  )}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  'relative mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full',
                  step.done
                    ? 'bg-primary-600 text-white'
                    : isOpen
                      ? 'border-2 border-gray-400 bg-white'
                      : 'border border-gray-200 bg-white'
                )}
              >
                {step.done && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      'text-sm leading-5',
                      isOpen
                        ? 'font-semibold text-gray-900'
                        : step.disabled
                          ? 'text-gray-400'
                          : 'text-gray-700'
                    )}
                  >
                    {step.label}
                    <span className="sr-only">
                      {step.done ? ' (done)' : isOpen ? ' (to do)' : ''}
                    </span>
                  </span>
                  {step.date && (
                    <time
                      dateTime={step.date}
                      className="shrink-0 text-xs tabular-nums text-gray-400"
                    >
                      {formatTimestamp(step.date, false)}
                    </time>
                  )}
                </p>
                {step.detail && (
                  <p
                    className={cn(
                      'mt-0.5 text-[13px] leading-[18px]',
                      step.disabled ? 'text-gray-300' : 'text-gray-500'
                    )}
                  >
                    {step.detail}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {isAuthor ? (
        <Button
          data-testid="proposal-post-update"
          variant="default"
          onClick={() => showTab('updates')}
          className="mt-4 w-full gap-2 font-semibold"
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
          Post update
        </Button>
      ) : (
        canFund && (
          <FundButton
            data-testid="proposal-fund"
            icon={Trophy}
            className="mt-4 w-full font-semibold"
          >
            {awardActionLabel(fundraise)}
          </FundButton>
        )
      )}
      {actions && <div className={isAuthor || canFund ? 'mt-2' : 'mt-4'}>{actions}</div>}
    </div>
  );
}

/** The earliest contribution to the fundraise, if its contributors carry dates. */
function firstContributionDate(fundraise: Fundraise): string | undefined {
  const dates = (fundraise.contributors?.topContributors ?? [])
    .flatMap((contributor) => contributor.contributions ?? [])
    .map((contribution) => contribution.date)
    .filter((date) => date && !Number.isNaN(Date.parse(date)));
  if (dates.length === 0) return undefined;
  return dates.reduce((earliest, date) =>
    Date.parse(date) < Date.parse(earliest) ? date : earliest
  );
}
