import type { CSSProperties, ReactNode } from 'react';

/**
 * Flat, printed icons for the seven ideas about what a knot is, in the manner
 * of the four on /consciousness: two or three flat inks from the page's ramp,
 * the second printed a little off. Each is drawn holding: cool, with the
 * tight spot in rose. Where motion is welcome it plays as a small film: it
 * lets go and resets on one clock (7s, the release 40% of the way in), and
 * what a release would bring shows warm. The loops are in knots.css
 * (`k-film-*`): `k-film-hold` shows while the knot holds, `k-film-after` once
 * it has let go, `k-film-slow` and `k-film-fade` arrive or ease slowly after
 * it, and `k-film-move` takes a part to `--k-film-to`. They are pictures of
 * the plain names, not measurements.
 */

/** Where a `k-film-move` part ends up once the knot has let go. */
const to = (transform: string) => ({ '--k-film-to': transform }) as CSSProperties;

const COLD = 'var(--k-cold)';
const OFF = 'var(--k-violet)';
const TIGHT = 'var(--k-rose)';
const WARM = 'var(--k-amber)';
const PALE = 'var(--k-text)';

/** The second ink, printed a little out of register under the first. */
const off = { transform: 'translate(2.2 2.4)', fill: OFF, opacity: 0.7 } as const;
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** The dark inside of a vessel, seen through its wall. */
const inside = { fill: 'var(--k-night)', fillOpacity: 0.58 } as const;

/** A red blood cell: a disc with a dimple in it. */
function Cell({ x, y, r = 4 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={TIGHT} />
      <circle cx={x} cy={y} r={r * 0.36} fill="var(--k-night)" fillOpacity={0.3} />
    </>
  );
}

/**
 * The cut end of a vessel: its rim, a shade lighter than the wall, and the
 * opening. `r` is half the vessel's width and `bore` half its inside; it lies
 * flat on a vessel that runs up the picture (`upright`), on its side otherwise.
 */
function CutEnd({
  x,
  y,
  r,
  bore,
  upright = false,
  ink,
}: {
  x: number;
  y: number;
  r: number;
  bore: number;
  upright?: boolean;
  ink: string;
}) {
  const size = (long: number) =>
    upright ? { rx: long, ry: long * 0.375 } : { rx: long * 0.375, ry: long };
  return (
    <>
      <ellipse cx={x} cy={y} {...size(r)} fill={ink} />
      <ellipse cx={x} cy={y} {...size(r)} fill={PALE} fillOpacity={0.38} />
      <ellipse cx={x} cy={y} {...size(bore)} fill="var(--k-night)" fillOpacity={0.86} />
    </>
  );
}

/** Blood cells moving along an open vessel: a row of dots that runs where motion is welcome. */
const flow = {
  className: 'k-film-flow',
  stroke: TIGHT,
  strokeWidth: 7.6,
  strokeDasharray: '0.01 12',
  ...line,
} as const;

/* A vessel running up the picture: pinched shut where the fascia crosses it, and open. */
const PINCHED =
  'M20 7V21C20 28 29 29 29 33C29 37 20 38 20 45V57A12 4.5 0 0 0 44 57V45C44 38 35 37 35 33C35 29 44 28 44 21V7Z';
const PINCHED_INSIDE =
  'M25 7V21C25 26.5 30.4 27.4 32 30C33.6 27.4 39 26.5 39 21V7ZM25 57V45C25 39.5 30.4 38.6 32 36C33.6 38.6 39 39.5 39 45V57A7 2.7 0 0 1 25 57Z';
const UPRIGHT = 'M20 7V57A12 4.5 0 0 0 44 57V7Z';
const UPRIGHT_INSIDE = 'M25 7V57A7 2.7 0 0 0 39 57V7Z';

/** 1. A vessel squeezed shut where it passes through the fascia, blood cells held below; it opens and they rush up. */
function PinchedVessel() {
  return (
    <>
      <rect x={2} y={30} width={60} height={6} rx={3} fill={PALE} opacity={0.3} />
      <g className="k-film-hold">
        <path d={PINCHED} {...off} />
        <path d={PINCHED} fill={COLD} />
        <path d={PINCHED_INSIDE} {...inside} />
        <Cell x={29.6} y={53.4} />
        <Cell x={34.6} y={46.8} />
        <Cell x={31.6} y={40.6} r={3} />
        <CutEnd x={32} y={7} r={12} bore={7} upright ink={COLD} />
        <path d="M9 28L14 33L9 38M55 28L50 33L55 38" stroke={TIGHT} strokeWidth={2.8} {...line} />
      </g>
      <g className="k-film-after">
        <path d={UPRIGHT} {...off} fill={TIGHT} />
        <path d={UPRIGHT} fill={WARM} />
        <path d={UPRIGHT_INSIDE} {...inside} />
        <path d="M32 54V10" {...flow} />
        <CutEnd x={32} y={7} r={12} bore={7} upright ink={WARM} />
      </g>
    </>
  );
}

