'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, Star, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/styles';
import { CollapsedCommentEditor } from './CollapsedCommentEditor';
import { hasPointsDraft, PointAnswersEditor } from './PointAnswersEditor';
import { getCommentDraftById } from './lib/commentDraftStorage';
import type { RequestedPoint } from './lib/pointAnswers';
import type { CommentContent } from './lib/types';

type Step = 'closed' | 'choose' | 'points' | 'full';

const SLIDE = {
  forward: 'animate-slide-from-right motion-reduce:animate-none',
  back: 'animate-slide-from-left motion-reduce:animate-none',
};

function hasFullReviewDraft(key: string): boolean {
  const content = getCommentDraftById(key)?.content;
  return !!content && /"text":"\s*[^\s"]/.test(JSON.stringify(content));
}

export function RequestedPointsReview({
  points,
  reward,
  onSubmit,
  pointsStorageKey,
  fullReviewStorageKey,
  renderFullReview,
}: {
  points: RequestedPoint[];
  /** What the review bounty pays, such as "$150". */
  reward?: string | null;
  onSubmit: (params: { content: CommentContent; rating?: number | null }) => Promise<boolean>;
  pointsStorageKey: string;
  fullReviewStorageKey: string;
  renderFullReview: (props: { autoFocus: boolean; onCollapse: () => void }) => ReactNode;
}) {
  const [step, setStep] = useState<Step>('closed');
  const [slide, setSlide] = useState<keyof typeof SLIDE | null>(null);
  const [isFullMounted, setIsFullMounted] = useState(false);

  useEffect(() => {
    if (hasPointsDraft(pointsStorageKey)) {
      setStep('points');
    } else if (hasFullReviewDraft(fullReviewStorageKey)) {
      setIsFullMounted(true);
      setStep('full');
    }
  }, [pointsStorageKey, fullReviewStorageKey]);

  const goTo = (next: Step, direction: keyof typeof SLIDE) => {
    setSlide(direction);
    setStep(next);
    if (next === 'full') setIsFullMounted(true);
  };
  const close = () => {
    setSlide(null);
    setStep('closed');
    setIsFullMounted(false);
  };
  const slideClass = slide && SLIDE[slide];
  const backButton = (
    <button
      type="button"
      onClick={() => goTo('choose', 'back')}
      className="mb-2 inline-flex items-center gap-1 rounded text-[13px] font-semibold text-gray-600 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      <ChevronLeft aria-hidden="true" className="h-4 w-4" />
      Change review type
    </button>
  );

  return (
    <div className="-mx-1 overflow-x-clip px-1">
      {step === 'closed' && (
        <CollapsedCommentEditor
          commentType="REVIEW"
          showStars={false}
          onExpand={() => goTo('choose', 'forward')}
        />
      )}
      {step === 'choose' && (
        <ReviewTypeChoice
          pointCount={points.length}
          reward={reward}
          onChoose={(type) => goTo(type, 'forward')}
          onClose={close}
          className={slideClass}
        />
      )}
      {step === 'points' && (
        <div className={cn(slideClass)}>
          {backButton}
          <PointAnswersEditor
            points={points}
            onSubmit={onSubmit}
            storageKey={pointsStorageKey}
            onClose={close}
          />
        </div>
      )}
      {/* Stays mounted behind the choice: its draft is saved with a delay, which leaving would drop. */}
      {isFullMounted && (
        <div hidden={step !== 'full'} className={cn(slideClass)}>
          {backButton}
          {renderFullReview({ autoFocus: slide !== null, onCollapse: close })}
        </div>
      )}
    </div>
  );
}

function ReviewTypeChoice({
  pointCount,
  reward,
  onChoose,
  onClose,
  className,
}: {
  pointCount: number;
  reward?: string | null;
  onChoose: (type: 'points' | 'full') => void;
  onClose: () => void;
  className?: string | null;
}) {
  return (
    <section
      aria-label="Choose a review type"
      className={cn('rounded-lg border border-gray-200 bg-white p-4', className)}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-gray-900">What would you like to write?</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="-m-1 rounded p-1 text-gray-500 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <ReviewTypeOption
          Icon={ListChecks}
          title="Bounty review"
          badge={reward}
          text={`Answer ${pointCount} short ${pointCount === 1 ? 'question' : 'questions'} about the proposal.`}
          onClick={() => onChoose('points')}
          autoFocus
        />
        <ReviewTypeOption
          Icon={Star}
          title="Full review"
          text="Rate the whole proposal in your own words. Not part of the bounty."
          onClick={() => onChoose('full')}
        />
      </div>
    </section>
  );
}

function ReviewTypeOption({
  Icon,
  title,
  badge,
  text,
  onClick,
  autoFocus,
}: {
  Icon: LucideIcon;
  title: string;
  badge?: string | null;
  text: string;
  onClick: () => void;
  autoFocus?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      autoFocus={autoFocus}
      className="group flex items-start gap-3 rounded-lg border border-gray-200 p-3.5 text-left transition-colors hover:border-primary-300 hover:bg-primary-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
        <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          {title}
          {badge && (
            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
              {badge}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-[13px] leading-[18px] text-gray-600">{text}</span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="mt-2.5 h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
      />
    </button>
  );
}
