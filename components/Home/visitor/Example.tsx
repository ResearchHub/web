'use client';

import Link from 'next/link';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from '../homeAnalytics';
import { REAL } from './content';
import { RfpRow } from './Rail';
import type { RailRfp } from './railRfps';
import { SHAPES } from './shapes';
import { useVisitor } from './side';

/**
 * From the second step on, in the column beside the square (under it on a
 * phone): the real RFP the steps follow, drawn as the rail draws an open
 * call, and what in the step is only an example. Until the feed has loaded,
 * its name alone.
 */
export function Example({
  step,
  rfp,
  className,
}: {
  readonly step: number;
  /** The real RFP as the live feed has it, for its cover, money and funders. */
  readonly rfp: RailRfp | null;
  readonly className?: string;
}) {
  const { side, rfp: real, kind } = useVisitor();
  const analytics = useHomeAnalytics();
  if (step === 0) return null;
  const shape = SHAPES[side][step];
  const note =
    shape === 'split'
      ? side === 'fund'
        ? (kind === 'prize' ? real.asPrize : real.plan).note
        : real.proposal.note
      : null;

  return (
    <div className={cn('text-[14px]', className)}>
      <p className="font-medium text-navy/70">{REAL}</p>
      <Link
        href={rfp?.href ?? real.href}
        onClick={() => analytics.cardOpened('rfp', real.postId, 0)}
        className="group mt-1.5 flex items-center gap-3 tablet:mt-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
      >
        {rfp ? (
          <RfpRow rfp={rfp} />
        ) : (
          <span className="font-medium underline-offset-4 group-hover:underline">{real.name}</span>
        )}
      </Link>
      {note && <p className="mt-1 text-[13px] leading-relaxed text-navy/60 tablet:mt-2">{note}</p>}
    </div>
  );
}
