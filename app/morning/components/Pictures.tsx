import type { CSSProperties } from 'react';
import { cn } from '@/utils/styles';

const ink = 'var(--ra-text)',
  paper = 'var(--ra-sheet)',
  purple = 'var(--ra-ink-2)',
  light = 'var(--ra-ground-2)',
  signal = 'var(--ra-accent)';
const pen = {
  fill: paper,
  stroke: ink,
  strokeWidth: 2.1,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;
const turn = (i: number) => ({ '--i': i }) as CSSProperties;

function Face({ x = 0, coat = purple }: { x?: number; coat?: string }) {
  return (
    <g transform={`translate(${x},0)`} {...pen}>
      <path fill={coat} d="M-28 28V20Q-28 4 0 4T28 20V28Z" />
      <circle cy="-9" r="19" />
      <path d="M-19 -9Q-24 -30 0 -30T19 -9Q10 -11 5 -20Q-2 -11 -19 -9Z" fill={ink} />
      <path d="M-7 -9v2M7 -9v2M-4 -2q4 4 8 0" fill="none" />
    </g>
  );
}
function Trace({ y = 0, slow = false }: { y?: number; slow?: boolean }) {
  return (
    <path
      transform={`translate(0,${y})`}
      {...pen}
      className="ra-pic-draw"
      pathLength={1}
      fill="none"
      strokeWidth="3"
      stroke={slow ? signal : ink}
      d={
        slow
          ? 'M-45 0h6q8 -30 16 0t16 0t16 0t16 0t16 0h4'
          : 'M-45 0h5q5 -28 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0h5'
      }
    />
  );
}
function Phone() {
  return (
    <g {...pen}>
      <rect x="-19" y="-33" width="38" height="66" rx="7" fill={purple} />
      <rect x="-16" y="-30" width="32" height="59" rx="5" />
      <path d="M-5 -26h10M-5 25h10" />
      <path d="M-13 0h5l4 -12 7 24 5 -12h5" stroke={signal} strokeWidth="3" fill="none" />
    </g>
  );
}
function Calendar({ days = false }: { days?: boolean }) {
  return (
    <g {...pen}>
      <rect x="-42" y="-26" width="84" height="58" rx="6" fill={purple} />
      <path d="M-42 -12H42V26Q42 32 36 32H-36Q-42 32 -42 26Z" />
      <path d="M-24 -32v12M24 -32v12" strokeWidth="5" />
      {Array.from({ length: 28 }, (_, i) => (
        <rect
          key={i}
          x={(i % 7) * 10 - 33}
          y={Math.floor(i / 7) * 9 - 7}
          width="6"
          height="6"
          rx="1.5"
          stroke="none"
          className="ra-pic-blink"
          style={turn(Math.floor(i / 4))}
          fill={days || i === 0 || i === 27 ? signal : purple}
        />
      ))}
    </g>
  );
}
function Clock() {
  return (
    <g {...pen}>
      <circle r="29" fill={purple} />
      <circle r="24" />
      <path d="M0 -20v3M20 0h-3M0 20v-3M-20 0h3" />
      <path d="M0 0V-15" strokeWidth="4" />
      <path
        d="M0 0L14 8"
        stroke={signal}
        strokeWidth="4"
        className="ra-pic-act"
        style={{ '--from': 'rotate(-120deg)', transformOrigin: '0px 0px' } as CSSProperties}
      />
      <circle r="3" fill={signal} />
    </g>
  );
}

export function IdeaIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 128 80" aria-hidden className="ra-seq h-[90px] w-[144px] shrink-0">
      <g transform="translate(64 40)" {...pen}>
        {id === 'visits' && <Calendar />}
        {id === 'baseline' && (
          <>
            <Face x={-29} />
            <g className="ra-pic-pop">
              <Face x={29} coat={signal} />
            </g>
          </>
        )}
        {id === 'phone' && (
          <>
            <g className="ra-pic-drift">
              <Phone />
            </g>
            <path
              className="ra-pic-blink"
              d="M-28 -14q-8 14 0 28M28 -14q8 14 0 28M-36 -20q-12 20 0 40M36 -20q12 20 0 40"
              fill="none"
              stroke={signal}
            />
          </>
        )}
        {id === 'compare' && (
          <>
            <rect x="-54" y="-34" width="108" height="68" rx="10" />
            <Trace y={-15} />
            <Trace y={15} slow />
          </>
        )}
      </g>
    </svg>
  );
}

