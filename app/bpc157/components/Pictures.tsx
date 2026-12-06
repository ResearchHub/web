import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each idea in the row (`IdeaIcon`), one
 * for each item in the list (`ItemPicture`) and one for each step of the
 * timeline (`TimelineIcon`). Every item gets its own; none is shared, and
 * none is a stock icon.
 *
 * They share one hand: a bold dark line, flat fills with a little shade, and
 * a soft shadow on the floor. Each is one idea, large in its frame, drawn in
 * the state that tells it (the bone mended, the flower standing); where
 * motion is welcome its loop starts from how things were before and comes
 * to that (`bp-pic-*` in bpc157.css). The accent is on the part the
 * item is about. They are pictures of the idea, not of any result, and they
 * carry no words: the text beside each says what it is, so they are hidden
 * from assistive technology.
 *
 * The set shares a cast, as the hero does: the vial of BPC-157 (its
 * contents are the accent, and nothing else in a picture is), a porcelain
 * lab rat, a bone, and a steel instrument that measures.
 */

/* The hand ------------------------------------------------------------------ */

/* The line and the fills are the sheet's ink and paper (as in "How to
   apply"): dark on light on every page, so a picture is a light object with
   a dark line whether the page's ground is light or dark. */
const EDGE = 'color-mix(in srgb, var(--bp-sheet-ink) 88%, var(--bp-sheet))';
export const OUT = {
  fill: 'none',
  stroke: EDGE,
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
/** A lighter line, for a crease, a strand or a seam inside a shape. */
export const FINE = { ...OUT, strokeWidth: 1.5, strokeOpacity: 0.45 } as const;

/** Paper, the second ink at two strengths and at full, and the accent (BPC-157). */
export const PAPER = 'var(--bp-sheet)';
export const TINT = 'color-mix(in srgb, var(--bp-ink-2) 22%, var(--bp-sheet))';
export const TONE = 'color-mix(in srgb, var(--bp-ink-2) 52%, var(--bp-sheet))';
export const SECOND = 'var(--bp-ink-2)';
export const LIT = 'var(--bp-accent)';
/** Two greys, for what is spent, switched off or only there as context. */
export const GREY = 'color-mix(in srgb, var(--bp-sheet-ink) 16%, var(--bp-sheet))';
export const SLATE = 'color-mix(in srgb, var(--bp-sheet-ink) 62%, var(--bp-sheet))';
/** The shaded side of a shape, laid over its fill. */
export const SHADE = 'color-mix(in srgb, var(--bp-sheet-ink) 11%, transparent)';
/** What the format's own marks are coloured (the timeline's track). */
const MARK = 'var(--bp-mark)';
const SHADOW = 'rgb(var(--bp-text-rgb) / 0.11)';

/* Two colours the page's inks cannot make, for things known by them: a lab
   rat's nose, ears and tail; harm, in the red of blood. */
const ROSE = '#efa3a9';
const VESSEL = '#c7434d';

/** A part's turn in its picture's sequence, and how far a sliding part travels. */
export const turn = (i: number) => ({ '--i': i }) as CSSProperties;
export const travel = (dx: number, dy = 0) =>
  ({ '--dx': `${dx}px`, '--dy': `${dy}px` }) as CSSProperties;

/**
 * A part that acts: its loop starts from how it was before (`from`, a CSS
 * transform) and comes to where it is drawn. `at` is the point it turns
 * about, in the drawing's units.
 */
export const act = (from: string, at?: [number, number]) => ({
  className: 'bp-pic-act',
  style: {
    '--from': from,
    ...(at ? { transformOrigin: `${at[0]}px ${at[1]}px` } : {}),
  } as CSSProperties,
});
/** Shown only before the change (never in the still), and only after it. */
export const BEFORE = { className: 'bp-pic-before', opacity: 0 } as const;
export const AFTER = { className: 'bp-pic-after' } as const;
/** A part that shakes by `amp` degrees each way about `at`, then holds still. */
export const shake = (amp: number, at: [number, number]) => ({
  className: 'bp-pic-tremble',
  style: { '--amp': `${amp}deg`, transformOrigin: `${at[0]}px ${at[1]}px` } as CSSProperties,
});

/** An item's picture: wide, to sit beside a few lines of text. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 280 124" className="block h-auto w-full" aria-hidden>
      {children}
    </svg>
  );
}

/** The inside of the row's dish, which the cells on its floor are cut to. */
const DISH = { cx: 76, cy: 43, rx: 45, ry: 18 };

/**
 * What the pictures share: the soft glow, and the shapes a few of them are
 * cut to. `page.tsx` mounts it once, above every section; each picture
 * refers to them by id.
 */
export function PictureDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <radialGradient id="bp-glow">
          <stop offset="0" stopColor="var(--bp-accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--bp-accent)" stopOpacity="0" />
        </radialGradient>
        <clipPath id="bp-dish">
          <ellipse {...DISH} />
        </clipPath>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#bp-glow)" />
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

/* The cast ----------------------------------------------------------------- */

/* Each is drawn about its foot, at (0, 0), and placed with `x`, `y` and a
   scale `s`. `lw` is the outline's weight as it should look on the page
   (2.4 in the list, 2.2 in the row), whatever the scale. */

/** The vial of BPC-157: glass, a crimped cap, and the peptide in the accent. */
const VIAL = 'M-11 -28Q-11 -33 -6 -35V-38H6V-35Q11 -33 11 -28V-4Q11 0 7 0H-7Q-11 0 -11 -4Z';
const vialFill = (level: number) => `M-11 ${-level}H11V-4Q11 0 7 0H-7Q-11 0 -11 -4Z`;

function Vial({
  x,
  y,
  s = 1,
  lw = 2.4,
  level = 18,
  children,
}: {
  x: number;
  y: number;
  s?: number;
  lw?: number;
  level?: number;
  /** Anything inside the glass, over the peptide, in the vial's own units. */
  children?: ReactNode;
}) {
  const w = lw / s;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={VIAL} fill={TINT} fillOpacity={0.75} />
      <path d={vialFill(level)} fill={LIT} />
      <path
        d={`M-8.6 ${-level + 2.6}H8.6`}
        stroke={PAPER}
        strokeOpacity={0.45}
        strokeWidth={w * 0.8}
        strokeLinecap="round"
      />
      {children}
      <path d={VIAL} {...OUT} strokeWidth={w} />
      <path d="M-6.4 -27V-8" {...OUT} stroke={PAPER} strokeOpacity={0.85} strokeWidth={w} />
      <rect
        x={-7.8}
        y={-44.5}
        width={15.6}
        height={7.5}
        rx={1.8}
        {...OUT}
        strokeWidth={w}
        fill={GREY}
      />
      <path d="M-7.8 -40.7H7.8" {...FINE} strokeWidth={w * 0.6} />
      <rect
        x={-6.2}
        y={-49.5}
        width={12.4}
        height={5}
        rx={2.2}
        {...OUT}
        strokeWidth={w}
        fill={SLATE}
      />
    </g>
  );
}

