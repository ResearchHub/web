'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageLayout } from '@/app/layouts/PageLayout';
import { buttonVariants } from '@/components/ui/Button';
import { useTopicPools } from '@/hooks/useTopicPools';
import type { TopicPool } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { Faces } from './Backers';
import { formatDay, formatUsd, giveHref, matchGain, plural, poolHref } from './format';
import { DISPLAY } from './look';
import { EXAMPLE_USD, MoneyFlow } from './MoneyFlow';
import { PoolLoading } from './states';

function PoolCard({ pool }: { readonly pool: TopicPool }) {
  const top = pool.questions.filter(({ status }) => status === 'IN_ROUND').slice(0, 3);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-gray-300 bg-white transition-shadow hover:shadow-lg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pool.imageUrl} alt="" className="aspect-[1.9/1] w-full object-cover" />
      <div className="flex flex-1 flex-col p-5 tablet:!p-7">
        <h2 className={cn(DISPLAY, 'text-[30px] leading-9 text-navy')}>
          {/* Its link covers the card; the button sits above it. */}
          <Link href={poolHref(pool.slug)} className="after:absolute after:inset-0">
            {pool.name}
          </Link>
        </h2>
        <span className="mt-1 text-[16px] leading-6 text-gray-700">{pool.tagline}</span>
        <span className="mt-5 text-[16px] leading-6 text-gray-700">
          <b className="text-[24px] font-semibold tracking-[-0.02em] text-navy">
            {formatUsd(pool.round.totalUsd)}
          </b>{' '}
          to share by {formatDay(pool.round.closesOn)}
        </span>
        <span className="mt-4 flex-1 border-t border-gray-200">
          {top.map((question) => (
            <span
              key={question.id}
              className="flex items-center justify-between gap-4 border-b border-gray-200 py-2.5 text-[15px] leading-[22px]"
            >
              <span className="text-navy">{question.title}</span>
              <span className="flex shrink-0 items-center gap-2 text-gray-600">
                <span className="hidden mobile:!block">
                  <Faces
                    people={question.backers.people}
                    count={question.backers.people.length}
                    max={3}
                    size={24}
                  />
                </span>
                {plural(question.backers.count, 'backer')}
              </span>
            </span>
          ))}
        </span>
        <span className="mt-5 flex items-center justify-between gap-4 text-[16px] font-semibold text-primary-700">
          <span aria-hidden className="flex items-center gap-2">
            Explore this pool
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
          <Link
            href={giveHref(pool.slug)}
            aria-label={`Give to the ${pool.name} pool`}
            className={cn(
              buttonVariants({ variant: 'outlined' }),
              'relative h-11 rounded-full border-navy px-5 text-[15px] font-semibold text-navy'
            )}
          >
            Give to the pool
          </Link>
        </span>
      </div>
    </article>
  );
}

/** `/pools`: every funding pool, what each has to share, and where a backer's money goes. */
export function PoolsPage() {
  const { pools, isLoading } = useTopicPools();
  const example = pools[0]?.questions.find((question) => matchGain(question, EXAMPLE_USD) >= 1);
  return (
    <PageLayout>
      {isLoading && pools.length === 0 ? (
        <PoolLoading />
      ) : (
        <div className="py-4 tablet:!py-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1
                className={cn(
                  DISPLAY,
                  'text-balance text-[42px] leading-none text-navy tablet:!text-[64px]'
                )}
              >
                Funding pools that never close
              </h1>
              <p className="mt-4 max-w-[36em] text-[17px] leading-7 text-gray-700">
                Back a question and your money goes straight to it. Its pool then adds more: the
                more backers, the more it adds. You can also give to the pool itself.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/pools/ask"
                className={cn(buttonVariants({ size: 'lg' }), 'rounded-full font-semibold')}
              >
                Submit a question
              </Link>
            </div>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {pools.map((pool) => (
              <PoolCard key={pool.id} pool={pool} />
            ))}
          </div>
          {example && (
            <div className="mt-10">
              <MoneyFlow question={example} />
            </div>
          )}
        </div>
      )}
    </PageLayout>
  );
}
