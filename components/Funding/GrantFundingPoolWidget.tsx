'use client';

import { useState, type ReactNode } from 'react';
import { Info, Lock } from 'lucide-react';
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
import { DonateGgCoinModeration } from '@/components/Funding/DonateGgCoinModeration';
import {
  coinLabel,
  donateGgBreakdown,
  LISTED_COINS,
  donateGgSource,
  formatFundingAmount,
  formatMoney,
  getPoolDistributedTotal,
  getPoolRscRaised,
  getPoolSplit,
  getShownDonateGg,
  toBackers,
  type Backer,
  type PoolShares,
} from '@/components/Funding/lib/fundingAmounts';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import type { AuthorProfile } from '@/types/authorProfile';
import type { DonateGg, FundingPool, FundingPoolAmount } from '@/types/grant';
import { pluralizeSuffix } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';

interface GrantFundingPoolWidgetProps {
  organization: string;
  /** The funder's own account, whose face leads the funders. */
  organizationProfile?: AuthorProfile;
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
 * pool. The total leads; the bar and its legend split it between the funders,
 * in blue with their faces and the RFP's own funder first, and Donate.gg, in
 * sky, when the RFP is listed there. The info tooltip
 * explains what a funding pool is, with what has been allocated and, for
 * managers, what is left to allocate.
 */
export function GrantFundingPoolWidget({
  organization,
  organizationProfile,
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
  const donateSource = donateGg ? donateGgSource(donateGg) : 'Donate.gg';

  const raised = fundingPool.amountRaised;
  const { total, shares } = getPoolSplit(grantAmount, fundingPool, showUSD);
  // The RFP's own funder counts as one of its funders once they put up money:
  // their award and what backers added share one part of the bar and one
  // legend row, which is left out while no funder has put up anything.
  const fundersAmount = {
    usd: grantAmount.usd + raised.usd,
    rsc: grantAmount.rsc + raised.rsc,
  };

  const funderLabel = organization || 'The funder';
  const { backers, count: funderCount } = withFunder(
    toBackers(fundingPool.contributors.top, showUSD),
    fundingPool.contributors.total,
    { name: funderLabel, profile: organizationProfile, amount: grantAmount },
    fundingPool,
    showUSD
  );
  const fundersText = `${funderCount} funder${pluralizeSuffix(funderCount)}`;
  const hasFunders = funderCount > 0;
  const fundersWidth = hasFunders ? shares.funderWidth + shares.communityWidth : 0;
  const fundersPercent = shares.funderPercent + shares.communityPercent;
  const hasAward = grantAmount.usd > 0 || grantAmount.rsc > 0;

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
        {hasAward && `${funderLabel} put up the first ${format(grantAmount)}. `}Anyone can add to
        it, and every dollar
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
        className="flex items-center text-gray-400 transition-colors hover:text-gray-600"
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
        label={poolBarLabel(hasFunders ? fundersPercent : null, shares, donateSource)}
        parts={[
          {
            percent: fundersWidth,
            colorClassName: 'bg-primary-600',
            tipWidth: 'w-64',
            tip: (
              <BackersTip
                heading={
                  <>
                    {fundersText} put up <span className="font-mono">{format(fundersAmount)}</span>
                  </>
                }
                backers={backers}
                total={funderCount}
              />
            ),
          },
          {
            percent: shares.donateWidth,
            colorClassName: 'bg-sky-400',
            tip: donateGg && `Via ${donateSource} · ${format(donateGg)}`,
          },
        ]}
      />

      {/* The bar's legend, one row per source, each with its swatch, who, and
          how much. */}
      <dl
        className="mt-1 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 text-[13px]"
        data-testid="grant-funding-pool-legend"
      >
        {hasFunders && (
          <div className="contents">
            <span className="flex w-5 justify-center" aria-hidden="true">
              <span className="h-2 w-2 rounded-sm bg-primary-600" />
            </span>
            <dt
              className="flex min-w-0 items-center gap-2 font-medium text-gray-900"
              data-testid="grant-funding-pool-backers"
            >
              <span className="truncate">{fundersText}</span>
              <FaceStack faces={backers} ringClassName="ring-primary-50" />
            </dt>
            <dd className="font-mono font-semibold tabular-nums text-gray-700">
              {format(fundersAmount)}
            </dd>
          </div>
        )}
        {donateGg && <DonateGgLegendRows donateGg={donateGg} format={format} />}
      </dl>
      {donateGg && <DonateGgCoinModeration coins={donateGg.coins} />}

      {/* As on a proposal's card: Fund in the brand blue, Apply in white with a
          gray outline under it. */}
      {isOpen && (
        <FundButton
          data-testid="grant-contribute"
          size="lg"
          className="mt-4 h-12 w-full rounded-lg px-4 text-[15px] font-semibold"
        >
          Fund
        </FundButton>
      )}

      {canApply && (
        <Button
          data-testid="grant-submit-proposal"
          variant="outlined"
          onClick={onApply}
          className="mt-2 h-11 w-full rounded-lg text-[14px] font-semibold text-gray-900"
        >
          Apply
        </Button>
      )}

      {canApply && isPrivate && (
        <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-gray-500">
          <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
          Your proposal will be submitted privately
        </p>
      )}

      {!canApply && !isOpen && (
        <p className="mt-3 text-center text-xs text-gray-500">This RFP is closed</p>
      )}

      {fundingPool.amountRefunded.rsc > 0 && (
        <p className="mt-1 text-center text-xs text-gray-500">
          {format(fundingPool.amountRefunded)} refunded to contributors
        </p>
      )}
    </FundingCard>
  );
}

/** The bar's accessible label: each source's rounded share. */
function poolBarLabel(
  fundersPercent: number | null,
  shares: PoolShares,
  donateSource: string
): string {
  const parts = fundersPercent === null ? [] : [`${fundersPercent}% from funders`];
  if (shares.donateWidth > 0) parts.push(`${shares.donatePercent}% via ${donateSource}`);
  return parts.join(', ') || 'No funding yet';
}

/**
 * The pool's backers with the RFP's own funder first, carrying their award, and
 * how many funders that makes. A funder who also added to the pool is one
 * funder, with both amounts; one who has put up nothing is not counted.
 */
function withFunder(
  backers: Backer[],
  backerCount: number,
  funder: { name: string; profile?: AuthorProfile; amount: FundingPoolAmount },
  pool: FundingPool,
  showUSD: boolean
): { backers: Backer[]; count: number } {
  const profileId = funder.profile?.id;
  const contribution =
    profileId != null
      ? pool.contributors.top.find((contributor) => contributor.authorProfileId === profileId)
      : undefined;
  const amount = contribution
    ? {
        usd: funder.amount.usd + contribution.totalContribution.usd,
        rsc: funder.amount.rsc + contribution.totalContribution.rsc,
      }
    : funder.amount;
  if (amount.usd <= 0 && amount.rsc <= 0) return { backers, count: backerCount };
  const first: Backer = {
    id: `funder-${profileId ?? funder.name}`,
    name: funder.profile?.fullName || funder.name,
    image: funder.profile?.profileImage ?? '',
    authorId: profileId,
    amount: formatFundingAmount(amount, showUSD),
  };
  const others = contribution ? backers.filter((backer) => backer.authorId !== profileId) : backers;
  return { backers: [first, ...others], count: backerCount + (contribution ? 0 : 1) };
}

/**
 * The Donate.gg total, then what each of its biggest coins gave, with the
 * other coins and the money no named coin accounts for behind "Show more".
 */
function DonateGgLegendRows({
  donateGg,
  format,
}: Readonly<{
  donateGg: DonateGg;
  format: (amount: FundingPoolAmount) => string;
}>) {
  const [expanded, setExpanded] = useState(false);
  const { coins, other } = donateGgBreakdown(donateGg);
  const rows = coins.map(({ coin, amount }) => ({
    key: String(coin.id),
    label: coinLabel(coin),
    amount,
  }));
  // "Other" only means something beside named coins; alone it is the total.
  if (coins.length > 0 && other.usd > 0) rows.push({ key: 'other', label: 'Other', amount: other });
  // Past the biggest coins, the rest (Other included) waits behind "Show more".
  const collapsible = coins.length > LISTED_COINS;
  const shown = collapsible && !expanded ? rows.slice(0, LISTED_COINS) : rows;
  return (
    <>
      <div className="contents">
        <span className="flex w-5 justify-center" aria-hidden="true">
          <span className="h-2 w-2 rounded-sm bg-sky-400" />
        </span>
        <dt className="font-medium text-gray-900">Via Donate.gg</dt>
        <dd className="font-mono font-semibold tabular-nums text-gray-700">{format(donateGg)}</dd>
      </div>
      {shown.map((row) => (
        <div key={row.key} className="contents text-xs text-gray-500">
          <span aria-hidden="true" />
          <dt className="truncate pl-2 font-mono" title={row.label}>
            {row.label}
          </dt>
          <dd className="font-mono tabular-nums">{format(row.amount)}</dd>
        </div>
      ))}
      {collapsible && (
        <div className="contents text-xs">
          <span aria-hidden="true" />
          <dt className="pl-2">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((open) => !open)}
              className="text-gray-500 underline-offset-2 hover:text-gray-900 hover:underline"
            >
              {expanded ? 'Show less' : `Show ${rows.length - LISTED_COINS} more`}
            </button>
          </dt>
          <dd />
        </div>
      )}
    </>
  );
}
