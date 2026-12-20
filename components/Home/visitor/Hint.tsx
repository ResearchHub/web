'use client';

import { useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/utils/styles';
import { TONES, VisitorContext } from './side';

/** How long the card waits before closing, so the pointer can cross to it. */
const LINGER = 150;

/** The least room kept between the card and the page's right edge. */
const EDGE = 20;

/** The fixed header's height and a little more: the card never reaches under it. */
const CLEAR_TOP = 64 + 12;

/** The card's gap above what it opens from (`mb-2`). */
const GAP = 8;

/**
 * Words that open a small card about them: on hover, on focus, or on a tap.
 * The card looks like the box a square opens on the field: white, a thick
 * border in the page's colour, a heading in that colour. It opens just
 * above the words, from their left edge, or with `aboveParent` above the
 * nearest positioned parent (a list), from its left edge, so it covers none of
 * the list, or with `centred` centred over the words. It narrows where the
 * page ends. Off /start, where no visitor has picked a side, it is the
 * funder's blue.
 */
export function Hint({
  label,
  title,
  children,
  aboveParent = false,
  centred = false,
  onColour = false,
  className,
  panelClassName,
}: {
  readonly label: ReactNode;
  readonly title: ReactNode;
  readonly children: ReactNode;
  /** Open above the nearest positioned parent rather than above the words. */
  readonly aboveParent?: boolean;
  /** Centred over the words rather than from their left edge. */
  readonly centred?: boolean;
  /** Set on the square's colour: the dotted underline in white. */
  readonly onColour?: boolean;
  readonly className?: string;
  readonly panelClassName?: string;
}) {
  const tone = useContext(VisitorContext)?.tone ?? TONES.fund;
  const id = useId();
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const words = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    const from = aboveParent ? words.current?.offsetParent : words.current;
    const box = from?.getBoundingClientRect();
    if (box) {
      const middle = box.left + box.width / 2;
      setRoom({
        width: centred
          ? 2 * Math.min(middle - EDGE, window.innerWidth - middle - EDGE)
          : window.innerWidth - box.left - EDGE,
        height: box.top - GAP - CLEAR_TOP,
      });
    }
    setOpen(true);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), LINGER);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  return (
    <span
      ref={words}
      className={cn(!aboveParent && 'relative', 'flex min-w-0', className)}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onFocus={show}
        onBlur={hide}
        onClick={show}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        className={cn(
          'flex min-w-0 items-center gap-2.5 rounded-sm text-left underline decoration-dotted underline-offset-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current',
          onColour ? 'decoration-white/60' : 'decoration-navy/30'
        )}
      >
        {label}
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            // Where the window is short, a long card scrolls rather than reach under the header.
            style={room ? { maxWidth: room.width, maxHeight: room.height } : undefined}
            className={cn(
              'absolute bottom-full z-30 mb-2 block overflow-y-auto overscroll-contain border-[3px] bg-white p-4 text-navy',
              centred ? 'left-1/2 -translate-x-1/2' : 'left-0',
              tone.border,
              panelClassName
            )}
          >
            <span
              className={cn(
                'block text-[22px] font-semibold leading-none tracking-[-0.04em]',
                tone.ink
              )}
            >
              {title}
            </span>
            <span className="mt-3 block text-[13.5px] font-normal leading-[1.4]">{children}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
