'use client';

import { memo, useId, useState, type ReactNode } from 'react';
import { Flash, Glow, Loupe, P, Ridge, r2, seeded } from './kit';
import { Backdrop, HeroStage, clamp01, mix, useStage, type StagePoint } from './stage';

/**
 * The hero, "Two plates": two glass plates of the same patch of sky, side
 * by side over an observatory's ridge, lit from behind. The left is dated
 * 12 April 1950 and has nine points of light on it, each ringed in gold;
 * the right was taken six days later and has the same stars, and nine empty
 * dashed rings where the points were.
 *
 * A loupe looks at one spot on a plate, and a second lens shows the same
 * spot on the other plate, the two joined by a dashed line: a flash here,
 * nothing there. By itself the loupe visits the nine one by one, and each
 * ring is traced again as it arrives; the pointer takes the loupe over, on
 * either plate.
 *
 * What it says: nine points of light are on the 1950 plate and not on a
 * plate of the same sky six days later. Nothing about what they are.
 */

/** All nine rings are drawn and the loupe rests on the middle point. */
const STILL_AT = 4;

/** A plate's side, the lit face within it (the rest is its shaded edge), and its sky. */
const S = 380;
const FACE = 372;
const SKY = { x: 24, y: 24, w: 324 };

/** Where the nine sit on a plate, in the plate's own units. */
const NINE: [number, number][] = [
  [100, 100],
  [198, 82],
  [292, 118],
  [64, 196],
  [168, 176],
  [268, 214],
  [104, 296],
  [204, 284],
  [304, 306],
];
const RING = 20;

/** The order the loupe visits them in, and how long it gives each. */
const ORDER = [4, 1, 2, 5, 8, 7, 6, 3, 0];
const STEP = 2.9;
const DWELL = 2.05 / STEP;

const LENS = 66;
const ZOOM = 2.1;
/** How near one of the nine the pointer must be for the lens to settle on it. */
const SNAP = 30;

const PLATES = [
  { cx: 316, cy: 474, tilt: -4, phase: 0 },
  { cx: 732, cy: 474, tilt: 4, phase: 2.1 },
] as const;

/** The same stars on both plates, point for point, none where a ring goes. */
const STARS = (() => {
  const random = seeded(19500412);
  const stars: { x: number; y: number; r: number; o: number }[] = [];
  for (let i = 0; i < 120 && stars.length < 30; i++) {
    const x = SKY.x + 14 + random() * (SKY.w - 28);
    const y = SKY.y + 14 + random() * (SKY.w - 28);
    const big = Math.pow(random(), 3);
    if (NINE.some(([nx, ny]) => Math.hypot(nx - x, ny - y) < RING + 12)) continue;
    stars.push({ x: r2(x), y: r2(y), r: r2(1.5 + big * 3.2), o: r2(0.42 + big * 0.55) });
  }
  return stars;
})();

interface Pose {
  x: number;
  y: number;
  a: number;
}

/** Where a plate floats at `t`: it rises and falls a little and rocks on its tilt. */
function pose(i: 0 | 1, t: number): Pose {
  const p = PLATES[i];
  return {
    x: p.cx,
    y: r2(p.cy + 8 * Math.sin(t * 0.5 + p.phase)),
    a: r2(p.tilt + 0.8 * Math.sin(t * 0.37 + p.phase * 1.7)),
  };
}

const place = (q: Pose) => `translate(${q.x} ${q.y}) rotate(${q.a}) translate(${-S / 2} ${-S / 2})`;

/** A point of the stage, in a plate's own units. */
function toPlate(q: Pose, p: StagePoint) {
  const a = (-q.a * Math.PI) / 180;
  const dx = p.x - q.x;
  const dy = p.y - q.y;
  return {
    u: dx * Math.cos(a) - dy * Math.sin(a) + S / 2,
    v: dx * Math.sin(a) + dy * Math.cos(a) + S / 2,
  };
}

/** A point of a plate, on the stage. */
function toStage(q: Pose, u: number, v: number) {
  const a = (q.a * Math.PI) / 180;
  const dx = u - S / 2;
  const dy = v - S / 2;
  return {
    x: r2(q.x + dx * Math.cos(a) - dy * Math.sin(a)),
    y: r2(q.y + dx * Math.sin(a) + dy * Math.cos(a)),
  };
}

/** Where the loupe is on its own round of the nine, on the 1950 plate. */
function tourAt(t: number) {
  const steps = Math.max(0, t - STILL_AT) / STEP;
  const n = Math.floor(steps);
  const f = steps - n;
  const [x0, y0] = NINE[ORDER[n % 9]];
  if (f < DWELL) return { u: x0, v: y0 };
  const [x1, y1] = NINE[ORDER[(n + 1) % 9]];
  const k = (f - DWELL) / (1 - DWELL);
  const e = k * k * (3 - 2 * k);
  return { u: mix(x0, x1, e), v: mix(y0, y1, e) };
}

/**
 * How far round ring `k` a bright stroke has got: once across all nine as
 * the figure starts to play, and again on a ring each time the loupe
 * arrives at it. Past 1 the stroke fades.
 */
