/**
 * The homepage's words, in one place so they can change without touching
 * components.
 */

import { TOPIC_POOLS_ON } from '@/utils/topicPools';
import type { FundingIntent } from '@/components/Funding/fundingDirection';

/**
 * The hero's headline on each homepage, the same for both of its sides: the
 * accent is set in the side's color.
 */
export const HOME_HEADLINE = {
  visitor: { start: 'What question should science', accent: 'answer next?' },
  member: { start: 'Fund research.', accent: 'Or get yours funded.' },
} as const;

/** Under a visitor's headline: opens the welcome card, how ResearchHub works. */
export const HOME_LEARN_MORE = 'Learn more';

/**
 * The hero's two sides, one tab each. The box starts the sentence (`stem`),
 * so what is typed after it reads as a request, not a search; the two are
 * handed over together. The examples are rotated through as the box's
 * placeholder: as many on each side, so a switch never lands past the end.
 */
export const HOME_SIDES: Record<
  FundingIntent,
  {
    readonly tab: string;
    readonly stem: string;
    readonly examples: readonly string[];
    readonly action: string;
    readonly empty: string;
  }
> = {
  fund: {
    tab: 'Fund research',
    stem: 'I want to fund research on',
    examples: [
      'antivirals for long COVID',
      'why some people age more slowly',
      'cheap tests for microplastics in tap water',
      'early detection of pancreatic cancer',
    ],
    action: TOPIC_POOLS_ON ? 'Draft open call' : 'Draft RFP',
    empty: 'Say what you want to fund first.',
  },
  need_funding: {
    tab: 'Get funding',
    stem: 'I need funding to study',
    examples: [
      'how tendons heal',
      'anesthesia and microtubules',
      'old photographic sky plates',
      'gut microbes and sleep',
    ],
    action: 'Draft proposal',
    empty: 'Say what you want to study first.',
  },
};
