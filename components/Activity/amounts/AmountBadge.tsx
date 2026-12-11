'use client';

import { FC, ReactNode } from 'react';
import { cn } from '@/utils/styles';

interface AmountBadgeProps {
  className?: string;
  children: ReactNode;
  size?: 'sm' | 'md';
}

/** An amount of money in a line of text: green and monospaced, as on the funding pages. */
export const AmountBadge: FC<AmountBadgeProps> = ({ className, children, size = 'md' }) => (
  <span
    className={cn(
      'font-mono text-[length:calc(1em+1px)] font-semibold tabular-nums text-emerald-600',
      size === 'sm' && '!text-xs',
      className
    )}
  >
    {children}
  </span>
);