/* A vessel running across the picture: squeezed under a band of muscle, and open. */
const CLAMPED =
  'M7 18H17C25 18 26 28 30 28C34 28 35 18 43 18H57V46H43C35 46 34 36 30 36C26 36 25 46 17 46H7A5.2 14 0 0 1 7 18Z';
const CLAMPED_INSIDE =
  'M7 23H17C23 23 24.6 29.8 27.4 32C24.6 34.2 23 41 17 41H7A3.4 9 0 0 1 7 23ZM57 23H43C37 23 35.4 29.8 32.6 32C35.4 34.2 37 41 43 41H57Z';
const LEVEL = 'M7 18H57V46H7A5.2 14 0 0 1 7 18Z';
const LEVEL_INSIDE = 'M7 23H57V41H7A3.4 9 0 0 1 7 23Z';

/** 2. A vessel with a band of muscle locked round it, blood cells held behind; the band eases and flow creeps back. */
function ClampedVessel() {
  return (
    <>
      <path d={CLAMPED} {...off} />
      <path d={CLAMPED} fill={COLD} />
      <path d={CLAMPED_INSIDE} {...inside} />
      <Cell x={9.4} y={36.2} r={4.4} />
      <Cell x={12.6} y={27.8} r={4.4} />
      <Cell x={18.6} y={34.4} r={4.4} />
      <Cell x={25} y={31.7} r={2.4} />
      <CutEnd x={57} y={32} r={14} bore={9} ink={COLD} />
      <g className="k-film-slow">
        <path d={LEVEL} fill={WARM} />
        <path d={LEVEL_INSIDE} {...inside} />
        <path d="M11 32H53" {...flow} />
        <CutEnd x={57} y={32} r={14} bore={9} ink={WARM} />
      </g>
      <g className="k-film-fade">
        <rect
          className="k-film-move-slow"
          style={to('scaleY(1.55)')}
          x={25.5}
          y={21}
          width={9}
          height={22}
          rx={4.5}
          fill={TIGHT}
        />
      </g>
    </>
  );
}

const MUSCLE = 'M2 32C13 10 51 10 62 32C51 54 13 54 2 32Z';

/** 3. A muscle whose fibres are drawn into a lump; the lump softens and the fibres run straight. */
function MuscleCramp() {
  return (
    <>
      <path d={MUSCLE} {...off} />
      <path d={MUSCLE} fill={COLD} />
      <path
        className="k-film-fade"
        d="M10 28C19 20 26 27 32 32C38 27 45 20 54 28M10 36C19 44 26 37 32 32C38 37 45 44 54 36M6 32H58"
        stroke={PALE}
        strokeOpacity={0.85}
        strokeWidth={1.8}
        {...line}
      />
      <path
        className="k-film-slow"
        d="M10 27C22 19 42 19 54 27M6 32H58M10 37C22 45 42 45 54 37"
        stroke={WARM}
        strokeWidth={2}
        {...line}
      />
      <g className="k-film-fade">
        <circle
          className="k-film-move-slow"
          style={to('scale(0.4)')}
          cx={32}
          cy={32}
          r={7.5}
          fill={TIGHT}
        />
      </g>
    </>
  );
}

/** One gluey strand between the two layers, pinched in the middle. */
const strand = (x: number) =>
  `M${x} 24C${x} 30 ${x + 3} 30 ${x + 3} 32C${x + 3} 34 ${x} 34 ${x} 40H${x + 10}C${x + 10} 34 ${x + 7} 34 ${x + 7} 32C${x + 7} 30 ${x + 10} 30 ${x + 10} 24Z`;
const STRANDS = [13, 27, 41].map(strand).join('');
const SLAB = { x: 6, width: 52, height: 13, rx: 6.5 } as const;

/** 4. Two layers glued together; the glue thins and the layers slide past each other. */
function StuckLayers() {
  return (
    <>
      <path className="k-film-fade" d={STRANDS} fill={TIGHT} />
      <g className="k-film-move-slow" style={to('translateX(-6px)')}>
        <rect {...SLAB} y={39} {...off} />
        <rect {...SLAB} y={39} fill={COLD} />
      </g>
      <g className="k-film-move-slow" style={to('translateX(6px)')}>
        <rect {...SLAB} y={12} {...off} />
        <rect {...SLAB} y={12} fill={COLD} />
      </g>
      <path
        className="k-film-after"
        d="M18 5H46M22 2L18 5L22 8M42 2L46 5L42 8"
        stroke={WARM}
        strokeWidth={2.2}
        {...line}
      />
    </>
  );
}

