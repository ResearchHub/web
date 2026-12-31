import type { PoolQuestion } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { Faces } from './Backers';
import { formatDay, formatUsd, plural } from './format';
import { InfoTip, TipTitle } from './InfoTip';
import { shareColor } from './look';

/**
 * The round's money cut between the questions in it, moving as people pledge.
 * Hover or tap a part for whose it is and why it is that big.
 */
export function SplitBar({ questions }: { readonly questions: readonly PoolQuestion[] }) {
  return (
    <div className="flex gap-1 overflow-hidden rounded-xl">
      {questions.map((question, index) => {
        const { fill, ink } = shareColor(index);
        const { backers, pool } = question;
        const amount = formatUsd(question.matchUsd);
        const percent = `${Math.round(question.matchShare * 100)}%`;
        return (
          <InfoTip
            key={question.id}
            className="min-w-0 transition-[flex-grow] duration-500"
            style={{ flex: `${Math.max(question.matchShare, 0.001)} 1 0%` }}
            content={
              <>
                <TipTitle>{question.title}</TipTitle>
                <p className="mt-2">
                  <b className="font-semibold text-navy">{amount}</b> of the pool’s{' '}
                  {formatUsd(pool.roundUsd)}, or {percent}.
                </p>
                <div className="mt-3">
                  <Faces people={backers.people} count={backers.count} max={6} />
                </div>
                <p className="mt-2">
                  {plural(backers.count, 'person', 'people')} put in{' '}
                  {formatUsd(question.pledgedUsd)}. How many people back it counts more than how
                  much they give. Set on {formatDay(pool.closesOn)}.
                </p>
              </>
            }
          >
            <button
              type="button"
              aria-label={`${question.title} ${amount}, ${percent} of the pool, from ${plural(backers.count, 'backer')}`}
              className={cn(
                'flex h-12 w-full items-center justify-between gap-2 overflow-hidden whitespace-nowrap px-2.5 text-[14px] font-semibold tabular-nums transition-[filter] [container-type:inline-size] hover:brightness-110 tablet:!h-14 tablet:!px-3.5 tablet:!text-[17px]',
                fill,
                ink
              )}
            >
              {amount}
              <span className="hidden [@container(min-width:190px)]:flex">
                <Faces people={backers.people} count={backers.count} max={3} more />
              </span>
            </button>
          </InfoTip>
        );
      })}
    </div>
  );
}
