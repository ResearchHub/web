import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { HOME_SIDES } from '@/components/Home/homeCopy';

/**
 * The start screen's box opens the message with a side's words ("I want to
 * fund research on") and what is typed ends it, as in the homepage's prompt.
 * The draft is always the whole message, exactly as it goes out; these take
 * it apart for the box and put it back together.
 */
const opening = (side: FundingIntent) => `${HOME_SIDES[side].stem} `;

/**
 * What was typed after either side's opening words. Null when the draft is a
 * message of its own, which the box shows whole: an RFP's starter, or an
 * example that could not be sent.
 */
export function typedAfterStem(draft: string): string | null {
  if (draft === '') return '';
  const words = [opening('fund'), opening('need_funding')].find((start) => draft.startsWith(start));
  return words == null ? null : draft.slice(words.length);
}

/** The whole message for a side, from what was typed; nothing typed is no message. */
export const withStem = (side: FundingIntent, typed: string): string =>
  typed === '' ? '' : opening(side) + typed;