function Notebook() {
  return (
    <g {...pen}>
      <rect x="-38" y="-31" width="76" height="64" rx="6" fill={purple} />
      <rect x="-34" y="-34" width="68" height="64" rx="4" />
      <path d="M-39 -21h10M-39 -7h10M-39 7h10M-39 21h10" strokeWidth="4" />
      <circle cx="-11" cy="-18" r="6" fill={purple} />
      <path d="M1 -18H22M-19 0H22M-19 15H22" />
      <path
        d="M-8 -4v8M13 11v8"
        stroke={signal}
        strokeWidth="6"
        className="ra-pic-slide"
        style={{ '--dx': '9px', '--dy': '0px' } as CSSProperties}
      />
    </g>
  );
}
function Lock() {
  return (
    <g {...pen}>
      <g className="ra-pic-act" style={{ '--from': 'translateY(-9px)' } as CSSProperties}>
        <path d="M-17 0v-14a17 17 0 1 1 34 0v14" fill="none" strokeWidth="9" />
        <path d="M-17 0v-14a17 17 0 1 1 34 0v14" fill="none" stroke={purple} strokeWidth="5" />
      </g>
      <rect x="-29" y="-7" width="58" height="40" rx="7" />
      <path d="M-4 22l2 -9a6 6 0 1 1 4 0l2 9Z" fill={signal} />
    </g>
  );
}
function StudyPicture({ n }: { n: number }) {
  switch (n) {
    case 1:
      return (
        <>
          <Face x={-42} coat={light} />
          <Face x={42} coat={light} />
          <g className="ra-pic-pop">
            <Face coat={signal} />
          </g>
        </>
      );
    case 2:
      return (
        <>
          <g transform="translate(-21 0) rotate(-8)">
            <Phone />
          </g>
          <g transform="translate(21 6) scale(.9)">
            <Clock />
          </g>
        </>
      );
    case 3:
      return (
        <>
          <rect x="-67" y="-31" width="134" height="62" rx="10" fill={purple} />
          <rect x="-61" y="-25" width="122" height="50" rx="6" />
          <g transform="scale(1.25)">
            <Trace slow />
          </g>
        </>
      );
    case 4:
      return <Notebook />;
    case 5:
      return <Calendar days />;
    case 6:
      return (
        <>
          {[-29, 29].map((x, i) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <Phone />
              <path
                className="ra-pic-draw"
                pathLength="1"
                d={i ? 'M-7 -18h14' : 'M-7 18h14'}
                stroke={signal}
                strokeWidth="3"
              />
            </g>
          ))}
          <path d="M-6 -3h12M-6 3h12" strokeWidth="3" />
        </>
      );
    case 7:
      return (
        <>
          <Face x={-40} />
          <g transform="translate(30 0) scale(.85)">
            <rect x="-54" y="-36" width="108" height="72" rx="9" />
            <Trace y={-16} />
            <Trace slow y={16} />
          </g>
        </>
      );
    case 8:
      return <Lock />;
  }
}
export function ItemPicture({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 280 124" className="block h-auto w-full" aria-hidden>
      <ellipse cx="140" cy="109" rx="72" ry="5" fill={ink} opacity=".1" />
      <g {...pen} transform="translate(140 60) scale(1.5)">
        <StudyPicture n={n} />
      </g>
    </svg>
  );
}
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  return (
    <svg
      viewBox="-40 -40 80 80"
      aria-hidden
      className={cn('ra-seq block', className)}
      style={{ '--n': step } as CSSProperties}
    >
      <g {...pen}>
        {step === 0 && (
          <g transform="rotate(10)" className="ra-pic-drift">
            <Phone />
          </g>
        )}
        {step === 1 && (
          <>
            <Face />
            <g transform="translate(20,17) scale(.57)">
              <Clock />
            </g>
          </>
        )}
        {step === 2 && (
          <>
            <rect x="-27" y="-34" width="54" height="68" rx="5" />
            <path d="M-16 -23h32M-16 -15h22" />
            {[14, 22, 32].map((h, i) => (
              <rect
                key={i}
                className="ra-pic-pop"
                style={turn(i)}
                x={i * 13 - 17}
                y={23 - h}
                width="9"
                height={h}
                fill={purple}
              />
            ))}
          </>
        )}
        {step === 3 && (
          <>
            <path d="M-5 35V-32h10V35Z" fill={purple} />
            <path d="M-28 -28h52l12 10-12 10h-52Z" fill={signal} className="ra-pic-pulse" />
            <path d="M28 0h-52l-12 10 12 10h52Z" />
          </>
        )}
      </g>
    </svg>
  );
}
