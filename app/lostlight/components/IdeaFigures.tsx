'use client';

import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/utils/styles';
import { Flash, StarField } from '../art/kit';

/**
 * The row's figures: one small diagram for each idea about the flashes,
 * that the reader can work. Each plays slowly by itself while it is on
 * screen; moving the mouse over it, tapping it or using the slider under it
 * takes over and holds it where the reader leaves it. A line under each says
 * what it shows at that moment, and is the slider's spoken value. With
 * reduced motion each holds still at its telling moment.
 */

const W = 240;
const H = 140;
const NIGHT = 'var(--ll-night)';
const PALE = 'var(--ll-pale)';
const PAPER = 'var(--ll-cream)';

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** Rounded, so the server's drawing and the browser's agree to the digit. */
const round = (v: number, places = 2) => Math.round(v * 10 ** places) / 10 ** places;

/**
 * A figure's one value, 0 to 1. It loops through a period by itself while
 * the figure is on screen, until the reader takes it over.
 */
function useFigureValue(still: number, period: number) {
  const ref = useRef<SVGSVGElement>(null);
  const [value, setValue] = useState(still);
  const held = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      new URLSearchParams(window.location.search).get('lostlight-motion') === 'reduce';
    if (reduce) return;
    let v = still;
    let raf = 0;
    let last = 0;
    let visible = false;
    const tick = (t: number) => {
      raf = 0;
      if (!visible || held.current) {
        last = 0;
        return;
      }
      if (last) {
        v = (v + (t - last) / 1000 / period) % 1;
        setValue(v);
      }
      last = t;
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [still, period]);

  const hold = (v: number) => {
    held.current = true;
    setValue(v);
  };
  return { ref, value, hold };
}