function traceAt(k: number, t: number, touring: boolean) {
  const opening = (t - (STILL_AT + 0.35 + 0.3 * k)) / 0.6;
  let visit = -1;
  if (touring) {
    const n = Math.floor(Math.max(0, t - STILL_AT) / STEP);
    if (n >= 1 && ORDER[n % 9] === k) visit = (t - (STILL_AT + n * STEP) - 0.25) / 0.6;
  }
  return Math.max(opening, visit);
}

const TAB = { h: 58, fs: 36 };

/**
 * One plate, in its own units: its frame with a shaded edge, its sky and
 * stars, the nine places, and its date on a paper tab at the top. On the
 * 1950 plate the nine are flashes, ringed in gold (`drawn` of the rings are
 * drawn, for the moments before the figure's still); on the later plate
 * they are empty dashed rings.
 */
const PlateArt = memo(function PlateArt({
  later,
  drawn,
  label,
  tab,
}: {
  later: boolean;
  drawn: number;
  label: string;
  tab: number;
}) {
  return (
    <g>
      <rect width={S} height={S} rx={32} fill={P.lilac} />
      <rect width={FACE} height={FACE} rx={30} fill={P.pale} />
      <rect x={SKY.x} y={SKY.y} width={SKY.w} height={SKY.w} rx={18} fill={P.night} />
      {/* The glass catching the light across one corner. */}
      <path
        d={`M${SKY.x + 60} ${SKY.y}H${SKY.x + 150}L${SKY.x} ${SKY.y + 150}V${SKY.y + 60}Z`}
        fill={P.white}
        opacity={0.06}
      />
      <g fill={P.white}>
        {STARS.map((s) => (
          <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={s.r} fillOpacity={s.o} />
        ))}
      </g>
      {NINE.map(([x, y], k) =>
        later ? (
          <circle
            key={k}
            cx={x}
            cy={y}
            r={RING}
            fill="none"
            stroke={P.lilac}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeDasharray="5 9"
            opacity={0.85}
          />
        ) : (
          <g key={k}>
            <Flash x={x} y={y} r={5.5} />
            <circle
              cx={x}
              cy={y}
              r={RING}
              fill="none"
              stroke={P.gold}
              strokeWidth={4}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={r2(1 - clamp01(drawn - k))}
              transform={`rotate(-90 ${x} ${y})`}
            />
          </g>
        )
      )}
      {/* The date, on a paper tab over the top edge. */}
      <g transform={`translate(${r2((FACE - tab) / 2)} ${-TAB.h + 14})`}>
        <rect y={5} width={tab} height={TAB.h} rx={15} fill="#dfcf9c" />
        <rect width={tab} height={TAB.h} rx={15} fill={P.cream} />
        <text
          x={tab / 2}
          y={TAB.h / 2 + TAB.fs * 0.35}
          textAnchor="middle"
          fontSize={TAB.fs}
          fontWeight={700}
          fill="var(--ll-on-accent)"
          style={{ fontFamily: 'var(--ll-label)', letterSpacing: '0.07em' }}
        >
          {label}
        </text>
      </g>
    </g>
  );
});

const LABELS = [
  { label: '12 APRIL 1950', tab: 296 },
  { label: 'SIX DAYS LATER', tab: 312 },
] as const;

/** The observatory the plates came from, low along the bottom, and the hill it stands on. */
const Setting = memo(function Setting() {
  return (
    <g>
      <Ridge seed={41} y={918} amp={44} fill={P.ground2} />
      <g transform="translate(822 912)">
        <path d="M-52 0V-34Q-52 -40 -46 -40H46Q52 -40 52 -34V0Z" fill={P.indigo} />
        <path d="M14 0V-40H46Q52 -40 52 -34V0Z" fill={P.ground3} />
        <rect x={-56} y={-46} width={112} height={9} rx={4.5} fill={P.violet} opacity={0.7} />
        <path d="M-50 -44A50 50 0 0 1 50 -44Z" fill={P.indigo} />
        <path d="M0 -94A50 50 0 0 1 50 -44H16A34 50 0 0 0 0 -94Z" fill={P.ground3} />
        <path
          d="M-10 -48V-88Q-10 -93 -5 -93H5Q10 -93 10 -88V-48Z"
          fill={P.night}
          transform="rotate(-22 0 -44)"
        />
        <rect x={-40} y={-28} width={15} height={12} rx={3.5} fill={P.lilac} />
      </g>
      <Ridge seed={7} y={962} amp={30} fill={P.ground} step={260} />
    </g>
  );
});

/** What the pair shows, in a line under them. */
const Caption = memo(function Caption() {
  return (
    <g>
      <rect x={144} y={748} width={760} height={66} rx={33} fill={P.night} opacity={0.85} />
      <text
        x={524}
        y={794}
        textAnchor="middle"
        fontSize={37}
        fontWeight={600}
        fill={P.pale}
        style={{ fontFamily: 'var(--ll-label)', letterSpacing: '0.08em' }}
      >
        NINE POINTS OF LIGHT, ON ONE PLATE ONLY
      </text>
    </g>
  );
});