/** A drop of the peptide. It falls from `from` (a CSS translate) and lands at (x, y) just before the change. */
const DROP = 'M0 -6.4C2.6 -2.8 4.2 -0.6 4.2 1.8A4.2 4.2 0 0 1 -4.2 1.8C-4.2 -0.6 -2.6 -2.8 0 -6.4Z';
function Drop({ x, y, from, s = 1 }: { x: number; y: number; from: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="bp-pic-fall" opacity={0} style={{ '--from': from } as CSSProperties}>
        <path d={DROP} transform={`scale(${s})`} {...OUT} strokeWidth={1.7 / s} fill={LIT} />
      </g>
    </g>
  );
}

/** A porcelain lab rat, facing right: round body, a round ear, a bead eye, a long tail. */
const RAT =
  'M-23 -10C-24 -22 -12 -28 0 -27C9 -26.5 15 -25 21 -22C27 -19 32 -15 35 -12C37 -10 35 -7 32 -7C25 -6.5 19 -4.5 13 -2.5C5 0 -10 0.5 -17 -1C-21 -2 -23 -5.5 -23 -10Z';
const RAT_TAIL = 'M-21 -5C-32 -3 -38 1.5 -34.5 5.5C-31 8.5 -25.5 6 -28.5 3';

function Rat({
  x,
  y,
  s = 1,
  lw = 2.4,
  children,
}: {
  x: number;
  y: number;
  s?: number;
  lw?: number;
  /** Anything worn or changed on the rat, in its own units. */
  children?: ReactNode;
}) {
  const w = lw / s;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={RAT_TAIL} {...OUT} strokeWidth={w + 2.8} />
      <path d={RAT_TAIL} {...OUT} stroke={ROSE} strokeWidth={2.8} />
      <ellipse cx={-11} cy={-0.6} rx={5.4} ry={2.6} {...OUT} strokeWidth={w * 0.8} fill={PAPER} />
      <ellipse cx={13.5} cy={-1.6} rx={4.2} ry={2.3} {...OUT} strokeWidth={w * 0.8} fill={PAPER} />
      <path d={RAT} {...OUT} strokeWidth={w} fill={PAPER} />
      <path
        d="M-22 -6C-18 -1.6 -6 -0.4 4 -1.2C10 -1.8 14 -3 18 -4.6C12 -5 2 -4 -6 -4.4C-14 -4.8 -19 -6 -22 -6Z"
        fill={SHADE}
      />
      <circle cx={9.5} cy={-28} r={6.6} {...OUT} strokeWidth={w} fill={PAPER} />
      <circle cx={10.1} cy={-28.4} r={3.6} fill={ROSE} />
      <circle cx={22.5} cy={-16.2} r={2.5} fill={EDGE} />
      <circle cx={23.4} cy={-17.1} r={0.9} fill={PAPER} />
      <circle cx={34.6} cy={-10.4} r={2.5} {...OUT} strokeWidth={w * 0.6} fill={ROSE} />
      <path d="M31 -7.4L39.5 -5.4M30.4 -8.6L39.8 -9.6" {...FINE} strokeWidth={w * 0.55} />
      {children}
    </g>
  );
}

