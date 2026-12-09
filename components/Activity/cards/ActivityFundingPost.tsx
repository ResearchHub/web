'use client';

import { FC } from 'react';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { useNavigation } from '@/contexts/NavigationContext';
import { formatCurrencyAmount, type CurrencyAmount } from '@/utils/currency';
import { ActivityActionText } from './ActivityActionText';
import { ActivityAuthorSummary } from './ActivityAuthorSummary';
import { ActivityCardMenu } from './ActivityCardMenu';
import { ActivityCardShell } from './ActivityCardShell';
import { ACTIVITY_POST_SHELL_CLASS, ActivityPostLayout, PostTime } from './ActivityPostLayout';
import { ActivityWorkChip } from '../work/ActivityWorkChip';
import { getActivityActionLine, getContribution } from '../lib/activityDisplay.utils';
import { addToTotals, toPreferredTotal, type CurrencyTotals } from '../lib/activityAmounts.utils';
import { getActivityCta, getWorkCoverPresentation } from '../lib/activityWork.utils';
import type { ActivityFundingGroupRow } from '../lib/activityGrouping.utils';
import type { AuthorProfile } from '@/types/authorProfile';

/** Funders named with their amounts under the byline; the rest are counted. */
const MAX_LISTED_FUNDERS = 3;

/** Totals below this, in the reader's currency, are shown to the dollar. */
const EXACT_BELOW = 10_000;

interface FunderShare {
  funder: AuthorProfile;
  totals: CurrencyTotals;
}

/** What each funder gave across the group, in the order they first appear. */
function toFunderShares(row: ActivityFundingGroupRow): FunderShare[] {
  const shares = new Map<number, FunderShare>();
  const unresolved: FunderShare[] = [];
  for (const entry of row.entries) {
    const funder = entry.content.createdBy;
    // Unresolved profiles share id 0, so each keeps a share of its own.
    let share = funder.id ? shares.get(funder.id) : undefined;
    if (!share) {
      share = { funder, totals: { usd: 0, rsc: 0 } };
      if (funder.id) shares.set(funder.id, share);
      else unresolved.push(share);
    }
    addToTotals(share.totals, getContribution(entry));
  }
  return [...shares.values(), ...unresolved];
}

interface ActivityFundingPostProps {
  row: ActivityFundingGroupRow;
}

/**
 * Several contributions to one fundraise or funding pool as one post: the summed
 * amount in the byline, and under it who gave what, or how many times one funder
 * gave, then the work.
 */
export const ActivityFundingPost: FC<ActivityFundingPostProps> = ({ row }) => {
  const { entries, latestEntry, work, totals } = row;
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();
  const { updateLastClickedEntryId } = useNavigation();

  const latestEntryId = String(latestEntry.id);
  const cover = getWorkCoverPresentation(latestEntry, work, { showUSD, exchangeRate });
  const total = toPreferredTotal(totals, showUSD, exchangeRate);
  // Under $10K the total and each funder's part are spelled out, so they add up:
  // shortened, $1,375 and its $940 would both read "$1K".
  const exact = total.amount < EXACT_BELOW;
  const line = {
    ...getActivityActionLine(latestEntry, work),
    value: { kind: 'contribution' as const, amount: total, exact },
  };
  const format = (amount: CurrencyAmount) =>
    formatCurrencyAmount({ ...amount, showUSD, exchangeRate, shorten: !exact });

  // Biggest first, so the post leads with whoever gave the most.
  const shares = toFunderShares(row)
    .map((share) => ({ ...share, total: toPreferredTotal(share.totals, showUSD, exchangeRate) }))
    .sort((a, b) => b.total.amount - a.total.amount);
  const people = shares.map((share) => share.funder);
  const listed = shares.slice(0, MAX_LISTED_FUNDERS);
  const unlisted = shares.length - listed.length;

  return (
    <ActivityCardShell
      entryId={latestEntryId}
      // Absorbed members keep an anchor here so scroll restoration can find them.
      entryIds={entries.map((entry) => String(entry.id))}
      className={ACTIVITY_POST_SHELL_CLASS}
    >
      <ActivityPostLayout
        people={people}
        byline={
          <>
            <ActivityAuthorSummary authors={people} />{' '}
            <ActivityActionText
              line={line}
              inline
              suffix={<PostTime timestamp={latestEntry.timestamp} />}
            />
          </>
        }
        menu={<ActivityCardMenu work={work} hideableEntries={entries} />}
      >
        <div className="mt-0.5 text-[13px] leading-[18px] text-gray-500">
          {shares.length > 1 ? (
            <>
              {listed.map((share, index) => (
                <span key={`${share.funder.id}-${index}`}>
                  {index > 0 && ' · '}
                  {share.funder.fullName || 'Someone'}{' '}
                  <span className="font-mono font-semibold tabular-nums text-gray-700">
                    {format(share.total)}
                  </span>
                </span>
              ))}
              {unlisted > 0 && ` · and ${unlisted} more`}
            </>
          ) : (
            `${entries.length} contributions`
          )}
        </div>

        <ActivityWorkChip
          work={work}
          cover={cover}
          cta={getActivityCta(latestEntry, work)}
          onNavigate={() => updateLastClickedEntryId(latestEntryId)}
          className="mt-2"
        />
      </ActivityPostLayout>
    </ActivityCardShell>
  );
};
