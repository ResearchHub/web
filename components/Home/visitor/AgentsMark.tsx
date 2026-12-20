'use client';

import { useEffect, type CSSProperties } from 'react';
import {
  motion,
  type TargetAndTransition,
  useAnimationControls,
  useReducedMotion,
} from 'framer-motion';
import { cn } from '@/utils/styles';
import type { Tone } from './side';

/** The mark is drawn on a 64 by 64 board. */
const part = (length: number) => `${(length / 64) * 100}%`;
const at = (x: number, y: number, w: number, h = w): CSSProperties => ({
  left: part(x),
  top: part(y),
  width: part(w),
  height: part(h),
});

/** One look round: left, right, back, then a blink, in seconds. */
const MOMENTS = [0, 1.2, 1.5, 2.6, 3, 4.1, 4.4, 5.2, 5.3, 5.4, 6];
const LOOK: TargetAndTransition = {
  x: ['0%', '0%', '-70%', '-70%', '70%', '70%', '0%', '0%', '0%', '0%', '0%'],
  scaleY: [1, 1, 1, 1, 1, 1, 1, 1, 0.1, 1, 1],
  transition: {
    duration: 6,
    times: MOMENTS.map((moment) => moment / 6),
    repeat: Infinity,
    ease: 'easeInOut',
  },
};

const SQUARE = 'absolute transition-colors duration-700';

/**
 * The AI agent, as squares: a square face whose eyes look round and blink,
 * with a small square above it. Still for people who ask for less motion.
 */
export function AgentsMark({
  tone,
  className,
}: {
  readonly tone: Tone;
  readonly className?: string;
}) {
  const eyes = useAnimationControls();
  const calm = useReducedMotion();
  // Started here, since what is on the page from the start skips its first animation.
  useEffect(() => {
    if (calm) return;
    void eyes.start(LOOK);
    return () => eyes.stop();
  }, [eyes, calm]);

  return (
    <span
      aria-hidden
      className={cn(
        'relative block h-12 w-12 shrink-0 right-sidebar:h-16 right-sidebar:w-16',
        className
      )}
    >
      <span style={at(28, 0, 8)} className={cn(SQUARE, tone.fill)} />
      <span style={at(6, 14, 52, 50)} className={cn(SQUARE, tone.fill)} />
      <motion.span animate={eyes} style={at(19, 32, 9)} className="absolute bg-white" />
      <motion.span animate={eyes} style={at(36, 32, 9)} className="absolute bg-white" />
    </span>
  );
}
