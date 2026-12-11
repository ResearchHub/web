import { Gem } from 'lucide-react';
import { cn } from '@/utils/styles';
import { ENDLESS_ROWS, EXAMPLE_PEOPLE, FILTER_RAIL } from './landingData';
import { CHIP, RAISED_CARD } from './landingStyle';

/** The list twice over, so it can scroll by half its height and start again. */
const ROWS = [0, 1].flatMap((copy) =>
  ENDLESS_ROWS.map((row) => ({ ...row, key: `${copy}-${row.name}` }))
);

const RAIL = FILTER_RAIL.map((width, i) => ({
  key: `${i}-${width}`,
  width: `${width || 38}%`,
  startsGroup: width === 0,
  checked: i % 4 === 1,
}));

/** The crowd on the way in: x, y and radius of each dot. */
const CROWD: ReadonlyArray<readonly [number, number, number]> = [
  [20, 39, 3],
  [9, 106, 2.4],
  [8, 101, 1.7],
  [25, 26, 1.8],
  [24, 156, 1.9],
  [15, 121, 3.7],
  [31, 82, 3.7],
  [8, 161, 2.2],
  [12, 34, 2.3],
  [41, 45, 2.9],
  [34, 78, 2.8],
  [8, 24, 2.1],
  [35, 87, 2.3],
  [31, 91, 2.3],
  [40, 134, 2.1],
  [31, 104, 3.5],
  [38, 63, 3.8],
  [11, 85, 3.3],
  [12, 98, 1.7],
  [35, 145, 2.9],
  [44, 67, 3.1],
  [32, 113, 2.6],
  [42, 176, 2.6],
  [35, 24, 3.1],
  [34, 184, 3.4],
  [18, 80, 3.1],
  [6, 93, 2],
  [11, 24, 3.3],
  [11, 56, 2.5],
  [44, 27, 2.6],
  [30, 165, 3.4],
  [44, 61, 2.5],
  [21, 166, 3.7],
  [12, 44, 2.1],
  [16, 97, 2.9],
  [17, 14, 2.5],
  [22, 111, 3.7],
  [36, 102, 3],
  [35, 23, 3.6],
  [40, 164, 3.4],
  [23, 82, 1.8],
  [33, 24, 1.7],
  [15, 41, 2.3],
  [8, 14, 1.9],
  [10, 76, 1.7],
  [44, 119, 1.9],
];

/** An endless list of profiles to wade through, against a short list of the right people. */
export function EndlessListComparison() {
  return (
    <section
      aria-label="An endless list of profiles, against a short list of the right people"
      className="grid w-full max-w-[1100px] items-center gap-6 lg:grid-cols-[minmax(0,0.8fr)_110px_minmax(0,1.2fr)] lg:gap-3"
    >
      <div
        aria-hidden="true"
        className="flex h-[300px] overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 lg:h-[380px]"
      >
        <div className="flex w-[24%] shrink-0 flex-col gap-[9px] border-r border-gray-200 p-3.5">
          {RAIL.map((row) => (
            <span
              key={row.key}
              className={cn('flex items-center gap-[7px]', row.startsGroup && 'mt-2')}
            >
              <span
                className={cn(
                  'h-[9px] w-[9px] shrink-0 rounded-sm border border-gray-400',
                  row.checked && 'bg-gray-400'
                )}
              />
              <span className="h-1.5 rounded bg-gray-300" style={{ width: row.width }} />
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gray-200 py-1.5 pl-2 pr-4 text-[10px] text-gray-600">
            <span className="font-semibold">12,480 results</span>
            <span>1 2 3 4 5 … 500</span>
          </div>
          <div className="flex animate-[recruiting-endless-list_40s_linear_infinite] flex-col pt-[26px] hover:[animation-play-state:paused] motion-reduce:animate-none">
            {ROWS.map((row) => (
              <div
                key={row.key}
                className="flex items-center gap-[7px] border-b border-gray-200 py-[5px] pl-2 pr-4"
              >
                <span className="h-[9px] w-[9px] shrink-0 rounded-sm border border-gray-400" />
                <span className="h-[18px] w-[18px] shrink-0 rounded-full bg-gray-300" />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-[11px] text-gray-600">
                    <span className="font-semibold">{row.name}</span> · {row.title}
                  </span>
                  <span className="truncate text-[10px] text-gray-400">
                    {row.company} · {row.note}
                  </span>
                </span>
                <span className="shrink-0 rounded-[3px] border border-gray-300 px-[5px] py-px text-[9px] text-gray-400">
                  {row.tag}
                </span>
              </div>
            ))}
          </div>
          <span className="absolute bottom-2 right-[5px] top-2 w-1 rounded-sm bg-gray-200">
            <span className="block h-[9px] w-1 rounded-sm bg-gray-400" />
          </span>
        </div>
      </div>

      <svg
        aria-hidden="true"
        viewBox="0 0 150 200"
        // Stacked, the crowd comes from above.
        className="mx-auto my-[-24px] block h-auto w-[88px] rotate-90 lg:my-0 lg:w-full lg:rotate-0"
        fill="none"
      >
        <g className="fill-gray-300">
          {CROWD.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
        <g className="stroke-gray-300" strokeWidth="1.5">
          <path d="M56 30C90 30 96 64 118 64" />
          <path d="M56 100h62" />
          <path d="M56 170c34 0 40-34 62-34" />
        </g>
        <g className="fill-white stroke-gray-400" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M128 64l8-9 8 9-8 11z" />
          <path d="M128 100l8-9 8 9-8 11z" />
          <path d="M128 136l8-9 8 9-8 11z" />
        </g>
      </svg>

      <ol className={cn(RAISED_CARD, 'divide-y divide-gray-100 px-5 py-2 tablet:px-6')}>
        {EXAMPLE_PEOPLE.map((person, i) => (
          <li key={person.name} className="flex items-center gap-4 py-5">
            <span
              aria-hidden="true"
              className="w-4 shrink-0 text-center text-[15px] font-semibold text-gray-600"
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-gray-900">{person.name}</p>
              <p className="mt-0.5 truncate text-[13px] text-gray-600">
                {person.company}, United States
              </p>
              <p className="mt-2 flex flex-wrap gap-1.5">
                <span className={cn(CHIP, 'gap-1.5 bg-primary-50 font-semibold text-primary-700')}>
                  <Gem
                    className="h-3.5 w-3.5 fill-primary-100 text-primary-600"
                    aria-hidden="true"
                  />
                  Led {person.papers} papers on yeast display
                </span>
                <span className={cn(CHIP, 'bg-gray-100 text-gray-900')}>{person.years} years</span>
                <span className={cn(CHIP, 'bg-gray-100 text-gray-900')}>Industry</span>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
