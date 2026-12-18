'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import type { Comment } from '@/types/comment';
import type { ContentType } from '@/types/work';
import type { KeyInsightItem } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { CommentItem } from './CommentItem';
import { AnswerDots, answersOfReview, ReviewerAnswers } from './ReviewerAnswers';

const SHARES = [0, 25, 50, 75, 100];

interface ReviewAwardRowProps {
  comment: Comment;
  contentType: ContentType;
  /** The bounty's key insight points. */
  points: KeyInsightItem[];
  amount: number;
  /** The share button picked, if any; typing an amount picks none. */
  share: number | undefined;
  /** The share controls show: the row was opened with "+ Award", or has an amount. */
  isAwarding: boolean;
  onStartAward: () => void;
  onShare: (share: number) => void;
  onAmount: (amount: number) => void;
  onClear: () => void;
}

/**
 * One review in the award modal on a proposal with key insights: the
 * reviewer, a dot per point, and "+ Award", which unrolls the share buttons
 * and an amount box. The name opens the review's answers.
 */
export function ReviewAwardRow({
  comment,
  contentType,
  points,
  amount,
  share,
  isAwarding,
  onStartAward,
  onShare,
  onAmount,
  onClear,
}: ReviewAwardRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const answers = useMemo(() => answersOfReview(points, comment.id), [points, comment.id]);
  const name = comment.createdBy?.fullName || 'Reviewer';
  const image = comment.createdBy?.authorProfile?.profileImage;

  return (
    <li className="border-t border-gray-100 first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 py-1.5">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
          className="flex min-h-[30px] min-w-[220px] flex-1 items-center gap-2.5 text-left"
        >
          <span aria-hidden="true" className="shrink-0">
            <Avatar src={image || undefined} alt={name} size="xs" disableTooltip />
          </span>
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-gray-900">
            {name}
          </span>
          {answers.size > 0 && <AnswerDots points={points} answers={answers} />}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'h-4 w-4 shrink-0 text-gray-500 transition-transform',
              isOpen && 'rotate-180'
            )}
          />
        </button>

        {isAwarding ? (
          <ShareControls
            name={name}
            amount={amount}
            share={share}
            onShare={onShare}
            onAmount={onAmount}
            onClear={onClear}
          />
        ) : (
          <button
            type="button"
            onClick={onStartAward}
            className="ml-auto h-7 rounded-lg border border-dashed border-gray-300 bg-white px-2.5 text-[12.5px] font-medium text-gray-600 hover:border-gray-400 hover:text-gray-900"
          >
            + Award
          </button>
        )}
      </div>

      {isOpen &&
        (answers.size > 0 ? (
          <ReviewerAnswers points={points} answers={answers} />
        ) : (
          <div className="mb-2.5 ml-[34px]">
            <CommentItem
              comment={comment}
              contentType={contentType}
              showTooltips={false}
              includeReplies={false}
            />
          </div>
        ))}
    </li>
  );
}

function ShareControls({
  name,
  amount,
  share,
  onShare,
  onAmount,
  onClear,
}: {
  name: string;
  amount: number;
  share: number | undefined;
  onShare: (share: number) => void;
  onAmount: (amount: number) => void;
  onClear: () => void;
}) {
  const [text, setText] = useState(amount > 0 ? formatAmount(amount) : '');
  // A share button or "Split equally" changes the amount from outside.
  useEffect(() => {
    setText((current) =>
      Number(current.replace(/[^0-9.]/g, '')) === round(amount)
        ? current
        : amount > 0
          ? formatAmount(amount)
          : ''
    );
  }, [amount]);

  return (
    <span className="ml-auto flex animate-reveal-x items-center gap-1.5 motion-reduce:animate-none">
      <span
        role="radiogroup"
        aria-label={`Share for ${name}`}
        className="inline-flex overflow-hidden rounded-lg border border-gray-300"
      >
        {SHARES.map((option) => {
          const isOn = share === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={isOn}
              onClick={() => onShare(option)}
              className={cn(
                'h-[26px] w-[38px] border-l border-gray-200 text-xs font-medium transition-colors first:border-l-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
                isOn
                  ? option === 0
                    ? 'bg-gray-100 text-gray-700'
                    : 'bg-gray-900 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              )}
            >
              {option}%
            </button>
          );
        })}
      </span>
      <label className="inline-flex h-[26px] items-center gap-1 rounded-lg border border-gray-300 bg-white px-2 text-xs text-gray-600 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500">
        <input
          type="text"
          inputMode="decimal"
          aria-label={`Amount in RSC for ${name}`}
          value={text}
          placeholder="0"
          onChange={(e) => {
            const next = e.target.value.replace(/[^0-9.]/g, '');
            setText(next);
            const value = parseFloat(next);
            onAmount(Number.isNaN(value) ? 0 : value);
          }}
          className="w-14 border-0 bg-transparent p-0 text-right text-[12.5px] font-semibold tabular-nums text-gray-900 outline-none focus:ring-0"
        />
        <span>RSC</span>
      </label>
      <button
        type="button"
        aria-label={`Clear the award for ${name}`}
        onClick={onClear}
        className="flex h-[26px] w-6 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900"
      >
        <X aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

function round(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function formatAmount(amount: number): string {
  return String(round(amount));
}