/* Items -------------------------------------------------------------------- */

/* A list picture is one idea, acted out: one object or one small scene,
   large in its frame. Each is drawn as it ends up; the parts that change
   carry their "before". */

/* 1. Repair and recovery: a bone lies snapped on the floor, its halves
   tented up at the break. A vial of the peptide, tipped over it, lets fall
   one drop; it lands on the break and the bone settles straight and whole. */
const BREAK = 'L136 48L143 44L136.5 40Z';
const BONE_LEFT = `M140 36H66C64 27 54 21 45 26C36 31 37 41 43 44C37 47 36 57 45 62C54 67 64 61 66 52H140${BREAK}`;
const BONE_RIGHT = `M140 36H214C216 27 226 21 235 26C244 31 243 41 237 44C243 47 244 57 235 62C226 67 216 61 214 52H140${BREAK}`;
/** Where the tipped vial's mouth is, and how it is turned and sized: its neck points down and right. */
const POUR = 'translate(137 44) rotate(135) scale(1.1) translate(0 40.5)';

function DropMendsBone() {
  return (
    <Frame>
      <defs>
        <clipPath id="bp-pour-glass">
          <path d={VIAL} transform={POUR} />
        </clipPath>
      </defs>
      <Floor x={140} w={232} y={110} />
      <g {...AFTER}>
        <g className="bp-pic-pulse">
          <Glow x={140} y={84} r={34} />
        </g>
      </g>
      {/* The two halves of the bone, tented at the break before they mend. */}
      <g {...act('rotate(-7deg)', [50, 107])}>
        <g transform="translate(0 40)">
          <path d={BONE_LEFT} {...OUT} fill={PAPER} />
          <path d="M66 52H140L136 48H70C64 56 56 60 47 58C55 64 64 60 66 52Z" fill={SHADE} />
          <path d="M76 40.6H120" {...FINE} />
        </g>
      </g>
      <g {...act('rotate(7deg)', [230, 107])}>
        <g transform="translate(0 40)">
          <path d={BONE_RIGHT} {...OUT} fill={PAPER} />
          <path
            d="M214 52H140L136 48H210C216 56 224 60 233 58C225 64 216 60 214 52Z"
            fill={SHADE}
          />
          <path d="M160 40.6H204" {...FINE} />
        </g>
      </g>
      {/* The mend, once the halves meet. */}
      <path
        {...AFTER}
        d="M140 76L136.5 80L143 84L136 88L140 92"
        {...OUT}
        stroke={SECOND}
        strokeWidth={3}
      />
      {/* The snap. */}
      <path {...BEFORE} d="M126 64L119 58.4M154 64L161 58.4" {...OUT} stroke={SECOND} />
      {/* The vial, tipped: the peptide has run down to its neck. */}
      <path d={VIAL} transform={POUR} fill={TINT} fillOpacity={0.75} />
      <rect x={90} y={27} width={60} height={30} fill={LIT} clipPath="url(#bp-pour-glass)" />
      <path
        d="M98 27H150"
        stroke={PAPER}
        strokeOpacity={0.45}
        strokeWidth={1.9}
        clipPath="url(#bp-pour-glass)"
      />
      <g transform={POUR}>
        <path d={VIAL} {...OUT} strokeWidth={2.4 / 1.1} />
        <path
          d="M-6.4 -27V-8"
          {...OUT}
          stroke={PAPER}
          strokeOpacity={0.85}
          strokeWidth={2.4 / 1.1}
        />
        <rect
          x={-7.4}
          y={-40.5}
          width={14.8}
          height={4.6}
          rx={1.6}
          {...OUT}
          strokeWidth={2.4 / 1.1}
          fill={GREY}
        />
      </g>
      <Drop x={140} y={62} from="translate(-2px, -15px)" s={1.3} />
    </Frame>
  );
}

