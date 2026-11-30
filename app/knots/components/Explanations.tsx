'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/utils/styles';
import { EXPLANATIONS, type Explanation } from '../data/content';
import { TRACE, tracePath, traceY } from './traces';

/**
 * The seven accounts of what a knot is, one at a time: where each puts the
 * knot (lit in a section through the tissue) and what a recording at the
 * moment of release would show on that account (a trace that draws itself).
 * It steps through the seven on its own while on screen, until the visitor
 * picks one. All seven names and the first account are server-rendered.
 *
 * With `living`, the section also acts each account out: it holds, then lets
 * go as the trace reaches the release, and plays again.
 */

/** Seconds each account shows before the next. */
const DWELL = 6.5;
/** With `living`: seconds a knot holds before it lets go, and seconds the whole play takes. */
const HOLD = 2.4;
const PLAY = 7.6;

type Phase = 'held' | 'released';

export function Explanations({ living = false }: { living?: boolean }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [onScreen, setOnScreen] = useState(false);
  const [still, setStill] = useState(false);
  // With `living`: where the play is, and how many times it has run.
  const [phase, setPhase] = useState<Phase>('held');
  const [cycle, setCycle] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      new URLSearchParams(window.location.search).get('knots-motion') === 'reduce'
    ) {
      setAuto(false);
      setStill(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (living || !auto || !onScreen) return;
    const id = window.setTimeout(
      () => setActive((i) => (i + 1) % EXPLANATIONS.length),
      DWELL * 1000
    );
    return () => window.clearTimeout(id);
  }, [living, auto, onScreen, active]);

  // The play: hold, let go, then on to the next account, or again from the
  // top once the visitor has picked one.
  useEffect(() => {
    if (!living || still) return;
    setPhase('held');
    if (!onScreen) return;
    const letGo = window.setTimeout(() => setPhase('released'), HOLD * 1000);
    const next = window.setTimeout(() => {
      if (auto) setActive((i) => (i + 1) % EXPLANATIONS.length);
      else setCycle((c) => c + 1);
    }, PLAY * 1000);
    return () => {
      window.clearTimeout(letGo);
      window.clearTimeout(next);
    };
  }, [living, still, onScreen, auto, active, cycle]);

  // On phones the tabs scroll sideways: keep the one that is on in view,
  // without moving the page.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = strip.current;
    const tab = tabs.current[active];
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    const left = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    row.scrollTo({ left, behavior: 'smooth' });
  }, [active]);

  const pick = (i: number) => {
    setAuto(false);
    setActive(i);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + EXPLANATIONS.length) % EXPLANATIONS.length;
    pick(next);
    tabs.current[next]?.focus();
  };

  const current = EXPLANATIONS[active];

  return (
    <div
      ref={root}
      data-auto={auto && onScreen}
      data-living={living}
      className="k-reveal mt-12 tablet:mt-16"
      style={
        {
          '--k-dwell': `${living ? PLAY : DWELL}s`,
          '--k-hold': `${HOLD}s`,
        } as React.CSSProperties
      }
    >
      <div
        ref={strip}
        role="tablist"
        aria-label="Seven explanations of a knot"
        onKeyDown={onKeyDown}
        className="relative -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] tablet:mx-0 tablet:grid tablet:grid-cols-7 tablet:gap-0 tablet:overflow-visible tablet:px-0 tablet:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {EXPLANATIONS.map((e, i) => {
          const selected = i === active;
          return (
            <button
              key={e.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`knots-tab-${e.id}`}
              aria-selected={selected}
              aria-controls="knots-explanation"
              tabIndex={selected ? 0 : -1}
              onClick={() => pick(i)}
              className={cn(
                'group relative shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-left transition-colors tablet:whitespace-normal tablet:rounded-none tablet:border-0 tablet:border-t tablet:px-0 tablet:pb-5 tablet:pr-3 tablet:pt-4',
                selected
                  ? 'border-[color:var(--k-warm)] text-[var(--k-text)] tablet:border-[color:var(--k-line-2)]'
                  : 'border-[color:var(--k-line-2)] text-[var(--k-mute)] hover:text-[var(--k-text)]'
              )}
            >
              <span
                aria-hidden
                className="k-tab-fill absolute inset-x-0 -top-px hidden h-px [background:var(--k-ramp)] tablet:block"
              />
              <span className="k-mono mr-2 text-[10.5px] tablet:mr-0 tablet:block">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-[14px] font-medium tablet:mt-1.5 tablet:block tablet:text-[14.5px] tablet:leading-tight">
                {e.name}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id="knots-explanation"
        role="tabpanel"
        aria-labelledby={`knots-tab-${current.id}`}
        className="mt-5 grid grid-cols-1 gap-5 tablet:mt-8 content-md:grid-cols-12 content-md:gap-8"
      >
        <CrossSection active={current.id} phase={living ? phase : undefined} />
        <Account key={current.id} account={current} index={active} play={cycle} />
      </div>

      <p className="mt-5 text-[12.5px] leading-[1.55] text-[var(--k-mute)]">
        Each account is summarised from the project’s own site. The section and the traces are
        schematic: they show what each account expects, and are not measurements.
      </p>
    </div>
  );
}

