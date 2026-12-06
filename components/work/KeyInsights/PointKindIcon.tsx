import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { KeyInsightItemType } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';

/**
 * The round arrow beside a key insight point: up for a strength, down for a
 * weakness. Decorative; the point's text says which it is for screen readers.
 */
export function PointKindIcon({
  kind,
  muted = false,
  className,
}: {
  kind: KeyInsightItemType;
  /** Grey, for points that no longer count. */
  muted?: boolean;
  className?: string;
}) {
  const isStrength = kind === 'strength';
  const Icon = isStrength ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full',
        muted
          ? 'bg-gray-100 text-gray-500'
          : isStrength
            ? 'bg-teal-100 text-teal-700'
            : 'bg-amber-100 text-amber-700',
        className
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
    </span>
  );
}
