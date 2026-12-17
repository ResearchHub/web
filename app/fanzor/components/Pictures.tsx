import type { CSSProperties } from 'react';
import { cn } from '@/utils/styles';

/* A single set of inks for the milestone, question and timeline illustrations. */
const EDGE = 'color-mix(in srgb, var(--fz-sheet-ink) 88%, var(--fz-sheet))';
const OUT = {
  fill: 'none',
  stroke: EDGE,
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
/** A lighter line, for a crease, a strand or a seam inside a shape. */
const FINE = { ...OUT, strokeWidth: 1.5, strokeOpacity: 0.45 } as const;

/** Paper, the second ink at two strengths and at full, and the accent. */
const PAPER = 'var(--fz-sheet)';
const TINT = 'color-mix(in srgb, var(--fz-ink-2) 22%, var(--fz-sheet))';
const TONE = 'color-mix(in srgb, var(--fz-ink-2) 52%, var(--fz-sheet))';
const SECOND = 'var(--fz-ink-2)';
const LIT = 'var(--fz-accent)';
const GREY = 'color-mix(in srgb, var(--fz-sheet-ink) 16%, var(--fz-sheet))';
/** The shaded side of a shape, laid over its fill. */
const SHADE = 'color-mix(in srgb, var(--fz-sheet-ink) 11%, transparent)';
/** What the format's own marks are coloured (the timeline's track). */
const MARK = 'var(--fz-mark)';
const SHADOW = 'rgb(var(--fz-text-rgb) / 0.11)';

/** The flask of the timeline's last step: its outline, and what its filling is cut to. */
const FLASK = 'M27.6 10H36.4V24.6L49.6 47Q53 55 44.6 55H19.4Q11 55 14.4 47L27.6 24.6Z';

/**
 * A part that acts: its loop starts from how it was before (`from`, a CSS
 * transform) and comes to where it is drawn. `at` is the point it turns
 * about, in the drawing's units.
 */
const act = (from: string, at?: [number, number]) => ({
  className: 'fz-pic-act',
  style: {
    '--from': from,
    ...(at ? { transformOrigin: `${at[0]}px ${at[1]}px` } : {}),
  } as CSSProperties,
});
const AFTER = { className: 'fz-pic-after' } as const;
/**
 * What the pictures share: the soft glow, and the shapes a few of them are
 * cut to. `page.tsx` mounts it once, above every section; each picture
 * refers to them by id.
 */
export function PictureDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <radialGradient id="fz-glow">
          <stop offset="0" stopColor="var(--fz-accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--fz-accent)" stopOpacity="0" />
        </radialGradient>
        {/* The inside of the timeline's flask: what fills it is cut to it. */}
        <clipPath id="fz-flask">
          <path d={FLASK} />
        </clipPath>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#fz-glow)" />
);

