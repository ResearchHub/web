import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import type { PoolQuestion, PoolSource, TopicPool } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatDay, formatUsd, plural, questionHref } from './format';
import { DISPLAY } from './look';
import { Pot, POT_HEAD, potLayers } from './Pot';
import { SOURCE_LOOK, SourceBadge } from './Sources';

const MONEY = 380;
const GAP = 14;

interface Band {
  top: number;
  height: number;
}

/** Stacks blocks at least `least` tall with a gap between, centered on the pot's money. */
function spread(heights: readonly number[], least: number): Band[] {
  const tall = heights.map((height) => Math.max(height, least));
  const all = tall.reduce((sum, height) => sum + height, 0) + GAP * (tall.length - 1);
  let top = (MONEY - all) / 2;
  return tall.map((height) => {
    const band = { top, height };
    top += height + GAP;
    return band;
  });
}

const middle = ({ top, height }: Band, thickness: number): Band => ({
  top: top + (height - thickness) / 2,
  height: thickness,
});

/** Streams from one column of bands to another, as wide as the money in them. */
function Streams({
  from,
  to,
  colors,
  offset,
  height,
}: {
  readonly from: readonly Band[];
  readonly to: readonly Band[];
  readonly colors: readonly string[];
  readonly offset: number;
  readonly height: number;
}) {
  return (
    <svg
      aria-hidden
      viewBox={`0 ${-offset} 100 ${height}`}
      preserveAspectRatio="none"
      className="h-full w-full"
    >
      {from.map((a, index) => {
        const b = to[index];
        return (
          <path
            key={index}
            d={`M0 ${a.top} C50 ${a.top} 50 ${b.top} 100 ${b.top} V${b.top + b.height} C50 ${b.top + b.height} 50 ${a.top + a.height} 0 ${a.top + a.height}Z`}
            fill={colors[index]}
            fillOpacity=".55"
          />
        );
      })}
    </svg>
  );
}

function SourceBlock({ source }: { readonly source: PoolSource }) {
  return (
    <div className="flex items-center gap-3">
      <SourceBadge source={source} className="h-10 w-10" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-2 leading-6 text-navy">
          <b className="text-[21px] font-semibold tracking-[-0.02em] tabular-nums">
            {formatUsd(source.usd)}
          </b>
          <span className="text-[16px] font-semibold">{source.label}</span>
        </p>
        <p className="text-[15px] leading-5 text-gray-700">{source.about}</p>
      </div>
    </div>
  );
}

function QuestionBlock({ question }: { readonly question: PoolQuestion }) {
  return (
    <Link href={questionHref(question)} className="group flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={question.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0">
        <span className="flex flex-wrap items-baseline gap-x-2 leading-6 text-navy">
          <b className="text-[21px] font-semibold tracking-[-0.02em] tabular-nums">
            {formatUsd(question.matchUsd)}
          </b>
          <span className="text-[16px] font-semibold">
            {plural(question.backers.count, 'backer')}
          </span>
        </span>
        <span className="line-clamp-2 text-[15px] leading-5 text-gray-700 group-hover:text-primary-700">
          {question.title}
        </span>
      </span>
    </Link>
  );
}

const HEADING = 'text-[17px] font-semibold leading-6 text-navy';
const NEXT = 'mx-auto my-4 h-7 w-7 text-primary-500';

/**
 * The whole trip in one picture: who put money in, the pot, and the questions
 * it is on its way to. Streams on a wide screen, one step under another on a phone.
 */
