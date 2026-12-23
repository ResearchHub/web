'use client';

import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';

/**
 * "Pending" on a peer review that hasn't been assessed yet, with a tooltip
 * saying why it has no say in the score.
 */
export function PendingReviewChip({
  countsInScore = true,
  className,
}: {
  countsInScore?: boolean;
  className?: string;
}) {
  return (
    <Tooltip
      content={`This review hasn't been assessed yet.${countsInScore ? ' Only assessed reviews count toward the score.' : ''}`}
      position="top"
      width="w-60"
      wrapperAs="span"
      wrapperClassName="pointer-events-auto inline-flex"
    >
      <span
        tabIndex={0}
        className={cn(
          'cursor-help rounded-full bg-gray-100 font-medium text-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400',
          className
        )}
      >
        Pending
      </span>
    </Tooltip>
  );
}
