'use client';

import { useId, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { VERDICT_DOT } from '@/components/Comment/ReviewerAnswers';
import { verdictLabel } from '@/components/Comment/lib/pointAnswers';
import type { KeyInsightCheck, KeyInsightItem, KeyInsightOutcome } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { verdictCounts } from './keyInsights';

const OUTCOMES: { value: KeyInsightOutcome; label: string }[] = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'not_confirmed', label: 'Not confirmed' },
];

const TALLY: KeyInsightCheck['verdict'][] = ['agree', 'partly', 'disagree'];

interface DecisionsProps {
  points: KeyInsightItem[];
  outcomes: Record<number, KeyInsightOutcome>;
  /** `null` takes a decision back: clicking the chosen option again. */
  onChange: (itemId: number, outcome: KeyInsightOutcome | null) => void;
}

/**
 * The award's decisions, one line per point: the tally of the awarded
 * reviewers' verdicts, and Confirmed or Not confirmed, pre-set where they
 * agree. A point nobody answered may be left; it stays in review.
 */
export function AwardDecisions({
  points,
  outcomes,
  onChange,
  answeredIds,
}: DecisionsProps & {
  /** Points any reviewer answered; `points` carry only the awarded reviews' answers. */
  answeredIds: Set<number>;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1">
      <h3 id={headingId} className="text-sm font-semibold text-gray-900">
        Your decisions
      </h3>
      <ul className="flex flex-col">
        {points.map((point) => (
          <DecisionRow
            key={point.id}
            point={point}
            outcome={outcomes[point.id] ?? null}
            onChange={(outcome) => onChange(point.id, outcome)}
            middle={<Tally checks={point.checks} isAnswered={answeredIds.has(point.id)} />}
          />
        ))}
      </ul>
    </section>
  );
}

/**
 * The decisions a tip can make alongside: one line per point with this
 * review's verdict, pre-set from it. A point the review skipped starts empty.
 * The title opens the review's note. Deciding is optional.
 */
export function TipDecisions({
  points,
  outcomes,
  onChange,
  commentId,
}: DecisionsProps & { commentId: number }) {
  const headingId = useId();
  const [openId, setOpenId] = useState<number | null>(null);
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={headingId} className="text-sm font-semibold text-gray-900">
          Your decisions
        </h3>
        <span className="text-[13px] text-gray-600">Optional</span>
      </div>
      <ul className="flex flex-col">
        {points.map((point) => {
          const check = point.checks.find((c) => c.commentId === commentId);
          const note = check?.note?.trim() || check?.summary?.trim() || '';
          const isOpen = openId === point.id && !!note;
          return (
            <DecisionRow
              key={point.id}
              point={point}
              outcome={outcomes[point.id] ?? null}
              onChange={(outcome) => onChange(point.id, outcome)}
              middle={
                check ? (
                  <span className="flex items-center gap-1.5 font-medium text-gray-700">
                    <span
                      aria-hidden="true"
                      className={cn('h-2 w-2 rounded-full', VERDICT_DOT[check.verdict])}
                    />
                    {verdictLabel(check.verdict)}
                  </span>
                ) : (
                  <span className="text-gray-500">No answer</span>
                )
              }
              isOpen={isOpen}
              onToggle={note ? () => setOpenId(isOpen ? null : point.id) : undefined}
              alignWithToggles
              detail={
                isOpen && (
                  <p className="mb-2.5 ml-1.5 whitespace-pre-line text-pretty border-l-2 border-gray-200 py-0.5 pl-3.5 text-[13px] leading-[19px] text-gray-700">
                    {note}
                  </p>
                )
              }
            />
          );
        })}
      </ul>
    </section>
  );
}

function DecisionRow({
  point,
  outcome,
  onChange,
  middle,
  isOpen = false,
  onToggle,
  detail,
  alignWithToggles = false,
}: {
  point: KeyInsightItem;
  outcome: KeyInsightOutcome | null;
  onChange: (outcome: KeyInsightOutcome | null) => void;
  middle: React.ReactNode;
  isOpen?: boolean;
  /** Set when the row has something to open under it. */
  onToggle?: () => void;
  detail?: React.ReactNode;
  /** Other rows open: line the title up with theirs. */
  alignWithToggles?: boolean;
}) {
  const title = point.label.trim() || point.description;
  return (
    <li className="border-t border-gray-100">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-1.5 text-[13px] leading-[18px]">
        {onToggle ? (
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={onToggle}
            className="flex min-w-[180px] flex-1 items-center gap-2 text-left text-gray-900"
          >
            <ChevronRight
              aria-hidden="true"
              className={cn(
                'h-3.5 w-3.5 shrink-0 text-gray-500 transition-transform',
                isOpen && 'rotate-90'
              )}
            />
            <span className="min-w-0">{title}</span>
          </button>
        ) : (
          <span
            className={cn('min-w-[180px] flex-1 text-gray-900', alignWithToggles && 'pl-[22px]')}
          >
            {title}
          </span>
        )}
        <span className="w-[110px] shrink-0">{middle}</span>
        <DecisionToggle title={title} outcome={outcome} onChange={onChange} />
      </div>
      {detail}
    </li>
  );
}

function Tally({ checks, isAnswered }: { checks: KeyInsightCheck[]; isAnswered: boolean }) {
  if (!isAnswered) return <span className="text-gray-500">No answers</span>;
  // Answered, but not by a review being awarded yet.
  if (checks.length === 0) return <span className="text-gray-400">–</span>;
  return (
    <span className="flex items-center gap-2" aria-label={verdictCounts(checks)}>
      {TALLY.map((verdict) => {
        const count = checks.filter((c) => c.verdict === verdict).length;
        if (count === 0) return null;
        return (
          <span key={verdict} className="flex items-center gap-1">
            <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', VERDICT_DOT[verdict])} />
            <span className="font-medium text-gray-700">{count}</span>
          </span>
        );
      })}
    </span>
  );
}

/** Confirmed / Not confirmed; clicking the chosen one again takes it back. */
function DecisionToggle({
  title,
  outcome,
  onChange,
}: {
  title: string;
  outcome: KeyInsightOutcome | null;
  onChange: (outcome: KeyInsightOutcome | null) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={`Decision on ${title}`}
      className="ml-auto inline-flex shrink-0 overflow-hidden rounded-lg border border-gray-300"
    >
      {OUTCOMES.map((option) => {
        const isOn = outcome === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isOn}
            onClick={() => onChange(isOn ? null : option.value)}
            className={cn(
              'h-7 border-l border-gray-300 px-2.5 text-xs font-medium transition-colors first:border-l-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
              isOn ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