export function MoneyMap({
  pool,
  questions,
}: {
  readonly pool: TopicPool;
  readonly questions: readonly PoolQuestion[];
}) {
  const layers = potLayers(pool.sources, MONEY);
  const left = spread(
    layers.map(({ height }) => height),
    64
  );
  const shares = questions.map(({ matchShare }) => matchShare * MONEY);
  const right = spread(shares, 76);
  let passed = 0;
  const leaving = shares.map((height) => {
    const band = { top: passed, height };
    passed += height;
    return band;
  });
  // Tallest of the three columns, and where the pot's money starts in it.
  const offset = Math.max(POT_HEAD, -(left[0]?.top ?? 0), -(right[0]?.top ?? 0));
  const height = offset * 2 + MONEY;
  const place = (band: Band) => ({ top: offset + band.top, height: band.height });
  const figure = (
    <span className="pointer-events-none absolute inset-x-0 bottom-12 text-center text-white">
      <b className={cn(DISPLAY, 'block text-[38px] leading-none tabular-nums')}>
        {formatUsd(pool.round.totalUsd)}
      </b>
      <span className="mt-1.5 block text-[16px] font-semibold">Round {pool.round.number}</span>
    </span>
  );
  const titles = [
    'Where the pool’s money comes from',
    'It waits in one pot',
    `Backers split it on ${formatDay(pool.round.closesOn)}`,
  ];
  const empty = 'No question is ready yet. The first ones with 10 backers share the pot.';

  return (
    <>
      <div className="hidden lg:!block">
        <div className="grid grid-cols-[310px_minmax(0,1fr)_210px_minmax(0,1fr)_310px]">
          <h3 className={HEADING}>{titles[0]}</h3>
          <h3 className={cn(HEADING, 'col-start-3 text-center')}>{titles[1]}</h3>
          <h3 className={cn(HEADING, 'col-start-5')}>{titles[2]}</h3>
        </div>
        <div
          className="mt-4 grid grid-cols-[310px_minmax(0,1fr)_210px_minmax(0,1fr)_310px]"
          style={{ height }}
        >
          <ul className="relative">
            {layers.map(({ source }, index) => (
              <li
                key={source.label}
                className="absolute left-0 right-4 flex items-center"
                style={place(left[index])}
              >
                <SourceBlock source={source} />
              </li>
            ))}
          </ul>
          <Streams
            from={layers.map((layer, index) => middle(left[index], layer.height))}
            to={layers}
            colors={layers.map(({ source }) => SOURCE_LOOK[source.kind].layer)}
            offset={offset}
            height={height}
          />
          <div className="-mx-px" style={{ paddingTop: offset - POT_HEAD }}>
            <div className="relative">
              <Pot sources={pool.sources} height={MONEY} className="w-full" />
              {figure}
            </div>
          </div>
          <Streams
            from={leaving}
            to={leaving.map((band, index) => middle(right[index], band.height))}
            colors={questions.map(() => '#a9c1ff')}
            offset={offset}
            height={height}
          />
          {questions.length > 0 ? (
            <ul className="relative pl-3">
              {questions.map((question, index) => (
                <li
                  key={question.id}
                  className="absolute inset-x-3 flex items-center"
                  style={place(right[index])}
                >
                  <QuestionBlock question={question} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="self-center pl-3 text-[16px] leading-6 text-gray-700">{empty}</p>
          )}
        </div>
      </div>

      <div className="lg:!hidden">
        <h3 className={HEADING}>{titles[0]}</h3>
        <ul className="mt-3 space-y-3.5">
          {layers.map(({ source }) => (
            <li key={source.label}>
              <SourceBlock source={source} />
            </li>
          ))}
        </ul>
        <ArrowDown className={NEXT} aria-hidden />
        <h3 className={cn(HEADING, 'text-center')}>{titles[1]}</h3>
        <div className="relative mx-auto mt-3 w-[190px]">
          <Pot sources={pool.sources} height={230} className="w-full" />
          {figure}
        </div>
        <ArrowDown className={NEXT} aria-hidden />
        <h3 className={HEADING}>{titles[2]}</h3>
        {questions.length > 0 ? (
          <ul className="mt-3 space-y-3.5">
            {questions.map((question) => (
              <li key={question.id}>
                <QuestionBlock question={question} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[16px] leading-6 text-gray-700">{empty}</p>
        )}
      </div>
      <p className="mt-8 rounded-2xl bg-primary-50 p-4 text-[16px] leading-6 text-navy">
        This is only the pool’s money. Every question also keeps all the money its own backers put
        in.
      </p>
    </>
  );
}
