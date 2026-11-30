import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * One small picture for each step of the timeline under "How to apply", in
 * the page's own line: pale strokes, with the part that matters in the
 * step's colour (`color`), which glows on and off in turn along the track
 * where motion is welcome (`k-sg-blink`).
 */

const LINE = {
  fill: 'none',
  stroke: 'var(--k-text)',
  strokeOpacity: 0.62,
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** A letter, posted: a sheet with its lines, and an arrow up and out. */
function Posted({ accent }: { accent: ReactNode }) {
  return (
    <>
      <path d="M12 12H38Q41 12 41 15V49Q41 52 38 52H12Q9 52 9 49V15Q9 12 12 12Z" {...LINE} />
      <path d="M16 22H34M16 29H34M16 36H27" {...LINE} strokeOpacity={0.34} />
      {accent}
    </>
  );
}

/** Read and weighed: a balance, with the letter in one pan. */
function Weighed({ accent }: { accent: ReactNode }) {
  return (
    <>
      <path d="M32 13V51M22 52H42M12 19H52" {...LINE} />
      <path d="M12 19L6 35M12 19L18 35M5 35Q12 44 19 35" {...LINE} />
      <path d="M52 19L46 39M52 19L58 39M45 39Q52 48 59 39" {...LINE} />
      {accent}
    </>
  );
}

/** Questions, then a decision: a question asked, and a tick. */
function Decided({ accent }: { accent: ReactNode }) {
  return (
    <>
      <path
        d="M12 10H42Q47 10 47 15V31Q47 36 42 36H25L15 45V36H12Q7 36 7 31V15Q7 10 12 10Z"
        {...LINE}
      />
      <path d="M22 20Q22 16 27 16Q32 16 32 20Q32 23 27 25V27" {...LINE} />
      <circle cx={27} cy={31} r={1.2} fill="var(--k-text)" fillOpacity={0.7} />
      {accent}
    </>
  );
}

/** A study is funded: a flask, filled and warm. */
function Funded({ accent }: { accent: ReactNode }) {
  return (
    <>
      {accent}
      <path d="M25 10H39M28 10V25L16 46Q13 53 21 53H43Q51 53 48 46L36 25V10" {...LINE} />
    </>
  );
}

/** The picture for step `step` (0 to 3) of the timeline. */
export function TimelineIcon({
  step,
  color,
  className,
}: {
  step: number;
  color: string;
  className?: string;
}) {
  // Its turn along the track, and a soft halo so the cooler colours still read on the dark.
  const glow = { '--i': step, filter: `drop-shadow(0 0 4px ${color})` } as CSSProperties;
  const accentLine = { ...LINE, stroke: color, strokeOpacity: 1, strokeWidth: 2.2 };
  const pictures = [
    <Posted
      key="posted"
      accent={
        <path className="k-sg-blink" style={glow} d="M53 40V14M46 21L53 14L60 21" {...accentLine} />
      }
    />,
    <Weighed
      key="weighed"
      accent={
        <g className="k-sg-blink" style={glow}>
          <rect x={47} y={30} width={10} height={8} rx={1.5} {...accentLine} />
          <circle cx={32} cy={13} r={2.6} fill={color} />
        </g>
      }
    />,
    <Decided
      key="decided"
      accent={
        <g className="k-sg-blink" style={glow}>
          <circle cx={48} cy={45} r={10} fill="var(--k-night)" stroke={color} strokeWidth={2} />
          <path d="M43.5 45L47 48.5L53 41.5" {...accentLine} />
        </g>
      }
    />,
    <Funded
      key="funded"
      accent={
        <g className="k-sg-blink" style={glow}>
          <path
            d="M21.5 37H42.5L48 46Q51 53 43 53H21Q13 53 16 46Z"
            fill={color}
            fillOpacity={0.28}
          />
          <path d="M21.5 37H42.5" {...accentLine} />
          <circle cx={29} cy={45} r={1.8} fill={color} />
          <circle cx={36} cy={42} r={1.3} fill={color} />
        </g>
      }
    />,
  ];
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('block', className)}>
      {pictures[step]}
    </svg>
  );
}
