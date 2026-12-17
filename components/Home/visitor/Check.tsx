'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/styles';

/** A plain check that draws itself once, in the colour of the text around it. */
export function Check({
  delay,
  className,
}: {
  readonly delay: number;
  readonly className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 74"
      fill="none"
      aria-hidden
      className={cn('w-[52%] overflow-visible', className)}
    >
      <motion.path
        d="M4 38 L34 68 L96 6"
        stroke="currentColor"
        strokeWidth={14}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          duration: 0.45,
          delay,
          ease: 'easeInOut',
          opacity: { duration: 0.01, delay },
        }}
      />
    </svg>
  );
}
