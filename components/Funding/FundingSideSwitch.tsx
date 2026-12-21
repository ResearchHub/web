'use client';

import { cn } from '@/utils/styles';
import type { FundingIntent } from './fundingDirection';
import { FUNDING_DRAFT_OPTIONS, SIDE_TILE } from './fundingDraftOptions';

/**
 * Fund research or Get funding, as one switch: a gray track with the current
 * side lifted out of it in white. For a panel whose content changes with the
 * side; `FundingDraftMenuItems` offers the same two as things to open.
 */
export function FundingSideSwitch({
  value,
  onChange,
}: {
  readonly value: FundingIntent;
  readonly onChange: (side: FundingIntent) => void;
}) {
  return (
    <div
      role="group"
      aria-label="What you are here to do"
      className="flex h-12 gap-1 rounded-xl bg-gray-100 p-1"
    >
      {FUNDING_DRAFT_OPTIONS.map(({ id, intent, title, icon }) => {
        const selected = intent === value;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            // The cursor stays in the field it was in.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChange(intent)}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-[9px] text-[14.5px] font-semibold transition-colors',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
              selected ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            )}
          >
            <span
              className={cn(
                'flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[7px] [&_svg]:h-4 [&_svg]:w-4',
                SIDE_TILE[intent]
              )}
            >
              {icon}
            </span>
            {title}
          </button>
        );
      })}
    </div>
  );
}