/** Where a pointer is, in the figure's own units. */
function local(event: PointerEvent<SVGSVGElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

/**
 * The card around a figure: the drawing, the line saying what it shows,
 * and the slider. The mouse works the figure by moving over it; a tap
 * places it, so a swipe across the row still scrolls the row.
 */
function FigureCard({
  figure,
  label,
  status,
  lit,
  value,
  onValue,
  onPoint,
  children,
}: {
  figure: ReturnType<typeof useFigureValue>;
  label: string;
  status: string;
  lit: boolean;
  value: number;
  onValue: (v: number) => void;
  onPoint: (x: number, y: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="ll-card p-2.5">
      <svg
        ref={figure.ref}
        viewBox={`0 0 ${W} ${H}`}
        aria-hidden
        className="block h-auto w-full cursor-crosshair touch-pan-x touch-pan-y rounded-[20px]"
        onPointerMove={(e) => e.pointerType === 'mouse' && onPoint(local(e).x, local(e).y)}
        onPointerDown={(e) => onPoint(local(e).x, local(e).y)}
      >
        <rect width={W} height={H} fill={NIGHT} />
        {children}
      </svg>
      <div className="px-1.5 pb-1 pt-3">
        <p className="flex min-h-[2.6em] items-start gap-2 text-[13px] font-medium leading-[1.3] text-[var(--ll-text)]">
          <span
            aria-hidden
            className={cn(
              'mt-[3px] h-2 w-2 shrink-0 rounded-full transition-colors',
              lit ? 'bg-[var(--ll-accent)]' : 'bg-[var(--ll-ink-2)] opacity-50'
            )}
          />
          {status}
        </p>
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(value * 1000)}
          aria-label={label}
          aria-valuetext={status}
          onChange={(e) => onValue(Number(e.target.value) / 1000)}
          className="ll-range mt-1.5 w-full"
        />
        <p className="ll-label text-[11.5px] text-[var(--ll-mute)]">{label}</p>
      </div>
    </div>
  );
}

/* 1. Fewer in Earth's shadow ---------------------------------------------- */

/* The sun off to the left, the Earth, the shadow it casts away from the sun,
   and something flat on an orbit: it glints in sunlight and goes dark in the
   shadow. The glints it left behind fade along the orbit, so the gap where
   the shadow is shows. */
const EARTH = { x: 92, y: 70, r: 20 };
const ORBIT = 56;
const inShadow = (a: number) =>
  Math.cos(a) > 0 && Math.abs(ORBIT * Math.sin(a)) < EARTH.r - 2 * Math.cos(a);

function ShadowFigure() {
  const figure = useFigureValue(0.86, 14);
  const a = figure.value * Math.PI * 2;
  const px = round(EARTH.x + ORBIT * Math.cos(a));
  const py = round(EARTH.y + ORBIT * Math.sin(a));
  const dark = inShadow(a);
  const trail = Array.from({ length: 36 }, (_, k) => (k / 36) * Math.PI * 2);
  return (
    <FigureCard
      figure={figure}
      label="Move it along its orbit"
      status={dark ? 'In Earth’s shadow: no sunlight, no glint' : 'In sunlight: it can glint'}
      lit={!dark}
      value={figure.value}
      onValue={figure.hold}
      onPoint={(x, y) => {
        const angle = Math.atan2(y - EARTH.y, x - EARTH.x);
        figure.hold((angle / (Math.PI * 2) + 1) % 1);
      }}
    >
      <StarField
        twinkle={false}
        seed={21}
        x={4}
        y={4}
        w={W - 8}
        h={H - 8}
        n={46}
        scale={0.7}
        fill={PALE}
      />
      {/* The sun's light coming in from the left. */}
      <circle cx={-26} cy={EARTH.y} r={56} fill={PAPER} fillOpacity={0.14} />
      <circle cx={-26} cy={EARTH.y} r={36} fill={PAPER} fillOpacity={0.5} />
      {[34, 52, 88, 106].map((y) => (
        <path key={y} d={`M14 ${y}H58`} stroke={PAPER} strokeOpacity={0.35} strokeDasharray="3 5" />
      ))}
      {/* The shadow, narrowing a little as it goes. */}
      <path
        d={`M${EARTH.x} ${EARTH.y - EARTH.r}L${W} ${EARTH.y - EARTH.r + 6}V${EARTH.y + EARTH.r - 6}L${EARTH.x} ${EARTH.y + EARTH.r}Z`}
        fill="#000"
        fillOpacity={0.42}
      />
      <circle
        cx={EARTH.x}
        cy={EARTH.y}
        r={ORBIT}
        fill="none"
        stroke={PALE}
        strokeOpacity={0.28}
        strokeDasharray="2 4"
      />
      {/* The glints already left behind. */}
      {trail.map((t, k) => {
        const age = (a - t + Math.PI * 4) % (Math.PI * 2);
        if (inShadow(t) || age > Math.PI * 1.7 || age < 0.12) return null;
        return (
          <circle
            key={k}
            cx={round(EARTH.x + ORBIT * Math.cos(t))}
            cy={round(EARTH.y + ORBIT * Math.sin(t))}
            r={1.7}
            fill="var(--ll-accent)"
            fillOpacity={round(0.85 * (1 - age / (Math.PI * 1.7)))}
          />
        );
      })}
      {/* The Earth, lit from the left. */}
      <circle cx={EARTH.x} cy={EARTH.y} r={EARTH.r + 3} fill="var(--ll-cyan)" fillOpacity={0.2} />
      <circle cx={EARTH.x} cy={EARTH.y} r={EARTH.r} fill="var(--ll-sea)" />
      <path
        d={`M${EARTH.x} ${EARTH.y - EARTH.r}A${EARTH.r} ${EARTH.r} 0 0 0 ${EARTH.x} ${EARTH.y + EARTH.r}A${EARTH.r * 0.45} ${EARTH.r} 0 0 1 ${EARTH.x} ${EARTH.y - EARTH.r}Z`}
        fill={PALE}
        fillOpacity={0.75}
      />
      <path
        d={`M${EARTH.x - 14} ${EARTH.y - 6}q6 -5 12 -1t10 2M${EARTH.x - 8} ${EARTH.y + 8}q5 -3 9 0`}
        fill="none"
        stroke="var(--ll-pale)"
        strokeOpacity={0.55}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      {/* The object itself. */}
      {dark ? (
        <g>
          <circle
            cx={px}
            cy={py}
            r={7}
            fill="none"
            stroke={PALE}
            strokeOpacity={0.4}
            strokeDasharray="2 2"
          />
          <rect
            x={px - 3}
            y={py - 1.5}
            width={6}
            height={3}
            fill="var(--ll-ink-2)"
            fillOpacity={0.6}
          />
        </g>
      ) : (
        <g>
          <path
            d={`M${px} ${py}L${px - 16} ${py + (py < EARTH.y ? -9 : 9)}`}
            stroke="var(--ll-accent)"
            strokeOpacity={0.55}
            strokeWidth={1.2}
          />
          <Flash x={px} y={py} r={3} />
          <rect
            x={px - 3}
            y={py - 1.5}
            width={6}
            height={3}
            fill={PAPER}
            transform={`rotate(${round((a * 180) / Math.PI)} ${px} ${py})`}
          />
        </g>
      )}
    </FigureCard>
  );
}

/* 2. More on certain dates ------------------------------------------------ */

/* A run of nights along the bottom, each with a bar for its flashes, and
   marks under the nights near a test or a wave of reports. The night the
   reader picks shows its plate above. A drawing of the claim, not data. */
const NIGHTS = 24;
const TESTS = [5, 17];
const REPORTS = [11];
const nightX = (d: number) => 18 + d * 8.9;
const bump = (d: number, at: number[], k: number) =>
  at.reduce((sum, c) => sum + k * Math.exp(-((d - c) ** 2) / 2.2), 0);
const flashesOn = (d: number) =>
  Math.min(
    9,
    Math.round(1 + bump(d, TESTS, 6) + bump(d, REPORTS, 4.5) + ((d * 7) % 3 === 0 ? 1 : 0))
  );
const PLATE_FLASHES: [number, number][] = [
  [104, 30],
  [140, 22],
  [121, 46],
  [158, 40],
  [94, 52],
  [132, 60],
  [150, 54],
  [112, 18],
  [166, 26],
];

function DatesFigure() {
  const figure = useFigureValue(TESTS[0] / NIGHTS + 0.01, 16);
  const day = Math.min(NIGHTS - 1, Math.floor(figure.value * NIGHTS));
  const count = flashesOn(day);
  const nearTest = TESTS.some((t) => Math.abs(day - t) <= 1);
  const nearReport = REPORTS.some((t) => Math.abs(day - t) <= 1);
  const status = nearTest
    ? 'A night near a 1950s nuclear test: more flashes'
    : nearReport
      ? 'A night near a wave of sighting reports: more flashes'
      : 'An ordinary night: fewer flashes';
  const sx = nightX(day);
  return (
    <FigureCard
      figure={figure}
      label="Go night by night"
      status={status}
      lit={nearTest || nearReport}
      value={figure.value}
      onValue={figure.hold}
      onPoint={(x) => figure.hold(clamp((x - 14) / (NIGHTS * 8.9), 0, 0.999))}
    >
      {/* That night's plate. */}
      <rect x={82} y={8} width={96} height={64} rx={2} fill={PAPER} />
      <rect x={86} y={12} width={88} height={56} fill={NIGHT} />
      <StarField
        twinkle={false}
        seed={300 + day}
        x={88}
        y={14}
        w={84}
        h={52}
        n={30}
        scale={0.6}
        fill={PALE}
      />
      {PLATE_FLASHES.slice(0, count).map(([x, y], i) => (
        <Flash key={i} x={x} y={y} r={2} />
      ))}
      <path
        d={`M${sx} 84L130 74`}
        stroke={PALE}
        strokeOpacity={0.35}
        strokeDasharray="2 3"
        fill="none"
      />
      {/* The nights, each with a bar for its flashes. */}
      <path d={`M12 116H${W - 12}`} stroke={PALE} strokeOpacity={0.3} />
      {Array.from({ length: NIGHTS }, (_, d) => {
        const h = flashesOn(d) * 3.2;
        const on = d === day;
        return (
          <rect
            key={d}
            x={nightX(d) - 2.6}
            y={114 - h}
            width={5.2}
            height={h}
            rx={1.2}
            fill={on ? 'var(--ll-accent)' : PALE}
            fillOpacity={on ? 1 : 0.32}
          />
        );
      })}
      {TESTS.map((d) => (
        <path key={d} d={`M${nightX(d)} 121l4 4.5-4 4.5-4-4.5Z`} fill={PAPER} fillOpacity={0.9} />
      ))}
      {REPORTS.map((d) => (
        <circle
          key={d}
          cx={nightX(d)}
          cy={125.5}
          r={3.6}
          fill="none"
          stroke={PAPER}
          strokeOpacity={0.9}
          strokeWidth={1.4}
        />
      ))}
      <rect
        x={sx - 5}
        y={82}
        width={10}
        height={36}
        rx={3}
        fill="none"
        stroke="var(--ll-accent)"
        strokeWidth={1.2}
      />
    </FigureCard>
  );
}

/* 3. Fewer during magnetic storms ------------------------------------------ */

/* The solar wind from the left pressing on the Earth's magnetic field. The
   stronger the storm, the harder it presses, the brighter the aurora, and
   the fewer flashes on the orbit around it. */
const RING: [number, number][] = Array.from({ length: 8 }, (_, i) => {
  const t = (i / 8) * Math.PI * 2 + 0.3;
  return [round(150 + 50 * Math.cos(t)), round(70 + 34 * Math.sin(t))];
});

function StormFigure() {
  const figure = useFigureValue(0.15, 12);
  // The loop rises and falls; the reader's value is the strength itself.
  const [own, setOwn] = useState<number | null>(null);
  const s = own ?? round((1 - Math.cos(figure.value * Math.PI * 2)) / 2, 3);
  const take = (v: number) => {
    setOwn(v);
    figure.hold(v);
  };
  const seen = Math.round(RING.length * (1 - 0.8 * s));
  const status =
    s < 0.34
      ? 'Quiet sun: flashes as usual'
      : s < 0.67
        ? 'A storm building: fewer flashes'
        : 'A magnetic storm: the fewest flashes';
  const ex = 150;
  const ey = 70;
  return (
    <FigureCard
      figure={figure}
      label="Turn the storm up"
      status={status}
      lit={s < 0.34}
      value={s}
      onValue={take}
      onPoint={(x) => take(clamp((x - 20) / 200))}
    >
      <StarField
        twinkle={false}
        seed={33}
        x={4}
        y={4}
        w={W - 8}
        h={H - 8}
        n={40}
        scale={0.65}
        fill={PALE}
      />
      {/* The solar wind. */}
      {Array.from({ length: 7 }, (_, i) => {
        const y = 16 + i * 18;
        const reach = 40 + s * 46;
        return (
          <path
            key={i}
            d={`M6 ${y}q6 -${3 + s * 3} 12 0t12 0t12 0${s > 0.4 ? 't12 0' : ''}${s > 0.75 ? 't12 0' : ''}`}
            fill="none"
            stroke={PAPER}
            strokeOpacity={0.25 + s * 0.5}
            strokeWidth={1.1 + s * 0.8}
            strokeLinecap="round"
            transform={`translate(${reach - 40} 0)`}
          />
        );
      })}
      {/* The field: pressed in on the sun's side, stretched out behind. */}
      {[1, 2, 3].map((k) => {
        const front = 14 + k * (13 - 7 * s);
        const h = 10 + k * 11;
        const tail = W + 10;
        return (
          <path
            key={k}
            d={`M${ex + 6} ${ey - h}C${ex - front * 1.5} ${ey - h} ${ex - front * 1.5} ${ey + h} ${ex + 6} ${ey + h}M${ex + 6} ${ey - h}C${ex + 40} ${ey - h} ${tail - 30} ${ey - h * (0.55 - s * 0.2)} ${tail} ${ey - h * (0.5 - s * 0.2)}M${ex + 6} ${ey + h}C${ex + 40} ${ey + h} ${tail - 30} ${ey + h * (0.55 - s * 0.2)} ${tail} ${ey + h * (0.5 - s * 0.2)}`}
            fill="none"
            stroke="var(--ll-lilac)"
            strokeOpacity={0.45 + s * 0.3}
            strokeWidth={1.4}
          />
        );
      })}
      {/* The orbit and the flashes on it. */}
      <ellipse
        cx={ex}
        cy={ey}
        rx={50}
        ry={34}
        fill="none"
        stroke={PALE}
        strokeOpacity={0.22}
        strokeDasharray="2 4"
      />
      {RING.map(([x, y], i) =>
        i < seen ? (
          <Flash key={i} x={x} y={y} r={2.4} />
        ) : (
          <circle key={i} cx={x} cy={y} r={1.6} fill={PALE} fillOpacity={0.18} />
        )
      )}
      {/* The Earth, and its aurora as the storm grows. */}
      <ellipse
        cx={ex}
        cy={ey - 14}
        rx={9}
        ry={3.5}
        fill="var(--ll-mark)"
        fillOpacity={0.2 + s * 0.8}
      />
      <ellipse
        cx={ex}
        cy={ey + 14}
        rx={9}
        ry={3.5}
        fill="var(--ll-mark)"
        fillOpacity={0.2 + s * 0.8}
      />
      <circle cx={ex} cy={ey} r={13} fill="var(--ll-sea)" />
      <path
        d={`M${ex} ${ey - 13}A13 13 0 0 0 ${ex} ${ey + 13}A6 13 0 0 1 ${ex} ${ey - 13}Z`}
        fill={PALE}
        fillOpacity={0.7}
      />
    </FigureCard>
  );
}

/* 4. Or flaws in the plates ------------------------------------------------ */

/* A plate under a loupe. A star is blurred by the telescope into a soft
   round spot; a flash that came through the telescope is blurred the same
   way; a flaw in the emulsion is sharp-edged. The loupe shows which is
   which. */
const MARKS = {
  star: { x: 48, y: 62 },
  flash: { x: 120, y: 46 },
  flaw: { x: 190, y: 86 },
};
const LOUPE_PATH: [number, number][] = [
  [26, 74],
  [MARKS.star.x, MARKS.star.y],
  [MARKS.flash.x, MARKS.flash.y],
  [MARKS.flaw.x, MARKS.flaw.y],
  [214, 80],
];

function along(v: number): [number, number] {
  const t = clamp(v) * (LOUPE_PATH.length - 1);
  const i = Math.min(LOUPE_PATH.length - 2, Math.floor(t));
  const f = t - i;
  const [x0, y0] = LOUPE_PATH[i];
  const [x1, y1] = LOUPE_PATH[i + 1];
  // Ease into each point, so the loupe rests on it.
  const e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
  return [round(x0 + (x1 - x0) * e), round(y0 + (y1 - y0) * e)];
}

function PlateMarks({ ids }: { ids: { soft: string; softFlash: string } }) {
  return (
    <>
      <StarField
        twinkle={false}
        seed={404}
        x={6}
        y={6}
        w={W - 12}
        h={H - 12}
        n={60}
        scale={0.65}
        fill={PALE}
      />
      {[
        [30, 30],
        [84, 104],
        [160, 24],
        [206, 40],
        [150, 112],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={3.4} fill={`url(#${ids.soft})`} />
      ))}
      <circle cx={MARKS.star.x} cy={MARKS.star.y} r={6} fill={`url(#${ids.soft})`} />
      <circle cx={MARKS.flash.x} cy={MARKS.flash.y} r={5} fill={`url(#${ids.softFlash})`} />
      {/* The flaw: a sharp chip with a hairline crack running from it. */}
      <path
        d={`M${MARKS.flaw.x - 3} ${MARKS.flaw.y - 2}l3.5 -2.4 3 2.8 -1.2 3.6 -4.2 .4Z`}
        fill={PALE}
      />
      <path
        d={`M${MARKS.flaw.x + 2} ${MARKS.flaw.y + 2}l5 7 -2 6 6 9M${MARKS.flaw.x - 3} ${MARKS.flaw.y - 1}l-9 -6 -3 -9`}
        fill="none"
        stroke={PALE}
        strokeOpacity={0.7}
        strokeWidth={0.6}
      />
    </>
  );
}

