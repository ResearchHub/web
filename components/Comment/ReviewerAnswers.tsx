'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import type { KeyInsightCheck, KeyInsightItem, KeyInsightVerdict } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { verdictLabel } from './lib/pointAnswers';

const DOT: Record<KeyInsightVerdict, string> = {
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

/**
 * In the award modal, one review's answers on the bounty's points, folded
 * under the reviewer's name. A row opens the reviewer's note; a point the
 * reviewer skipped has nothing to open.
 */
export function ReviewerAnswers({
  points,
  answers,
}: {
  points: KeyInsightItem[];
  answers: Map<number, KeyInsightCheck>;
}) {
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [openPoint, setOpenPoint] = useState<number | null>(null);
  const reviewer = answers.values().next().value?.reviewer;
  const name = reviewer?.name || 'Reviewer';

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2.5 rounded-lg py-1 text-left"
      >
        <Avatar src={reviewer?.profileImage ?? undefined} alt={name} size="sm" disableTooltip />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900">{name}</span>
        <span className="shrink-0 text-[13px] text-gray-600">
          {answers.size} of {points.length} answered
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'h-4 w-4 shrink-0 text-gray-500 transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <ul id={listId} className="mt-2 flex flex-col">
          {points.map((point) => {
            const check = answers.get(point.id);
            const title = point.label.trim() || point.description;
            if (!check) {
              return (
                <li
                  key={point.id}
                  className="flex items-center gap-2.5 border-t border-gray-100 px-1.5 py-2 text-[13px] text-gray-500"
                >
                  <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-gray-300" />
                  <span className="min-w-0 flex-1">{title}</span>
                  <span className="w-[84px] shrink-0">Skipped</span>
                  <span className="w-4 shrink-0" />
                </li>
              );
            }
            const isNoteOpen = openPoint === point.id;
            const note = check.note?.trim() || check.summary?.trim() || '';
            return (
              <li key={point.id} className="border-t border-gray-100">
                <button
                  type="button"
                  aria-expanded={isNoteOpen}
                  onClick={() => setOpenPoint(isNoteOpen ? null : point.id)}
                  className="flex w-full items-center gap-2.5 px-1.5 py-2 text-left text-[13px] text-gray-900 hover:bg-gray-50"
                >
                  <span
                    aria-hidden="true"
                    className={cn('h-2 w-2 shrink-0 rounded-full', DOT[check.verdict])}
                  />
                  <span className="min-w-0 flex-1">{title}</span>
                  <span className="w-[84px] shrink-0 text-gray-700">
                    {verdictLabel(check.verdict)}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'h-4 w-4 shrink-0 text-gray-500 transition-transform',
                      isNoteOpen && 'rotate-180'
                    )}
                  />
                </button>
                {isNoteOpen && (
                  <div className="flex flex-col gap-1 px-1.5 pb-3 pl-[26px]">
                    {point.reviewerQuestion && (
                      <p className="text-[13px] leading-5 text-gray-600">
                        {point.reviewerQuestion}
                      </p>
                    )}
                    <p className="whitespace-pre-line text-pretty text-[13.5px] leading-5 text-gray-900">
                      {note || 'No note.'}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
