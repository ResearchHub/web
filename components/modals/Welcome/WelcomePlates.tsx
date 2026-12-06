import { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';
import styles from './welcome.module.css';

/**
 * The four pictures of the welcome card, one per step, drawn on a 200 x 200 plate.
 * They are static markup: CSS plays the timed parts while the picture has the `act`
 * class, and `welcomeMotion` moves the parts marked with `data-*` (pen, loupe, coins,
 * update card).
 */

const QUESTION_MARK = 'M-7 -7 Q-7 -14 0 -14 Q7 -14 7 -7 Q7 -2.5 3 -.5 Q0 1 0 5';
export const BUBBLE =
  'M70 46 H130 Q152 46 152 68 V100 Q152 122 130 122 H102 L68 147 L77 122 H70 Q48 122 48 100 V68 Q48 46 70 46 Z';
const DOLLAR =
  'M3.2 -4.4 Q0 -6.6 -3 -4.8 Q-5.2 -2.2 0 -.2 Q5.2 1.8 3 4.8 Q0 6.8 -3.6 4.6 M0 -7.6 L0 7.6';
const FLASK =
  'M124 62 L124 84 L98 134 Q94.5 143 104 143 L160 143 Q169.5 143 166 134 L140 84 L140 62 Z';
/** Where the coin stack stands on the bench, and how far apart its coins sit. */
export const STACK = { x: 50, top: 143, step: 4.9 };

const f1 = (n: number) => n.toFixed(1);
const roundRect = (x: number, y: number, w: number, h: number, r = 2) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
const spark = (r: number) =>
  `M0 ${-r} Q${r * 0.14} ${-r * 0.14} ${r} 0 Q${r * 0.14} ${r * 0.14} 0 ${r} Q${-r * 0.14} ${r * 0.14} ${-r} 0 Q${-r * 0.14} ${-r * 0.14} 0 ${-r} Z`;

/** Samples a CSS cubic-bezier, so the plane's drawn trail matches its eased flight. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  return (t: number) => {
    let lo = 0;
    let hi = 1;
    let s = t;
    for (let k = 0; k < 28; k++) {
      s = (lo + hi) / 2;
      const x = 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s;
      if (x < t) lo = s;
      else hi = s;
    }
    return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  };
}

const PLANE_START = { x: 118, y: 92 };
const PLANE_TRAIL = (() => {
  const x = cubicBezier(0.55, 0, 0.4, 1);
  const y = cubicBezier(0.2, 0.65, 0.35, 1);
  let d = `M${PLANE_START.x} ${PLANE_START.y}`;
  for (let k = 1; k <= 24; k++) {
    const t = k / 24;
    d += ` L${f1(PLANE_START.x + 58 * x(t))} ${f1(PLANE_START.y - 66 * y(t))}`;
  }
  return d;
})();

const RESULT_TRACE = (() => {
  let d = 'M158 58';
  for (let k = 1; k <= 40; k++) {
    const u = k / 40;
    d += ` L${f1(158 + u * 28)} ${f1(58 - u * 22 - Math.sin(u * Math.PI * 5.5) * (1.2 + u * 5.6))}`;
  }
  return d;
})();
const RESULT_END_Y = 58 - 22 - Math.sin(Math.PI * 5.5) * 6.8;

/** A bead: the small ringed dot the poster style uses for sparkle, seals and the AI. */
function Bead({ x, y, r, gold = false }: { x: number; y: number; r: number; gold?: boolean }) {
  return (
    <g>
      <circle className={gold ? styles.gold : styles.blueL} cx={f1(x)} cy={f1(y)} r={r} />
      <circle
        className={gold ? styles.goldRim : styles.rim}
        strokeWidth={(r * 0.16).toFixed(2)}
        cx={f1(x)}
        cy={f1(y)}
        r={(r * 0.86).toFixed(2)}
      />
      <circle
        className={gold ? styles.goldCore : styles.navy}
        cx={f1(x)}
        cy={f1(y)}
        r={(r * 0.2).toFixed(2)}
      />
    </g>
  );
}

function BeadRing({ count, radius, r }: { count: number; radius: number; r: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, k) => {
        const a = (k / count) * Math.PI * 2 - Math.PI / 2;
        return <Bead key={k} x={Math.cos(a) * radius} y={Math.sin(a) * radius} r={r} />;
      })}
    </>
  );
}

