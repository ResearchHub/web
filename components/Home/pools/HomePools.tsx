'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Share } from 'lucide-react';
import { BackerSeats, BackerStack } from '@/components/TopicPools/Backers';
import {
  backersLeft,
  formatDay,
  formatUsd,
  giveHref,
  isGathering,
  matchGain,
  plural,
  poolHref,
  potOf,
  questionHref,
} from '@/components/TopicPools/format';
import { shareColor } from '@/components/TopicPools/look';
import { EXAMPLE_USD, MoneyFlow } from '@/components/TopicPools/MoneyFlow';
import { TotalBar } from '@/components/TopicPools/PotBar';
import { PoolCheckoutProvider } from '@/components/TopicPools/PoolCheckout';
import { QUICK_PLEDGE_USD } from '@/components/TopicPools/QuestionCard';
import { SourceStack } from '@/components/TopicPools/Sources';
import { SplitBar } from '@/components/TopicPools/SplitBar';
import { usePoolQuestionActions } from '@/components/TopicPools/usePoolQuestionActions';
import { Button, buttonVariants } from '@/components/ui/Button';
import { useTopicPools } from '@/hooks/useTopicPools';
import type { PoolQuestion, TopicPool } from '@/types/topicPool';
import { cn } from '@/utils/styles';

/** The viewer's own open question, over the rest: how many backers it has, and Share. */
function YourQuestion({ question }: { readonly question: PoolQuestion }) {
  const { share } = usePoolQuestionActions();
  const left = backersLeft(question);
  return (
    <section
      aria-label="Your question"
      className="mb-9 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl bg-navy p-5 text-white tablet:!px-6"
    >
      <div className="min-w-0 flex-[1_1_240px]">
        <p className="text-[14px] leading-5">Your question</p>
        <Link
          href={questionHref(question)}
          className="text-[18px] font-semibold leading-6 hover:underline"
        >
          {question.title}
        </Link>
      </div>
      <div className="flex-[1_1_180px]">
        <p className="text-[15px] font-semibold">
          {question.status === 'GATHERING'
            ? `${question.backers.count} of ${question.backers.needed} backers. ${left} to go`
            : 'A reviewer is reading it'}
        </p>
        <BackerSeats {...question.backers} onDark className="mt-2" />
      </div>
      <Button
        variant="inverse"
        onClick={() => share(question)}
        className="h-11 gap-2 rounded-xl px-4 text-[15px] font-semibold"
      >
        <Share className="h-4 w-4" aria-hidden />
        Share
      </Button>
    </section>
  );
}

function QuestionRow({
  question,
  index,
}: {
  readonly question: PoolQuestion;
  readonly index: number;
}) {
  const { pledge } = usePoolQuestionActions();
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-gray-200 py-4">
      <span aria-hidden className={cn('h-4 w-4 shrink-0 rounded', shareColor(index).fill)} />
      <Link
        href={questionHref(question)}
        className="min-w-0 flex-[1_1_220px] text-[17px] font-semibold leading-6 tracking-[-0.015em] text-navy hover:text-primary-700"
      >
        {question.title}
      </Link>
      <div className="flex flex-[1_1_240px] items-center justify-between gap-4 tablet:!flex-[0_0_320px]">
        <div className="text-[15px] leading-[22px] text-gray-600">
          <b className="text-[16px] font-semibold tabular-nums text-navy">
            {formatUsd(potOf(question))}
          </b>{' '}
          raised so far
          <div className="my-1.5 w-40">
            <TotalBar question={question} labels={false} />
          </div>
          <BackerStack question={question} max={3} counted />
        </div>
        <Button
          variant="outlined"
          onClick={() => pledge(question, QUICK_PLEDGE_USD)}
          aria-label={`Back with ${formatUsd(QUICK_PLEDGE_USD)}: ${question.title}`}
          className="h-11 shrink-0 whitespace-nowrap rounded-xl border-primary-300 px-4 text-[15px] font-semibold text-primary-700"
        >
          Back with {formatUsd(QUICK_PLEDGE_USD)}
        </Button>
      </div>
    </li>
  );
}

