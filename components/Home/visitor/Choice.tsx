'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/styles';
import { useVisitor } from './side';

export interface ChoiceOption<T extends string> {
  readonly id: T;
  readonly label: string;
  /** One line under the buttons while this one is picked, if any. */
  readonly text?: string;
  readonly icon?: LucideIcon;
}

/**
 * Two ways of doing a step, side by side, the picked one in the side's
 * colour, with a line on what it means.
 */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  readonly label: string;
  readonly options: readonly ChoiceOption<T>[];
  readonly value: T;
  readonly onChange: (id: T) => void;
  readonly className?: string;
}) {
  const { tone } = useVisitor();
  const picked = options.find(({ id }) => id === value) ?? options[0];
  return (
    <div className={cn('text-[14px]', className)}>
      <div role="group" aria-label={label} className="flex gap-1.5">
        {options.map(({ id, label: name, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === value}
            onClick={() => onChange(id)}
            className={cn(
              'flex h-8 items-center gap-1.5 px-3 font-medium tablet:h-9 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
              tone.ring,
              id === value
                ? cn(tone.fill, 'text-white')
                : cn(tone.pale, tone.onPale, 'hover:opacity-80')
            )}
          >
            {Icon && <Icon aria-hidden className="h-4 w-4" strokeWidth={2} />}
            {name}
          </button>
        ))}
      </div>
      {/* The line keeps its room when the picked one has none, so the buttons stay put. */}
      {options.some(({ text }) => text) && (
        <p className="mt-1.5 min-h-[1.375em] text-[13px] leading-snug text-navy/70 tablet:mt-2">
          {picked.text}
        </p>
      )}
    </div>
  );
}