/* The chosen account -------------------------------------------------------- */

function Account({
  account,
  index,
  play,
}: {
  account: Explanation;
  index: number;
  /** Which run of the play this is: the trace draws again on each. */
  play: number;
}) {
  return (
    <div className="flex flex-col rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] p-6 tablet:p-8 content-md:col-span-5">
      <p className="k-fade-in k-mono text-[var(--k-mute)]">
        {String(index + 1).padStart(2, '0')} / {String(EXPLANATIONS.length).padStart(2, '0')}
        <span className="mx-2 opacity-50">·</span>
        {account.from}
      </p>
      <h3 className="k-fade-in k-serif mt-3 text-[38px] leading-none tablet:text-[46px]">
        {account.name}
      </h3>
      <p className="k-fade-in mt-4 text-[16px] leading-[1.5] text-[var(--k-soft)]">
        {account.claim}
      </p>

      <dl className="k-fade-in mt-6 border-t border-[color:var(--k-line)] pt-4">
        <dt className="k-mono text-[var(--k-mute)]">Where</dt>
        <dd className="mt-1 text-[15px] text-[var(--k-text)]">{account.where}</dd>
      </dl>

      <div className="mt-6 border-t border-[color:var(--k-line)] pt-4 content-md:mt-auto">
        <p className="k-mono text-[var(--k-mute)]">At release, a recording would show</p>
        <p className="k-fade-in k-serif mt-1.5 text-[28px] leading-[1.05] tablet:text-[32px]">
          <em>{account.shows}</em>
        </p>
        <Trace key={play} kind={account.trace} measure={account.measure} />
      </div>
    </div>
  );
}

/* The trace ----------------------------------------------------------------- */

/**
 * What an instrument at the spot would record, on one account, through the
 * moment a knot is felt to let go: before it in the cool colour, after it in
 * the warm one.
 */
function Trace({ kind, measure }: { kind: Explanation['trace']; measure: string }) {
  const marker = `${(TRACE.release / TRACE.w) * 100}%`;
  return (
    <div className="relative mt-4">
      <p className="k-mono text-[10px] text-[var(--k-soft)]">{measure}</p>
      <svg viewBox={`0 0 ${TRACE.w} ${TRACE.h}`} className="mt-1 block h-auto w-full" aria-hidden>
        {[0.25, 0.5, 0.75].map((v) => (
          <path
            key={v}
            d={`M${TRACE.left} ${TRACE.bottom - v * (TRACE.bottom - TRACE.top)}H${TRACE.right}`}
            stroke="var(--k-text)"
            strokeOpacity={0.06}
          />
        ))}
        <path d={`M${TRACE.left} ${TRACE.bottom + 8}H${TRACE.right}`} stroke="var(--k-line-2)" />
        <path
          d={`M${TRACE.release} ${TRACE.top - 8}V${TRACE.bottom + 8}`}
          stroke="var(--k-amber)"
          strokeOpacity={0.7}
          strokeDasharray="2 4"
        />
        <path
          className="k-trace-before"
          d={tracePath(kind, TRACE.left, TRACE.release)}
          pathLength={1}
          fill="none"
          stroke="var(--k-cold)"
          strokeWidth={1.8}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          className="k-trace-line"
          d={tracePath(kind, TRACE.release, TRACE.right)}
          pathLength={1}
          fill="none"
          stroke="var(--k-warm)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx={TRACE.release} cy={traceY(kind, TRACE.release)} r={3.2} fill="var(--k-amber)" />
      </svg>
      <p className="k-mono relative mt-1 h-4 text-[10px] text-[var(--k-mute)]">
        <span className="absolute left-0">time</span>
        <span className="absolute -translate-x-1/2 text-[var(--k-amber)]" style={{ left: marker }}>
          felt release
        </span>
      </p>
    </div>
  );
}

