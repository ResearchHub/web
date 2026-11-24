'use client';

import { ArrowRight } from 'lucide-react';
import { cn } from '@/utils/styles';

export type Side = 'funders' | 'scientists';

/** The link that leads to each side from the other. */
const INVITES: Record<Side, string> = {
  funders: 'Funding research? Describe a question',
  scientists: 'Scientist? See what’s open',
};

/** One quiet line under the box that switches to the other side. */
export function SwitchLink({
  side,
  onChange,
  className,
}: {
  readonly side: Side;
  readonly onChange: (side: Side) => void;
  readonly className?: string;
}) {
  const other: Side = side === 'funders' ? 'scientists' : 'funders';
  return (
    <button
      type="button"
      onClick={() => onChange(other)}
      className={cn(
        'flex items-center gap-1 text-[13.5px] font-medium text-primary-600 hover:underline',
        className
      )}
    >
      {INVITES[other]}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}