/* 2. When benefits outweigh risks: a gauge that rises from the vial. Its
   needle swings up from too little, through the narrow band where it
   helps, into the red where it harms, and settles back in the band. */
const GAUGE = { x: 140, y: 96 };
const polar = (r: number, deg: number) => {
  const t = (deg * Math.PI) / 180;
  return `${(GAUGE.x + r * Math.cos(t)).toFixed(2)} ${(GAUGE.y - r * Math.sin(t)).toFixed(2)}`;
};
const arc = (r: number, from: number, to: number) =>
  `M${polar(r, from)}A${r} ${r} 0 0 1 ${polar(r, to)}`;
/** Too little, where it helps, more, and where it harms: from left to right. */
const ZONES: [number, number, string][] = [
  [180, 110, GREY],
  [110, 70, SECOND],
  [70, 38, GREY],
  [38, 0, VESSEL],
];

function DoseGauge() {
  const { x, y } = GAUGE;
  return (
    <Frame>
      <Floor x={140} w={216} y={112} />
      <path d={`M52 100V${y}A88 88 0 0 1 228 ${y}V100Z`} {...OUT} fill={TONE} />
      <path d={`M${x} ${y - 88}A88 88 0 0 1 228 ${y}V100H${x}Z`} fill={SHADE} />
      <path d={`M62 ${y}A78 78 0 0 1 218 ${y}Z`} {...OUT} strokeWidth={2} fill={PAPER} />
      <path d={arc(63, 180, 0)} {...OUT} strokeWidth={17} />
      {ZONES.map(([from, to, color]) => (
        <path
          key={from}
          d={arc(63, from, to)}
          {...OUT}
          stroke={color}
          strokeWidth={12.6}
          strokeLinecap="butt"
        />
      ))}
      {ZONES.slice(1).map(([from]) => (
        <path
          key={from}
          d={`M${polar(56.4, from)}L${polar(69.6, from)}`}
          {...OUT}
          strokeWidth={1.8}
        />
      ))}
      {Array.from({ length: 9 }, (_, i) => i * 22.5).map((a) => (
        <path key={a} d={`M${polar(72, a)}L${polar(76, a)}`} {...FINE} strokeWidth={1.8} />
      ))}
      <g className="bp-pic-swing" style={{ transformOrigin: `${x}px ${y}px` }}>
        <path
          d={`M${x} ${y - 70}L${x + 5} ${y - 6}Q${x} ${y + 2} ${x - 5} ${y - 6}Z`}
          {...OUT}
          fill={EDGE}
        />
      </g>
      <rect x={44} y={98} width={192} height={12} rx={4} {...OUT} fill={TONE} />
      <path d="M140 99.2H234.8V106Q234.8 108.8 232 108.8H140Z" fill={SHADE} />
      <Vial x={x} y={111} s={0.9} />
    </Frame>
  );
}