/** A line of type, drawn as a bar. `written` bars are drawn by the pen while the step plays. */
function TypeLine({
  x,
  y,
  length,
  width = 3,
  written,
}: {
  x: number;
  y: number;
  length: number;
  width?: number;
  written?: { start: number; duration: number };
}) {
  return (
    <path
      className={cn(styles.type, written && styles.written)}
      pathLength={written ? 1 : undefined}
      strokeWidth={width}
      style={
        written
          ? ({ '--t0': `${written.start}s`, '--du': `${written.duration}s` } as CSSProperties)
          : undefined
      }
      d={`M${x} ${y} H${f1(x + length)}`}
    />
  );
}

export function PaperPlane() {
  return (
    <>
      <path className={styles.sheet} d="M-30 -6 L30 -3 L-25 16 Z" />
      <path className={styles.blue} d="M-22 6 L30 -3 L-11 8 L-17 19 Z" />
      <path className={styles.line} d="M30 -3 L-13 5 L-25 16 M-13 5 L-18 17" />
    </>
  );
}

export function Seal() {
  return (
    <>
      <BeadRing count={10} radius={10.5} r={3.6} />
      <circle className={styles.navy} r="7.2" />
      <path className={styles.white} strokeWidth="1.8" d="M-3.4 .2 L-1 2.6 L3.6 -2.4" />
    </>
  );
}

/** Ask: a speech bubble with the question. */
function AskPlate() {
  const beads = Array.from({ length: 15 }, (_, k) => {
    const a = (k / 15) * Math.PI * 2 - Math.PI / 2;
    const degrees = (a * 180) / Math.PI;
    // Leave a gap where the bubble's tail points.
    if (degrees > 100 && degrees < 150) return null;
    const squared = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
    return (
      <Bead
        key={k}
        x={100 + squared(Math.cos(a)) * 80}
        y={86 + squared(Math.sin(a)) * 63}
        r={4.4}
      />
    );
  });
  return (
    <g className={styles.q}>
      <g className={styles.ring}>{beads}</g>
      <path
        className={styles.halo}
        transform="translate(100 88) scale(1.17) translate(-100 -88)"
        d={BUBBLE}
      />
      <path className={styles.blueL} d={BUBBLE} />
      <path className={cn(styles.blue, styles.qFull)} d={BUBBLE} />
      <g transform="translate(100 83) scale(1.85)">
        <g className={styles.qInk}>
          <path className={styles.line} style={{ strokeWidth: 3.2 }} d={QUESTION_MARK} />
          <circle className={styles.navy} cx="0" cy="11" r="2.5" />
        </g>
        <g className={styles.qWhite}>
          <path className={styles.white} strokeWidth="3.4" d={QUESTION_MARK} />
          <circle fill="#fff" cx="0" cy="11" r="2.7" />
        </g>
      </g>
    </g>
  );
}

/** Propose: a pen writes two more lines on a clipboard, then the sheet leaves as a plane. */
function ProposePlate() {
  return (
    <>
      <path className={styles.blueL} d={roundRect(60, 22, 116, 138, 4)} />
      <path className={styles.sheet} d={roundRect(104, 16, 28, 12, 3)} />
      <path className={cn(styles.line, styles.thin, styles.trail)} d={PLANE_TRAIL} />
      <path className={cn(styles.sheet, styles.blank)} d="M70 34 H166 V150 H70 Z" />
      <g className={styles.page}>
        <path className={styles.sheet} d="M70 34 H166 V150 H70 Z" />
        <path className={styles.shade} d="M152 34 H166 V150 H152 Z" />
        <TypeLine x={82} y={50} length={28} width={4.6} />
        <TypeLine x={82} y={66} length={59.8} />
        <TypeLine x={82} y={78} length={50.6} />
        <TypeLine x={82} y={90} length={64.4} />
        <TypeLine x={82} y={102} length={46} written={{ start: 0.6, duration: 0.58 }} />
        <TypeLine x={82} y={114} length={27.6} written={{ start: 1.56, duration: 0.348 }} />
      </g>
      <g transform={`translate(${PLANE_START.x} ${PLANE_START.y})`}>
        <g className={styles.planeX}>
          <g className={styles.planeY}>
            <g className={styles.plane}>
              <g transform="scale(.9) rotate(-18)">
                <PaperPlane />
              </g>
            </g>
          </g>
        </g>
      </g>
      {/* The pen: its tip is at 34,10 and it pivots where a hand would hold it, at 0,0. */}
      <g data-tool>
        <g data-tool-tilt>
          <path className={styles.blue} d="M-10.6 -34.5 L-7.4 -37.5 L32.9 5.6 L34 10 L29.7 8.6 Z" />
          <path className={styles.shade} d="M-10.6 -34.5 L-9 -36 L31.3 7.1 L29.7 8.6 Z" />
          <path className={styles.navy} d="M32.9 5.6 L34 10 L29.7 8.6 Z" />
          <path
            className={cn(styles.line, styles.thin)}
            d="M-4.4 -27.9 L-1.2 -30.9 M24.4 3 L27.6 0"
          />
        </g>
      </g>
    </>
  );
}

