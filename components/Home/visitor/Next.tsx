'use client';

import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { cn } from '@/utils/styles';
import { CUE, JOIN, STEPS } from './content';
import { useVisitor } from './side';

/** At the foot of every step: that there is more below, and what it is. */
export function Next({
  step,
  onBlue,
  onNext,
}: {
  readonly step: number;
  /** Over the blue that fills the page once the visitor approves. */
  readonly onBlue: boolean;
  readonly onNext: () => void;
}) {
  const { side } = useVisitor();
  const label = step === 0 ? CUE : (STEPS[side][step + 1]?.word ?? JOIN[side].cue);
  return (
    <button
      type="button"
      onClick={onNext}
      className={cn(
        'absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-sm px-3 py-2 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current tablet:bottom-5',
        onBlue ? 'text-white/80 hover:text-white' : 'text-navy/70 hover:text-navy'
      )}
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