function PoolPanel({ pool }: { readonly pool: TopicPool }) {
  const inRound = pool.questions
    .filter(({ status }) => status === 'IN_ROUND')
    .sort((a, b) => b.matchShare - a.matchShare);
  const waiting = pool.questions.filter(({ status }) => status === 'GATHERING').length;
  return (
    <div className="rounded-b-2xl border-2 border-primary-500 p-4 tablet:!p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[21px] font-semibold leading-7 tracking-[-0.02em] text-navy">
            {formatUsd(pool.round.totalUsd)} to split on {formatDay(pool.round.closesOn)}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[15px] leading-[22px] text-gray-600">
            <SourceStack sources={pool.sources} />
            Back a question to pull more of it there.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={giveHref(pool.slug)}
            aria-label={`Give to the ${pool.name} pool`}
            className={cn(
              buttonVariants({ variant: 'outlined' }),
              'h-11 rounded-xl border-primary-300 px-5 text-[15px] font-semibold text-primary-700'
            )}
          >
            Give to the pool
          </Link>
          <Link
            href={poolHref(pool.slug)}
            className={cn(buttonVariants(), 'h-11 gap-2 rounded-xl px-4 text-[15px] font-semibold')}
          >
            Explore this pool
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
      {inRound.length > 0 ? (
        <>
          <div className="mt-4">
            <SplitBar questions={inRound} />
          </div>
          <ul className="mt-1">
            {inRound.map((question, index) => (
              <QuestionRow key={question.id} question={question} index={index} />
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-[16px] leading-6 text-gray-700">
          Round {pool.round.number} just opened. The first questions with 10 backers share it.
        </p>
      )}
      {waiting > 0 && (
        <Link
          href={poolHref(pool.slug)}
          className="mt-2 inline-flex min-h-11 items-center text-[15px] font-semibold text-primary-700 hover:underline"
        >
          {plural(waiting, 'more question needs', 'more questions need')} backers
        </Link>
      )}
    </div>
  );
}

/**
 * Funding pools on the homepage: a tab for each, its questions inside it
 * sharing the round's money, then where a pledge goes.
 */
export function HomePools() {
  return (
    <PoolCheckoutProvider>
      <Pools />
    </PoolCheckoutProvider>
  );
}

function Pools() {
  const { pools, isLoading } = useTopicPools();
  const [picked, setPicked] = useState<string | null>(null);
  const pool = pools.find(({ slug }) => slug === picked) ?? pools[0];
  if (!pool && !isLoading) return null;
  if (!pool) return <div aria-busy className="h-[620px] animate-pulse rounded-2xl bg-gray-50" />;
  const mine = pools
    .flatMap(({ questions }) => questions)
    .find(
      (question) => question.viewer.isAuthor && isGathering(question) && !question.awaitingApproval
    );
  const example = pool.questions.find((question) => matchGain(question, EXAMPLE_USD) >= 1);

  return (
    <>
      {mine && <YourQuestion question={mine} />}
      <section aria-labelledby="home-pools">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="flex-[1_1_300px]">
            <h2
              id="home-pools"
              className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-gray-900 tablet:!text-[30px]"
            >
              Funding pools
            </h2>
            <p className="mt-1.5 max-w-[60ch] text-[16px] leading-6 text-gray-600">
              Back a question and your money goes straight to it. Its pool then adds more: the more
              backers, the more it adds. You can also give to the pool itself.
            </p>
          </div>
          <Link
            href="/pools"
            className={cn(
              buttonVariants({ variant: 'dark' }),
              'h-11 gap-2 rounded-xl px-4 text-[15px] font-semibold'
            )}
          >
            See all funding pools
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div role="group" aria-label="Pools" className="grid grid-cols-4 gap-1.5 tablet:!gap-3">
          {pools.map((option) => {
            const on = option.slug === pool.slug;
            return (
              <button
                key={option.slug}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(option.slug)}
                className={cn(
                  'flex flex-col overflow-hidden rounded-t-2xl border-2 border-b-0 text-left transition-colors',
                  on
                    ? 'border-primary-500 bg-primary-500 text-white'
                    : 'border-gray-300 bg-white text-navy hover:border-gray-400'
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={option.imageUrl}
                  alt=""
                  className="h-14 w-full object-cover tablet:!h-24"
                />
                <span className="p-1.5 tablet:!p-3.5">
                  <b className="block text-[12px] font-semibold leading-4 tablet:!text-[17px] tablet:!leading-[22px]">
                    {option.name}
                  </b>
                  <span className="mt-0.5 block text-[13px] font-medium tablet:!text-[15px]">
                    {formatUsd(option.round.totalUsd)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <PoolPanel pool={pool} />
        {example && (
          <div className="mt-5">
            <MoneyFlow question={example} />
          </div>
        )}
      </section>
    </>
  );
}
