'use client';

import { type ReactNode } from 'react';
import { InfoTip } from './InfoTip';

/** Where the fee goes, under the tooltip's "Supports open science infrastructure" title. */
export function platformFeeText(percentage: number, processing?: string): string {
  const split = `${percentage - 2}% to ResearchHub Inc and 2% to the ResearchHub Foundation`;
  const card = processing ? ` Card payments also cover Stripe's ${processing} processing.` : '';
  return `The ${percentage}% platform fee goes ${split}.${card}`;
}

/**
 * A line with an info icon whose tooltip says, in a short paragraph, what the fees pay for.
 * `children` is the line itself and `trailing` sits at its right end.
 */
export function PlatformFeeNote({
  percentage,
  processing,
  children,
  trailing,
  className,
}: Readonly<{
  percentage: number;
  /** The card processing fee, such as "2.9% + $0.30", for methods Stripe charges. */
  processing?: string;
  children: ReactNode;
  trailing?: ReactNode;
  className?: string;
}>) {
  return (
    <div className={className}>
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1.5">
          {children}
          <InfoTip
            title="Supports open science infrastructure"
            text={platformFeeText(percentage, processing)}
            label="What the fees pay for"
            width="w-72"
          />
        </span>
        {trailing}
      </div>
    </div>
  );
}
