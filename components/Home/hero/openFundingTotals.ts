import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { getGrantBadgeAmount } from '@/types/grant';

/** What the open RFPs on the homepage add up to, counted from the feed it already loaded. */
export interface OpenFundingTotals {
  readonly usd: number;
  readonly rfps: number;
}

export function openFundingTotals(entries: readonly FeedEntry[]): OpenFundingTotals {
  return {
    usd: entries.reduce(
      (sum, entry) => sum + getGrantBadgeAmount((entry.content as FeedGrantContent).grant).usd,
      0
    ),
    rfps: entries.length,
  };
}
