'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageLayout } from '@/app/layouts/PageLayout';
import { Avatar } from '@/components/ui/Avatar';
import { usePoolQuestion } from '@/hooks/useTopicPools';
import type { PoolQuestion } from '@/types/topicPool';
import { poolHref, questionHref } from './format';
import { PledgePanel } from './PledgePanel';
import { QuestionTimeline } from './QuestionTimeline';
import { BANNER_PICTURE, TopicBanner } from './TopicBanner';
import { PoolLoading, PoolMissing } from './states';
import { usePoolQuestionActions } from './usePoolQuestionActions';

/** On the address a new question opens at, so its page offers to share it. */
export const ASKED_PARAM = 'asked';

function Banner({ question }: { readonly question: PoolQuestion }) {
  const { pool, createdBy } = question;
  return (
    <TopicBanner
      trail={[
        { href: '/pools', label: 'Funding pools' },
        { href: poolHref(pool.slug), label: pool.name },
      ]}
      here="Question"
      title={question.title}
      picture={
        // eslint-disable-next-line @next/next/no-img-element
        <img src={question.imageUrl} alt="" className={BANNER_PICTURE} />
      }
    >
      {createdBy && (
        <div className="mt-5 flex items-center gap-2.5 text-[16px] text-navy">
          <Avatar src={createdBy.profileImage} alt={createdBy.fullName} size="sm" disableTooltip />
          <span>
            Asked by <b className="font-semibold">{createdBy.fullName}</b>
          </span>
        </div>
      )}
    </TopicBanner>
  );
}

function QuestionBody({ question }: { readonly question: PoolQuestion }) {
  return (
    <div className="grid items-start gap-10 py-6 tablet:!py-10 lg:!grid-cols-[minmax(0,1fr)_420px] lg:!gap-14">
      <div className="order-2 min-w-0 lg:!order-1">
        <QuestionTimeline question={question} />
      </div>
      <div className="order-1 lg:!order-2 lg:[@media(min-height:960px)]:sticky lg:[@media(min-height:960px)]:top-6">
        <PledgePanel question={question} />
      </div>
    </div>
  );
}

/** `/pools/questions/<slug>`: one question, from its first backer to its answer. */
export function QuestionPage({ slug }: { readonly slug: string }) {
  const { question, failed } = usePoolQuestion(slug);
  const { share } = usePoolQuestionActions();
  const router = useRouter();
  const justAsked = useSearchParams().has(ASKED_PARAM);
  const offered = useRef(false);

  // Straight after asking: the share dialog, once, then an address safe to reload.
  useEffect(() => {
    if (!justAsked || !question || offered.current) return;
    offered.current = true;
    // Nobody else can open it until a moderator has looked, so there is nothing to share yet.
    if (!question.awaitingApproval) share(question, 'USER_ASKED_QUESTION');
    router.replace(questionHref(question), { scroll: false });
  }, [justAsked, question, share, router]);

  if (!question) {
    return <PageLayout>{failed ? <PoolMissing what="question" /> : <PoolLoading />}</PageLayout>;
  }
  return (
    <PageLayout topBanner={<Banner question={question} />}>
      <QuestionBody question={question} />
    </PageLayout>
  );
}