/* The section through the tissue --------------------------------------------- */

const LAYERS = [
  { label: 'skin', top: '11.5%' },
  { label: 'fat', top: '19.5%' },
  { label: 'superficial fascia', top: '30.6%' },
  { label: 'gliding plane', top: '40.4%' },
  { label: 'deep fascia', top: '50.8%' },
  { label: 'muscle', top: '68%' },
] as const;

/** Muscle fibres, as rows of gently waved lines. */
const MUSCLE_ROWS = Array.from({ length: 13 }, (_, i) => 230 + i * 14);
const fibre = (y: number, from = 0, to = 560) =>
  `M${from} ${y}C${from + (to - from) * 0.3} ${y - 3},${from + (to - from) * 0.6} ${y + 3},${to} ${y}`;

const ARTERY_DEEP = 'M322 412C322 362,340 318,331 268L330 214';
const ARTERY_UP = 'M330 214L330 157C330 136,330 124,330 112';
const ARTERY_BRANCHES = 'M330 112C320 96,292 90,262 84M330 112C340 96,370 90,400 84M330 112L330 82';
const NERVE =
  'M354 412C352 350,350 290,344 214L344 157C344 132,352 112,370 98L384 74M370 98L396 86';
const MOTOR_NERVE = 'M452 366C380 388,220 372,150 296';
const SMALL_ARTERY = 'M0 334C70 326,140 344,236 336M120 333C130 318,150 312,172 314';

