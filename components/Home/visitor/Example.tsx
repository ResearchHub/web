'use client';

import { useEffect, useRef, type FocusEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { AMOUNT, rfpAmount } from '../OpenFundingCard';
import { EXAMPLES, REAL } from './content';
import { SHOWN_RFPS, type ExampleId } from './examples';
import { useHomeAnalytics } from '../homeAnalytics';
import { SHAPES } from './shapes';
import { useVisitor } from './side';

/** How long the square keeps a preview after the pointer leaves, so moving between the two does not flash. */
const LINGER = 120;

/**
 * A funder's first screen, under the square: an open call and a
 * prize, with their amounts. Pointing at one (or tabbing to it) turns the square into its
 * preview; clicking one opens it.
 */
function Start({
  examples,
  onPreview,
  className,
}: {
  readonly examples: readonly FeedEntry[];
  readonly onPreview: (id: ExampleId | null) => void;
  readonly className?: string;
}) {
  const { tone } = useVisitor();
  const analytics = useHomeAnalytics();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = (id: ExampleId) => {
    if (timer.current) clearTimeout(timer.current);
    onPreview(id);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onPreview(null), LINGER);
  };
  // Gone (the steps moved on): the square goes back to itself.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      onPreview(null);
    },
    [onPreview]
  );

  // Each one's amount, from the feed.
  const shown = SHOWN_RFPS.map((rfp, position) => {
    const content = examples.find(({ content }) => content.id === rfp.postId)?.content as
      | FeedGrantContent
      | undefined;
    return {
      ...rfp,
      position,
      amount: content
        ? formatCompactAmount(rfpAmount(content).usd, { wholeThousands: true })
        : null,
    };
  });
  const linkProps = ({ id, postId, href, position }: (typeof shown)[number]) => ({
    href,
    onClick: () => analytics.cardOpened('rfp', postId, position),
    // A mouse only: on a touch screen the tap opens the RFP.
    onPointerEnter: (event: PointerEvent<HTMLAnchorElement>) =>
      event.pointerType === 'mouse' && show(id),
    onPointerLeave: hide,
    onFocus: (event: FocusEvent<HTMLAnchorElement>) =>
      event.currentTarget.matches(':focus-visible') && show(id),
    onBlur: hide,
  });
  const amountOf = (amount: string | null) =>
    amount && <span className={cn(AMOUNT, 'font-semibold', tone.ink)}>{amount}</span>;

  return (
    // In one column, as two buttons that fill its width, so a tap plainly opens
    // something and the row keeps the column's left edge. Beside the square, as two
    // centred words that turn the square into a preview when pointed at.
    <div
      className={cn(
        'text-[13px] leading-relaxed [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:text-center right-sidebar:text-center',
        className
      )}
    >
      <p className="mb-1.5 opacity-70 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:mb-0 right-sidebar:mb-0 [@media(max-width:767px)_and_(max-height:720px)]:mb-1">
        {EXAMPLES}
      </p>
      <p className="grid grid-cols-[auto_auto] gap-1.5 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:flex [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:flex-wrap [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:justify-center [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:gap-x-6 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:gap-y-1 right-sidebar:flex right-sidebar:flex-wrap right-sidebar:justify-center right-sidebar:gap-x-6 right-sidebar:gap-y-1">
        {shown.map((rfp) => (
          <Link
            key={rfp.id}
            {...linkProps(rfp)}
            className="group flex h-10 min-w-0 items-center gap-1 border border-navy/15 px-2.5 transition-colors active:bg-navy/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:inline-flex [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:h-auto [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:items-baseline [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:rounded-sm [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:border-0 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:px-0 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:gap-1.5 right-sidebar:gap-1.5 right-sidebar:inline-flex right-sidebar:h-auto right-sidebar:items-baseline right-sidebar:rounded-sm right-sidebar:border-0 right-sidebar:px-0"
          >
            {amountOf(rfp.amount)}
            <span className="min-w-0 truncate font-semibold underline-offset-4 group-hover:underline">
              {rfp.name}
            </span>
            <ChevronRight
              aria-hidden
              className="ml-auto h-3.5 w-3.5 shrink-0 opacity-60 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:hidden right-sidebar:hidden"
            />
          </Link>
        ))}
      </p>
    </div>
  );
}

/**
 * Under the square. On a funder's first screen, an open call and a prize to
 * look at. From the second step on: the real RFP the steps follow, a link to
 * it, and what in the step is only an example.
 */
export function Example({
  step,
  examples = [],
  onPreview,
  className,
}: {
  readonly step: number;
  /** The real RFPs as the live feed has them, for their amounts. */
  readonly examples?: readonly FeedEntry[];
  /** The one pointed at on the first screen, for the square to preview. */
  readonly onPreview?: (id: ExampleId | null) => void;
  readonly className?: string;
}) {
  const { side, rfp, kind } = useVisitor();
  if (step === 0) {
    return side === 'fund' && onPreview ? (
      <Start examples={examples} onPreview={onPreview} className={className} />
    ) : null;
  }
  const shape = SHAPES[side][step];
  // The review is the AI and the scientists, the same on any RFP.
  if (shape === 'halves') return null;
  const note =
    shape === 'split'
      ? side === 'fund'
        ? (kind === 'prize' ? rfp.asPrize : rfp.plan).note
        : rfp.proposal.note
      : null;

  return (
    <div className={cn('text-[13px] leading-relaxed', className)}>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="opacity-70">{REAL.label}</span>
        <span className="font-semibold">{rfp.name}</span>
        <Link
          href={rfp.href}
          className="inline-flex items-center gap-1 rounded-sm font-medium text-navy/70 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          {REAL.see}
          <ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
      </p>
      {note && <p className="opacity-70">{note}</p>}
    </div>
  );
}
