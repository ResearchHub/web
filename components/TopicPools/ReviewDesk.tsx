'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, MessageSquareText, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageLayout } from '@/app/layouts/PageLayout';
import { Button, buttonVariants } from '@/components/ui/Button';
import { useUser } from '@/contexts/UserContext';
import { useReviewQueue, useTopicPoolAction } from '@/hooks/useTopicPools';
import { TopicPoolService } from '@/services/topicPool.service';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import type { PoolQuestion, ReviewVerdict } from '@/types/topicPool';
import { isHubEditorOrModerator } from '@/utils/permissions';
import { cn } from '@/utils/styles';
import { plural, questionHref } from './format';
import { DISPLAY } from './look';
import { PoolLoading } from './states';

const VERDICTS: {
  key: ReviewVerdict;
  label: string;
  hint: string;
  note: string;
  Icon: typeof Check;
}[] = [
  {
    key: 'APPROVED',
    label: 'Approve',
    hint: 'A study could answer it',
    note: 'This can be tested. ',
    Icon: Check,
  },
  {
    key: 'NEEDS_REWORDING',
    label: 'Ask for a new wording',
    hint: 'Close, but not measurable yet',
    note: 'Say what you would measure, and in whom. ',
    Icon: MessageSquareText,
  },
  {
    key: 'DECLINED',
    label: 'Can’t be tested',
    hint: 'Backers get their money back',
    note: 'No result could prove this wrong, so a study has nothing to find. ',
    Icon: X,
  },
];

function ReviewCard({ question }: { readonly question: PoolQuestion }) {
  const [verdict, setVerdict] = useState<ReviewVerdict | null>(null);
  const [note, setNote] = useState('');
  const { busy, run } = useTopicPoolAction();

  const pick = (option: (typeof VERDICTS)[number]) => {
    // A starter is replaced by the next one; words the reviewer typed are kept.
    if (!note || VERDICTS.some((other) => other.note === note)) setNote(option.note);
    setVerdict(option.key);
  };
  const publish = async () => {
    if (!verdict) return;
    try {
      await run(question.slug, () => TopicPoolService.review(question.slug, verdict, note.trim()));
      toast.success((toastItem) => (
        <span>
          Published.{' '}
          <Link
            href={questionHref(question)}
            onClick={() => toast.dismiss(toastItem.id)}
            className="font-semibold text-primary-700 underline"
          >
            See the question
          </Link>
        </span>
      ));
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'We couldn’t publish it. Please try again.'));
    }
  };

  return (
    <article className="rounded-3xl border border-gray-300 p-5 tablet:!p-8">
      <p className="text-[15px] text-gray-600">
        {question.pool.name} pool, {plural(question.backers.count, 'backer')}
      </p>
      <h2 className={cn(DISPLAY, 'mt-2 text-balance text-[30px] leading-9 text-navy')}>
        {question.title}
      </h2>
      {question.detail && (
        <p className="mt-3 text-[17px] leading-7 text-gray-800">{question.detail}</p>
      )}
      <div role="group" aria-label="Verdict" className="mt-6 grid gap-3 tablet:!grid-cols-3">
        {VERDICTS.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={verdict === option.key}
            onClick={() => pick(option)}
            className={cn(
              'rounded-2xl border-2 p-4 text-left',
              verdict === option.key
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-300 hover:border-gray-400'
            )}
          >
            <span className="flex items-center gap-2 text-[17px] font-semibold text-navy">
              <option.Icon className="h-5 w-5 shrink-0" aria-hidden />
              {option.label}
            </span>
            <span className="mt-1 block text-[15px] leading-[22px] text-gray-600">
              {option.hint}
            </span>
          </button>
        ))}
      </div>
      {verdict && (
        <>
          <label
            htmlFor={`note-${question.id}`}
            className="mt-6 block text-[17px] font-semibold text-navy"
          >
            Why? Everyone sees this, with your name.
          </label>
          <textarea
            id={`note-${question.id}`}
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="mt-2.5 block w-full rounded-2xl border border-gray-300 px-4 py-3 text-[17px] leading-6 text-navy focus:border-primary-500 focus:ring-primary-500"
          />
          <Button
            size="lg"
            onClick={publish}
            disabled={!note.trim() || busy !== null}
            className="mt-3 rounded-full font-semibold"
          >
            {busy ? 'Publishing…' : 'Publish my verdict'}
          </Button>
        </>
      )}
    </article>
  );
}

/** `/pools/review`: what a question reviewer sees, one question after another. */
export function ReviewDesk() {
  const { user, isLoading: isUserLoading } = useUser();
  const isReviewer = isHubEditorOrModerator(user);
  const { questions, isLoading } = useReviewQueue(isReviewer);
  if (!isReviewer && !isUserLoading) {
    return (
      <PageLayout contentWidth="narrow">
        <p className="py-16 text-[17px] text-navy">Only reviewers can see this page.</p>
      </PageLayout>
    );
  }
  return (
    <PageLayout contentWidth="narrow">
      <div className="py-4 tablet:!py-8">
        <h1 className={cn(DISPLAY, 'text-[40px] leading-none text-navy tablet:!text-[52px]')}>
          Questions to review
        </h1>
        <p className="mt-4 text-[17px] leading-7 text-gray-700">
          Each has 10 backers. Decide one thing: could a study answer it?
        </p>
        <div className="mt-8 space-y-6">
          {questions.map((question) => (
            <ReviewCard key={question.id} question={question} />
          ))}
          {isLoading && questions.length === 0 && <PoolLoading />}
          {!isLoading && questions.length === 0 && (
            <div className="rounded-3xl bg-primary-50 p-8 text-[17px] leading-7 text-navy">
              <p>Nothing to review right now.</p>
              <Link
                href="/pools"
                className={cn(buttonVariants({ variant: 'outlined' }), 'mt-4 rounded-full')}
              >
                See all funding pools
              </Link>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
}