/** What a lens shows: `children`, drawn again larger about the lens's middle and cut to its circle. */
function Magnified({
  id,
  x,
  y,
  children,
}: {
  id: string;
  x: number;
  y: number;
  children: ReactNode;
}) {
  return (
    <>
      <defs>
        <clipPath id={id}>
          <circle cx={x} cy={y} r={LENS} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x={x - LENS} y={y - LENS} width={LENS * 2} height={LENS * 2} fill={P.deep} />
        <g transform={`translate(${x} ${y}) scale(${ZOOM}) translate(${-x} ${-y})`}>{children}</g>
      </g>
    </>
  );
}

export function PlatesHero() {
  const stage = useStage(STILL_AT);
  const id = useId().replace(/:/g, '');
  const { t, point } = stage;
  const poses = [pose(0, t), pose(1, t)] as const;
  const drawn = r2(Math.min(9, Math.max(0, (t - 0.4) / 0.32)));

  // The plate the pointer is over, and where on it.
  let over: { side: 0 | 1; u: number; v: number } | null = null;
  if (point) {
    for (const side of [0, 1] as const) {
      const at = toPlate(poses[side], point);
      if (at.u > -10 && at.u < S + 10 && at.v > -10 && at.v < S + 10) {
        // Near one of the nine places the lens settles on it, so the two
        // lenses show that place squarely.
        const near = NINE.find(([x, y]) => Math.hypot(x - at.u, y - at.v) < SNAP);
        over = {
          side,
          u: near ? near[0] : Math.min(S - 24, Math.max(24, at.u)),
          v: near ? near[1] : Math.min(S - 24, Math.max(24, at.v)),
        };
        break;
      }
    }
  }
  const side = over?.side ?? 0;
  const target = over ?? tourAt(t);

  // The lens glides to where it is wanted: quickly under the pointer, slowly
  // on its own round. Its place is kept from frame to frame.
  const [lens, setLens] = useState(() => ({ t: STILL_AT, ...tourAt(STILL_AT) }));
  if (lens.t !== t) {
    const dt = Math.min(0.1, Math.max(0, t - lens.t));
    const k = 1 - Math.exp(-dt * (over ? 18 : 5));
    setLens({ t, u: mix(lens.u, target.u, k), v: mix(lens.v, target.v, k) });
  }
  const at = stage.still ? target : lens;
  const main = toStage(poses[side], at.u, at.v);
  const twin = toStage(poses[side === 0 ? 1 : 0], at.u, at.v);

  // The dashed line between the two lenses, from rim to rim.
  const gap = Math.hypot(twin.x - main.x, twin.y - main.y) || 1;
  const ux = (twin.x - main.x) / gap;
  const uy = (twin.y - main.y) / gap;
  const rim = LENS + 8;

  const plate = (i: 0 | 1) => (
    <g transform={place(poses[i])}>
      <PlateArt later={i === 1} drawn={drawn} label={LABELS[i].label} tab={LABELS[i].tab} />
    </g>
  );

  return (
    <>
      <Backdrop seed={23} stars={60} sparkles={4} />
      <HeroStage stage={stage} anchor="center">
        <Setting />
        {/* Each plate is lit from behind and throws a soft dark shape. */}
        {([0, 1] as const).map((i) => (
          <g key={i}>
            <Glow x={poses[i].x} y={poses[i].y} r={340} tone="white" opacity={0.55} />
            <rect
              width={S}
              height={S}
              rx={32}
              fill={P.night}
              opacity={0.42}
              transform={`translate(16 22) ${place(poses[i])}`}
            />
          </g>
        ))}
        {plate(0)}
        {plate(1)}
        {/* A bright stroke going round a ring. */}
        <g transform={place(poses[0])}>
          {NINE.map(([x, y], k) => {
            const p = traceAt(k, t, !over);
            if (p <= 0 || p >= 1.5) return null;
            return (
              <circle
                key={k}
                cx={x}
                cy={y}
                r={RING}
                fill="none"
                stroke={P.white}
                strokeWidth={6}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={r2(1 - Math.min(1, p))}
                opacity={r2(p < 1 ? 1 : 1 - (p - 1) / 0.5)}
                transform={`rotate(-90 ${x} ${y})`}
              />
            );
          })}
        </g>
        <Caption />
        <path
          d={`M${r2(main.x + ux * rim)} ${r2(main.y + uy * rim)}L${r2(twin.x - ux * rim)} ${r2(twin.y - uy * rim)}`}
          stroke={P.pale}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray="2 13"
          opacity={0.75}
        />
        {/* The same spot on the other plate. */}
        <Magnified id={`${id}-twin`} x={twin.x} y={twin.y}>
          {plate(side === 0 ? 1 : 0)}
        </Magnified>
        <circle cx={twin.x} cy={twin.y} r={LENS} fill="none" stroke={P.lilac} strokeWidth={7} />
        {/* The loupe itself. */}
        <Loupe x={main.x} y={main.y} r={LENS} rotate={side === 0 ? 38 : -38}>
          <Magnified id={`${id}-main`} x={main.x} y={main.y}>
            {plate(side)}
          </Magnified>
        </Loupe>
      </HeroStage>
    </>
  );
}
