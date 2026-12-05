import { Star } from 'lucide-react';
import type { AiReviewCategoryScore } from '@/types/aiPeerReview';
import type { Comment } from '@/types/comment';
import { cn } from '@/utils/styles';

const CATEGORY_LABELS: Record<string, string> = {
  overall_impact: 'Overall impact',
  importance_significance_innovation: 'Importance and innovation',
  rigor_and_feasibility: 'Rigor and feasibility',
  additional_review_criteria: 'Additional criteria',
};

const OVERALL_IMPACT = 'overall_impact';

function categoryLabel(key: string): string {
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  const words = key.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function isAiReviewComment(comment: Comment): boolean {
  const aiUserId = process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;
  return (
    !!aiUserId &&
    comment.commentType === 'REVIEW' &&
    typeof comment.parentId !== 'number' &&
    String(comment.createdBy.id) === aiUserId
  );
}

/**
 * Only an explicit `false` on the comment's review row means an editor has not
 * finished with it yet (the editor flow); older payloads read as counted.
 */
export function isAiReviewNotCounted(comment: Comment): boolean {
  return comment.raw?.review?.is_assessed === false;
}

function ScoreBar({ label, score, large }: { label: string; score: number; large?: boolean }) {
  const height = large ? 'h-2.5' : 'h-2';
  return (
    <span
      role="img"
      aria-label={`${label}, ${score} of 5`}
      className={cn(
        'block max-w-[220px] flex-[1_1_120px] overflow-hidden rounded-full bg-violet-100',
        height
      )}
    >
      <span
        className={cn('block rounded-full bg-gradient-to-r from-violet-500 to-primary-600', height)}
        style={{ width: `${score * 20}%` }}
      />
    </span>
  );
}

interface AiReviewSummaryProps {
  /** The rounded average of the categories, 1 to 5; nothing shows when it is 0. */
  score: number;
  notCounted: boolean;
  categories: AiReviewCategoryScore[];
  isFullReviewOpen: boolean;
  fullReviewId?: string;
  /** Absent when there are no categories, so the full review always shows. */
  onToggleFullReview?: () => void;
}

/**
 * The AI review at a glance, above its text: the score, whether it counts yet,
 * Overall impact with its rationale, and a bar for each other category.
 */
export function AiReviewSummary({
  score,
  notCounted,
  categories,
  isFullReviewOpen,
  fullReviewId,
  onToggleFullReview,
}: AiReviewSummaryProps) {
  const overallImpact = categories.find((c) => c.key === OVERALL_IMPACT);
  const otherCategories = categories.filter((c) => c.key !== OVERALL_IMPACT);

  return (
    <div className="mt-2 flex flex-col gap-3" data-testid="ai-review-summary">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        {score > 0 && (
          <span className="inline-flex items-center gap-1 text-[15px] font-semibold leading-[22px] text-gray-900">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
            <span>{score} / 5</span>
          </span>
        )}
        {score > 0 && categories.length > 0 && (
          <span className="text-[13px] leading-[18px] text-gray-600">
            Average of {categories.length} categories
          </span>
        )}
        {notCounted && (
          <span
            title="An editor has not finished with this review, so its score does not count yet."
            className="inline-flex items-center rounded-full border border-dashed border-gray-400 bg-white px-2 py-0.5 text-xs font-medium text-gray-700"
          >
            Not counted yet
          </span>
        )}
      </div>

      {overallImpact && (
        <div
          className="flex flex-col gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3.5 py-3"
          data-testid="ai-review-overall-impact"
        >
          <div className="flex items-center gap-3">
            <span className="min-w-0 flex-[1_1_200px] text-lg font-bold leading-6 text-gray-900">
              {categoryLabel(OVERALL_IMPACT)}
            </span>
            <ScoreBar label={categoryLabel(OVERALL_IMPACT)} score={overallImpact.score} large />
            <span className="w-[42px] shrink-0 text-right text-lg font-bold text-violet-800">
              {overallImpact.score}/5
            </span>
          </div>
          {overallImpact.rationale && (
            <p className="text-pretty text-[15px] leading-[22px] text-gray-900">
              {overallImpact.rationale}
            </p>
          )}
        </div>
      )}

      {otherCategories.length > 0 && (
        <ul className="flex flex-col rounded-lg border border-gray-200 bg-white px-3.5 py-1">
          {otherCategories.map((category) => {
            const label = categoryLabel(category.key);
            return (
              <li
                key={category.key}
                className="flex items-center gap-3 border-b border-gray-100 py-2.5 last:border-b-0"
              >
                <span className="min-w-0 flex-[1_1_200px] text-sm font-medium text-gray-900">
                  {label}
                </span>
                <ScoreBar label={label} score={category.score} />
                <span className="w-[34px] shrink-0 text-right text-[13px] font-semibold text-gray-700">
                  {category.score}/5
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {onToggleFullReview && (
        <button
          type="button"
          aria-expanded={isFullReviewOpen}
          aria-controls={fullReviewId}
          onClick={onToggleFullReview}
          className="self-start text-sm font-semibold text-primary-600 hover:text-primary-700"
        >
          {isFullReviewOpen ? 'Hide the full review' : 'Show the full review'}
        </button>
      )}
    </div>
  );
}
