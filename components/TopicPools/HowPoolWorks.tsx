import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import type { PoolQuestion, TopicPool } from '@/types/topicPool';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { Faces } from './Backers';
import { Explainer } from './Explainer';
import { formatDay } from './format';
import { SECTION_TITLE, shareColor } from './look';
import { MoneyMap } from './MoneyMap';
import { WhyMorePeople } from './MorePeople';
import { Pot } from './Pot';
import { inPotOrder, SourceBadge } from './Sources';

/** Before a round has questions, the split is drawn as if these were its shares. */
const EXAMPLE_SHARES = [0.5, 0.3, 0.2];

function Picture({ src, className }: { readonly src: string; readonly className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={cn('object-cover', className)} />
  );
}

/**
 * How money gets in and out of a pool, in three small pictures of this very
 * pool. The whole trip, with every amount, opens from the button.
 */
export function HowPoolWorks({
  pool,
  inRound,
}: {
  readonly pool: TopicPool;
  readonly inRound: readonly PoolQuestion[];
}) {
  const split = (inRound.length > 0 ? inRound : pool.questions).slice(0, 3);
  const top = split[0];
  const steps: { title: string; text: string; picture: ReactNode }[] = [
    {
      title: 'You back a question',
      text: 'All your money goes to it. A reviewer checks every question first.',
      picture: top && (
        <>
          <Faces people={top.backers.people} count={top.backers.count} max={3} size={40} more />
          <ArrowRight className="h-7 w-7 shrink-0 text-primary-500" />
          <Picture src={top.imageUrl} className="h-20 w-20 shrink-0 rounded-2xl" />
        </>
      ),
    },
    {
      title: 'The pool adds more',
      text: 'Partners, ResearchHub and people like you keep it filled.',
      picture: (
        <>
          <span className="flex flex-col gap-1">
            {inPotOrder(pool.sources).map((source) => (
              <SourceBadge key={source.label} source={source} className="h-6 w-6" />
            ))}
          </span>
          <ArrowRight className="h-7 w-7 shrink-0 text-primary-500" />
          <Pot sources={pool.sources} height={78} className="w-[92px]" />
        </>
      ),
    },
    {
      title: 'Together it pays for studies',
      text: `On ${formatDay(pool.round.closesOn)} the pool is shared out. The more people back a question, the more it gets.`,
      picture: (
        <span className="flex w-full max-w-[280px] gap-1.5">
          {split.map((question, index) => (
            <span
              key={question.id}
              className="min-w-0"
              style={{ flex: `${question.matchShare || EXAMPLE_SHARES[index]} 1 0%` }}
            >
              <Picture src={question.imageUrl} className="h-24 w-full rounded-t-2xl" />
              <span className={cn('block h-3 rounded-b-md', shareColor(index).fill)} />
            </span>
          ))}
        </span>
      ),
    },
  ];
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="scroll-mt-8 rounded-3xl bg-primary-50 p-5 tablet:!p-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="how-title" className={SECTION_TITLE}>
            Your money goes far here
          </h2>
          <p className="mt-2 text-[17px] leading-7 text-navy">
            How this pool works, from one backer to a finished study.
          </p>
        </div>
        <Explainer
          label="See the full picture"
          title={`Where the money in ${pool.name} comes from and goes`}
          maxWidth="max-w-[1240px]"
          className={cn(
            buttonVariants({ variant: 'outlined' }),
            'h-12 rounded-full border-navy px-6 text-[16px] font-semibold text-navy'
          )}
        >
          <MoneyMap pool={pool} questions={inRound} />
        </Explainer>
      </div>
      <ol className="mt-7 grid grid-cols-1 gap-8 tablet:!grid-cols-3 tablet:!gap-6">
        {steps.map(({ title, text, picture }, index) => (
          <li key={title}>
            <div
              aria-hidden
              className="flex h-44 items-center justify-center gap-3 rounded-2xl bg-white px-3"
            >
              {picture}
            </div>
            <h3 className="mt-4 text-[20px] font-semibold leading-7 text-navy">
              {index + 1}. {title}
            </h3>
            <p className="mt-1 text-[16px] leading-6 text-gray-700">{text}</p>
          </li>
        ))}
      </ol>
      {top && <WhyMorePeople faces={top.backers.people} className="mt-5 text-primary-700" />}
    </section>
  );
}
