'use client';

import { useState, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/utils/styles';
import { AMOUNT } from '../OpenFundingCard';
import { Check } from './Check';
import { DECIDE, PLACES, REVIEWERS } from './content';
import { dollars } from './examples';
import { Found } from './Found';
import { candidateAt } from './candidates';
import {
  amountsFor,
  boxesAt,
  cutAt,
  FIELD,
  FIELD_GAP,
  fieldCell,
  PICKED_CELLS,
  SHAPES,
  type Shape,
} from './shapes';
import { useVisitor } from './side';

const MOVE = { duration: 0.9, ease: [0.65, 0, 0.15, 1] } as const;
const FOLLOW = { duration: 0.18, ease: 'easeOut' } as const;

/** Words on the colour wait until the pieces have arrived. */
const ARRIVE = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.4, delay: 0.75 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
} as const;

const LABEL = 'text-[5.4cqmin] font-semibold leading-[1.08] tracking-[-0.03em] text-white';

/**
 * The one square: blue for a funder's budget, green for a scientist's work. It
 * is whole, then cut in three (or, for a prize, stood up as a podium) or found
 * among many (with a box that says what it is), then reviewed twice, then
 * whole again. While it is cut, the pointer moves the cut and the amounts
 * follow; on the field, pointing at a square shows what that one is.
 */
export function Square({
  step,
  onDecide,
  children,
}: {
  readonly step: number;
  readonly onDecide: () => void;
  /** The prompt, shown in the square while it is whole. */
  readonly children?: ReactNode;
}) {
  const { side, tone, rfp, open, kind } = useVisitor();
  const pieces = side === 'fund' ? rfp.plan : rfp.proposal;
  // A new example starts at its own cut.
  const [moved, setMoved] = useState<{ id: string; cut: typeof pieces.cut } | null>(null);
  const cut = moved?.id === `${side}-${rfp.id}` ? moved.cut : pieces.cut;
  const [held, setHeld] = useState(false);
  // The field's square under the pointer, if any.
  const [pointed, setPointed] = useState<number | null>(null);
  const planned = SHAPES[side][step];
  // A funder's prize plan is a podium rather than a cut.
  const shape: Shape =
    planned === 'split' && side === 'fund' && kind === 'prize' ? 'podium' : planned;
  const cutting = shape === 'split';
  const labelled = cutting || shape === 'podium';
  const labels = shape === 'podium' ? PLACES : pieces.labels;
  const amounts =
    shape === 'podium'
      ? rfp.asPrize.amounts
      : pieces.budget == null
        ? null
        : amountsFor(cut, pieces.budget);
  const onField = shape === 'field';
  const top = side === 'fund' ? rfp.researcher : rfp.rfp;
  const shown = pointed ?? PICKED_CELLS[0];
  const found = onField ? (candidateAt(shown, side, rfp, open) ?? top) : top;
  const last = step === SHAPES[side].length - 1;
  const total = side === 'fund' ? rfp.plan.budget : rfp.award.amount;
  const figure = dollars(total);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (!cutting) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    setHeld(true);
    setMoved({
      id: `${side}-${rfp.id}`,
      cut: cutAt((event.clientX - left) / width, (event.clientY - top) / height),
    });
  };

  return (
    <div
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={() => {
        setHeld(false);
        setPointed(null);
      }}
      className="absolute inset-0 isolate [container-type:size]"
    >
      <motion.div
        aria-hidden
        initial={false}
        animate={{ opacity: shape === 'field' ? 1 : 0 }}
        transition={{ duration: 0.5, delay: shape === 'field' ? 0.55 : 0 }}
        style={{ gap: `${FIELD_GAP}%`, gridTemplateColumns: `repeat(${FIELD}, 1fr)` }}
        className="absolute inset-0 grid"
      >
        {Array.from({ length: FIELD * FIELD }, (_, i) => (
          <span
            key={i}
            onPointerEnter={onField ? () => setPointed(i) : undefined}
            className={cn(
              'transition-[background-color,opacity] duration-300',
              // A weaker fit, pointed at, is a paler version of a picked one.
              onField && pointed === i ? cn(tone.fill, 'opacity-50') : tone.pale
            )}
          />
        ))}
      </motion.div>

      {boxesAt(shape, cut).map(({ left, top, width, height }, i) => (
        <motion.div
          key={i}
          initial={false}
          animate={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
          transition={cutting && held ? FOLLOW : MOVE}
          onPointerEnter={onField ? () => setPointed(PICKED_CELLS[i]) : undefined}
          className={cn(
            'absolute overflow-hidden transition-colors duration-700',
            i === 0 && 'z-[1]',
            // The scientists' half of the review is paler than the AI's.
            shape === 'halves' && i > 0 ? tone.pale : tone.fill
          )}
        >
          <AnimatePresence>
            {labelled && (
              <motion.div
                key={`${side}-${rfp.id}-${shape}`}
                {...ARRIVE}
                className={cn(LABEL, 'absolute inset-0 flex flex-col justify-between p-[4.4cqmin]')}
              >
                <span>{labels[i]}</span>
                {amounts && (
                  <span className={cn(AMOUNT, 'tracking-[-0.04em]')}>{dollars(amounts[i])}</span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      ))}

      <AnimatePresence initial={false}>
        {step === 0 && children && (
          <motion.div key="ask" {...ARRIVE} className="absolute inset-0 z-[2] p-[6.4cqmin]">
            {children}
          </motion.div>
        )}
        {onField && (
          <Found key={`found-${side}-${rfp.id}`} found={found} anchor={fieldCell(shown)} />
        )}
        {shape === 'halves' && (
          <motion.div
            key="review"
            {...ARRIVE}
            className="absolute inset-0 z-[2] grid grid-cols-2 gap-x-[1.6%]"
          >
            {REVIEWERS.map((who, i) => (
              <div
                key={who}
                className={cn(
                  LABEL,
                  'flex flex-col justify-between p-[4.4cqmin]',
                  i === 1 && tone.onPale
                )}
              >
                <span>{who}</span>
                <Check delay={0.9 + i * 0.7} className="w-[24cqmin] self-center pb-[12cqmin]" />
                <span aria-hidden />
              </div>
            ))}
          </motion.div>
        )}
        {last && (
          <motion.button
            key={`decide-${side}-${rfp.id}`}
            {...ARRIVE}
            type="button"
            onClick={onDecide}
            className={cn(
              'group absolute inset-0 z-[2] flex flex-col justify-between p-[6.4cqmin] text-left font-semibold leading-[0.96] tracking-[-0.05em] text-white transition-colors focus-visible:outline-none focus-visible:ring-4',
              tone.fillHover,
              tone.ring
            )}
          >
            <span>
              <span
                className={cn(
                  AMOUNT,
                  'block tracking-[-0.06em]',
                  figure.length > 8 ? 'text-[11.5cqmin]' : 'text-[14cqmin]'
                )}
              >
                {figure}
              </span>
              {side === 'need_funding' && rfp.award.word && (
                <span className="mt-[1cqmin] block text-[6cqmin] tracking-[-0.03em] opacity-80">
                  {rfp.award.word}
                </span>
              )}
            </span>{' '}
            <span className="flex items-center justify-between text-[15cqmin]">
              {DECIDE[side]}
              <ArrowRight
                aria-hidden
                strokeWidth={1.9}
                className="h-[13cqmin] w-[13cqmin] transition-transform duration-300 group-hover:translate-x-[1.6cqmin] motion-reduce:transition-none"
              />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
