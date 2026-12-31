'use client';

import Link from 'next/link';
import { FileText, Share } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { PoolQuestion } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { BackerSeats, BackerStack } from './Backers';
import {
  formatUsd,
  gatheringLabel,
  isGathering,
  isSettled,
  plural,
  potOf,
  questionHref,
} from './format';
import { DISPLAY } from './look';
import { TotalBar } from './PotBar';
import { usePoolQuestionActions } from './usePoolQuestionActions';
import { ApprovedBy } from './Verdict';

export const QUICK_PLEDGE_USD = 10;

/**
 * A question on its pool's page. In the round it shows what a study would get,
 * and before that how many backers it has and Share.
 */
export function QuestionCard({
  question,
  wide = false,
}: {
  readonly question: PoolQuestion;
  /** Across both columns, with the picture beside the words. */
  readonly wide?: boolean;
}) {
  const { pledge, share } = usePoolQuestionActions();
  const href = questionHref(question);
  const gathering = isGathering(question);
  const settled = isSettled(question);

  return (
    <article
      className={cn(
        'flex flex-col',
        wide && 'tablet:!col-span-2 tablet:!grid tablet:!grid-cols-2 tablet:!gap-x-6'
      )}
    >
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        className="block self-start overflow-hidden rounded-2xl"
      >
        <span className="block overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.imageUrl}
            alt=""
            className="aspect-[4/3] w-full bg-gray-100 object-cover transition-transform duration-500 hover:scale-[1.03]"
          />
        </span>
      </Link>
      <div className="flex flex-1 flex-col">
        <h3
          className={cn(
            DISPLAY,
            'mt-4 text-balance text-[25px] leading-[1.12] text-navy',
            wide && 'tablet:!mt-0'
          )}
        >
          <Link href={href} className="hover:text-primary-700">
            {question.title}
          </Link>
        </h3>
        {/* One row each, with its mark in the same column. */}
        <ul className="mt-3 space-y-2 text-[15px] leading-6 text-gray-700 empty:hidden">
          {question.review?.verdict === 'APPROVED' && (
            <li className="flex items-center gap-2.5">
              <ApprovedBy review={question.review} />
            </li>
          )}
          {question.proposals.length > 0 && (
            <li className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-50">
                <FileText className="h-4 w-4 text-primary-600" aria-hidden />
              </span>
              {plural(question.proposals.length, 'proposal')}
            </li>
          )}
        </ul>
        <div className="flex-1" />
        {!gathering && question.status !== 'DECLINED' && (
          <div className="mt-4">
            <p className="mb-2 text-[16px] leading-6 text-gray-700">
              <b className="text-[21px] font-semibold tracking-[-0.02em] tabular-nums text-navy">
                {formatUsd(potOf(question))}
              </b>{' '}
              {settled ? 'raised' : 'raised so far'}
            </p>
            <TotalBar question={question} />
          </div>
        )}
        {gathering && <BackerSeats {...question.backers} className="mt-4" />}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[16px] leading-6 text-gray-700">
            {gathering ? (
              <b className="font-semibold text-navy">{gatheringLabel(question)}</b>
            ) : (
              <BackerStack question={question} max={3} counted />
            )}
          </div>
          <div className="flex gap-2">
            {!question.awaitingApproval && (gathering || question.viewer.pledgedUsd > 0) && (
              <Button
                variant="outlined"
                onClick={() => share(question)}
                aria-label={`Share: ${question.title}`}
                className="h-11 gap-2 rounded-full px-4 text-[15px]"
              >
                <Share className="h-4 w-4" aria-hidden />
                Share
              </Button>
            )}
            {!settled && question.status !== 'DECLINED' && !question.awaitingApproval && (
              <Button
                variant="outlined"
                onClick={() => pledge(question, QUICK_PLEDGE_USD)}
                aria-label={`Back with ${formatUsd(QUICK_PLEDGE_USD)}: ${question.title}`}
                className="h-11 rounded-full border-navy px-4 text-[15px] font-semibold text-navy"
              >
                Back with {formatUsd(QUICK_PLEDGE_USD)}
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
