import type { PoolQuestion } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { BackerList, BackerStack } from './Backers';
import { formatDay, formatUsd, isSettled, plural, potOf } from './format';
import { InfoTip, TipTitle } from './InfoTip';
import { SourceList, SourceStack } from './Sources';

/**
 * A question's money in two parts, what people pledged and what the pool adds,
 * with the faces behind each. Hover or tap a part for the detail.
 */
export function PotBar({
  question,
  onDark = false,
}: {
  readonly question: PoolQuestion;
  readonly onDark?: boolean;
}) {
  const { pledgedUsd, matchUsd, backers, pool } = question;
  const people = plural(backers.count, 'person', 'people');
  const ring = onDark ? 'ring-primary-500' : 'ring-primary-50';
  const settled = isSettled(question);
  const parts = [
    {
      key: 'people',
      usd: pledgedUsd,
      fill: 'bg-[#ffc400]',
      label: `${formatUsd(pledgedUsd)} from ${people}`,
      faces: <BackerStack question={question} ringColorClass={ring} />,
      tip: (
        <>
          <TipTitle figure={formatUsd(pledgedUsd)}>{people} backed it</TipTitle>
          <BackerList question={question} />
        </>
      ),
    },
    {
      key: 'pool',
      usd: matchUsd,
      fill: onDark ? 'bg-white' : 'bg-primary-500',
      label: `${formatUsd(matchUsd)} from the pool`,
      faces: <SourceStack sources={pool.sources} ringColorClass={ring} />,
      tip: (
        <>
          <TipTitle figure={formatUsd(matchUsd)}>The pool adds</TipTitle>
          <p className="mt-1">
            {settled
              ? 'Its share when the pool paid out.'
              : `Its share of the pool’s ${formatUsd(pool.roundUsd)} so far. It grows as more people back this question, and is set on ${formatDay(pool.closesOn)}.`}
          </p>
          <p className="mt-3 font-semibold text-navy">
            Who put in the pool’s {formatUsd(pool.roundUsd)}
          </p>
          <SourceList sources={pool.sources} />
        </>
      ),
    },
  ];
  return (
    <div className={onDark ? 'text-white' : 'text-navy'}>
      <div className="flex gap-[3px] overflow-hidden rounded-lg">
        {parts.map(({ key, usd, fill, label, tip }) => (
          <InfoTip
            key={key}
            content={tip}
            className="min-w-3 transition-[flex-grow] duration-500"
            style={{ flex: `${usd / potOf(question)} 1 0%` }}
          >
            <button
              type="button"
              aria-label={label}
              className={cn('h-7 w-full transition-opacity hover:opacity-80', fill)}
            />
          </InfoTip>
        ))}
      </div>
      <div className="mt-3 flex justify-between gap-4 text-[15px] font-medium leading-5">
        {parts.map(({ key, label, faces }) => (
          <div key={key} className="flex flex-col gap-2 last:items-end last:text-right">
            {faces}
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A question's money at a glance, on a card: yellow from backers, blue from the pool. */
export function TotalBar({
  question,
  labels = true,
}: {
  readonly question: PoolQuestion;
  readonly labels?: boolean;
}) {
  const { pledgedUsd, matchUsd } = question;
  const parts = [
    { key: 'backers', usd: pledgedUsd, fill: 'bg-[#ffc400]' },
    { key: 'the pool', usd: matchUsd, fill: 'bg-primary-500' },
  ];
  return (
    <div>
      <span aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {parts.map(({ key, usd, fill }) => (
          <span
            key={key}
            className={cn('min-w-1.5 transition-[flex-grow] duration-500', fill)}
            style={{ flex: `${usd / potOf(question)} 1 0%` }}
          />
        ))}
      </span>
      {labels && (
        <span className="mt-1.5 flex flex-wrap justify-between gap-x-4 text-[15px] leading-[22px] text-gray-700">
          {parts.map(({ key, usd, fill }) => (
            <span key={key} className="flex items-center gap-1.5">
              <span aria-hidden className={cn('h-2.5 w-2.5 rounded-full', fill)} />
              {formatUsd(usd)} from {key}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
