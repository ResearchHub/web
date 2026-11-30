'use client';

import { useState } from 'react';
import { cn } from '@/utils/styles';
import { EXPLANATIONS, type Explanation } from '../data/content';
import { RELEASE_SHARE, TRACE, tracePath, traceY } from './traces';

/**
 * The seven accounts as one recording: seven lanes on one recorder, one
 * release. A pen crosses all seven together; at the moment the knot is felt
 * to let go each trace does what its account expects, so the seven part in
 * front of the reader. Pointing at a lane (or tapping it) gives its account.
 * Everything is server-rendered and drawn complete; the pen's pass is a loop
 * in knots.css (`k-rec-*`).
 */

const LANE = { h: 60, top: 10, bottom: 50 };
const COLUMNS =
  'tablet:grid-cols-[minmax(0,190px)_minmax(0,1fr)_minmax(0,180px)] content-md:grid-cols-[minmax(0,220px)_minmax(0,1fr)_minmax(0,220px)]';
const RELEASE_LEFT = `${RELEASE_SHARE * 100}%`;

function Lane({ kind }: { kind: Explanation['trace'] }) {
  const line = {
    fill: 'none',
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
    vectorEffect: 'non-scaling-stroke',
  } as const;
  return (
    <span className="relative order-3 col-span-2 block h-[60px] border-b border-[color:var(--k-line)] tablet:order-none tablet:col-span-1">
      <span
        aria-hidden
        className="absolute inset-y-0 border-l border-dashed border-[color:rgb(255_186_77/0.55)]"
        style={{ left: RELEASE_LEFT }}
      />
      <span className="k-rec-ink absolute inset-0">
        <svg
          viewBox={`0 0 ${TRACE.w} ${LANE.h}`}
          preserveAspectRatio="none"
          className="block h-full w-full"
          aria-hidden
        >
          <path
            d={tracePath(kind, TRACE.left, TRACE.release, LANE.top, LANE.bottom)}
            stroke="var(--k-cold)"
            strokeWidth={1.8}
            {...line}
          />
          <path
            d={tracePath(kind, TRACE.release, TRACE.right, LANE.top, LANE.bottom)}
            stroke="var(--k-warm)"
            strokeWidth={2}
            {...line}
          />
        </svg>
        <span
          aria-hidden
          className="absolute h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--k-amber)]"
          style={{
            left: RELEASE_LEFT,
            top: `${(traceY(kind, TRACE.release, LANE.top, LANE.bottom) / LANE.h) * 100}%`,
          }}
        />
      </span>
      <span
        aria-hidden
        className="k-rec-pen absolute inset-y-0 w-px bg-[var(--k-glow)] shadow-[0_0_10px_1px_rgb(255_237_199/0.7)]"
      />
    </span>
  );
}

export function ExplanationsRecorder() {
  const [picked, setPicked] = useState<number | null>(null);
  const account = picked === null ? null : EXPLANATIONS[picked];

  return (
    <div className="k-reveal mt-12 tablet:mt-16">
      <div className="k-rec rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] px-4 pb-4 pt-5 tablet:px-7 tablet:pb-6 tablet:pt-7">
        <div
          aria-hidden
          className={cn(
            'k-mono hidden grid-cols-1 gap-x-6 pb-3 text-[10px] text-[var(--k-mute)] tablet:grid',
            COLUMNS
          )}
        >
          <span>The account</span>
          <span>What an instrument at the spot would record</span>
          <span>At release it would show</span>
        </div>

        <ol className="border-t border-[color:var(--k-line)]">
          {EXPLANATIONS.map((e, i) => (
            <li key={e.id}>
              <button
                type="button"
                aria-pressed={picked === i}
                onMouseEnter={() => setPicked(i)}
                onFocus={() => setPicked(i)}
                onClick={() => setPicked(i)}
                className={cn(
                  'group grid w-full grid-cols-2 items-center gap-x-6 pt-3 text-left transition-colors tablet:pt-0',
                  COLUMNS,
                  picked === i && 'bg-[rgb(var(--k-text-rgb)/0.04)]'
                )}
              >
                <span className="flex min-w-0 items-baseline gap-2.5 tablet:py-2">
                  <span
                    className={cn(
                      'k-mono text-[10.5px] transition-colors',
                      picked === i ? 'text-[var(--k-amber)]' : 'text-[var(--k-mute)]'
                    )}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-medium leading-tight text-[var(--k-text)]">
                      {e.name}
                    </span>
                    <span className="mt-1 hidden text-[12px] leading-tight text-[var(--k-mute)] tablet:block">
                      {e.measure}
                    </span>
                  </span>
                </span>
                <Lane kind={e.trace} />
                <span className="k-rec-shows k-serif order-2 text-right text-[19px] leading-[1.05] tablet:order-none tablet:text-left tablet:text-[23px]">
                  <em>{e.shows}</em>
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div
          aria-hidden
          className={cn(
            'k-mono grid grid-cols-1 gap-x-6 pt-2 text-[10px] text-[var(--k-mute)]',
            COLUMNS
          )}
        >
          <span className="hidden tablet:block" />
          <span className="relative block h-4">
            <span className="absolute left-0">time</span>
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap text-[var(--k-amber)]"
              style={{ left: RELEASE_LEFT }}
            >
              felt release
            </span>
          </span>
        </div>
      </div>

      <div className="mt-4 grid min-h-[104px] grid-cols-1 gap-x-10 gap-y-3 rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] p-5 tablet:grid-cols-12 tablet:p-6">
        {account && picked !== null ? (
          <>
            <div className="tablet:col-span-4">
              <p className="k-mono text-[10px] text-[var(--k-mute)]">
                {String(picked + 1).padStart(2, '0')} /{' '}
                {String(EXPLANATIONS.length).padStart(2, '0')}
                <span className="mx-2 opacity-50">·</span>
                {account.from}
              </p>
              <p className="k-serif mt-2 text-[30px] leading-none tablet:text-[34px]">
                {account.name}
              </p>
            </div>
            <p className="text-[15.5px] leading-[1.5] text-[var(--k-soft)] tablet:col-span-5">
              {account.claim}
            </p>
            <dl className="tablet:col-span-3">
              <dt className="k-mono text-[10px] text-[var(--k-mute)]">Where</dt>
              <dd className="mt-1 text-[14.5px] leading-[1.4] text-[var(--k-text)]">
                {account.where}
              </dd>
            </dl>
          </>
        ) : (
          <p className="self-center text-[14.5px] text-[var(--k-mute)] tablet:col-span-12">
            <span className="[@media(hover:none)]:hidden">Point at a lane</span>
            <span className="hidden [@media(hover:none)]:inline">Tap a lane</span> to read what that
            account says a knot is, and where it puts it.
          </p>
        )}
      </div>

      <p className="mt-5 text-[12.5px] leading-[1.55] text-[var(--k-mute)]">
        Each account is summarised from the project’s own site. The traces are schematic: they show
        what each account expects, and are not measurements.
      </p>
    </div>
  );
}
