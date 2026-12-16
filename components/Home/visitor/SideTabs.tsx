'use client';

import { cn } from '@/utils/styles';
import { SIDE_NAME, SIDES, type Side } from './content';
import { TONES, useVisitor } from './side';

/** Two tabs on the square's top edge: the page for funders, in blue, or for scientists, in green. */
export function SideTabs({ onSide }: { readonly onSide: (side: Side) => void }) {
  const { side } = useVisitor();
  return (
    <div
      role="group"
      aria-label="Show the page for"
      className="absolute bottom-full left-0 flex gap-[3px]"
    >
      {SIDES.map((each) => {
        const tone = TONES[each];
        const on = each === side;
        return (
          <button
            key={each}
            type="button"
            aria-pressed={on}
            onClick={() => onSide(each)}
            className={cn(
              'h-9 px-4 text-[15px] font-semibold transition-colors duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-navy right-sidebar:h-10 right-sidebar:px-5 right-sidebar:text-base',
              on ? cn(tone.fill, 'text-white') : cn(tone.pale, tone.onPale, 'hover:opacity-80')
            )}
          >
            {SIDE_NAME[each]}
          </button>
        );
      })}
    </div>
  );
}
