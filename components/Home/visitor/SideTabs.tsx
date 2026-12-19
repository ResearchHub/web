'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/styles';
import { SIDE_NAME, SIDES, type Side } from './content';
import { TONES, useVisitor } from './side';

/**
 * The page for funders, in blue, or for scientists, in green. On the first
 * screen, two tabs on the square's top edge; past it, lifted a little above
 * the square and centred, one switch floating over it.
 */
export function SideTabs({
  onSide,
  lifted = false,
}: {
  readonly onSide: (side: Side) => void;
  readonly lifted?: boolean;
}) {
  const { side } = useVisitor();
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 bottom-full flex',
        lifted ? 'justify-center' : 'justify-start'
      )}
    >
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        role="group"
        aria-label="Show the page for"
        className={cn(
          'pointer-events-auto flex gap-[3px] bg-white',
          lifted && 'mb-3 p-[3px] shadow-[0_8px_24px_-6px_rgba(11,21,48,0.22)] ring-1 ring-navy/10'
        )}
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
      </motion.div>
    </div>
  );
}