/** Review: the AI instrument scans the plan and a loupe reads it; check, stamp and seal land. */
function ReviewPlate() {
  return (
    <>
      <path className={styles.beam} d="M40 42 L62 34 L62 148 Z" />
      <path className={styles.sheet} d="M62 34 H142 V148 H62 Z" />
      <path className={styles.shade} d="M128 34 H142 V148 H128 Z" />
      <TypeLine x={74} y={50} length={22.4} width={4.6} />
      <TypeLine x={74} y={66} length={50.6} />
      <TypeLine x={74} y={78} length={46} />
      <TypeLine x={74} y={90} length={50.6} />
      <TypeLine x={74} y={102} length={36.8} />
      <g className={styles.scan}>
        <rect className={styles.blue} opacity=".16" x="62" y="34" width="80" height="11" />
        <path className={styles.stroke} strokeWidth="2.2" d="M62 45 L142 45" />
      </g>
      <path
        className={cn(styles.stroke, styles.check)}
        pathLength={1}
        strokeWidth="4.6"
        d="M74 123 L82 131 L96 113"
      />
      <g transform="translate(118 124) rotate(-12) scale(1.3)">
        <g className={styles.stamp}>
          <circle className={styles.stroke} strokeWidth="2.3" r="8.5" />
          <circle className={styles.stroke} strokeWidth="1.2" r="5.4" />
          <circle className={styles.blue} r="2.6" />
        </g>
      </g>
      <g transform="translate(140 36) scale(1.2)">
        <g className={styles.seal}>
          <Seal />
        </g>
      </g>
      {/* The AI reviewer: an instrument, a ring of beads round a core with the AI sparkle. */}
      <g transform="translate(30 38) scale(.8)">
        <circle className={styles.blueL} r="23" />
        <circle className={cn(styles.line, styles.thin)} r="23" />
        <BeadRing count={13} radius={17} r={3.9} />
        <circle className={styles.navy} r="10.2" />
        <path fill="#fff" d={spark(6.4)} />
        <path className={styles.blue} transform="translate(5.2 -5.6)" d={spark(2.2)} />
      </g>
      {/* The loupe: lens centre at 50,0, pivoting at the end of its handle. */}
      <g data-tool>
        <g data-tool-tilt>
          <path className={styles.line} style={{ strokeWidth: 7 }} d="M4 0 L31 0" />
          <path className={styles.white} strokeWidth="1" opacity=".5" d="M6 -1 L28 -1" />
          <path className={cn(styles.line, styles.bold)} d="M30 0 L35 0" />
          <circle className={styles.lensGlass} cx="50" cy="0" r="16" />
          <circle className={styles.lensTint} cx="50" cy="0" r="16" />
          <circle className={cn(styles.line, styles.bold)} cx="50" cy="0" r="16" />
          <path className={cn(styles.line, styles.thin)} d="M40 -7 Q43.5 -12.5 50 -13" />
        </g>
      </g>
    </>
  );
}

function StackCoin({ index }: { index: number }) {
  const y = STACK.top - index * STACK.step;
  const { x } = STACK;
  return (
    <g className={styles.disc} data-disc>
      <path
        className={styles.goldSide}
        d={`M${x - 11} ${y} A11 3.7 0 0 0 ${x + 11} ${y} L${x + 11} ${y - 3} A11 3.7 0 0 0 ${x - 11} ${y - 3} Z`}
      />
      <ellipse className={styles.gold} cx={x} cy={y - 3} rx="11" ry="3.7" />
      <ellipse className={styles.goldRim} strokeWidth="1" cx={x} cy={y - 3} rx="7.6" ry="2.4" />
    </g>
  );
}

