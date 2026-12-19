import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { formatCompactAmount } from '@/utils/currency';
import { rfpAmount } from '../OpenFundingCard';
import type { Side } from './content';
import type { Candidate, RealRfp } from './examples';
import { PICKED_CELLS } from './shapes';

/** The least an RFP holds to be shown as a scientist's match. */
const LEAST_USD = 10_000;

/** A weaker fit's score drifts a little from square to square, so no two read the same. */
const drift = (index: number, spread: number) => (index * 7) % spread;

/** An open RFP as a scientist's match: its title and the money it has. */
function asMatch(entry: FeedEntry, fit: number): Candidate {
  const content = entry.content as FeedGrantContent;
  const { usd, word } = rfpAmount(content);
  return {
    fit,
    name: content.grant.shortTitle || content.title,
    lines: [
      `${formatCompactAmount(usd, { wholeThousands: true })} ${word}`,
      ...(isAwardMechanism(content.grant.fundingMechanism) ? ['Pays prizes'] : []),
    ],
  };
}

/**
 * What a square on the field is, by its place: the best fit, the next two
 * (the other bright squares), or a weaker fit. A funder's are researchers
 * from the example; a scientist's are the RFPs open now, the example's own
 * first. Null where there is nothing to show.
 */
export function candidateAt(
  index: number,
  side: Side,
  rfp: RealRfp,
  open: readonly FeedEntry[]
): Candidate | null {
  const picked = PICKED_CELLS.indexOf(index);
  if (side === 'fund') {
    if (picked === 0) return rfp.researcher;
    if (picked > 0) return rfp.others[picked - 1] ?? null;
    const weaker = rfp.others.slice(2);
    if (weaker.length === 0) return null;
    const one = weaker[index % weaker.length];
    return { ...one, fit: one.fit - drift(index, 6) };
  }
  if (picked === 0) return rfp.rfp;
  // Other open RFPs with real money behind them; tiny test calls would read as noise.
  const others = open.filter((entry) => {
    const content = entry.content as FeedGrantContent;
    const name = content.grant.shortTitle || content.title;
    return name !== rfp.rfp.name && rfpAmount(content).usd >= LEAST_USD;
  });
  if (picked > 0) return others[picked - 1] ? asMatch(others[picked - 1], 86 - picked * 3) : null;
  const weaker = others.slice(2);
  if (weaker.length === 0) return null;
  return asMatch(weaker[index % weaker.length], 72 - drift(index, 20));
}
