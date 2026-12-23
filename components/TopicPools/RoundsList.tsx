'use client';

import { useState } from 'react';
import { CalendarDays, Check, ChevronDown } from 'lucide-react';
import type { PoolRound, TopicPool } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatDay, formatUsd, plural } from './format';

const DAY_MS = 86_400_000;
const time = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`).getTime();
/** Closing day included. */
const daysLeft = ({ closesOn }: PoolRound) =>
  Math.max(0, Math.ceil((time(closesOn) + DAY_MS - Date.now()) / DAY_MS));

function Dot({ status }: { readonly status: PoolRound['status'] }) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[3px]',
        status === 'PAID' && 'border-navy bg-navy text-white',
        status === 'OPEN' && 'border-primary-500 bg-white',
        status === 'UPCOMING' && 'border-gray-300 bg-white'
      )}
    >
      {status === 'PAID' && <Check className="h-4 w-4" strokeWidth={3} />}
      {status === 'OPEN' && <span className="h-3 w-3 rounded-full bg-primary-500" />}
    </span>
  );
}

function OpenRound({ round }: { readonly round: PoolRound }) {
  const length = time(round.closesOn) + DAY_MS - time(round.opensOn);
  const gone = Math.min(1, Math.max(0, (Date.now() - time(round.opensOn)) / length));
  return (
    <div className="-mt-3 flex-1 rounded-2xl bg-primary-500 p-4 text-white">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-[18px] font-semibold">
        <span>Round {round.number} is open now</span>
        <span className="tabular-nums">{formatUsd(round.totalUsd ?? 0)}</span>
      </p>
      <span aria-hidden className="mt-2.5 block h-2 overflow-hidden rounded-full bg-white/30">
        <span className="block h-full rounded-full bg-white" style={{ width: `${gone * 100}%` }} />
      </span>
      <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-[15px] font-medium">
        <span>Opened {formatDay(round.opensOn)}</span>
        <span>
          Closes {formatDay(round.closesOn)}, {plural(daysLeft(round), 'day')} left
        </span>
      </p>
    </div>
  );
}

/** The last two rounds paid, the one open now, and any planned after it. */
function nearby(pool: TopicPool): PoolRound[] {
  const open = pool.rounds.findIndex(({ status }) => status === 'OPEN');
  return pool.rounds.slice(Math.max(0, open - 2));
}

/** A pool's rounds down a line: the last ones paid, the one open now, and when the next ones are. */
function RoundsList({ pool }: { readonly pool: TopicPool }) {
  return (
    <div>
      <p className="text-[17px] leading-7 text-gray-700">
        The pool pays out at the end of every round, and the next one opens the day after.
      </p>
      <ol className="relative mt-6 space-y-5">
        <span aria-hidden className="absolute bottom-3 left-[12.5px] top-3 w-[3px] bg-gray-200" />
        {nearby(pool).map((round) => (
          <li key={round.number} className="flex gap-4">
            <Dot status={round.status} />
            {round.status === 'OPEN' ? (
              <OpenRound round={round} />
            ) : (
              <p className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4 text-[16px] leading-7 text-gray-700">
                <b className="font-semibold text-navy">Round {round.number}</b>
                {round.status === 'PAID'
                  ? `Paid ${formatUsd(round.totalUsd ?? 0)} on ${formatDay(round.closesOn)}`
                  : `${formatDay(round.opensOn)} to ${formatDay(round.closesOn)}`}
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-6 text-[15px] leading-[22px] text-gray-700">
        And so on. A question that misses a round moves to the next one with its backers.
      </p>
    </div>
  );
}

/** When the pool pays out next, on one line. Opens into every round for those who want it. */
export function NextPayout({ pool }: { readonly pool: TopicPool }) {
  const [open, setOpen] = useState(false);
  const current = pool.rounds.find(({ status }) => status === 'OPEN');
  return (
    <div className="mt-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 text-left text-[16px] leading-6 text-gray-700 hover:text-navy"
      >
        <CalendarDays className="h-5 w-5 shrink-0 text-primary-600" aria-hidden />
        The pool pays out on {formatDay(pool.round.closesOn)}
        {current && `, in ${plural(daysLeft(current), 'day')}`}
        <ChevronDown
          className={cn('h-5 w-5 shrink-0 transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open && (
        <div className="mt-2 max-w-[620px] rounded-3xl bg-primary-50 p-5 tablet:!p-7">
          <RoundsList pool={pool} />
        </div>
      )}
    </div>
  );
}
