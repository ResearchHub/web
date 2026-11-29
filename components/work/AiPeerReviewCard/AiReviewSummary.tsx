import { LayoutTemplate, Star } from 'lucide-react';
import type { AiReviewCategoryScore, ProposalReview } from '@/types/aiPeerReview';
import type { Comment } from '@/types/comment';

/** What each of the four categories is called on the page. */
const CATEGORY_LABELS: Record<string, string> = {
  overall_impact: 'Overall impact',
  importance_significance_innovation: 'Importance and innovation',
  rigor_and_feasibility: 'Rigor and feasibility',
  additional_review_criteria: 'Additional criteria',
};

/** The category that leads the review, above the others' bars. */
const OVERALL_IMPACT = 'overall_impact';

function categoryLabel(key: string): string {
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  const words = key.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Whether the AI's review is a comment by the AI review account. */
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
 * Whether an editor has yet to finish with the AI review, so it does not count.
 * Only an explicit `false` says so: the proposal's review first, then the
 * comment's own review row. Payloads without the field read as counted.
 */
export function isAiReviewNotCounted(
  aiPeerReview: ProposalReview | null | undefined,
  comment: Comment
): boolean {
  if (typeof aiPeerReview?.isAssessed === 'boolean') return !aiPeerReview.isAssessed;
  return comment.raw?.review?.is_assessed === false;
}

interface AiReviewSummaryProps {
  /** 1 to 5; nothing shows when it is 0. */
  score: number;
  notCounted: boolean;
  templateLabel: string | null;
  categories: AiReviewCategoryScore[];
  /** Whether the full review is showing under the summary. */
  isFullReviewOpen: boolean;
  /** The full review's element, which the toggle opens. */
  fullReviewId?: string;
  /** Absent when there is no summary to swap for, so the review always shows. */
  onToggleFullReview?: () => void;
}

/**
 * The AI review at a glance, above its text: the score, whether it counts yet,
 * the template it used, Overall impact as the lead line, and one bar for each
 * other category.
 */
export function AiReviewSummary({
  score,
  notCounted,
  templateLabel,
  categories,
  isFullReviewOpen,
  fullReviewId,
  onToggleFullReview,
}: AiReviewSummaryProps) {
  const itemCount = categories.reduce((sum, c) => sum + c.itemCount, 0);
  const overallImpact = categories.find((c) => c.key === OVERALL_IMPACT);
  const otherCategories = categories.filter((c) => c.key !== OVERALL_IMPACT);

  return (
    <div className="mt-2 flex flex-col gap-3" data-testid="ai-review-summary">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        {score > 0 && (
          <span className="inline-flex items-center gap-1 text-[15px] font-semibold leading-[22px] text-gray-900">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
            <span>
              {score.toFixed(1)}
              <span className="sr-only"> out of 5</span>
            </span>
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
        {templateLabel && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-800">
            <LayoutTemplate className="h-3 w-3" aria-hidden="true" />
            Template: {templateLabel}
          </span>
        )}
      </div>

      {overallImpact && (
        <div
          className="flex items-center gap-3 rounded-lg border border-violet-200 bg-violet-50 px-3.5 py-3"
          data-testid="ai-review-overall-impact"
        >
          <span className="min-w-0 flex-[1_1_200px] text-lg font-bold leading-6 text-gray-900">
            {categoryLabel(OVERALL_IMPACT)}
          </span>
          <span
            role="img"
            aria-label={`${categoryLabel(OVERALL_IMPACT)}, ${overallImpact.score} of 5`}
            className="block h-2.5 max-w-[220px] flex-[1_1_120px] overflow-hidden rounded-full bg-violet-100"
          >
            <span
              className="block h-2.5 rounded-full bg-gradient-to-r from-violet-500 to-primary-600"
              style={{ width: `${overallImpact.score * 20}%` }}
            />
          </span>
          <span className="w-[42px] shrink-0 text-right text-lg font-bold text-gray-900">
            {overallImpact.score}/5
          </span>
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
                <span
                  role="img"
                  aria-label={`${label}, ${category.score} of 5`}
                  className="block h-2 max-w-[220px] flex-[1_1_120px] overflow-hidden rounded-full bg-violet-100"
                >
                  <span
                    className="block h-2 rounded-full bg-gradient-to-r from-violet-500 to-primary-600"
                    style={{ width: `${category.score * 20}%` }}
                  />
                </span>
                <span className="w-[34px] shrink-0 text-right text-[13px] font-semibold text-gray-700">
                  {category.score}/5
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {(itemCount > 0 || onToggleFullReview) && (
        <div className="flex flex-col items-start gap-3">
          {itemCount > 0 && <span className="text-[13px] text-gray-600">{itemCount} items</span>}
          {onToggleFullReview && (
            <button
              type="button"
              aria-expanded={isFullReviewOpen}
              aria-controls={fullReviewId}
              onClick={onToggleFullReview}
              className="text-sm font-semibold text-primary-600 hover:text-primary-700"
            >
              {isFullReviewOpen ? 'Hide the full review' : 'Show the full review'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
