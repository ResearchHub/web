'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CONCIERGE } from '@/constants/concierge';
import { cn } from '@/utils/styles';
import { ENDING } from './content';
import { useVisitor } from './side';

/** The button replaces the one just pressed, so keyboard users carry on from there. */
const takeFocus = (button: HTMLButtonElement | null) => {
  button?.focus({ preventScroll: true });
};

/**
 * The end: the colour grows from where it was approved until it is the whole
 * page, and asks for the visitor's own sentence. A funder may talk to a
 * scientist first.
 */
export function Approved({
  from,
  onRestart,
}: {
  /** Where the blue grows from, as a clip path, once it is approved. */
  readonly from: string | null;
  readonly onRestart: () => void;
}) {
  const { side, tone } = useVisitor();
  return (
    <AnimatePresence>
      {from && (
        <motion.div
          initial={{ clipPath: from }}
          animate={{ clipPath: 'inset(0px 0px 0px 0px)' }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          transition={{ duration: 1.1, ease: [0.7, 0, 0.15, 1] }}
          className={cn(
            'absolute inset-0 z-10 flex items-center justify-center text-white',
            tone.fill
          )}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.95, duration: 0.5 } }}
            className="px-5"
          >
            <p className="max-w-[7em] text-[clamp(44px,12.4vw,64px)] font-semibold leading-[0.98] tracking-[-0.05em] right-sidebar:text-[clamp(72px,8.4vw,150px)]">
              {ENDING.title}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Button
                ref={takeFocus}
                onClick={onRestart}
                className={cn(tone.plain, 'h-16 gap-10 px-6 text-xl font-semibold')}
              >
                {ENDING.action}
                <ArrowRight className="h-5 w-5" aria-hidden />
              </Button>
              {side === 'fund' && (
                <a
                  href={CONCIERGE.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-sm text-[19px] font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {ENDING.talk}
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
