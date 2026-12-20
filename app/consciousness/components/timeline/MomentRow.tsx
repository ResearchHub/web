import Image from 'next/image';
import {
  Brain,
  CircleAlert,
  Lightbulb,
  MessagesSquare,
  Microscope,
  Scale,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { cn } from '@/utils/styles';
import type { Moment } from '../../data/content';
import { Refs } from '../Refs';

/** How each moment moved the field: an icon and a short label. */
export const KIND = {
  approach: { Icon: Microscope, tone: 'text-[var(--o-white)]', label: 'An approach' },
  problem: { Icon: CircleAlert, tone: 'text-[var(--o-white)]', label: 'A problem' },
  argument: { Icon: MessagesSquare, tone: 'text-[var(--o-white)]', label: 'An argument' },
  theory: { Icon: Lightbulb, tone: 'text-[var(--o-white)]', label: 'A theory' },
  objection: { Icon: ThumbsDown, tone: 'text-[var(--o-ice)]', label: 'An objection' },
  finding: { Icon: Brain, tone: 'text-[var(--o-white)]', label: 'A finding' },
  evidence: { Icon: ThumbsUp, tone: 'text-[var(--o-gold)]', label: 'Evidence' },
  test: { Icon: Scale, tone: 'text-[var(--o-white)]', label: 'A test' },
} as const;

/** Face, name and kind of a moment. */
export function MomentFace({ m, size = 56 }: { m: Moment; size?: number }) {
  const side = KIND[m.kind];
  return (
    <div className="o-tl-face flex items-center gap-3">
      {m.person.photo ? (
        <Image
          src={m.person.photo.src}
          alt=""
          width={size}
          height={size}
          style={{ width: size, height: size }}
          className="o-tl-photo shrink-0 rounded-full object-cover ring-1 ring-[color:var(--o-line-2)] grayscale-[35%] transition-[filter] duration-500 group-hover:grayscale-0"
        />
      ) : (
        <span
          aria-hidden
          style={{ width: size, height: size }}
          className={cn(
            'flex shrink-0 items-center justify-center rounded-full bg-[rgb(var(--o-text-rgb)/0.06)] ring-1 ring-[color:var(--o-line-2)]',
            side.tone
          )}
        >
          <side.Icon strokeWidth={1.75} className="h-6 w-6" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] text-[var(--o-text)]">{m.person.name}</span>
        <span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[12px] text-[var(--o-mute)]">
          {m.person.photo && (
            <side.Icon aria-hidden strokeWidth={2} className={cn('h-3.5 w-3.5', side.tone)} />
          )}
          {side.label}
        </span>
      </span>
    </div>
  );
}

/** What happened, and where it was published. */
export function MomentText({ m }: { m: Moment }) {
  return (
    <>
      <p className="mt-3 text-[14px] leading-[1.5] text-[var(--o-soft)] tablet:text-[14.5px]">
        <span className="sr-only">{m.year}: </span>
        {m.text}
      </p>
      <p className="mt-2 text-[12.5px] text-[var(--o-mute)]">
        {m.cite}
        <Refs ids={m.sources} />
      </p>
    </>
  );
}

/**
 * One moment on the axis. Each card spans two of the row's half-card
 * columns, above or below the axis in turn. Cards on each side
 * share a top line, so faces and text align across moments; above the axis
 * the stem runs from the card down to the dot. The dot sits on the axis with
 * the year on its far side.
 */
function MomentItem({ m, i }: { m: Moment; i: number }) {
  const side = KIND[m.kind];
  const above = i % 2 === 0;
  return (
    <li
      data-moment={i}
      data-year={m.year}
      style={
        {
          '--i': i,
          gridColumn: `${i + 1} / span 2`,
          gridRow: above ? 1 : 3,
        } as React.CSSProperties
      }
      className={cn(
        'o-tl-item group relative flex w-[256px] snap-start flex-col tablet:w-[300px]',
        above ? 'self-stretch' : 'self-start'
      )}
    >
      {/* Stem, dot and year, in the axis row. */}
      <span
        aria-hidden
        className={cn(
          'o-tl-node pointer-events-none absolute left-7 flex w-0 flex-col items-center',
          above ? 'top-full' : 'bottom-full flex-col-reverse'
        )}
      >
        <span className={cn('block h-8 w-px', !above && 'bg-[var(--o-line-2)]')} />
        <span
          className={cn(
            'o-tl-dot block h-3 w-3 shrink-0 rounded-full bg-current ring-[5px] ring-[var(--o-ink)] transition-transform duration-300 group-hover:scale-125',
            side.tone
          )}
        />
        <span
          className={cn(
            'o-serif whitespace-nowrap text-[17px] leading-none text-[var(--o-soft)] transition-colors duration-300 group-hover:text-[var(--o-text)]',
            above ? 'mt-2.5' : 'mb-2.5'
          )}
        >
          {m.year}
        </span>
      </span>

      <MomentFace m={m} />
      <div className="o-tl-body">
        <MomentText m={m} />
      </div>
      {/* Above the axis, cards share a top line; the stem runs down to it. */}
      {above && (
        <span aria-hidden className="o-tl-body relative min-h-0 flex-1">
          <span className="absolute -bottom-8 left-7 top-3 w-px -translate-x-1/2 bg-[var(--o-line-2)]" />
        </span>
      )}
    </li>
  );
}

/**
 * The row itself: a grid of half-card columns with the axis in its middle
 * row, from the first dot to the last. Moments alternate above and below
 * it, each starting half a card after the last.
 */
export function MomentRow({ moments }: { moments: Moment[] }) {
  return (
    <ol className="relative grid w-max auto-cols-[var(--c)] grid-rows-[auto_76px_auto] [--c:144px] tablet:[--c:166px]">
      <li
        aria-hidden
        role="presentation"
        style={{ gridColumn: `1 / ${moments.length + 2}`, gridRow: 2 }}
        className="relative"
      >
        <span className="o-tl-line absolute left-7 right-[calc(2*var(--c)-1.75rem)] top-1/2 block h-px bg-[var(--o-line-2)]" />
      </li>
      {moments.map((m, i) => (
        <MomentItem key={`${m.year}-${m.cite}`} m={m} i={i} />
      ))}
    </ol>
  );
}
