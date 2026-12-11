'use client';

import type { ReactNode } from 'react';
import { FileUp, Info, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FaceStack } from '@/components/ui/FaceStack';
import { Tooltip } from '@/components/ui/Tooltip';
import { FundButton } from '@/components/Funding/FundButton';
import { FundingPoolTip } from '@/components/Funding/FundingPoolTip';
import {
  BackersTip,
  FundingBar,
  FundingCard,
  FundingTotal,
} from '@/components/Funding/FundingCard';
import {
  formatFundingAmount,
  formatMoney,
  getPoolDistributedTotal,
  getPoolRscRaised,
  getPoolSplit,
  getShownDonateGg,
  toBackers,
  visiblePercent,
} from '@/components/Funding/lib/fundingAmounts';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import type { FundingPool, FundingPoolAmount } from '@/types/grant';
import { pluralizeSuffix } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';

interface GrantFundingPoolWidgetProps {
  organization: string;
  grantAmount: FundingPoolAmount;
  fundingPool: FundingPool;
  /** Whether pool contributions are currently accepted. */
  isOpen: boolean;
  /** Whether the grant is accepting proposals. */
  canApply: boolean;
  /** Proposals go only to the funder and vetted reviewers. */
  isPrivate: boolean;
  /** Grant creators and moderators also see what is still waiting to be allocated. */
  canManagePool: boolean;
  canSeeBreakdown?: boolean;
  /** A prize RFP: the pool is the prize, paid to the proposals the funder awards. */
  isPrize?: boolean;
  onApply: () => void;
  className?: string;
}

/**
 * One card for both audiences of an RFP: researchers apply, funders add to the
 * pool. The total leads; the bar and its legend split it between the funder,
 * in green, and the funders, in indigo with their faces. The info tooltip
 * explains what a funding pool is, with what has been allocated and, for
 * managers, what is left to allocate.
 */
