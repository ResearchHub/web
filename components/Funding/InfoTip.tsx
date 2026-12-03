'use client';

import { Info } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';

/**
 * An info icon with a dark tooltip, styled like the ones on the ResearchCoin page: an
 * optional bold title over a line or two of small text. Every tooltip in the fund panel uses it.
 */
export function InfoTip({
  title,
  text,
  label,
  width = 'w-64',
}: Readonly<{
  title?: string;
  text: string;
  /** What the icon is for, read out by screen readers. */
  label: string;
  width?: string;
}>) {
  return (
    <Tooltip
      content={
        <div className="text-left">
          {title && <div className="mb-1 text-sm font-bold text-white">{title}</div>}
          <p className="text-xs leading-snug text-gray-300">{text}</p>
        </div>
      }
      theme="dark"
      width={width}
      wrapperAs="span"
    >
      <Info className="h-4 w-4 shrink-0 cursor-help text-gray-500" aria-label={label} />
    </Tooltip>
  );
}