function Glow({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return <circle className="k-pulse" cx={cx} cy={cy} r={r} fill="url(#k-xs-glow)" />;
}

/** How long a locus takes to change once its knot lets go. */
const pace = (seconds: number) => ({ '--k-xs-t': `${seconds}s` }) as React.CSSProperties;

/**
 * A section through the skin and what lies under it, with the place each
 * account puts the knot. The drawing is the same for all seven; only the lit
 * part changes (`data-locus`, shown by knots.css for the active account).
 *
 * With `phase`, the lit part also acts: `k-xs-before` shows while the knot
 * holds, `k-xs-after` once it has let go, and the other `k-xs-*` parts move
 * or dim between the two (knots.css). Without it the section shows the knot
 * holding.
 */
function CrossSection({ active, phase }: { active: string; phase?: Phase }) {
  const warm = { fill: 'none', stroke: 'var(--k-amber)', strokeLinecap: 'round' as const };
  return (
    <div className="relative flex items-center overflow-hidden rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] content-md:col-span-7">
      {phase && (
        <p
          className={cn(
            'k-mono absolute right-3 top-3 z-10 flex items-center gap-2 text-[10px] transition-colors duration-500 tablet:right-4 tablet:top-4 tablet:text-[10.5px]',
            phase === 'held' ? 'text-[var(--k-soft)]' : 'text-[var(--k-amber)]'
          )}
        >
          <span
            aria-hidden
            className={cn(
              'h-1.5 w-1.5 rounded-full transition-colors duration-500',
              phase === 'held' ? 'bg-[var(--k-cold)]' : 'bg-[var(--k-amber)]'
            )}
          />
          {phase === 'held' ? 'Holding' : 'Let go'}
        </p>
      )}
      {/* The labels are placed by share of the drawing's own box. */}
      <div className="relative w-full">
        <svg
          viewBox="0 0 560 430"
          data-active={active}
          data-phase={phase}
          className="k-xs block h-auto w-full"
          role="img"
          aria-label="A section through skin, fat, the fascial layers and muscle, with a small artery and a nerve rising through the fascia to the skin. The part each explanation points to is lit."
        >
          <defs>
            <radialGradient id="k-xs-glow">
              <stop offset="0" stopColor="var(--k-amber)" stopOpacity="0.75" />
              <stop offset="0.5" stopColor="var(--k-warm)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--k-rose)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="k-xs-depth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--k-cold)" stopOpacity="0.14" />
              <stop offset="1" stopColor="var(--k-cold)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* The tissue. */}
          <path d="M0 44C90 38,190 50,280 44S470 38,560 44V430H0Z" fill="url(#k-xs-depth)" />
          <g fill="none" stroke="var(--k-text)" strokeLinecap="round">
            <path
              d="M0 44C90 38,190 50,280 44S470 38,560 44"
              strokeWidth={1.8}
              strokeOpacity={0.9}
            />
            <path d="M0 80C100 76,200 86,300 80S480 76,560 80" strokeOpacity={0.3} />
            <g strokeOpacity={0.13}>
              {[40, 104, 168, 232, 430, 494, 548].map((x, i) => (
                <ellipse key={x} cx={x} cy={i % 2 ? 122 : 110} rx={26} ry={19} />
              ))}
              {[70, 136, 200, 462, 520].map((x) => (
                <ellipse key={x} cx={x} cy={134} rx={20} ry={12} />
              ))}
            </g>
            <path d="M0 152H560" strokeWidth={1.4} strokeOpacity={0.6} />
            <path d="M0 157H560" strokeOpacity={0.25} />
            <g strokeOpacity={0.14}>
              {[30, 92, 150, 214, 270, 404, 462, 522].map((x, i) => (
                <path key={x} d={`M${x} 160L${x + (i % 2 ? -16 : 18)} 202`} />
              ))}
            </g>
            <path d="M0 204H560M0 214H560" strokeWidth={1.3} strokeOpacity={0.7} />
            <g strokeOpacity={0.2}>
              {MUSCLE_ROWS.map((y) => (
                <path key={y} d={fibre(y)} />
              ))}
            </g>
          </g>
          <rect x={0} y={204} width={560} height={10} fill="var(--k-text)" fillOpacity={0.12} />

          {/* A perforator: a small artery and a nerve rising through the fascia. */}
          <g fill="none" strokeLinecap="round">
            <path d={SMALL_ARTERY} stroke="var(--k-text)" strokeOpacity={0.4} strokeWidth={1.8} />
            <path
              d={`${ARTERY_DEEP}${ARTERY_UP.replace('M330 214', '')}${ARTERY_BRANCHES}`}
              stroke="var(--k-text)"
              strokeOpacity={0.8}
              strokeWidth={2.6}
            />
            <path d="M252 84H410" stroke="var(--k-text)" strokeOpacity={0.4} strokeWidth={1.4} />
            <path
              d={NERVE}
              stroke="var(--k-text)"
              strokeOpacity={0.75}
              strokeWidth={1.6}
              strokeDasharray="0.5 4.5"
            />
            <path
              d={MOTOR_NERVE}
              stroke="var(--k-text)"
              strokeOpacity={0.45}
              strokeWidth={1.4}
              strokeDasharray="0.5 4.5"
            />
            <ellipse cx={337} cy={209} rx={18} ry={7} stroke="var(--k-text)" strokeOpacity={0.6} />
            <ellipse
              cx={337}
              cy={154.5}
              rx={15}
              ry={5}
              stroke="var(--k-text)"
              strokeOpacity={0.45}
            />
          </g>

          {/* The spinal cord and brain, off to one side of the tissue. */}
          <g>
            <rect
              x={452}
              y={306}
              width={96}
              height={110}
              rx={10}
              fill="var(--k-night)"
              stroke="var(--k-line-2)"
            />
            <g
              fill="none"
              stroke="var(--k-text)"
              strokeOpacity={0.55}
              strokeWidth={1.5}
              strokeLinecap="round"
            >
              <path d="M500 354V374" strokeWidth={5} strokeOpacity={0.35} />
              <path d="M478 336C474 320,488 310,500 314C512 308,528 320,522 336C530 348,514 358,500 354C486 358,470 348,478 336Z" />
              <path
                d="M500 316V352M488 330C494 332,494 340,488 342M512 330C506 332,506 340,512 342"
                strokeOpacity={0.35}
              />
            </g>
          </g>

          {/* 1. Perforators: the artery held shut where it pierces the fascia;
            the skin above it goes without. Let go, it opens and flow floods up. */}
          <g data-locus="perforators">
            <g className="k-xs-before">
              <Glow cx={330} cy={209} r={34} />
              <path
                d={`${ARTERY_UP}${ARTERY_BRANCHES}`}
                fill="none"
                stroke="var(--k-cold)"
                strokeWidth={2.8}
                strokeLinecap="round"
              />
            </g>
            <g className="k-xs-after">
              <ellipse cx={330} cy={60} rx={170} ry={50} fill="url(#k-xs-glow)" />
              <path d={`${ARTERY_UP}${ARTERY_BRANCHES}`} {...warm} strokeWidth={3} />
              <path
                className="k-xs-flow"
                d={`${ARTERY_DEEP}${ARTERY_UP.replace('M330 214', '')}${ARTERY_BRANCHES}`}
                fill="none"
                stroke="var(--k-glow)"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeDasharray="2 10"
              />
            </g>
            <path
              className="k-xs-part"
              style={{ '--k-xs-to': 'translateX(-9px)' } as React.CSSProperties}
              d="M320 198C328 205,328 213,320 220"
              {...warm}
              strokeWidth={2.2}
            />
            <path
              className="k-xs-part"
              style={{ '--k-xs-to': 'translateX(9px)' } as React.CSSProperties}
              d="M340 198C332 205,332 213,340 220"
              {...warm}
              strokeWidth={2.2}
            />
            <ellipse cx={337} cy={209} rx={18} ry={7} {...warm} strokeWidth={1.6} />
          </g>

          {/* 2. Vascular latch: smooth muscle clamped around small arteries,
            anywhere. Let go, the rings ease and flow comes back slowly. */}
          <g data-locus="latch" style={pace(3.2)}>
            {(
              [
                [331, 276],
                [330, 182],
                [296, 92],
                [366, 92],
                [84, 331],
                [200, 340],
              ] as const
            ).map(([cx, cy]) => (
              <g key={`${cx}-${cy}`}>
                <g className="k-xs-before">
                  <Glow cx={cx} cy={cy} r={17} />
                </g>
                <circle
                  className="k-xs-after"
                  cx={cx}
                  cy={cy}
                  r={30}
                  fill="url(#k-xs-glow)"
                  fillOpacity={0.75}
                />
                <ellipse
                  className="k-xs-part"
                  style={{ '--k-xs-to': 'scale(1.9)' } as React.CSSProperties}
                  cx={cx}
                  cy={cy}
                  rx={7.5}
                  ry={4}
                  {...warm}
                  strokeWidth={2}
                />
              </g>
            ))}
          </g>

          {/* 3. Trigger points: a contraction knot on a taut band of muscle.
            Let go, the knot eases and the band slackens. */}
          <g data-locus="trigger" style={pace(3.2)}>
            <g className="k-xs-before">
              <Glow cx={150} cy={286} r={34} />
            </g>
            <path className="k-xs-dim" d={fibre(286, 20, 290)} {...warm} strokeWidth={2.6} />
            <ellipse
              className="k-xs-part"
              style={{ '--k-xs-to': 'scale(0.3)' } as React.CSSProperties}
              cx={150}
              cy={286}
              rx={15}
              ry={9}
              fill="var(--k-amber)"
            />
            <path
              d={MOTOR_NERVE}
              {...warm}
              strokeWidth={1.4}
              strokeOpacity={0.7}
              strokeDasharray="0.5 4.5"
            />
          </g>

          {/* 4. Densification: the gliding plane, stuck. Let go, the layers
            slide over one another again. */}
          <g data-locus="densification" style={pace(1.8)}>
            <rect
              className="k-xs-dim"
              x={0}
              y={158}
              width={560}
              height={45}
              fill="var(--k-warm)"
              fillOpacity={0.2}
            />
            <g
              className="k-xs-part k-xs-late"
              style={
                { '--k-xs-to': 'skewX(-34deg)', transformOrigin: 'bottom' } as React.CSSProperties
              }
              {...warm}
              strokeWidth={1.5}
              strokeOpacity={0.9}
            >
              {Array.from({ length: 19 }, (_, i) => 16 + i * 30).map((x) => (
                <path key={x} d={`M${x} 160C${x + 7} 172,${x - 7} 188,${x} 202`} />
              ))}
            </g>
            <path
              className="k-xs-after k-xs-late"
              d="M236 141H312M303 135L312 141L303 147M324 222H248M257 216L248 222L257 228"
              {...warm}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
          </g>

          {/* 5. Nerves: the nerve, sensitised, where it pierces the fascia.
            Let go, its firing falls. */}
          <g data-locus="nerves" style={pace(1.6)}>
            <g className="k-xs-before">
              <Glow cx={344} cy={209} r={30} />
            </g>
            <path className="k-xs-dim" d={NERVE} {...warm} strokeWidth={2} />
            <g className="k-xs-before" {...warm} strokeWidth={1.6} strokeLinejoin="round">
              <path className="k-xs-spark" d="M362 196l8 -7l-2 9l9 -6" />
              <path
                className="k-xs-spark"
                style={{ animationDelay: '-0.2s' }}
                d="M360 140l8 -7l-2 9l9 -6"
              />
              <path
                className="k-xs-spark"
                style={{ animationDelay: '-0.4s' }}
                d="M398 70l8 -7l-2 9l9 -6"
              />
            </g>
          </g>

          {/* 6. Motor switch: a few motor units that stay on, switched from
            the cord. Let go, they fall silent at once. */}
          <g data-locus="motor" style={pace(0.3)}>
            <g className="k-xs-before">
              <Glow cx={150} cy={286} r={40} />
            </g>
            {[272, 286, 300].map((y) => (
              <path
                key={y}
                className="k-xs-dim"
                d={fibre(y, 20, 290)}
                {...warm}
                strokeWidth={2.3}
              />
            ))}
            <path className="k-xs-dim" d={MOTOR_NERVE} {...warm} strokeWidth={2} />
            <path className="k-xs-dim" d="M500 354V374" {...warm} strokeWidth={5} />
            <path
              className="k-xs-before k-xs-flow"
              d={MOTOR_NERVE}
              fill="none"
              stroke="var(--k-glow)"
              strokeWidth={3.4}
              strokeLinecap="round"
              strokeDasharray="2 22"
            />
          </g>

          {/* 7. Perception: nothing in the tissue; made in the spinal cord and
            brain. Let go, and nothing in the tissue changes. */}
          <g data-locus="perception" style={pace(1.8)}>
            <g className="k-xs-before">
              <Glow cx={500} cy={338} r={46} />
            </g>
            <path
              className="k-xs-dim"
              d="M478 336C474 320,488 310,500 314C512 308,528 320,522 336C530 348,514 358,500 354C486 358,470 348,478 336Z"
              {...warm}
              strokeWidth={2}
            />
            <path className="k-xs-dim" d="M500 354V374" {...warm} strokeWidth={5} />
          </g>
        </svg>

        <ul
          aria-hidden
          className="k-mono pointer-events-none absolute inset-0 text-[9.5px] text-[var(--k-mute)] tablet:text-[10.5px]"
        >
          {LAYERS.map((layer) => (
            <li
              key={layer.label}
              className="absolute left-3 tablet:left-4"
              style={{ top: layer.top }}
            >
              {layer.label}
            </li>
          ))}
          <li className="absolute right-[2.2%] top-[88.5%] hidden w-[17%] text-center leading-tight tablet:block">
            spinal cord, brain
          </li>
        </ul>
      </div>
    </div>
  );
}