function FlawFigure() {
  // Still at a quarter: the loupe on the flash.
  const figure = useFigureValue(0.25, 14);
  const [point, setPoint] = useState<[number, number] | null>(null);
  const loop = round((1 - Math.cos(figure.value * Math.PI * 2)) / 2, 3);
  const [lx, ly] = point ?? along(loop);
  const id = useId().replace(/:/g, '');
  const ids = { soft: `${id}-soft`, softFlash: `${id}-flash`, lens: `${id}-lens` };
  const near = (m: { x: number; y: number }) => Math.hypot(lx - m.x, ly - m.y) < 14;
  const status = near(MARKS.flash)
    ? 'A flash: blurred just like the stars around it'
    : near(MARKS.star)
      ? 'A star: blurred into a soft spot by the telescope'
      : near(MARKS.flaw)
        ? 'A flaw: sharp-edged, in the emulsion itself'
        : 'Move the loupe over a point';
  const zoom = 2.6;
  return (
    <FigureCard
      figure={figure}
      label="Move the loupe"
      status={status}
      lit={near(MARKS.flash)}
      value={point ? clamp((lx - 26) / 188) : loop}
      onValue={(v) => {
        setPoint(along(v));
        figure.hold(v);
      }}
      onPoint={(x, y) => {
        setPoint([clamp(x, 30, W - 30), clamp(y, 30, H - 30)]);
        figure.hold(figure.value);
      }}
    >
      <defs>
        <radialGradient id={ids.soft}>
          <stop offset="0" stopColor="var(--ll-pale)" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="var(--ll-pale)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--ll-pale)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ids.softFlash}>
          <stop offset="0" stopColor="var(--ll-accent)" stopOpacity="1" />
          <stop offset="0.45" stopColor="var(--ll-accent)" stopOpacity="0.6" />
          <stop offset="1" stopColor="var(--ll-accent)" stopOpacity="0" />
        </radialGradient>
        <clipPath id={ids.lens}>
          <circle cx={lx} cy={ly} r={27} />
        </clipPath>
      </defs>
      {/* The plate's edge, then its sky. */}
      <rect
        x={3}
        y={3}
        width={W - 6}
        height={H - 6}
        rx={3}
        fill="none"
        stroke={PAPER}
        strokeOpacity={0.3}
      />
      <PlateMarks ids={ids} />
      {/* The loupe: the same plate, nearer. */}
      <path
        d={`M${lx + 20} ${ly + 20}L${lx + 34} ${ly + 34}`}
        stroke={PAPER}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <g clipPath={`url(#${ids.lens})`}>
        <rect x={lx - 28} y={ly - 28} width={56} height={56} fill="#070420" />
        <g transform={`translate(${lx} ${ly}) scale(${zoom}) translate(${-lx} ${-ly})`}>
          <PlateMarks ids={ids} />
        </g>
      </g>
      <circle cx={lx} cy={ly} r={27} fill="none" stroke={PAPER} strokeWidth={3} />
      <circle cx={lx} cy={ly} r={29.5} fill="none" stroke="#000" strokeOpacity={0.3} />
    </FigureCard>
  );
}

/** The figure for one idea in the row, by the idea's id. */
export function IdeaFigure({ id }: { id: string }) {
  switch (id) {
    case 'shadow':
      return <ShadowFigure />;
    case 'dates':
      return <DatesFigure />;
    case 'storms':
      return <StormFigure />;
    default:
      return <FlawFigure />;
  }
}
