'use client';

import { useId, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { CountBadge } from '@/components/ui/CountBadge';
import { VerdictChip } from '@/components/Comment/VerdictChip';
import type { KeyInsightCheck, KeyInsightItem, KeyInsightOutcome } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { PointKindIcon } from './PointKindIcon';
import { verdictCounts } from './keyInsights';

const OUTCOMES: { value: KeyInsightOutcome; label: string }[] = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'not_confirmed', label: 'Not confirmed' },
];

/** Notes longer than this open with "Show more". */
const NOTE_PREVIEW = 280;

interface PointDecisionsProps {
  points: KeyInsightItem[];
  outcomes: Record<number, KeyInsightOutcome>;
  onChange: (itemId: number, outcome: KeyInsightOutcome | null) => void;
  /**
   * `award`: every point needs a decision before the award goes through.
   * `tip`: deciding is optional, and a decision can be taken back.
   */
  mode: 'award' | 'tip';
  /** Shown under a point with no answers. */
  emptyNote?: string;
  /**
   * Award: points nobody answered. They need no decision and go back to the
   * editor after the award.
   */
  unansweredIds?: Set<number>;
}

/**
 * The editor's decision on each key insight point, under the reviewers'
 * answers: Confirmed or Not confirmed. The reviewers' majority is pre-set; a
 * split pre-sets nothing.
 */
export function PointDecisions({
  points,
  outcomes,
  onChange,
  mode,
  emptyNote = 'No reviewer answered this point.',
  unansweredIds,
}: PointDecisionsProps) {
  const headingId = useId();
  const undecided = points.filter((p) => !outcomes[p.id]).length;
  const hint =
    mode === 'award'
      ? 'Every answered point needs your decision.'
      : undecided > 0
        ? `Optional. ${undecided} undecided.`
        : 'Optional.';

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3
          id={headingId}
          className="flex items-center gap-1.5 text-[15px] font-semibold text-gray-900"
        >
          {mode === 'award'
            ? 'Key insights this bounty asked about'
            : 'Key insights the reviewers answered'}
          <CountBadge count={points.length} />
        </h3>
        <span className="text-[13px] text-gray-600">{hint}</span>
      </div>
      <ul className="flex flex-col">
        {points.map((point) => (
          <PointDecision
            key={point.id}
            point={point}
            outcome={outcomes[point.id] ?? null}
            onChange={(outcome) => onChange(point.id, outcome)}
            canClear={mode === 'tip'}
            emptyNote={emptyNote}
            showAnswers={mode === 'tip'}
            isUnanswered={!!unansweredIds?.has(point.id)}
          />
        ))}
      </ul>
    </section>
  );
}

function PointDecision({
  point,
  outcome,
  onChange,
  canClear,
  emptyNote,
  showAnswers,
  isUnanswered,
}: {
  point: KeyInsightItem;
  outcome: KeyInsightOutcome | null;
  onChange: (outcome: KeyInsightOutcome | null) => void;
  canClear: boolean;
  emptyNote: string;
  /** In the award, the answers are under each reviewer instead. */
  showAnswers: boolean;
  /** Nobody answered: no decision, it stays open for the editor. */
  isUnanswered: boolean;
}) {
  const labelId = useId();
  const title = point.label.trim() || point.description;
  const isSplit = point.checks.length > 0 && !point.suggestedOutcome;
  const isPreset = !!outcome && outcome === point.suggestedOutcome;

  return (
    <li className="flex flex-col gap-2.5 border-t border-gray-100 py-3.5 first:border-t-0">
      <div className="flex items-start gap-2.5">
        <PointKindIcon kind={point.itemType} />
        <span className="min-w-0 flex-1 pt-0.5 text-sm font-semibold leading-[22px] text-gray-900">
          {title}
        </span>
        <span className="shrink-0 pt-0.5 text-[13px] font-medium leading-[22px] text-gray-700">
          {point.checks.length > 0 ? verdictCounts(point.checks) : showAnswers ? 'No answers' : ''}
        </span>
      </div>

      {isUnanswered ? (
        <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-[13px] text-gray-600">
          No answers. It stays open for you.
        </p>
      ) : point.checks.length === 0 ? (
        showAnswers && (
          <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-[13px] text-gray-600">{emptyNote}</p>
        )
      ) : (
        showAnswers && (
          <ul className="flex flex-col gap-3 rounded-lg bg-gray-50 px-3 py-2.5">
            {point.checks.map((check, i) => (
              <Answer key={check.commentId ?? i} check={check} />
            ))}
          </ul>
        )
      )}

      <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2', isUnanswered && 'hidden')}>
        <span id={labelId} className="text-[13px] font-semibold text-gray-900">
          Your decision
        </span>
        <div role="radiogroup" aria-labelledby={labelId} className="flex gap-1.5">
          {OUTCOMES.map((option) => {
            const isOn = outcome === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isOn}
                onClick={() => onChange(isOn && canClear ? null : option.value)}
                className={cn(
                  'h-8 rounded-lg border px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
                  isOn
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50'
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {isSplit && !outcome && (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
            Reviewers split: your call
          </span>
        )}
        {isPreset && (
          <span className="text-xs text-gray-600">
            Pre-set from the reviewers. You can change it.
          </span>
        )}
      </div>
    </li>
  );
}

function Answer({ check }: { check: KeyInsightCheck }) {
  const [isOpen, setIsOpen] = useState(false);
  const name = check.reviewer?.name || 'Reviewer';
  const text = check.note || check.summary || '';
  const isLong = text.length > NOTE_PREVIEW;

  return (
    <li className="flex gap-2">
      <Avatar src={check.reviewer?.profileImage ?? undefined} alt={name} size="xxs" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[13px] font-semibold leading-5 text-gray-900">{name}</span>
          <VerdictChip verdict={check.verdict} />
        </div>
        {text && (
          <p
            className={cn(
              'whitespace-pre-line text-pretty text-[13.5px] leading-5 text-gray-900',
              isLong && !isOpen && 'line-clamp-4'
            )}
          >
            {text}
          </p>
        )}
        {isLong && (
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            className="self-start text-[13px] font-medium text-primary-600 hover:text-primary-700"
          >
            {isOpen ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>
    </li>
  );
}