/** A four-point glint: something is clean, or lit. */
const GLINT = 'M0 -8Q1.2 -1.2 8 0Q1.2 1.2 0 8Q-1.2 1.2 -8 0Q-1.2 -1.2 0 -8Z';

/* 3. Product quality: the vial is brought to a light panel. Cloudy with
   specks before, it shows clean and glowing in the light. */
function VialAtTheLight() {
  return (
    <Frame>
      <Floor x={140} w={150} y={112} />
      <rect x={96} y={6} width={88} height={98} rx={9} {...OUT} fill={TONE} />
      <rect x={103} y={13} width={74} height={84} rx={5} {...OUT} strokeWidth={1.8} fill={PAPER} />
      <path d="M108 102V109M172 102V109" {...OUT} strokeWidth={3.2} />
      <g {...AFTER}>
        <g className="bp-pic-pulse">
          <Glow x={140} y={64} r={52} />
        </g>
        {[
          [82, 34, 1],
          [198, 56, 1.15],
          [86, 88, 0.8],
        ].map(([x, y, k]) => (
          <path
            key={x}
            d={GLINT}
            transform={`translate(${x} ${y}) scale(${k})`}
            {...OUT}
            strokeWidth={1.6 / k}
            fill={SECOND}
          />
        ))}
      </g>
      <g {...act('translate(-74px, 4px) rotate(-8deg)', [140, 110])}>
        <Vial x={140} y={110} s={1.78} level={30}>
          <g {...BEFORE}>
            <path d={vialFill(30)} fill={SLATE} fillOpacity={0.62} />
            <path
              d="M-5.6 -22.4L-3.2 -23.6L-2.6 -21L-5 -20.2ZM3.4 -14.6L6 -15L5.6 -12.4L3.4 -12.8ZM-3.6 -8.4L-1.2 -9.6L-0.6 -7.2L-3.2 -6.6ZM4.4 -24.6L6.4 -24.2L5.6 -22.2Z"
              fill={EDGE}
            />
          </g>
        </Vial>
      </g>
    </Frame>
  );
}

/** The picture for item `n` of the list. */
export function ItemPicture({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <DropMendsBone />;
    case 2:
      return <DoseGauge />;
    default:
      return <VialAtTheLight />;
  }
}

/* Ideas -------------------------------------------------------------------- */

/* A row icon is a small scene in the same hand, in a box 128 by 80. Each
   has the vial on its left, so the row reads as one story about it. */

const ROW = 2.2;

/* Promising repair findings: a rat with a bandaged leg gets a drop of the
   peptide; the bandage comes off and it sits up, bright-eyed. */
function RowRepair() {
  return (
    <>
      <RowFloor x={84} w={86} />
      <RowFloor x={17} w={22} />
      <Vial x={17} y={74} s={0.8} lw={ROW} />
      <g {...act('translate(0px, 2px) rotate(8deg)', [86, 71])}>
        <Rat x={86} y={71} s={1.1} lw={ROW}>
          <g {...BEFORE}>
            <rect
              x={-17.6}
              y={-9.4}
              width={14}
              height={9.6}
              rx={2.6}
              transform="rotate(-12 -10.6 -4.6)"
              {...OUT}
              strokeWidth={1.7}
              fill={PAPER}
            />
            <path
              d="M-14.4 -9L-13 -0.8M-10.4 -9.6L-9 -1.4"
              {...OUT}
              strokeWidth={1.5}
              stroke={SECOND}
            />
            <circle cx={22.5} cy={-16.2} r={3.6} fill={PAPER} />
            <path d="M19.8 -15.6Q22.5 -13.4 25.2 -15.6" {...OUT} strokeWidth={1.6} />
          </g>
        </Rat>
      </g>
      <path
        {...AFTER}
        d="M113 27L117 22M120 34L126 32.6M105 23L105.4 17"
        {...OUT}
        stroke={SECOND}
        strokeWidth={2}
      />
      <Drop x={74} y={65} from="translate(-57px, -29px)" />
    </>
  );
}

