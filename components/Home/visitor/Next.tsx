'use client';

import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { CUE, JOIN, STEPS } from './content';
import { useVisitor } from './side';
import { useJoinLook } from './useCallsLook';

/** At the foot of every step: that there is more below, and what it is. */
export function Next({ step, onNext }: { readonly step: number; readonly onNext: () => void }) {
  const { side } = useVisitor();
  const join = JOIN[useJoinLook()][side];
  // The next step's word, or after the last, the word of the screen that follows.
  const label = step === 0 ? CUE : (STEPS[side][step + 1]?.word ?? join.word);
  return (
    <button
      type="button"
      onClick={onNext}
      className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-sm px-3 py-2 text-[15px] font-medium text-navy/70 transition-colors hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current tablet:bottom-5"
    >
      {label}
      <motion.span
        aria-hidden
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 1, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' }}
      >
        <ArrowDown className="h-4 w-4" />
      </motion.span>
    </button>
  );
}