/** The soft shadow a picture's object stands on: in the list, and in the row. */
const Floor = ({ x, w, y = 108 }: { x: number; w: number; y?: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={4} fill={SHADOW} />
);
const RowFloor = ({ x, w, y = 75.6 }: { x: number; w: number; y?: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={2.6} fill={SHADOW} />
);

/** A thick line with the outline round it: a stem, a handle, a post. */
const Limb = ({ d, fill, w = 5 }: { d: string; fill: string; w?: number }) => (
  <>
    <path d={d} {...OUT} strokeWidth={w + 4.4} />
    <path d={d} {...OUT} stroke={fill} strokeWidth={w} />
  </>
);

// The same two inks as the model. Overlapping loops make a folded ribbon.
function Fold({ fill }: { fill: string }) {
  return (
    <g>
      <path d="M-38 5Q-26 -32 -10 -21T4 11Q16 27 24 3L38 -8" {...OUT} strokeWidth={9} />
      <path
        d="M-38 5Q-26 -32 -10 -21T4 11Q16 27 24 3L38 -8"
        {...OUT}
        stroke={fill}
        strokeWidth={4.5}
      />
      {[-1, 0, 1].map((i) => (
        <g key={i} transform={`translate(${i * 17} 0) rotate(${i * 9 - 23})`}>
          <path d="M-4 -24Q13 -24 14 0T4 24L-5 24Q2 11 0 -5T-9 -22Z" {...OUT} fill={fill} />
          <path d="M-3 -22Q13 -17 10 7L4 22H-3Q1 -2 -5 -12Z" fill={SHADE} />
        </g>
      ))}
      <path
        d="M-32 11C-49 -12 -11 4 -7 -3C-2 -10 17 -9 30 -18Q43 -23 36 -5C30 9 8 1 1 7C-5 13 -21 17 -32 11Z"
        {...OUT}
        fill={fill}
      />
      <path
        d="M-30 5Q-13 7 1 0L30 -13"
        {...OUT}
        stroke={PAPER}
        strokeOpacity={0.6}
        strokeWidth={1.8}
      />
    </g>
  );
}

function Helix() {
  return (
    <g>
      {Array.from({ length: 4 }, (_, i) => (
        <g key={i} transform={`translate(${i * 52} 0)`}>
          {[-2, -1, 0, 1, 2].map((j) => {
            const y = 17 * Math.cos((j * Math.PI) / 6);
            return (
              <path
                key={j}
                d={`M${26 + j * 8} ${-y}v${y * 2}`}
                {...OUT}
                strokeWidth={4.4}
                stroke={MARK}
              />
            );
          })}
          <Limb d="M0 0C19 28 33 28 52 0" w={6} fill={TONE} />
          <Limb d="M0 0C19 -28 33 -28 52 0" w={6} fill={SECOND} />
        </g>
      ))}
    </g>
  );
}

function Lens({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Limb d={`M${r * 0.64} ${r * 0.64}l${r} ${r}`} w={r * 0.34} fill={MARK} />
      <circle r={r} {...OUT} fill={PAPER} fillOpacity={0.3} strokeWidth={8} />
      <circle r={r} {...OUT} stroke={TONE} strokeWidth={3.5} />
      <path
        d={`M${-0.66 * r} 0Q${-0.6 * r} ${-0.58 * r} 0 ${-0.68 * r}`}
        {...OUT}
        stroke={PAPER}
        strokeWidth={r * 0.125}
      />
    </g>
  );
}

function Fusion() {
  return (
    <>
      <Floor x={139} w={160} y={111} />
      <g transform="translate(140 60) rotate(-14)">
        <g {...AFTER}>
          <Limb d="M-29 -2Q-6 24 3 5T26 4" fill={LIT} />
        </g>
        <g {...act('translate(-23px,-6px) rotate(-10deg)')}>
          <g transform="translate(-48 -7) rotate(19) scale(1.38)">
            <Fold fill={SECOND} />
          </g>
        </g>
        <g {...act('translate(22px,5px) rotate(10deg)')}>
          <g transform="translate(44 8) rotate(-17) scale(1.1)">
            <Fold fill={LIT} />
          </g>
        </g>
      </g>
      <path
        d="M132 13L137 25M145 9L144 23M157 18L151 27"
        {...OUT}
        {...AFTER}
        stroke={LIT}
        strokeWidth={3}
      />
    </>
  );
}

function Guide() {
  return (
    <>
      <g transform="translate(36 82)">
        <Helix />
      </g>
      <g {...act('translate(-62px,-10px)')}>
        <g transform="translate(141 43) rotate(-9) scale(1.16)">
          <Fold fill={SECOND} />
        </g>
        <path
          d="M103 51Q90 48 92 33C94 21 79 24 81 36Q84 51 98 59Q109 65 120 73H158"
          {...OUT}
          stroke={LIT}
          strokeWidth={5.5}
        />
      </g>
      <g {...AFTER}>
        <path d="M126 73V94M140 73V90M154 73V94" {...OUT} strokeWidth={5} stroke={LIT} />
        <path d="M118 102V107H162V102" {...OUT} stroke={LIT} />
      </g>
    </>
  );
}

function InspectSite() {
  return (
    <>
      <g transform="translate(32 81) rotate(-11)">
        <Helix />
      </g>
      <g {...AFTER}>
        <Glow x={139} y={60} r={38} />
        <path d="M130 57L135 77M143 40L148 60" {...OUT} stroke={LIT} strokeWidth={7} />
        <circle cx={139} cy={60} r={8} {...OUT} fill={LIT} />
      </g>
      <g {...act('translate(-57px,7px)')}>
        <Lens x={137} y={56} r={33} />
      </g>
    </>
  );
}

export function ItemPicture({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 280 124" className="block h-auto w-full" aria-hidden>
      {n === 1 ? <Fusion /> : n === 2 ? <Guide /> : <InspectSite />}
    </svg>
  );
}

function Registration() {
  return (
    <g>
      <RowFloor x={64} w={54} />
      <rect x={39} y={11} width={48} height={60} rx={5} {...OUT} fill={TONE} />
      <rect x={44} y={16} width={38} height={49} rx={2} {...OUT} fill={PAPER} strokeWidth={1.6} />
      <path d="M52 13H58A5 5 0 0 1 68 13H74V21H52Z" {...OUT} fill={SECOND} />
      <path d="M51 30H74M51 37H69M51 44H61" {...FINE} />
      <path
        d="M55 52L62 59L78 40"
        {...OUT}
        pathLength={1}
        className="fz-pic-draw"
        stroke={LIT}
        strokeWidth={4}
      />
    </g>
  );
}
function Search() {
  return (
    <g>
      <RowFloor x={65} w={70} />
      <g transform="translate(60 36) rotate(-18) scale(.88)">
        <Fold fill={SECOND} />
      </g>
      <g {...act('translate(-21px,5px)')}>
        <Lens x={69} y={33} r={21} />
      </g>
    </g>
  );
}
function Cut() {
  return (
    <g>
      <g transform="translate(17 48) scale(.45)">
        <Helix />
      </g>
      <g transform="translate(65 33)">
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <g {...act('rotate(-29deg)')}>
              <path d="M-8 -13L3 0L4 29L-2 21L-3 0L-11 -10Z" {...OUT} fill={PAPER} />
              <circle cx={-11} cy={-16} r={7} {...OUT} stroke={LIT} strokeWidth={5} />
            </g>
          </g>
        ))}
        <circle r={3.4} {...OUT} fill={TONE} />
        <path d="M-11 28L-17 35M0 32V40M11 28L17 35" {...OUT} {...AFTER} stroke={LIT} />
      </g>
    </g>
  );
}
function Publish() {
  return (
    <g>
      <RowFloor x={65} w={80} />
      <path d="M20 19H109V66H20Z" {...OUT} fill={SECOND} />
      <path
        d="M64 22Q47 10 25 15V59Q50 56 64 65Q84 56 104 59V15Q79 10 64 22Z"
        {...OUT}
        fill={PAPER}
      />
      <path
        d="M64 22V64M33 26L54 29M33 35L54 38M33 44L47 46M73 29L95 26M73 38L95 35M73 46L91 44"
        {...FINE}
      />
      <g {...act('scale(0.05)', [87, 52])}>
        <circle cx={87} cy={52} r={14} {...OUT} fill={LIT} />
        <path d="M87 60V43L80 50M87 43L94 50" {...OUT} stroke={PAPER} strokeWidth={3} />
      </g>
    </g>
  );
}
export function IdeaIcon({ id }: { id: string }) {
  const pictures: Record<string, React.ReactNode> = {
    protocol: <Registration />,
    protein: <Search />,
    cut: <Cut />,
    report: <Publish />,
  };
  return (
    <svg viewBox="0 0 128 80" aria-hidden className="fz-seq h-[80px] w-[122px] shrink-0">
      {pictures[id]}
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

const STEP = { ...OUT, strokeWidth: 2.2 } as const;

/**
 * The picture for step `step` (0 to 3) of the timeline: an application
 * sent, weighed, decided on, and work funded. Each has one small motion,
 * played in turn along the track, and the mark colour on the part that
 * changes. These four are a set that may stay where a step's words match
 * its picture; redraw any step whose words say something else, in the same
 * hand.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const pictures = [
    // Sent: a sheet lifts, and an arrow rises beside it.
    <g key="sent">
      <ellipse cx={26} cy={58.4} rx={17} ry={2.4} fill={SHADOW} />
      <g {...act('translate(0px, 5px)')}>
        <rect x={10} y={10} width={32} height={42} rx={4} {...STEP} fill={PAPER} />
        <path d="M17 21H35M17 29H35M17 37H28" {...FINE} strokeWidth={1.8} />
      </g>
      <g {...AFTER}>
        <g {...act('translate(0px, 10px)')}>
          <path d="M53 44V16M45.5 23.5L53 16L60.5 23.5" {...STEP} stroke={MARK} strokeWidth={3} />
        </g>
      </g>
    </g>,
    // Weighed: the application lands in one pan of a balance, and the beam tips.
    <g key="weighed">
      <ellipse cx={32} cy={58.6} rx={15} ry={2.4} fill={SHADOW} />
      <rect x={21} y={51} width={22} height={5.6} rx={2.8} {...STEP} strokeWidth={2} fill={TONE} />
      <Limb d="M32 51V16" fill={TONE} w={2.4} />
      <g {...act('rotate(-9deg)', [32, 15])}>
        <g transform="rotate(9 32 15)">
          <Limb d="M9 15H55" fill={TONE} w={2.4} />
        </g>
      </g>
      <circle cx={32} cy={15} r={3.8} {...STEP} strokeWidth={1.8} fill={TONE} />
      <g {...act('translate(0px, 3.6px)')}>
        <path d="M9.3 11.4L2.6 30M9.3 11.4L16.4 30" {...STEP} strokeWidth={1.5} />
        <path
          d="M1.5 30H17.5Q17.5 35.4 9.5 35.4Q1.5 35.4 1.5 30Z"
          {...STEP}
          strokeWidth={2}
          fill={GREY}
        />
      </g>
      <g {...act('translate(0px, -3.6px)')}>
        <path d="M54.7 18.6L47.6 38M54.7 18.6L61.4 38" {...STEP} strokeWidth={1.5} />
        <g {...AFTER}>
          <g {...act('translate(0px, -14px)')}>
            <rect
              x={49.5}
              y={29.6}
              width={10}
              height={8.4}
              rx={1.8}
              {...STEP}
              strokeWidth={1.8}
              fill={MARK}
            />
          </g>
        </g>
        <path
          d="M46.5 38H62.5Q62.5 43.4 54.5 43.4Q46.5 43.4 46.5 38Z"
          {...STEP}
          strokeWidth={2}
          fill={GREY}
        />
      </g>
    </g>,
    // Decided: a tick is stamped on the day.
    <g key="decided">
      <ellipse cx={28} cy={58.4} rx={20} ry={2.4} fill={SHADOW} />
      <rect x={8} y={14} width={40} height={39} rx={5} fill={PAPER} />
      <path d="M8 25V19Q8 14 13 14H43Q48 14 48 19V25Z" fill={TINT} />
      <rect x={8} y={14} width={40} height={39} rx={5} {...STEP} />
      <path d="M8 25H48" {...STEP} strokeWidth={1.8} />
      <path d="M18 9.6V18M38 9.6V18" {...STEP} />
      <path d="M15 33.4H26M15 41.4H22" {...FINE} strokeWidth={1.8} />
      <g {...AFTER}>
        <g {...act('scale(1.7)', [46, 44])}>
          <circle cx={46} cy={44} r={11} {...STEP} fill={MARK} />
          <path d="M40.8 44.4L44.6 48.2L51.6 40.4" {...STEP} stroke={PAPER} strokeWidth={2.8} />
        </g>
      </g>
    </g>,
    // Funded: a flask fills.
    <g key="funded">
      <ellipse cx={32} cy={58.6} rx={19} ry={2.4} fill={SHADOW} />
      <path d={FLASK} fill={PAPER} fillOpacity={0.7} />
      <g clipPath="url(#fz-flask)">
        <g {...act('translate(0px, 19px)')}>
          <rect x={8} y={37} width={48} height={22} fill={MARK} />
          <path d="M8 37H56" {...STEP} strokeWidth={1.6} />
        </g>
      </g>
      <path d={FLASK} {...STEP} />
      <path d="M24.4 10H39.6" {...STEP} />
      <path d="M22 44.6L19.6 49" {...STEP} stroke={PAPER} strokeOpacity={0.7} strokeWidth={2} />
    </g>,
  ];
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      style={{ '--n': step } as CSSProperties}
      className={cn('fz-seq block', className)}
    >
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