/* Clues to how it works: one tendon cell, in a dish with the peptide in its
   medium, crawls into a scratch and spreads across it. */
function RowClues() {
  const { cx, cy, rx } = DISH;
  const [ox, oy] = [rx + 4, DISH.ry + 3];
  const wall = 9;
  const front = `M${cx - ox} ${cy}V${cy + wall}A${ox} ${oy} 0 0 0 ${cx + ox} ${cy + wall}V${cy}`;
  const gap = 12;
  return (
    <>
      <RowFloor x={78} w={104} y={76} />
      <RowFloor x={14} w={20} />
      <Vial x={14} y={74} s={0.72} lw={ROW} />
      <path d={`${front}A${ox} ${oy} 0 0 1 ${cx - ox} ${cy}Z`} fill={TINT} />
      <ellipse cx={cx} cy={cy} rx={ox} ry={oy} fill={PAPER} fillOpacity={0.8} />
      <ellipse {...DISH} fill={LIT} fillOpacity={0.14} />
      <g clipPath="url(#bp-dish)">
        <rect x={cx - rx} y={10} width={rx - gap} height={70} fill={TONE} fillOpacity={0.55} />
        <rect x={cx + gap} y={10} width={rx - gap} height={70} fill={TONE} fillOpacity={0.55} />
      </g>
      <path
        d={`M${cx - gap} ${cy - 17}V${cy + 17}M${cx + gap} ${cy - 17}V${cy + 17}`}
        {...FINE}
        strokeDasharray="2.4 3"
      />
      <g {...act('translate(-19px, 0px)')}>
        <g transform={`translate(${cx + 1} ${cy})`}>
          <g {...BEFORE}>
            <circle r={8.6} {...OUT} strokeWidth={1.9} fill={PAPER} />
            <circle r={3.6} fill={TONE} />
          </g>
          <g {...AFTER}>
            <path
              d="M-16.2 0C-17.6 -7.3 -8.6 -9.4 -1.9 -6.5C5.4 -10.8 17 -8.6 18.4 -2.2C22.4 0 21.6 5.9 15.9 6.5C8.1 10.8 -7.3 10 -12.7 6.5C-17 5.1 -18.1 2.2 -16.2 0Z"
              {...OUT}
              strokeWidth={1.9}
              fill={PAPER}
            />
            <ellipse cx={-1} cy={0.4} rx={5.6} ry={3.8} fill={TONE} />
          </g>
        </g>
      </g>
      <ellipse cx={cx} cy={cy} rx={ox} ry={oy} {...OUT} strokeWidth={ROW} />
      <path d={front} {...OUT} strokeWidth={ROW} />
      <path
        d="M40 31Q48 26 60 24.4"
        {...OUT}
        stroke={PAPER}
        strokeWidth={1.8}
        strokeOpacity={0.9}
      />
    </>
  );
}

/* Little evidence on safety: the safety record beside the vial is all but
   blank; a lens goes down it and finds nothing more. */
