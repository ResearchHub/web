'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import { LOSSES } from '../data/content';
import { ACCENT, FAINT, Flash, INK, Stars } from './Pictures';
import { Cited } from './Parts';

const FIRST = 1944;
const LAST = 2026;
/** The year the plate was exposed: it starts to age from here. */
const EXPOSED = 1950;
const PLAY_SECONDS = 10;
const REST_SECONDS = 3;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before `a`, 1 after `b`, eased between. */
const ramp = (k: number, a: number, b: number) => {
  const x = clamp01((k - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Where mold blooms on the plate's sky, when it starts (as a share of its age), and how big it grows. */
const MOLD = [
  { x: 52, y: 66, r: 15, at: 0.18 },
  { x: 160, y: 150, r: 19, at: 0.32 },
  { x: 96, y: 186, r: 11, at: 0.46 },
  { x: 178, y: 58, r: 12, at: 0.58 },
  { x: 140, y: 102, r: 14, at: 0.8 },
];

/** Chips of emulsion that flake away, and when. The last takes the flash with it. */
const FLAKES = [
  { d: 'M20 196L44 188L52 206L38 214L20 212Z', at: 0.52 },
  { d: 'M188 20L214 20L214 44L200 40L192 30Z', at: 0.66 },
  { d: 'M138 102L154 94L168 104L162 122L144 120Z', at: 0.9 },
];

const FLASH = { x: 152, y: 108 };

/**
 * One plate in its paper holder, aged to `k` (0 new, 1 today): its sky fades
 * and silvers at the edges, mold blooms, a crack runs across, and chips of
 * emulsion flake away, the last taking the ringed flash with it. An
 * illustration of the ways the call names, not of any one plate.
 */
function AgeingPlate({ k }: { k: number }) {
  const flakeOf = (at: number) => ramp(k, at, at + 0.08);
  const gone = flakeOf(FLAKES[2].at);
  return (
    <svg viewBox="0 0 240 250" aria-hidden className="block h-auto w-full">
      <defs>
        <radialGradient id="ll-silver" cx="0.5" cy="0.5" r="0.72">
          <stop offset="0.55" stopColor="#c7d3dc" stopOpacity="0" />
          <stop offset="1" stopColor="#c7d3dc" stopOpacity="0.85" />
        </radialGradient>
        <clipPath id="ll-age-sky">
          <rect x={14} y={14} width={212} height={212} rx={1.5} />
        </clipPath>
      </defs>
      <ellipse cx={120} cy={244} rx={104} ry={5} fill="var(--ll-text)" fillOpacity={0.08} />
      {/* The paper holder and its label. */}
      <rect x={4} y={4} width={232} height={236} rx={4} {...INK} fill="var(--ll-sheet)" />
      <g clipPath="url(#ll-age-sky)">
        <rect x={14} y={14} width={212} height={212} fill="var(--ll-text)" />
        <g opacity={r2(1 - 0.5 * ramp(k, 0.1, 1))}>
          <Stars seed={1950} x={18} y={18} w={204} h={204} n={70} fill="var(--ll-ground)" />
        </g>
        {/* Fading: the dark sky goes grey. */}
        <rect
          x={14}
          y={14}
          width={212}
          height={212}
          fill="var(--ll-ink-2)"
          opacity={r2(0.45 * ramp(k, 0.05, 1))}
        />
        {/* Silvering, creeping in from the edges. */}
        <rect
          x={14}
          y={14}
          width={212}
          height={212}
          fill="url(#ll-silver)"
          opacity={r2(ramp(k, 0.25, 1))}
        />
        {/* The flash, ringed, until the emulsion under it flakes away. */}
        <g opacity={r2(1 - gone)}>
          <Flash x={FLASH.x} y={FLASH.y} r={3.4} />
        </g>
        <circle cx={FLASH.x} cy={FLASH.y} r={13} {...ACCENT} strokeWidth={1.8} />
        {/* Mold. */}
        {MOLD.map((m) => {
          const g = ramp(k, m.at, m.at + 0.3);
          if (g <= 0) return null;
          return (
            <g key={`${m.x}-${m.y}`} fill="#d9dcc6" opacity={r2(0.9 * g)}>
              <circle cx={m.x} cy={m.y} r={r2(m.r * g)} />
              <circle cx={m.x + m.r * 0.6} cy={m.y - m.r * 0.4} r={r2(m.r * 0.55 * g)} />
              <circle cx={m.x - m.r * 0.5} cy={m.y + m.r * 0.5} r={r2(m.r * 0.45 * g)} />
            </g>
          );
        })}
        {/* Flakes: the emulsion gone, the clear glass and the paper behind. */}
        {FLAKES.map((f) => (
          <path
            key={f.d}
            d={f.d}
            fill="var(--ll-sheet)"
            stroke="var(--ll-text)"
            strokeOpacity={0.35}
            strokeWidth={0.8}
            opacity={r2(flakeOf(f.at))}
          />
        ))}
        {/* A crack across the glass. */}
        <path
          d="M226 150L196 160L180 152L150 176L120 170L96 198L70 204L52 226"
          fill="none"
          stroke="var(--ll-ground)"
          strokeWidth={1.4}
          strokeOpacity={0.9}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={r2(1 - ramp(k, 0.7, 0.86))}
        />
      </g>
      <rect x={14} y={14} width={212} height={212} rx={1.5} {...FAINT} />
      <rect x={14} y={230} width={46} height={6} rx={1} fill="var(--ll-mark)" fillOpacity={0.5} />
    </svg>
  );
}

/** Where a year sits on the axis, in its own units. */
const AXIS = { x0: 16, x1: 584 };
const at = (year: number) => AXIS.x0 + ((year - 1940) / (LAST - 1940)) * (AXIS.x1 - AXIS.x0);
/** Events a year or two apart sit on two rows, so their marks do not overlap. */
const ROW = LOSSES.map((loss, i) => (i > 0 && loss.year - LOSSES[i - 1].year < 4 ? 1 : 0));

/**
 * The years as a line from 1940 to today, a mark for each loss (filled
 * where plates were destroyed, open where they were saved) and a marker at
 * `year`. The marks are buttons: one moves the year there.
 */
function Axis({ year, onPick }: { year: number; onPick: (year: number) => void }) {
  return (
    <svg viewBox="0 0 600 76" className="block h-auto w-full overflow-visible" aria-hidden>
      <path d={`M${AXIS.x0} 30H${AXIS.x1}`} {...INK} strokeOpacity={0.35} />
      <path
        d={`M${AXIS.x0} 30H${r2(at(year))}`}
        stroke="var(--ll-mark)"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      {[1950, 1975, 2000, 2025].map((y) => (
        <g key={y}>
          <path d={`M${at(y)} 26V34`} {...INK} strokeOpacity={0.35} />
          <text
            x={at(y)}
            y={66}
            textAnchor="middle"
            className="text-[22px] tablet:text-[12px]"
            fill="var(--ll-mute)"
            style={{ fontFamily: 'var(--ll-label)' }}
          >
            {y}
          </text>
        </g>
      ))}
      {LOSSES.map((loss, i) => {
        const reached = year >= loss.year;
        const cy = ROW[i] ? 8 : 30;
        return (
          <g
            key={loss.year}
            className="cursor-pointer"
            onClick={() => onPick(loss.year)}
            opacity={reached ? 1 : 0.4}
          >
            {ROW[i] === 1 && <path d={`M${at(loss.year)} 15V24`} {...FAINT} />}
            <circle cx={at(loss.year)} cy={cy} r={12} fill="transparent" />
            <circle
              cx={at(loss.year)}
              cy={cy}
              r={7}
              fill={loss.lost ? 'var(--ll-text)' : 'var(--ll-ground-2)'}
              stroke="var(--ll-text)"
              strokeWidth={1.6}
            />
          </g>
        );
      })}
      <circle cx={r2(at(year))} cy={30} r={4} fill="var(--ll-mark)" />
    </svg>
  );
}

/**
 * Plates lost over time: one plate ageing in its drawer from 1944 to today,
 * beside the years with each recorded loss on them, and the losses in
 * words under the years. Once it scrolls in it plays through the years and
 * starts again after a rest; the slider, or a mark on the years, takes it
 * over. The server, and a reader who asked for less motion, see today.
 */
export function LossesFigure() {
  const [year, setYear] = useState(LAST);
  const held = useRef(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let start = 0;
    let visible = false;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (held.current || !visible || document.hidden) {
        start = 0;
        return;
      }
      if (!start) start = now - 1;
      const s = ((now - start) / 1000) % (PLAY_SECONDS + REST_SECONDS);
      setYear(Math.round(FIRST + (LAST - FIRST) * clamp01(s / PLAY_SECONDS)));
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    seen.observe(el);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, []);

  const pick = (y: number) => {
    held.current = true;
    setYear(y);
  };
  const k = clamp01((year - EXPOSED) / (LAST - EXPOSED));

  return (
    <div ref={box} className="grid grid-cols-1 items-start gap-x-12 gap-y-8 tablet:grid-cols-12">
      <figure className="tablet:col-span-4">
        <div className="mx-auto max-w-[300px]">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="ll-label text-[var(--ll-mute)]">One plate, in storage</span>
            <span className="ll-display text-[34px] leading-none tabular-nums">{year}</span>
          </div>
          <AgeingPlate k={k} />
          <label className="mt-4 block">
            <span className="sr-only">Year</span>
            <input
              type="range"
              min={FIRST}
              max={LAST}
              step={1}
              value={year}
              onChange={(e) => pick(Number(e.target.value))}
              className="ll-range w-full"
            />
          </label>
          <figcaption className="text-[12.5px] text-[var(--ll-mute)]">
            Drag through the years
          </figcaption>
        </div>
      </figure>
      <div className="tablet:col-span-8">
        <Axis year={year} onPick={pick} />
        <div className="mt-2 flex gap-5 text-[12.5px] text-[var(--ll-mute)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--ll-text)]" /> Plates destroyed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-[var(--ll-text)]" />{' '}
            Plates saved
          </span>
        </div>
        <ol className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 mobile:grid-cols-2">
          {LOSSES.map((loss) => (
            <li
              key={loss.year}
              className={cn(
                'border-t pt-3 transition-opacity duration-500',
                loss.lost ? 'border-[color:var(--ll-text)]' : 'border-[color:var(--ll-line-2)]',
                year >= loss.year ? 'opacity-100' : 'opacity-40'
              )}
            >
              <button
                type="button"
                onClick={() => pick(loss.year)}
                className="flex items-baseline gap-2 text-left"
              >
                <span className="ll-display text-[22px] leading-none tabular-nums">
                  {loss.year}
                </span>
                <span className="text-[14px] font-semibold">{loss.place}</span>
              </button>
              <p className="mt-1 text-[14px] leading-[1.5] text-[var(--ll-soft)]">
                <Cited text={loss.text} />
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
