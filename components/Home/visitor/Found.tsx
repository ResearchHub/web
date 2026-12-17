'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/styles';
import { Amounts } from './Amounts';
import type { Candidate } from './examples';
import { BOX, type Box } from './shapes';
import { useVisitor } from './side';

/** After the squares have arrived, the line draws, then the box shows. */
const LINE_AT = 1.15;
const BOX_AT = 1.5;

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(most, value));

/**
 * A box on the field that says what a square is: a researcher, for a funder,
 * or an RFP, for a scientist, and how well it fits; and a line to it from
 * that square. It starts on the best fit; pointing at another square moves
 * the line there and shows what that one is.
 */
export function Found({ found, anchor }: { readonly found: Candidate; readonly anchor: Box }) {
  const { tone } = useVisitor();
  const box = useRef<HTMLDivElement>(null);
  // Where the box ends, in percent of the square, so the line can meet its side.
  const [bottom, setBottom] = useState(BOX.top + 50);
  // Once the box has shown, the line follows the pointer at once.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = box.current;
    const square = element?.parentElement;
    if (!element || !square) return;
    const measure = new ResizeObserver(() => {
      setBottom(((element.offsetTop + element.offsetHeight) / square.offsetHeight) * 100);
    });
    measure.observe(element);
    return () => measure.disconnect();
  }, []);

  // The line runs from the square's nearest edge to the nearest point of the box.
  const toX = between(anchor.left + anchor.width / 2, BOX.left, 100);
  const toY = between(anchor.top + anchor.height / 2, BOX.top + 3, bottom - 3);
  const fromX = between(toX, anchor.left, anchor.left + anchor.width);
  const fromY = between(toY, anchor.top, anchor.top + anchor.height);

  return (
    <>
      <motion.svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        className="pointer-events-none absolute inset-0 z-[2] h-full w-full overflow-visible"
      >
        {/* It grows from the square to the box, by its end point. */}
        <motion.line
          key={`${fromX}-${fromY}`}
          x1={fromX}
          y1={fromY}
          vectorEffect="non-scaling-stroke"
          style={{ strokeWidth: 'max(2px, 0.6cqmin)' }}
          className={cn('transition-colors duration-700', tone.stroke)}
          initial={{ x2: fromX, y2: fromY }}
          animate={{
            x2: toX,
            y2: toY,
            transition: ready
              ? { duration: 0.2, ease: 'easeOut' }
              : { delay: LINE_AT, duration: 0.35, ease: 'easeOut' },
          }}
        />
      </motion.svg>
      <motion.div
        ref={box}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: BOX_AT, duration: 0.4 } }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        onAnimationComplete={() => setReady(true)}
        style={{ left: `${BOX.left}%`, top: `${BOX.top}%`, right: '0%' }}
        className={cn(
          'pointer-events-none absolute z-[2] border-[0.6cqmin] bg-white p-[max(3.4cqmin,8px)] text-navy',
          tone.border
        )}
      >
        <p
          className={cn(
            'text-[max(8cqmin,20px)] font-semibold leading-none tracking-[-0.04em]',
            tone.ink
          )}
        >
          {found.fit}% fit
        </p>
        <p className="mt-[2.6cqmin] line-clamp-3 text-[max(4.4cqmin,12.5px)] font-semibold leading-[1.15] tracking-[-0.02em]">
          {found.name}
        </p>
        <ul className="mt-[1.4cqmin] text-[max(3.7cqmin,11px)] leading-[1.35] text-navy/70">
          {found.lines.map((line) => (
            <li key={line}>
              <Amounts text={line} />
            </li>
          ))}
        </ul>
      </motion.div>
    </>
  );
}
