'use client';

import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { FUNDING_DRAFT_OPTIONS } from '@/components/Funding/fundingDraftOptions';
import { cn } from '@/utils/styles';

/** Each side's colour, under its name. */
const UNDERLINE: Record<FundingIntent, string> = {
  fund: 'border-primary-500',
  need_funding: 'border-emerald-700',
};

/**
 * The start screen's headline, which is also its switch: Fund research and
 * Get funding side by side, the current one in black over a line in its
 * colour. `FundingSideSwitch` is the same choice for a small panel.
 */
export function StartSideSwitch({
  value,
  onChange,
  disabled = false,
}: {
  readonly value: FundingIntent;
  readonly onChange: (side: FundingIntent) => void;
  readonly disabled?: boolean;
}) {
  return (
    <fieldset aria-label="What you are here to do" className="flex min-w-0 gap-6 tablet:!gap-9">
      {FUNDING_DRAFT_OPTIONS.map(({ id, intent, title }) => {
        const selected = intent === value;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            // The cursor stays in the box it was in.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChange(intent)}
            className={cn(
              // Both fit on one line down to the narrowest phone.
              'whitespace-nowrap border-b-[3px] pb-[7px] font-serif text-[min(28px,7.5vw)] font-medium leading-[1.1] tracking-tight transition-colors tablet:!pb-2.5 tablet:!text-[42px]',
              'focus:outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-4',
              selected
                ? ['text-gray-900', UNDERLINE[intent]]
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            {title}
          </button>
        );
      })}
    </fieldset>
  );
}
