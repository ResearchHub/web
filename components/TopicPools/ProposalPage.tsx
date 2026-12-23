'use client';

import Link from 'next/link';
import { PageLayout } from '@/app/layouts/PageLayout';
import { Avatar } from '@/components/ui/Avatar';
import { buttonVariants } from '@/components/ui/Button';
import { usePoolQuestion } from '@/hooks/useTopicPools';
import type { PoolQuestion, QuestionProposal, QuestionStudy } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatUsd, isSettled, plural, poolHref, questionHref } from './format';
import { Origin } from './Origin';
import { ResultCard, StudyCard } from './Studies';
import { BANNER_PICTURE, TopicBanner } from './TopicBanner';
import { PoolLoading, PoolMissing } from './states';

function Banner({
  question,
  proposal,
}: {
  readonly question: PoolQuestion;
  readonly proposal: QuestionProposal | QuestionStudy;
}) {
  const { author } = proposal;
  return (
    <TopicBanner
      trail={[
        { href: '/pools', label: 'Funding pools' },
        { href: poolHref(question.pool.slug), label: question.pool.name },
        { href: questionHref(question), label: question.title },
      ]}
      here="Proposal"
      title={proposal.title}
      picture={
        // eslint-disable-next-line @next/next/no-img-element
        <img src={question.imageUrl} alt="" className={BANNER_PICTURE} />
      }
    >
      <div className="mt-5 flex items-center gap-2.5 text-[16px] leading-6 text-navy">
        <Avatar src={author.profileImage} alt={author.fullName} size="sm" disableTooltip />
        <span>
          Proposed by <b className="font-semibold">{author.fullName}</b>
          {author.headline && `, ${author.headline.toLowerCase()}`}
        </span>
      </div>
    </TopicBanner>
  );
}

function Plan({ proposal }: { readonly proposal: QuestionProposal }) {
  const { plan, priceUsd, months, raisedUsd } = proposal;
  return (
    <>
      <h2 className="text-[22px] font-semibold leading-7 tracking-[-0.02em] text-navy">The plan</h2>
      <p className="mt-3 max-w-[38em] text-[18px] leading-[29px] text-gray-800">{plan}</p>
      <dl className="mt-7 flex flex-wrap gap-x-12 gap-y-5 text-[16px] leading-6 text-gray-700">
        <div>
          <dt>Asks for</dt>
          <dd className="text-[24px] font-semibold leading-8 text-navy">{formatUsd(priceUsd)}</dd>
        </div>
        <div>
          <dt>Takes</dt>
          <dd className="text-[24px] font-semibold leading-8 text-navy">
            {plural(months, 'month')}
          </dd>
        </div>
        {raisedUsd > 0 && (
          <div>
            <dt>Given to it directly</dt>
            <dd className="text-[24px] font-semibold leading-8 text-navy">
              {formatUsd(raisedUsd)}
            </dd>
          </div>
        )}
      </dl>
    </>
  );
}

/** `/pools/questions/<slug>/proposals/<id>`: one study someone offers, and what led to it. */
export function ProposalPage({
  slug,
  proposalId,
}: {
  readonly slug: string;
  readonly proposalId: number;
}) {
  const { question, failed } = usePoolQuestion(slug);
  const isThis = ({ id }: { id: number }) => id === proposalId;
  const proposal = question?.proposals.find(isThis);
  // A proposal that was picked is a study from then on.
  const study = question?.studies.find(isThis);
  const shown = proposal ?? study;

  if (!question || !shown) {
    return (
      <PageLayout>
        {failed || question ? <PoolMissing what="proposal" /> : <PoolLoading />}
      </PageLayout>
    );
  }
  return (
    <PageLayout topBanner={<Banner question={question} proposal={shown} />}>
      <div className="grid items-start gap-10 py-6 tablet:!py-10 lg:!grid-cols-[minmax(0,1fr)_420px] lg:!gap-14">
        <div className="min-w-0">
          {proposal && <Plan proposal={proposal} />}
          {study && (
            <ul className="space-y-4">
              <StudyCard study={study} />
              <ResultCard study={study} />
            </ul>
          )}
        </div>
        <div className="space-y-5">
          <Origin question={question} author={shown.author} />
          <Link
            href={questionHref(question)}
            className={cn(
              buttonVariants({ size: 'lg' }),
              'h-14 w-full rounded-2xl text-[18px] font-semibold'
            )}
          >
            {isSettled(question) ? 'See the question' : 'Back the question'}
          </Link>
        </div>
      </div>
    </PageLayout>
  );
}