const SLEEVE = 'M14 50C20 45 25 39 30 34';

/** 5. A nerve in its sleeve, sore at one point and firing; it calms. */
function IrritatedNerve() {
  return (
    <>
      <path
        d={SLEEVE}
        transform="translate(2.2 2.4)"
        stroke={OFF}
        strokeOpacity={0.7}
        strokeWidth={10}
        {...line}
      />
      <path d={SLEEVE} stroke={COLD} strokeWidth={10} {...line} />
      <path d="M4 59C13 51 22 43 30 34" stroke={PALE} strokeWidth={3} {...line} />
      <path
        d="M30 34C36 27 40 17 51 6M30 34C40 33 49 38 60 35"
        stroke={PALE}
        strokeWidth={2.4}
        {...line}
      />
      <g className="k-film-fade">
        <path
          className="k-film-spark"
          d="M32.8 23.4L34.4 17.6M39.5 28.5L44.7 25.5M40.3 37.8L46 39.8M31.9 44.8L33 50.7M19.7 37.8L14 39.8M20.5 28.5L15.3 25.5"
          stroke={TIGHT}
          strokeWidth={2.4}
          {...line}
        />
      </g>
      <circle cx={30} cy={34} r={6.5} fill={TIGHT} />
      <circle className="k-film-slow" cx={30} cy={34} r={6.5} fill={WARM} />
    </>
  );
}

const TRACK = { x: 8, y: 8, width: 48, height: 26, rx: 13 } as const;

/** 6. A switch stuck on, and the fibres it drives firing; it flips off and they go quiet. */
function StuckSwitch() {
  return (
    <>
      <g className="k-film-fade">
        <rect {...TRACK} {...off} />
        <rect {...TRACK} fill={COLD} />
      </g>
      <circle
        className="k-film-move"
        style={to('translateX(-22px)')}
        cx={43}
        cy={21}
        r={9.5}
        fill={PALE}
      />
      <path
        className="k-film-hold"
        d="M4 51H11L14 42L18 59L21 51H28L31 42L35 59L38 51H45L48 42L52 59L55 51H60"
        stroke={TIGHT}
        strokeWidth={2.4}
        {...line}
      />
      <path className="k-film-after" d="M4 51H60" stroke={WARM} strokeWidth={2.6} {...line} />
    </>
  );
}

const BRAIN =
  'M18 34C10 34 7 24 13 19C12 11 21 6 28 9C33 3 45 5 47 12C55 13 58 23 52 28C53 35 45 39 40 36C36 41 27 40 25 36C23 37 20 36 18 34Z';

/** 7. The feeling sits in the brain, which sends it to a spot where nothing is; the spot never changes. */
function MadeByBrain() {
  return (
    <>
      <path d={BRAIN} {...off} />
      <path d={BRAIN} fill={COLD} />
      <path
        d="M19 22C24 17 29 24 34 19M29 31C34 26 40 32 46 26"
        stroke={PALE}
        strokeOpacity={0.7}
        strokeWidth={1.8}
        {...line}
      />
      <g className="k-film-fade">
        <circle cx={41} cy={18} r={4.5} fill={TIGHT} />
        <path
          className="k-film-flow"
          d="M32 42V52"
          stroke={TIGHT}
          strokeWidth={2.2}
          strokeDasharray="2 4"
          {...line}
        />
      </g>
      <path d="M5 58H24M40 58H59" stroke={PALE} strokeOpacity={0.45} strokeWidth={2} {...line} />
      <circle cx={32} cy={58} r={4.5} stroke={PALE} strokeWidth={2} {...line} />
    </>
  );
}

const ICONS: Record<string, () => ReactNode> = {
  perforators: PinchedVessel,
  latch: ClampedVessel,
  trigger: MuscleCramp,
  densification: StuckLayers,
  nerves: IrritatedNerve,
  motor: StuckSwitch,
  perception: MadeByBrain,
};

/** The icon for one idea, by the account's id; nothing for an unknown one. */
export function IdeaIcon({ id }: { id: string }) {
  const Art = ICONS[id];
  if (!Art) return null;
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 64"
      className="k-idea-icon h-[76px] w-[76px] shrink-0 overflow-visible"
    >
      <Art />
    </svg>
  );
}