export function GrantFundingPoolWidget({
  organization,
  grantAmount,
  fundingPool,
  isOpen,
  canApply,
  isPrivate,
  canManagePool,
  canSeeBreakdown = false,
  isPrize = false,
  onApply,
  className,
}: GrantFundingPoolWidgetProps) {
  const poolName = isPrize ? 'Prize pool' : 'Funding pool';
  const { showUSD } = useCurrencyPreference();
  const donateGg = getShownDonateGg(fundingPool);
  const format = (amount: FundingPoolAmount) => formatFundingAmount(amount, showUSD, !!donateGg);

  const raised = fundingPool.amountRaised;
  const { total, communityPercent, donatePercent } = getPoolSplit(
    grantAmount,
    fundingPool,
    showUSD
  );
  const communityWidth = donatePercent > 0 ? communityPercent : visiblePercent(communityPercent);
  const hasCommunityFunding = communityPercent > 0;
  // Round the shares, then give the funder the rest, so the label adds up to 100.
  const communityLabelPercent = Math.round(communityPercent);
  const donateLabelPercent = Math.round(donatePercent);
  const funderPercent = Math.max(0, 100 - communityLabelPercent - donateLabelPercent);

  const funderLabel = organization || 'The funder';
  const backerCount = fundingPool.contributors.total;
  const backersText = `${backerCount} funder${pluralizeSuffix(backerCount)}`;
  // Feeds ship the pool without contributors, so a pool can have money raised
  // and no faces to show for it.
  const backers = toBackers(fundingPool.contributors.top, showUSD);
  const hasFaces = backerCount > 0 && backers.length > 0;

  const showDafBreakdown =
    canSeeBreakdown && (fundingPool.acceptsDaf || fundingPool.dafAmountRaised.usd > 0);

  const breakdownRow = (label: ReactNode, value: string, emphasis = false) => (
    <div className="flex items-center justify-between gap-4">
      <span
        className={cn(
          'flex min-w-0 items-center gap-1.5',
          emphasis ? 'text-gray-900' : 'text-gray-500'
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'shrink-0 font-mono tabular-nums',
          emphasis ? 'text-gray-900' : 'text-gray-700'
        )}
      >
        {value}
      </span>
    </div>
  );

  // What a funding pool is, then where its money has gone so far.
  const aboutTip = (
    <FundingPoolTip>
      <p className="text-sm font-bold tracking-tight text-gray-900">One pool, many funders</p>
      <p className="mt-1 text-xs leading-[18px] text-gray-600">
        {funderLabel} put up the first {format(grantAmount)}. Anyone can add to it, and every dollar
        {isPrize ? ' goes to the proposals ' : ' funds the proposals '}
        {funderLabel} {isPrize ? 'awards' : 'picks'}.
      </p>
      <div className="mt-3 space-y-1 border-t border-gray-100 pt-2.5 text-xs">
        {breakdownRow(
          isPrize ? 'Awarded to proposals' : 'Allocated to proposals',
          format(getPoolDistributedTotal(fundingPool))
        )}
        {canManagePool &&
          isOpen &&
          !showDafBreakdown &&
          breakdownRow('Available to allocate', format(fundingPool.amountHolding), true)}
      </div>
      {showDafBreakdown && (
        <div
          className="mt-2.5 space-y-1 border-t border-gray-100 pt-2.5 text-xs"
          data-testid="grant-funding-pool-breakdown"
        >
          {breakdownRow('Raised in RSC', format(getPoolRscRaised(fundingPool)))}
          {breakdownRow('Raised via DAF', formatMoney(fundingPool.dafAmountRaised.usd, true))}
          {breakdownRow('Available (RSC)', format(fundingPool.amountHolding), true)}
          {breakdownRow(
            'Available (DAF)',
            formatMoney(fundingPool.dafAmountHolding.usd, true),
            true
          )}
        </div>
      )}
    </FundingPoolTip>
  );

  const infoButton = (
    <Tooltip
      content={aboutTip}
      position="bottom"
      width="w-72"
      className="overflow-hidden !rounded-xl !p-0"
      wrapperClassName="!h-auto"
    >
      <button
        type="button"
        className="flex items-center text-white/50 transition-colors hover:text-white/80"
        aria-label={`How the ${poolName.toLowerCase()} works`}
        data-testid="grant-funding-pool-info"
      >
        <Info className="h-4 w-4" />
      </button>
    </Tooltip>
  );

  return (
    <FundingCard
      label={poolName}
      status={isOpen ? undefined : 'Closed'}
      aside={infoButton}
      testId="grant-funding-pool"
      className={className}
    >
      <FundingTotal amount={format(total)} />

      <FundingBar
        label={`${funderPercent}% from ${funderLabel}, ${communityLabelPercent}% from the community${
          donatePercent > 0 ? `, ${donateLabelPercent}% via Donate.gg` : ''
        }`}
        parts={[
          {
            percent: Math.max(0, 100 - communityWidth - donatePercent),
            colorClassName: 'bg-emerald-400',
            tip: (
              <div className="space-y-0.5 text-left text-xs">
                <div className="font-semibold text-gray-900">{funderLabel}</div>
                <div className="text-gray-600">
                  Put up <span className="font-mono">{format(grantAmount)}</span>, {funderPercent}%
                  of the pool
                </div>
              </div>
            ),
          },
          {
            percent: communityWidth,
            colorClassName: 'bg-indigo-300',
            tipWidth: 'w-64',
            tip: (
              <BackersTip
                heading={
                  <>
                    {backersText} added <span className="font-mono">{format(raised)}</span>
                  </>
                }
                backers={hasFaces ? backers : []}
                total={backerCount}
              />
            ),
          },
          {
            percent: donatePercent,
            colorClassName: 'bg-sky-300',
            tip: donateGg && `Via Donate.gg · ${format(donateGg)}`,
          },
        ]}
      />

      {/* The bar's legend, one row per source, each with its swatch, who, and
          how much. */}
      <dl
        className="mt-1 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 text-[13px]"
        data-testid="grant-funding-pool-legend"
      >
        <div className="contents">
          <span className="flex w-5 justify-center" aria-hidden="true">
            <span className="h-2 w-2 rounded-sm bg-emerald-400" />
          </span>
          <dt className="truncate text-white/80">{funderLabel}</dt>
          <dd className="font-mono font-semibold tabular-nums">{format(grantAmount)}</dd>
        </div>
        <div className="contents">
          <span className="flex w-5 justify-center" aria-hidden="true">
            <span
              className={cn(
                'h-2 w-2 rounded-sm',
                hasCommunityFunding ? 'bg-indigo-300' : 'bg-white/25'
              )}
            />
          </span>
          <dt
            className="flex min-w-0 items-center gap-2 text-white/80"
            data-testid="grant-funding-pool-backers"
          >
            <span className="truncate">
              {backerCount > 0
                ? backersText
                : donatePercent > 0
                  ? 'ResearchHub funders'
                  : isOpen
                    ? 'Be the first funder'
                    : 'No funders'}
            </span>
            {hasFaces && <FaceStack faces={backers} ringClassName="ring-navy" />}
          </dt>
          <dd className="font-mono font-semibold tabular-nums text-indigo-200">
            {hasCommunityFunding ? format(raised) : '—'}
          </dd>
        </div>
        {donateGg && (
          <div className="contents">
            <span className="flex w-5 justify-center" aria-hidden="true">
              <span className="h-2 w-2 rounded-sm bg-sky-300" />
            </span>
            <dt className="text-white/80">Via Donate.gg</dt>
            <dd className="font-mono font-semibold tabular-nums">{format(donateGg)}</dd>
          </div>
        )}
      </dl>

      {/* Add to pool carries the card in the brand blue: these links get shared
          with funders. Apply is the same size in white, so the two never read as
          one flow. */}
      {isOpen && (
        <FundButton data-testid="grant-contribute" className="mt-4 w-full font-semibold">
          Add to pool
        </FundButton>
      )}

      {canApply && (
        <Button
          data-testid="grant-submit-proposal"
          variant="inverse"
          onClick={onApply}
          className="mt-2 w-full gap-2"
        >
          <FileUp className="h-4 w-4" />
          Apply
        </Button>
      )}

      {canApply && isPrivate && (
        <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-white/60">
          <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
          Your proposal will be submitted privately
        </p>
      )}

      {!canApply && !isOpen && (
        <p className="mt-3 text-center text-xs text-white/60">This RFP is closed</p>
      )}
    </FundingCard>
  );
}