function RowSafety() {
  const rows = [43, 52, 61];
  return (
    <>
      <RowFloor x={72} w={66} />
      <RowFloor x={18} w={22} />
      <Vial x={18} y={74} s={0.74} lw={ROW} />
      <rect x={42} y={10} width={60} height={64} rx={5} {...OUT} strokeWidth={ROW} fill={TONE} />
      <rect x={47} y={16} width={50} height={53} rx={2} {...OUT} strokeWidth={1.8} fill={PAPER} />
      <rect x={61} y={5.6} width={22} height={9} rx={3} {...OUT} strokeWidth={2} fill={GREY} />
      <path
        d="M72 20.6L79 23.2V28.4Q79 33.4 72 36.4Q65 33.4 65 28.4V23.2Z"
        {...OUT}
        strokeWidth={1.8}
        fill={TINT}
      />
      {rows.map((y, i) => (
        <g key={y}>
          <rect
            x={52}
            y={y - 3.2}
            width={6.4}
            height={6.4}
            rx={1.4}
            {...OUT}
            strokeWidth={1.6}
            fill={PAPER}
          />
          <path
            d={`M62 ${y}H${i === 0 ? 88 : 90}`}
            {...FINE}
            strokeDasharray={i === 0 ? undefined : '2.4 3.2'}
          />
        </g>
      ))}
      <path d="M53.4 43.2L55.4 45.2L58.6 40.8" {...OUT} stroke={SECOND} strokeWidth={2} />
      <g className="bp-pic-slide" style={travel(0, 9)}>
        <circle cx={80} cy={51} r={10.4} fill={PAPER} fillOpacity={0.55} />
        <circle cx={80} cy={51} r={10.4} {...OUT} strokeWidth={ROW} />
        <path d="M73.4 46.4A7.6 7.6 0 0 1 78 42.6" {...OUT} stroke={PAPER} strokeWidth={1.8} />
        <Limb d="M87.8 58.8L96.4 67.4" fill={TONE} w={3.2} />
      </g>
    </>
  );
}

/**
 * The icon for one idea in the row, by the idea's id. It sits inside a row
 * item whose `--n` is its place in the row, which the loops add to their
 * delay (`bp-seq`), so the icons play from left to right.
 */
export function IdeaIcon({ id }: { id: string }) {
  const pictures: Record<string, ReactNode> = {
    repair: <RowRepair />,
    clues: <RowClues />,
    safety: <RowSafety />,
  };
  return (
    <svg viewBox="0 0 128 80" aria-hidden className="bp-seq h-[90px] w-[144px] shrink-0">
      {pictures[id] ?? <RowSafety />}
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

const STEP = { ...OUT, strokeWidth: 2.2 } as const;

/**
 * The picture for step `step` (0 to 3) of the timeline: a brief submitted,
 * weighed, registered on a date before the work, and its results shared
 * whichever way they point. Each has one small motion, played in turn along
 * the track, and the mark colour on the part that changes.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const pictures = [
    // Submitted: a sheet lifts, and an arrow rises beside it.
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
    // Weighed: the brief lands in one pan of a balance, and the beam tips.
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
    // Preregistered: a tick is stamped on the day, before the work begins.
    <g key="registered">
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
    // Shared: a folder opens and two results rise out of it, one whose trace
    // climbs and one whose trace falls.
    <g key="shared">
      <ellipse cx={32} cy={58.6} rx={22} ry={2.4} fill={SHADOW} />
      <path d="M6 22H22L26 26H58V55H6Z" {...STEP} fill={TONE} />
      <g {...act('translate(3px, 15px) rotate(8deg)', [21, 40])}>
        <g transform="rotate(-9 21 26)">
          <rect
            x={11}
            y={10}
            width={20}
            height={30}
            rx={2.4}
            {...STEP}
            strokeWidth={2}
            fill={PAPER}
          />
          <path
            d="M14.6 31L19 26.4L22.6 28.6L27.6 18.6"
            {...STEP}
            strokeWidth={2.4}
            stroke={MARK}
          />
        </g>
      </g>
      <g {...act('translate(-3px, 15px) rotate(-8deg)', [43, 40])}>
        <g transform="rotate(9 43 26)">
          <rect
            x={33}
            y={10}
            width={20}
            height={30}
            rx={2.4}
            {...STEP}
            strokeWidth={2}
            fill={PAPER}
          />
          <path
            d="M36.4 18.6L41.4 25.4L45 23.2L49.4 31"
            {...STEP}
            strokeWidth={2.4}
            stroke={MARK}
          />
        </g>
      </g>
      <path d="M4 33H60L56.6 56H7.4Z" {...STEP} fill={TINT} />
    </g>,
  ];
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      style={{ '--n': step } as CSSProperties}
      className={cn('bp-seq block', className)}
    >
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
