'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { PageLayout } from '@/app/layouts/PageLayout';
import { buttonVariants } from '@/components/ui/Button';
import { useUser } from '@/contexts/UserContext';
import { useTopicPool } from '@/hooks/useTopicPools';
import type { PoolQuestion, TopicPool } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatUsd, isGathering, isSettled, poolHref } from './format';
import { GivePanel } from './GivePanel';
import { SECTION_TITLE } from './look';
import { HowPoolWorks } from './HowPoolWorks';
import { OpenCallRow } from './OpenCallRow';
import { PoolLead } from './PoolLead';
import { QuestionCard } from './QuestionCard';
import { NextPayout } from './RoundsList';
import { PoolLoading, PoolMissing } from './states';
import { BANNER_PICTURE, TopicBanner } from './TopicBanner';

const CARDS = 'mt-7 grid gap-x-6 gap-y-10 tablet:!grid-cols-2';

/** The questions of one section, as a grid of cards. */
function QuestionList({ questions }: { readonly questions: readonly PoolQuestion[] }) {
  // An odd one out would leave a hole in the grid, so the leader takes the whole row.
  const wideFirst = questions.length % 2 === 1;
  return (
    <div className={CARDS}>
      {questions.map((question, index) => (
        <QuestionCard key={question.id} question={question} wide={wideFirst && index === 0} />
      ))}
    </div>
  );
}

function Banner({ pool }: { readonly pool: TopicPool }) {
  const { user } = useUser();
  return (
    <TopicBanner
      trail={[{ href: '/pools', label: 'Funding pools' }]}
      here={pool.name}
      title={pool.name}
      picture={
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pool.heroImageUrl} alt="" className={BANNER_PICTURE} />
      }
    >
      <p className="mt-4 max-w-[32em] text-[18px] leading-7 text-navy">{pool.about}</p>
      {pool.lead && <PoolLead lead={pool.lead} />}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href={`/pools/ask?pool=${pool.slug}`} className={BANNER_BUTTON}>
          Submit a question
        </Link>
        <a href="#how" className={BANNER_LINK}>
          How this pool works
        </a>
        {user?.isModerator && (
          <Link href={`${poolHref(pool.slug)}/close-round`} className={BANNER_LINK}>
            Close the round
          </Link>
        )}
      </div>
    </TopicBanner>
  );
}

const BANNER_LINK =
  'inline-flex min-h-11 items-center text-[16px] font-semibold text-navy underline underline-offset-4 hover:no-underline';
const BANNER_BUTTON = cn(
  buttonVariants({ variant: 'outlined' }),
  'h-12 rounded-full border-navy bg-transparent px-6 text-[17px] font-semibold text-navy hover:bg-white/60'
);

function Section({
  title,
  lead,
  under,
  id,
  children,
}: {
  readonly title: string;
  readonly lead?: string;
  readonly under?: ReactNode;
  readonly id?: string;
  readonly children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-8">
      <h2 className={SECTION_TITLE}>{title}</h2>
      {under}
      {lead && <p className="mt-3 max-w-[40em] text-[17px] leading-7 text-gray-700">{lead}</p>}
      {children}
    </section>
  );
}

/** The pool's questions, by how close each is to its money. */
function Questions({
  pool,
  inRound,
}: {
  readonly pool: TopicPool;
  readonly inRound: readonly PoolQuestion[];
}) {
  const gathering = pool.questions
    .filter(isGathering)
    .sort((a, b) => b.backers.count - a.backers.count);
  const paid = pool.questions.filter(isSettled);
  return (
    <div className="space-y-16">
      <Section
        id="round"
        title="Questions to back"
        under={<NextPayout pool={pool} />}
        lead={
          inRound.length > 0
            ? undefined
            : pool.round.totalUsd > 0
              ? `None are ready yet. The first with 10 backers share ${formatUsd(pool.round.totalUsd)}.`
              : 'None are ready yet. This round just opened.'
        }
      >
        {inRound.length > 0 && <QuestionList questions={inRound} />}
      </Section>

      {gathering.length > 0 && (
        <Section
          title="Needs backers"
          lead="At 10 backers a reviewer checks the question. Then the pool can add to it."
        >
          <QuestionList questions={gathering} />
        </Section>
      )}

      {paid.length > 0 && (
        <Section title="Funded" lead="The pool paid out, and studies are on the way or done.">
          <QuestionList questions={paid} />
        </Section>
      )}
    </div>
  );
}

function PoolBody({ pool }: { readonly pool: TopicPool }) {
  const inRound = pool.questions
    .filter(({ status }) => status === 'IN_ROUND')
    .sort((a, b) => b.matchShare - a.matchShare);
  return (
    <div className="space-y-16 py-6 tablet:!space-y-20 tablet:!py-10">
      <div className="grid items-start gap-10 lg:!grid-cols-[minmax(0,1fr)_420px] lg:!gap-14">
        <div className="order-2 min-w-0 lg:!order-1">
          <Questions pool={pool} inRound={inRound} />
        </div>
        {/* Stays in view only where all of it fits. */}
        <div className="order-1 lg:!order-2 lg:[@media(min-height:760px)]:sticky lg:[@media(min-height:760px)]:top-6">
          <GivePanel pool={pool} />
        </div>
      </div>

      <HowPoolWorks pool={pool} inRound={inRound} />

      {pool.openCalls.length > 0 && (
        <Section
          title="Raising its own money"
          lead="Open calls on this topic. They take nothing from the pool."
        >
          <div className="mt-7 space-y-5">
            {pool.openCalls.map((call) => (
              <OpenCallRow key={call.href} call={call} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

/** `/pools/<slug>`: one pool, with the round's money moving as people back questions. */
export function PoolPage({ slug }: { readonly slug: string }) {
  const { pool, failed } = useTopicPool(slug);
  if (!pool) {
    return <PageLayout>{failed ? <PoolMissing what="pool" /> : <PoolLoading />}</PageLayout>;
  }
  return (
    <PageLayout topBanner={<Banner pool={pool} />}>
      <PoolBody pool={pool} />
    </PageLayout>
  );
}
