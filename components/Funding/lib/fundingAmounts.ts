import {
  type DonateGg,
  type DonateGgCoin,
  type FundingPool,
  type FundingPoolAmount,
  type FundingPoolContributor,
} from '@/types/grant';
import { formatCurrency } from '@/utils/currency';
import { formatRSC } from '@/utils/number';

/**
 * An amount already in the reader's currency, with its unit: "$1,155", or
 * "12,345 RSC". RSC keeps one decimal under 10, so a small gift doesn't read 0.
 */
export function formatMoney(value: number, showUSD: boolean): string {
  if (showUSD) {
    return formatCurrency({ amount: value, showUSD, exchangeRate: 1, skipConversion: true });
  }
  const rsc = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${formatRSC({ amount: rsc })} RSC`;
}

/** An amount kept in both currencies, in whichever the reader prefers. */
export function formatFundingAmount(
  amount: FundingPoolAmount,
  showUSD: boolean,
  showCents = false
): string {
  if (showUSD && showCents) {
    return amount.usd.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }
  return formatMoney(showUSD ? amount.usd : amount.rsc, showUSD);
}

/** Someone who put money in, as faces and tooltips show them. */
export interface Backer {
  id: string | number;
  name: string;
  image: string;
  authorId?: number;
  /** Already formatted, e.g. "$250". */
  amount: string;
}

/** A pool's top contributors, each with what they gave. */
export function toBackers(contributors: FundingPoolContributor[], showUSD: boolean): Backer[] {
  return contributors.map((contributor) => ({
    id: contributor.id,
    name: contributor.fullName,
    image: contributor.profileImage,
    authorId: contributor.authorProfileId,
    amount: formatFundingAmount(contributor.totalContribution, showUSD),
  }));
}

/** A first $100 against a $25K total is a sliver; floor it so it shows on a bar. */
const MIN_VISIBLE_PERCENT = 4;

/** A part's width on a bar, 0 to 100: none when empty, never too thin to see. */
export function visiblePercent(percent: number): number {
  return percent > 0 ? Math.max(MIN_VISIBLE_PERCENT, percent) : 0;
}

/** The pool's Donate.gg share, when the RFP is listed there or has raised money there. */
export function getShownDonateGg(pool: FundingPool): FundingPool['donateGg'] {
  const donateGg = pool.donateGg;
  return donateGg && (donateGg.live || donateGg.usd > 0) ? donateGg : null;
}

/** How a coin is named: its ticker the way traders write it, else its name. */
export function coinLabel(coin: DonateGgCoin): string {
  return coin.symbol ? `$${coin.symbol}` : (coin.name ?? '');
}

const NAMED_COINS = 2;

/**
 * Where the Donate.gg money came from: "$BIG", "$BIG and $SMOL" or "$BIG, $SMOL
 * and 3 more". Donate.gg itself while no named coin has funded the RFP.
 */
export function donateGgSource(donateGg: DonateGg): string {
  const labels = donateGg.coins.filter((coin) => !coin.hidden).map(coinLabel);
  if (labels.length === 0) return 'Donate.gg';
  if (labels.length <= NAMED_COINS) return labels.join(' and ');
  return `${labels.slice(0, NAMED_COINS).join(', ')} and ${labels.length - NAMED_COINS} more`;
}

const LISTED_COINS = 3;

/**
 * The pool card's breakdown of the Donate.gg total: the biggest coins with
 * their amounts, then "Other" for the rest, including coins past the first
 * three and coins without a per-RFP amount.
 */
export function donateGgBreakdown(donateGg: DonateGg): {
  coins: { coin: DonateGgCoin; amount: FundingPoolAmount }[];
  other: FundingPoolAmount;
} {
  const priced = donateGg.coins.flatMap((coin) =>
    !coin.hidden && coin.amount ? [{ coin, amount: coin.amount }] : []
  );
  const listed = priced.slice(0, LISTED_COINS);
  const other = priced
    .slice(LISTED_COINS)
    .reduce(
      (sum, { amount }) => ({ usd: sum.usd + amount.usd, rsc: sum.rsc + amount.rsc }),
      donateGg.other
    );
  return { coins: listed, other };
}

/** Total contributions displayed on the RFP detail page. */
export function getRfpRaised(pool: FundingPool): FundingPoolAmount {
  return {
    usd: pool.amountRaised.usd + (pool.donateGg?.usd ?? 0),
    rsc: pool.amountRaised.rsc + (pool.donateGg?.rsc ?? 0),
  };
}

/** Each source's share of a pool, in percent: exact for the bar, rounded for its label. */
export interface PoolShares {
  /** Bar widths. Backers keep a visible sliver unless Donate.gg also has a part. */
  funderWidth: number;
  communityWidth: number;
  donateWidth: number;
  /** Rounded shares; the funder takes the rest, so the three add up to 100. */
  funderPercent: number;
  communityPercent: number;
  donatePercent: number;
}

/** An RFP's pool: the funder's award plus what backers added, and each source's share. */
export function getPoolSplit(
  award: FundingPoolAmount,
  pool: FundingPool,
  showUSD: boolean
): { total: FundingPoolAmount; shares: PoolShares } {
  const contributions = getRfpRaised(pool);
  const total = { usd: award.usd + contributions.usd, rsc: award.rsc + contributions.rsc };
  const currency = showUSD ? 'usd' : 'rsc';
  const totalShare = total[currency];
  const percentOf = (amount: number) => (totalShare > 0 ? (amount / totalShare) * 100 : 0);
  const community = percentOf(pool.amountRaised[currency]);
  const donate = percentOf(pool.donateGg?.[currency] ?? 0);
  const communityWidth = donate > 0 ? community : visiblePercent(community);
  const communityPercent = Math.round(community);
  const donatePercent = Math.round(donate);
  return {
    total,
    shares: {
      funderWidth: Math.max(0, 100 - communityWidth - donate),
      communityWidth,
      donateWidth: donate,
      funderPercent: Math.max(0, 100 - communityPercent - donatePercent),
      communityPercent,
      donatePercent,
    },
  };
}

/**
 * What backers gave a pool in RSC alone. `amountRaised` also counts
 * donor-advised fund dollars, in both currencies at today's rate, so the DAF
 * share comes off each in proportion.
 */
export function getPoolRscRaised(pool: FundingPool): FundingPoolAmount {
  const raised = pool.amountRaised;
  const dafUsd = pool.dafAmountRaised.usd;
  if (dafUsd <= 0 || raised.usd <= 0) return raised;
  const rscShare = Math.max(0, 1 - dafUsd / raised.usd);
  return { usd: raised.usd * rscShare, rsc: raised.rsc * rscShare };
}

/**
 * Everything a pool has allocated to proposals: RSC plus donor-advised fund
 * dollars, the dollars in RSC at the rate `amountRaised` uses.
 */
export function getPoolDistributedTotal(pool: FundingPool): FundingPoolAmount {
  const distributed = pool.amountDistributed;
  const dafUsd = pool.dafAmountDistributed.usd;
  if (dafUsd <= 0) return distributed;
  const raised = pool.amountRaised;
  const rscPerUsd = raised.usd > 0 ? raised.rsc / raised.usd : 0;
  return { usd: distributed.usd + dafUsd, rsc: distributed.rsc + dafUsd * rscPerUsd };
}