/** Fund: coins leave their stack for the flask, the result rises, an update comes back. */
function FundPlate() {
  return (
    <>
      <path className={styles.line} d="M26 150 L26 210 M188 150 L188 210" />
      <path className={styles.blue} d={roundRect(16, 143, 180, 7, 2)} />
      <path className={styles.sheet} d={roundRect(152, 14, 40, 52, 3)} />
      <path className={cn(styles.line, styles.thin)} d="M157 21 L157 60 L187 60" />
      <path className={styles.axis} d="M158 58 L187 58" />
      <path
        className={cn(styles.stroke, styles.wave)}
        pathLength={1}
        strokeWidth="2.2"
        d={RESULT_TRACE}
      />
      <circle className={cn(styles.navy, styles.waveDot)} cx="186" cy={f1(RESULT_END_Y)} r="2.6" />
      <defs>
        <clipPath id="welcome-flask">
          <path d={FLASK} />
        </clipPath>
      </defs>
      <path className={styles.sheet} d={FLASK} />
      <g clipPath="url(#welcome-flask)">
        <rect className={cn(styles.blue, styles.liquid)} x="90" y="96" width="84" height="48" />
      </g>
      {[
        [126, 130, 3.4],
        [139, 120, 2.8],
        [131, 108, 2.3],
      ].map(([x, y, r], i) => (
        <g key={i} className={styles.bubble} style={{ '--i': i } as CSSProperties}>
          <Bead x={x} y={y} r={r} gold />
        </g>
      ))}
      <path className={styles.line} d={FLASK} />
      <path className={cn(styles.line, styles.bold)} d="M119 62 L145 62" />
      <path className={cn(styles.line, styles.thin)} d="M108 128 L118 110" />
      {[0, 1, 2].map((i) => (
        <StackCoin key={i} index={i} />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i} className={styles.coin} data-coin opacity="0">
          <circle className={styles.gold} r="8.6" />
          <circle className={styles.goldRim} strokeWidth="1.5" r="7.2" />
          <path className={styles.shade} d="M6 -6 A8.6 8.6 0 0 1 -6 6 A10 10 0 0 0 6 -6 Z" />
          <path
            fill="none"
            stroke="#7a5410"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            d={DOLLAR}
          />
        </g>
      ))}
      <g className={styles.card} data-card opacity="0">
        <path className={styles.sheet} d={roundRect(-13, -10, 26, 20, 2)} />
        <path className={cn(styles.line, styles.thin)} d="M-8 -5.5 L1 -5.5" />
        <path className={styles.stroke} strokeWidth="1.9" d="M-8 5.5 L-3.5 1.5 L.5 3.5 L7 -3.5" />
        <circle className={styles.blue} cx="7" cy="-3.5" r="1.9" />
      </g>
    </>
  );
}

const PLATES: ReactNode[] = [
  <AskPlate key="ask" />,
  <ProposePlate key="propose" />,
  <ReviewPlate key="review" />,
  <FundPlate key="fund" />,
];

/** The picture for one step (0 Ask, 1 Propose, 2 Review, 3 Fund). */
export function WelcomePlate({ step }: { step: number }) {
  return (
    <svg className={styles.art} viewBox="0 0 200 200" aria-hidden="true" data-plate={step}>
      {/* A slight zoom about the bottom edge, so the drawing fills the plate. */}
      <g transform="translate(100 178) scale(1.06) translate(-100 -176)">{PLATES[step]}</g>
    </svg>
  );
}

/** What travels along the connector after a step: the question, the plan, the approved plan. */
export function TravelToken({ step }: { step: number }) {
  if (step === 0) {
    return (
      <g transform="scale(.24) translate(-100 -90)">
        <path className={styles.blue} d={BUBBLE} />
        <g transform="translate(100 83) scale(1.85)">
          <path className={styles.white} strokeWidth="4" d={QUESTION_MARK} />
          <circle fill="#fff" cx="0" cy="11" r="3" />
        </g>
      </g>
    );
  }
  if (step === 1) {
    return (
      <g transform="scale(.72)">
        <PaperPlane />
      </g>
    );
  }
  return (
    <>
      <path className={styles.sheet} d="M-15 -19 L8 -19 L15 -12 L15 19 L-15 19 Z" />
      <path className={cn(styles.line, styles.thin)} d="M8 -19 L8 -12 L15 -12" />
      <TypeLine x={-9} y={-9} length={14} width={2.2} />
      <TypeLine x={-9} y={-2} length={18} width={2.2} />
      <TypeLine x={-9} y={5} length={11} width={2.2} />
      <g transform="translate(12 14) scale(.58)">
        <Seal />
      </g>
    </>
  );
}
