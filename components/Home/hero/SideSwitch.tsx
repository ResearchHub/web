'use client';

import { ArrowRight, FlaskConical, HandCoins, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/styles';

export type Side = 'funders' | 'scientists';

interface SideWords {
  readonly icon: LucideIcon;
  /** As a tab: For funders. */
  readonly tab: string;
  /** As a choice: Fund research. */
  readonly choice: string;
  /** Inside "I want to …". */
  readonly phrase: string;
  /** The link that leads to this side from the other. */
  readonly invite: string;
}

export const SIDE_WORDS: Record<Side, SideWords> = {
  funders: {
    icon: HandCoins,
    tab: 'For funders',
    choice: 'Fund research',
    phrase: 'fund research',
    invite: 'Funding research? Describe a question',
  },
  scientists: {
    icon: FlaskConical,
    tab: 'For scientists',
    choice: 'Get funded',
    phrase: 'get funded',
    invite: 'Scientist? See what’s open',
  },
};

const SIDES: readonly Side[] = ['funders', 'scientists'];

interface SwitchProps {
  readonly side: Side;
  readonly onChange: (side: Side) => void;
  readonly className?: string;
}

/** Two text tabs on a rule, the chosen one underlined. */
export function UnderlineTabs({
  side,
  onChange,
  className,
  panelId,
}: SwitchProps & { readonly panelId: string }) {
  return (
    <div
      role="tablist"
      aria-label="Who you are"
      className={cn('flex gap-6 border-b border-gray-200', className)}
    >
      {SIDES.map((key) => {
        const { icon: Icon, tab } = SIDE_WORDS[key];
        const chosen = side === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${panelId}-${key}`}
            aria-selected={chosen}
            aria-controls={panelId}
            onClick={() => onChange(key)}
            className={cn(
              '-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 text-[15px] font-semibold transition-colors',
              chosen
                ? 'border-gray-900 text-gray-900'
                : 'border-transparent text-gray-400 hover:text-gray-700'
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {tab}
          </button>
        );
      })}
    </div>
  );
}

/** Two small cards, one per side, the chosen one outlined in blue. */
export function ChoiceCards({ side, onChange, className }: SwitchProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Who you are"
      className={cn('grid max-w-[420px] grid-cols-2 gap-2', className)}
    >
      {SIDES.map((key) => {
        const { icon: Icon, choice } = SIDE_WORDS[key];
        const chosen = side === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onChange(key)}
            className={cn(
              'flex items-center gap-2 whitespace-nowrap rounded-xl border bg-white px-2.5 py-2 text-left text-[14px] font-semibold transition-colors tablet:!gap-2.5 tablet:!px-3 tablet:!py-2.5 tablet:!text-[14.5px]',
              chosen
                ? 'border-primary-500 text-gray-900 ring-1 ring-primary-500'
                : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-900'
            )}
          >
            <span
              className={cn(
                'grid h-7 w-7 shrink-0 place-items-center rounded-lg tablet:!h-8 tablet:!w-8',
                chosen ? 'bg-primary-50 text-primary-600' : 'bg-gray-100 text-gray-500'
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            {choice}
          </button>
        );
      })}
    </div>
  );
}

/** "I want to [fund research] [get funded]": the choice read as a sentence. */
export function SentenceSwitch({ side, onChange, className }: SwitchProps) {
  return (
    <div
      role="radiogroup"
      aria-label="I want to"
      className={cn(
        'flex flex-wrap items-center gap-x-2 gap-y-2 text-[16px] text-gray-500',
        className
      )}
    >
      <span aria-hidden>I want to</span>
      {SIDES.map((key) => {
        const chosen = side === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onChange(key)}
            className={cn(
              'rounded-full px-3 py-1 font-semibold transition-colors',
              chosen
                ? 'bg-primary-50 text-primary-700 ring-1 ring-primary-200'
                : 'text-gray-500 underline decoration-gray-300 decoration-dashed underline-offset-4 hover:text-gray-900'
            )}
          >
            {SIDE_WORDS[key].phrase}
          </button>
        );
      })}
    </div>
  );
}

/** No switch up front: one quiet line under the box leads to the other side. */
export function SwitchLink({ side, onChange, className }: SwitchProps) {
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
      {SIDE_WORDS[other].invite}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}
