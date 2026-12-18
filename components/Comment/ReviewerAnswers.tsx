'use client';

import type { KeyInsightCheck, KeyInsightItem, KeyInsightVerdict } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { verdictLabel } from './lib/pointAnswers';

export const VERDICT_DOT: Record<KeyInsightVerdict, string> = {
  agree: 'bg-teal-500',
  partly: 'bg-amber-400',
  disagree: 'bg-red-500',
};

/** This review's answer on each point, by point id. */
export function answersOfReview(
  points: KeyInsightItem[],
  commentId: number
): Map<number, KeyInsightCheck> {
  const answers = new Map<number, KeyInsightCheck>();
  for (const point of points) {
    const check = point.checks.find((c) => c.commentId === commentId);
    if (check) answers.set(point.id, check);
  }
  return answers;
}

/** One dot per point, in order: the review's verdict, or grey where it skipped. */
export function AnswerDots({
  points,
  answers,
}: {
  points: KeyInsightItem[];
  answers: Map<number, KeyInsightCheck>;
}) {
  return (
    <span
      role="img"
      aria-label={`${answers.size} of ${points.length} answered`}
      className="flex shrink-0 items-center gap-2"
    >
      <span className="flex items-center gap-[3px]">
        {points.map((point) => {
          const check = answers.get(point.id);
          return (
            <span
              key={point.id}
              className={cn(
                'h-2 w-2 rounded-full',
                check ? VERDICT_DOT[check.verdict] : 'bg-gray-300'
              )}
            />
          );
        })}
      </span>
      <span className="w-7 text-xs tabular-nums text-gray-600">
        {answers.size}/{points.length}
      </span>
    </span>
  );
}

/**
 * One review's answers on the bounty's points, opened under the reviewer's
 * row in the award modal: verdict and note per point, skipped points in grey.
 */
export function ReviewerAnswers({
  points,
  answers,
}: {
  points: KeyInsightItem[];
  answers: Map<number, KeyInsightCheck>;
}) {
  return (
    <ul className="mb-2.5 ml-[34px] flex flex-col border-l-2 border-gray-200 pl-3">
      {points.map((point) => {
        const check = answers.get(point.id);
        const title = point.label.trim() || point.description;
        const note = check?.note?.trim() || check?.summary?.trim() || '';
        return (
          <li key={point.id} className="flex flex-col gap-0.5 py-1.5 text-[13px] leading-[18px]">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  'h-2 w-2 shrink-0 rounded-full',
                  check ? VERDICT_DOT[check.verdict] : 'bg-gray-300'
                )}
              />
              <span className={cn('min-w-0 flex-1', check ? 'text-gray-900' : 'text-gray-500')}>
                {title}
              </span>
              <span
                className={cn('shrink-0', check ? 'font-medium text-gray-700' : 'text-gray-500')}
              >
                {check ? verdictLabel(check.verdict) : 'Skipped'}
              </span>
            </div>
            {note && (
              <p className="whitespace-pre-line text-pretty pl-4 leading-[19px] text-gray-700">
                {note}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
