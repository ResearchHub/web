import { useState, useMemo, useEffect, useCallback, FC } from 'react';
import { Comment, CommentFilter } from '@/types/comment';
import type { ContentType, Work } from '@/types/work';
import type { KeyInsightItem, KeyInsightOutcome } from '@/types/aiPeerReview';
import { useRouter } from 'next/navigation';
import { AwardDecisions } from '@/components/work/KeyInsights/PointDecisions';
import {
  awardDecisionPoints,
  pointsForPaidReviews,
  reviewsOfOtherBounties,
  suggestedOutcomes,
} from '@/components/work/KeyInsights/keyInsights';
import { outcomesError } from '@/services/aiPeerReview.service';
import { ApiError } from '@/services/types/api';
import { Modal } from '@/components/ui/form/Modal';
import { Input } from '@/components/ui/form/Input';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { formatRSC } from '@/utils/number';
import { Alert } from '@/components/ui/Alert';
import { cn } from '@/utils/styles';
import { BountyService } from '@/services/bounty.service';
import { toast } from 'react-hot-toast';
import { hasBounties } from '@/components/Bounty/lib/bountyUtil';
import { useComments } from '@/contexts/CommentContext';
import { CommentItem } from './CommentItem';
import { ReviewAwardRow } from './ReviewAwardRow';

interface AwardBountyModalProps {
  isOpen: boolean;
  onClose: () => void;
  comment: Comment;
  contentType: ContentType;
  bountyId?: number;
  onBountyUpdated?: () => void;
  /** The work, for the key insight points in review on this bounty (editor flow). */
  work?: Work;
}

// Explanation banner component
const ExplanationBanner: FC = () => (
  <div className="flex items-center mb-6">
    <span className="text-md text-gray-700">
      Distribute your bounty to all comments you'd like to award.
    </span>
  </div>
);

// Component for percentage selection buttons
const PercentageSelector: FC<{
  commentId: number;
  selectedPercentage: number;
  onPercentageClick: (commentId: number, percentage: number) => void;
}> = ({ commentId, selectedPercentage, onPercentageClick }) => {
  const percentageOptions = [0, 25, 50, 75, 100];

  return (
    <div className="flex flex-wrap gap-2 w-full sm:w-auto">
      {percentageOptions.map((percentage) => (
        <button
          key={`${commentId}-${percentage}`}
          type="button"
          onClick={() => onPercentageClick(commentId, percentage)}
          className={cn(
            'px-3 py-1.5 text-sm rounded-md transition-colors flex-1 sm:flex-none',
            selectedPercentage === percentage
              ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
          )}
        >
          {percentage}%
        </button>
      ))}
    </div>
  );
};

// Component for amount input
const AmountInput: FC<{
  commentId: number;
  awardAmount: number;
  totalBountyAmount: number;
  percentageOfTotal: number;
  onAwardChange: (commentId: number, amount: number) => void;
}> = ({ commentId, awardAmount, totalBountyAmount, percentageOfTotal, onAwardChange }) => {
  // Local state to handle input value
  const [inputValue, setInputValue] = useState<string>(awardAmount ? awardAmount.toString() : '');

  // Update local state when awardAmount changes from parent
  useEffect(() => {
    if (awardAmount === 0) {
      setInputValue('0');
    } else if (awardAmount > 0) {
      setInputValue(awardAmount.toString());
    }
  }, [awardAmount]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    const numericValue = parseFloat(newValue);
    if (!isNaN(numericValue)) {
      onAwardChange(commentId, numericValue);
    } else if (newValue === '' || newValue === '0') {
      onAwardChange(commentId, 0);
    }
  };

  return (
    <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
      <div className="relative w-full sm:w-auto">
        <Input
          type="number"
          min={0}
          max={totalBountyAmount}
          step={0.1}
          value={inputValue}
          onChange={handleInputChange}
          className="w-full sm:w-40 pr-12 text-right"
          placeholder="0.0"
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <span className="text-gray-500 sm:text-sm">RSC</span>
        </div>
      </div>
      <div className="text-xs text-gray-500 whitespace-nowrap">
        ({percentageOfTotal.toFixed(1)}%)
      </div>
    </div>
  );
};

// Comment card with award controls
const AwardableCommentCard: FC<{
  comment: Comment;
  contentType: ContentType;
  commentId: number;
  awardAmount: number;
  selectedPercentage: number;
  totalBountyAmount: number;
  onPercentageClick: (commentId: number, percentage: number) => void;
  onAwardChange: (commentId: number, amount: number) => void;
}> = ({
  comment,
  contentType,
  commentId,
  awardAmount,
  selectedPercentage,
  totalBountyAmount,
  onPercentageClick,
  onAwardChange,
}) => {
  const percentageOfTotal = (awardAmount / totalBountyAmount) * 100;
  const isReply = !!comment.parentId;

  // Memoize CommentItem to prevent unnecessary re-renders
  const MemoizedCommentItem = useMemo(
    () => (
      <CommentItem
        comment={comment}
        contentType={contentType}
        showTooltips={false}
        includeReplies={false}
      />
    ),
    [comment, contentType]
  );

  return (
    <div
      className={cn(
        'p-4 hover:bg-gray-50 transition-colors',
        isReply && 'pl-8 border-l-2 border-l-gray-100'
      )}
    >
      {isReply && (
        <div className="text-xs text-gray-500 mb-2">Reply to comment #{comment.parentId}</div>
      )}
      <div className="flex-grow mb-4">{MemoizedCommentItem}</div>

      {/* Award allocation UI */}
      <div className="mt-4 pt-3 border-t border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="text-sm font-medium text-gray-700">Award:</div>

          {/* Percentage buttons */}
          <PercentageSelector
            commentId={commentId}
            selectedPercentage={selectedPercentage}
            onPercentageClick={onPercentageClick}
          />

          {/* Custom amount input */}
          <AmountInput
            commentId={commentId}
            awardAmount={awardAmount}
            totalBountyAmount={totalBountyAmount}
            percentageOfTotal={percentageOfTotal}
            onAwardChange={onAwardChange}
          />
        </div>
      </div>
    </div>
  );
};

// Award summary component
const AwardSummary: FC<{
  totalAwarded: number;
  remainingAmount: number;
  percentageAwarded: number;
  isExactlyHundredPercent: boolean;
  isOverAllocated: boolean;
  isSubmitting: boolean;
  isCommentsLoading: boolean;
  /** Key insight points the award decides: how many, and how many are left. */
  pointCount?: number;
  pointsLeft?: number;
  handleSubmitAwards: () => void;
}> = ({
  totalAwarded,
  remainingAmount,
  percentageAwarded,
  isExactlyHundredPercent,
  isOverAllocated,
  isSubmitting,
  isCommentsLoading,
  pointCount = 0,
  pointsLeft = 0,
  handleSubmitAwards,
}) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between text-sm">
      <span className={cn('font-medium text-gray-700', isOverAllocated && 'text-red-600')}>
        Awarded: {formatRSC({ amount: totalAwarded })} RSC ({percentageAwarded.toFixed(1)}%)
      </span>
      <span className={cn('text-gray-600', isOverAllocated && 'text-red-600')}>
        Remaining: {formatRSC({ amount: remainingAmount })} RSC
      </span>
    </div>

    <Progress
      value={percentageAwarded}
      max={100}
      className={cn(
        'mb-3',
        isOverAllocated && '[&>div]:bg-red-500 bg-red-100',
        isExactlyHundredPercent && '[&>div]:bg-green-500'
      )}
    />

    {isOverAllocated && (
      <Alert variant="error">
        Total awarded amount exceeds the bounty amount. Please adjust your allocations.
      </Alert>
    )}

    {!isOverAllocated && !isExactlyHundredPercent && totalAwarded > 0 && (
      <Alert variant="warning">
        You must allocate exactly 100% of the bounty amount to proceed.
      </Alert>
    )}

    {pointsLeft > 0 && (
      <p className="text-[13px] text-gray-700">
        {pointsLeft === 1
          ? '1 point still needs your decision.'
          : `${pointsLeft} points still need your decision.`}
      </p>
    )}

    <Button
      onClick={handleSubmitAwards}
      disabled={
        !isExactlyHundredPercent ||
        pointsLeft > 0 ||
        isSubmitting ||
        isOverAllocated ||
        isCommentsLoading
      }
      className="w-full"
    >
      {isSubmitting
        ? 'Submitting...'
        : isCommentsLoading
          ? 'Loading Comments...'
          : isOverAllocated
            ? 'Reduce Allocations'
            : isExactlyHundredPercent
              ? pointCount > 0
                ? 'Submit awards and decisions'
                : 'Submit Awards'
              : `Allocate Remaining ${(100 - percentageAwarded).toFixed(1)}%`}
    </Button>
  </div>
);

/**
 * The footer on a bounty with key insight points: how much is awarded, what is
 * missing, and the button.
 */
const CompactAwardSummary: FC<{
  totalAwarded: number;
  totalBountyAmount: number;
  percentageAwarded: number;
  isExactlyHundredPercent: boolean;
  isOverAllocated: boolean;
  isSubmitting: boolean;
  isCommentsLoading: boolean;
  awardedCount: number;
  pointsLeft: number;
  /** Points nobody answered and left undecided: the bounty closes without them. */
  pointsStaying: number;
  handleSubmitAwards: () => void;
}> = ({
  totalAwarded,
  totalBountyAmount,
  percentageAwarded,
  isExactlyHundredPercent,
  isOverAllocated,
  isSubmitting,
  isCommentsLoading,
  awardedCount,
  pointsLeft,
  pointsStaying,
  handleSubmitAwards,
}) => {
  const remaining = totalBountyAmount - totalAwarded;
  const parts: string[] = [];
  if (isOverAllocated) parts.push(`Over by ${formatRSC({ amount: -remaining })} RSC`);
  else if (!isExactlyHundredPercent)
    parts.push(`${formatRSC({ amount: remaining })} RSC left to award`);
  if (pointsLeft > 0)
    parts.push(
      pointsLeft === 1
        ? '1 concern needs your decision'
        : `${pointsLeft} concerns need your decision`
    );
  const isReady = parts.length === 0;
  if (isReady) {
    parts.push(
      `${awardedCount} ${awardedCount === 1 ? 'reviewer' : 'reviewers'} · ${formatRSC({ amount: totalBountyAmount })} RSC`
    );
    if (pointsStaying > 0)
      parts.push(
        pointsStaying === 1
          ? '1 concern stays undecided'
          : `${pointsStaying} concerns stay undecided`
      );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px]">
        <span className="text-gray-700">
          <span className="font-semibold text-gray-900">Awarded</span>{' '}
          {Math.min(100, Math.round(percentageAwarded))}%
        </span>
        <span
          className={cn(
            isOverAllocated ? 'text-red-600' : isReady ? 'text-gray-700' : 'text-amber-700'
          )}
        >
          {parts.join(' · ')}
        </span>
      </div>
      <Progress
        value={Math.min(100, percentageAwarded)}
        max={100}
        className={cn(
          isOverAllocated && '[&>div]:bg-red-500 bg-red-100',
          isExactlyHundredPercent && '[&>div]:bg-green-500'
        )}
      />
      <Button
        onClick={handleSubmitAwards}
        disabled={!isReady || isSubmitting || isCommentsLoading}
        className="w-full"
      >
        {isSubmitting
          ? 'Submitting...'
          : isCommentsLoading
            ? 'Loading reviews...'
            : 'Submit awards'}
      </Button>
    </div>
  );
};

// Quick allocation actions
const QuickAllocationActions: FC<{
  eligibleCommentIds: number[];
  onClearAll: () => void;
  onDistributeEqually: (commentIds: number[]) => void;
}> = ({ eligibleCommentIds, onClearAll, onDistributeEqually }) => (
  <div className="flex flex-wrap gap-2 mt-2 sm:mt-0">
    <Button size="sm" variant="outlined" onClick={onClearAll} className="text-xs w-full sm:w-auto">
      Clear All
    </Button>
    <Button
      size="sm"
      variant="secondary"
      onClick={() => onDistributeEqually(eligibleCommentIds)}
      className="text-xs w-full sm:w-auto"
    >
      Distribute Equally
    </Button>
  </div>
);

// Custom component to filter out comments with bounties and display award controls
const FilteredCommentFeed = ({
  documentId,
  contentType,
  totalBountyAmount,
  awardAmounts,
  selectedPercentages,
  onAwardChange,
  onPercentageClick,
  onSetEligibleComments,
  onLoadingChange,
  excludeAiReview = false,
  excludeCommentIds,
  points,
  awardingIds,
  onStartAward,
  onClearAward,
}: {
  /** The bounty's key insight points: with any, reviews show as compact rows. */
  points: KeyInsightItem[];
  awardingIds: Set<number>;
  onStartAward: (commentId: number) => void;
  onClearAward: (commentId: number) => void;
  /** Leave the AI review out: it can't be awarded a bounty with key insight points. */
  excludeAiReview?: boolean;
  excludeCommentIds?: Set<number>;
  documentId: number;
  contentType: ContentType;
  totalBountyAmount: number;
  awardAmounts: Record<number, number>;
  selectedPercentages: Record<number, number>;
  onAwardChange: (commentId: number, amount: number) => void;
  onPercentageClick: (commentId: number, percentage: number) => void;
  onSetEligibleComments: (commentIds: number[]) => void;
  onLoadingChange: (loading: boolean) => void;
}) => {
  // Use state to store all comments
  const [allComments, setAllComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Memoize callbacks to prevent them from changing on every render
  const stableOnLoadingChange = useCallback(
    (loading: boolean) => {
      onLoadingChange(loading);
    },
    [onLoadingChange]
  );

  const stableOnSetEligibleComments = useCallback(
    (commentIds: number[]) => {
      onSetEligibleComments(commentIds);
    },
    [onSetEligibleComments]
  );

  // Fetch all comments and reviews when the component mounts
  useEffect(() => {
    let isMounted = true;

    const fetchAllCommentsAndReviews = async () => {
      if (isMounted) {
        setIsLoading(true);
        stableOnLoadingChange(true);
      }

      try {
        const CommentService = (await import('@/services/comment.service')).CommentService;

        // Fetch both regular comments and reviews in parallel
        const [commentsResponse, reviewsResponse] = await Promise.all([
          CommentService.fetchComments({
            documentId,
            contentType,
            sort: 'TOP',
            pageSize: 100,
          }),
          CommentService.fetchComments({
            documentId,
            contentType,
            sort: 'TOP',
            pageSize: 100,
            filter: 'REVIEW' as CommentFilter,
          }),
        ]);

        if (isMounted) {
          // Combine both regular comments and reviews
          const allCommentsAndReviews = [
            ...(commentsResponse?.comments || []),
            ...(reviewsResponse?.comments || []),
          ];

          setAllComments(allCommentsAndReviews);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to fetch comments and reviews:', err);
          setError('Failed to load comments and reviews. Please try again.');
          setAllComments([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          stableOnLoadingChange(false);
        }
      }
    };

    fetchAllCommentsAndReviews();

    return () => {
      isMounted = false;
    };
  }, [documentId, contentType, stableOnLoadingChange]);

  // Filter out comments that have bounties and flatten the comment tree
  const commentsWithoutBounties = useMemo(() => {
    // Helper function to flatten a comment tree
    const flattenComments = (comments: Comment[]): Comment[] => {
      return comments.reduce<Comment[]>((acc, comment) => {
        // Check if the comment is eligible
        const isBountyComment = comment.commentType === 'BOUNTY' || hasBounties(comment);
        const isAiReview =
          excludeAiReview &&
          String(comment.createdBy?.id) === process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;

        const isOtherBountyReview = !!excludeCommentIds?.has(comment.id);
        // On a bounty with points, a review with stars can be tipped, not awarded.
        const isStarReview =
          points.length > 0 && comment.countsInScore === false && comment.reviewScore > 0;

        // Add eligible comments to the result
        if (!isBountyComment && !isAiReview && !isOtherBountyReview && !isStarReview) {
          acc.push(comment);
        }

        // Recursively process replies if they exist
        if (comment.replies && comment.replies.length > 0) {
          acc.push(...flattenComments(comment.replies));
        }

        return acc;
      }, []);
    };

    // Start with top-level comments and flatten
    return flattenComments(allComments);
  }, [allComments, excludeAiReview, excludeCommentIds, points.length]);

  // Notify parent component about eligible comments when they change
  useEffect(() => {
    if (!isLoading) {
      if (commentsWithoutBounties.length > 0) {
        const eligibleIds = commentsWithoutBounties.map((comment) => comment.id);
        stableOnSetEligibleComments(eligibleIds);
      } else {
        stableOnSetEligibleComments([]);
      }
    }
  }, [commentsWithoutBounties, isLoading, stableOnSetEligibleComments]);

  if (isLoading) {
    return <div className="py-4 text-center text-gray-500">Loading comments and reviews...</div>;
  }

  if (error) {
    return <div className="py-4 text-center text-red-500">{error}</div>;
  }

  if (commentsWithoutBounties.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-gray-500">
          No comments or reviews available to award. Any user can comment, review, or reply to be
          eligible for this bounty.
        </p>
      </div>
    );
  }

  if (points.length > 0) {
    return (
      <ul className="flex flex-col">
        {commentsWithoutBounties.map((comment) => {
          const amount = awardAmounts[comment.id] || 0;
          return (
            <ReviewAwardRow
              key={comment.id}
              comment={comment}
              contentType={contentType}
              points={points}
              amount={amount}
              share={selectedPercentages[comment.id]}
              isAwarding={amount > 0 || awardingIds.has(comment.id)}
              onStartAward={() => onStartAward(comment.id)}
              onShare={(share) => onPercentageClick(comment.id, share)}
              onAmount={(value) => onAwardChange(comment.id, value)}
              onClear={() => onClearAward(comment.id)}
            />
          );
        })}
      </ul>
    );
  }

  return (
    <div className="divide-y divide-gray-200">
      {commentsWithoutBounties.map((comment) => {
        const commentId = comment.id;
        const awardAmount = awardAmounts[commentId] || 0;
        const selectedPercentage = selectedPercentages[commentId] || 0;

        return (
          <AwardableCommentCard
            key={commentId}
            comment={comment}
            contentType={contentType}
            commentId={commentId}
            awardAmount={awardAmount}
            selectedPercentage={selectedPercentage}
            totalBountyAmount={totalBountyAmount}
            onPercentageClick={onPercentageClick}
            onAwardChange={onAwardChange}
          />
        );
      })}
    </div>
  );
};

export const AwardBountyModal = ({
  isOpen,
  onClose,
  comment,
  contentType,
  bountyId,
  onBountyUpdated,
  work,
}: AwardBountyModalProps) => {
  const router = useRouter();
  const [awardAmounts, setAwardAmounts] = useState<Record<number, number>>({});
  const [selectedPercentages, setSelectedPercentages] = useState<Record<number, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const { forceRefresh } = useComments();
  const [eligibleCommentIds, setEligibleCommentIds] = useState<number[]>([]);
  // Rows opened with "+ Award" that have no amount yet.
  const [awardingIds, setAwardingIds] = useState<Set<number>>(new Set());

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setAwardAmounts({});
      setSelectedPercentages({});
      setEligibleCommentIds([]);
      setAwardingIds(new Set());
      setIsCommentsLoading(true);
    }
  }, [isOpen]);

  // Get the total bounty amount available to award (OPEN or ASSESSMENT)
  const activeBounty = useMemo(() => {
    if (!comment.bounties || comment.bounties.length === 0) {
      return undefined;
    }

    if (!bountyId) {
      return undefined;
    }

    // Find the exact bounty by ID
    return comment.bounties.find((b) => b.id === bountyId);
  }, [comment.bounties, bountyId]);

  const totalBountyAmount = activeBounty ? parseFloat(activeBounty.totalAmount) : 0;

  // With the editor flow on, the award also decides the points this bounty asked about.
  const points = useMemo(
    () => awardDecisionPoints(work?.aiPeerReview, activeBounty?.id),
    [work?.aiPeerReview, activeBounty?.id]
  );
  const paidKey = Object.entries(awardAmounts)
    .filter(([, amount]) => amount > 0)
    .map(([id]) => id)
    .sort()
    .join(',');
  const shownPoints = useMemo(
    () => pointsForPaidReviews(points, new Set(paidKey ? paidKey.split(',').map(Number) : [])),
    [points, paidKey]
  );
  // The editor's own choices; `null` takes back a pre-set decision.
  const [picked, setPicked] = useState<Record<number, KeyInsightOutcome | null>>({});
  useEffect(() => {
    if (isOpen) setPicked({});
  }, [isOpen]);
  const outcomes = useMemo(() => {
    const merged: Record<number, KeyInsightOutcome | null> = {
      ...suggestedOutcomes(shownPoints),
      ...picked,
    };
    return Object.fromEntries(Object.entries(merged).filter(([, outcome]) => outcome)) as Record<
      number,
      KeyInsightOutcome
    >;
  }, [shownPoints, picked]);
  // Every answered point needs a decision; one nobody answered may stay in review.
  const answeredIds = useMemo(
    () => new Set(points.filter((p) => p.checks.length > 0).map((p) => p.id)),
    [points]
  );
  const pointsLeft = points.filter((p) => p.checks.length > 0 && !outcomes[p.id]).length;
  const pointsStaying = points.filter((p) => p.checks.length === 0 && !outcomes[p.id]).length;
  const otherBountyReviews = useMemo(
    () => reviewsOfOtherBounties(work?.aiPeerReview, activeBounty?.id),
    [work?.aiPeerReview, activeBounty?.id]
  );
  const handleOutcome = useCallback((itemId: number, outcome: KeyInsightOutcome | null) => {
    setPicked((prev) => ({ ...prev, [itemId]: outcome }));
  }, []);

  // Calculate total amount awarded and remaining
  const totalAwarded = useMemo(() => {
    return Object.values(awardAmounts).reduce((sum, amount) => sum + (amount || 0), 0);
  }, [awardAmounts]);

  const remainingAmount = totalBountyAmount - totalAwarded;
  const percentageAwarded = (totalAwarded / totalBountyAmount) * 100;
  const isExactlyHundredPercent = Math.abs(percentageAwarded - 100) < 0.01;
  const isOverAllocated = percentageAwarded > 100;

  // Handler functions with useCallback
  const handleCustomAmount = useCallback((commentId: number, value: number) => {
    setAwardAmounts((prev) => ({
      ...prev,
      [commentId]: value,
    }));
    setSelectedPercentages((prev) => {
      const next = { ...prev };
      delete next[commentId];
      return next;
    });
  }, []);

  const handlePercentageClick = useCallback(
    (commentId: number, percentage: number) => {
      const amount = (totalBountyAmount * percentage) / 100;
      setAwardAmounts((prev) => ({
        ...prev,
        [commentId]: amount,
      }));
      setSelectedPercentages((prev) => ({
        ...prev,
        [commentId]: percentage,
      }));
    },
    [totalBountyAmount]
  );

  const handleClearAll = useCallback(() => {
    setAwardAmounts({});
    setSelectedPercentages({});
    setAwardingIds(new Set());
  }, []);

  const handleStartAward = useCallback((commentId: number) => {
    setAwardingIds((prev) => new Set(prev).add(commentId));
  }, []);

  const handleClearAward = useCallback((commentId: number) => {
    const drop = <T,>(prev: Record<number, T>) => {
      const next = { ...prev };
      delete next[commentId];
      return next;
    };
    setAwardAmounts(drop);
    setSelectedPercentages(drop);
    setAwardingIds((prev) => {
      const next = new Set(prev);
      next.delete(commentId);
      return next;
    });
  }, []);

  const handleDistributeEqually = useCallback(
    (eligibleIds: number[]) => {
      // With key insights, split among the reviews being awarded, if any.
      const awarded = eligibleIds.filter(
        (id) => (awardAmounts[id] || 0) > 0 || awardingIds.has(id)
      );
      const commentIds = points.length > 0 && awarded.length > 0 ? awarded : eligibleIds;
      if (commentIds.length === 0) return;

      const equalPercentage = 100 / commentIds.length;
      const equalAmount = totalBountyAmount / commentIds.length;

      const newAwardAmounts: Record<number, number> = {};
      const newSelectedPercentages: Record<number, number> = {};

      commentIds.forEach((id) => {
        newAwardAmounts[id] = equalAmount;
        newSelectedPercentages[id] = equalPercentage;
      });

      setAwardAmounts(newAwardAmounts);
      setSelectedPercentages(newSelectedPercentages);
    },
    [totalBountyAmount, awardAmounts, awardingIds, points.length]
  );

  const handleSetEligibleComments = useCallback((commentIds: number[]) => {
    setEligibleCommentIds(commentIds);
  }, []);

  const handleLoadingChange = useCallback((loading: boolean) => {
    setIsCommentsLoading(loading);
  }, []);

  const handleSubmitAwards = async () => {
    if (!isExactlyHundredPercent || pointsLeft > 0) return;

    setIsSubmitting(true);
    try {
      if (!activeBounty) {
        throw new Error('No active bounty found');
      }

      const awards = Object.entries(awardAmounts)
        .filter(([_, amount]) => amount > 0)
        .map(([commentId, amount]) => ({
          commentId: parseInt(commentId),
          amount,
        }));

      if (awards.length === 0) {
        throw new Error(
          'No valid awards found. Please allocate the bounty to at least one comment.'
        );
      }

      await BountyService.awardBounty(
        activeBounty.id,
        awards,
        points.filter((p) => outcomes[p.id]).map((p) => ({ itemId: p.id, outcome: outcomes[p.id] }))
      );
      toast.success(
        points.length > 0
          ? 'Bounty awarded and points decided'
          : 'Bounty awards submitted successfully'
      );
      // The key insights come with the page: reload it to show the decisions.
      if (points.length > 0) router.refresh();

      try {
        await forceRefresh?.();
        if (onBountyUpdated) {
          onBountyUpdated();
        }
      } catch (refreshError) {
        console.error('Failed to refresh comments:', refreshError);
        if (onBountyUpdated) {
          onBountyUpdated();
        }
      }

      onClose();
    } catch (error) {
      console.error('Failed to submit awards:', error);
      if (error instanceof Error && error.message.includes('No valid awards found')) {
        toast.error('Please ensure at least one award has an amount greater than 0');
      } else if (error instanceof ApiError && error.status === 402) {
        toast.error('Not enough RSC in the account paying this bounty. Top it up and try again.');
      } else {
        toast.error(outcomesError(error) ?? 'Failed to submit awards. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const feed = (
    <FilteredCommentFeed
      documentId={comment.thread.objectId}
      contentType={contentType}
      totalBountyAmount={totalBountyAmount}
      awardAmounts={awardAmounts}
      selectedPercentages={selectedPercentages}
      onAwardChange={handleCustomAmount}
      onPercentageClick={handlePercentageClick}
      onSetEligibleComments={handleSetEligibleComments}
      onLoadingChange={handleLoadingChange}
      excludeAiReview={points.length > 0}
      excludeCommentIds={otherBountyReviews}
      points={points}
      awardingIds={awardingIds}
      onStartAward={handleStartAward}
      onClearAward={handleClearAward}
    />
  );

  if (points.length > 0) {
    const awardedCount = Object.values(awardAmounts).filter((amount) => amount > 0).length;
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Award bounty">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pb-2">
          <span className="text-[13px] text-gray-600">
            <span className="text-sm font-semibold text-gray-900">Reviews</span>
            <span className="ml-2">
              {formatRSC({ amount: totalBountyAmount })} RSC
              {!isCommentsLoading &&
                ` · ${eligibleCommentIds.length} ${eligibleCommentIds.length === 1 ? 'review' : 'reviews'}`}
            </span>
          </span>
          {!isCommentsLoading && eligibleCommentIds.length > 0 && (
            <span className="flex gap-3.5 text-[13px] font-medium">
              <button
                type="button"
                onClick={() => handleDistributeEqually(eligibleCommentIds)}
                className="text-primary-600 hover:text-primary-700"
              >
                Split equally
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="text-gray-600 hover:text-gray-900"
              >
                Clear all
              </button>
            </span>
          )}
        </div>

        <div className="-mx-6 max-h-[440px] overflow-y-auto border-t border-gray-100 px-6">
          {feed}
        </div>

        <div className="-mx-6 border-t border-gray-200 px-6 py-4">
          <AwardDecisions
            points={shownPoints}
            outcomes={outcomes}
            onChange={handleOutcome}
            answeredIds={answeredIds}
          />
        </div>

        <div className="-mx-6 -mb-6 border-t border-gray-200 bg-gray-50 px-6 pb-5 pt-3.5">
          <CompactAwardSummary
            totalAwarded={totalAwarded}
            totalBountyAmount={totalBountyAmount}
            percentageAwarded={percentageAwarded}
            isExactlyHundredPercent={isExactlyHundredPercent}
            isOverAllocated={isOverAllocated}
            isSubmitting={isSubmitting}
            isCommentsLoading={isCommentsLoading}
            awardedCount={awardedCount}
            pointsLeft={pointsLeft}
            pointsStaying={pointsStaying}
            handleSubmitAwards={handleSubmitAwards}
          />
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Award Bounty">
      <div>
        {/* Explanation banner instead of the bounty display */}
        <ExplanationBanner />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
          <div className="text-sm text-gray-600 font-medium">
            Total bounty amount: {formatRSC({ amount: totalBountyAmount })} RSC
          </div>

          {/* Quick allocation actions */}
          {!isCommentsLoading && eligibleCommentIds.length > 0 && (
            <QuickAllocationActions
              eligibleCommentIds={eligibleCommentIds}
              onClearAll={handleClearAll}
              onDistributeEqually={handleDistributeEqually}
            />
          )}
        </div>
      </div>

      <div className="border-t border-gray-200 -mx-6">
        <div className="max-h-[400px] overflow-y-auto px-6">{feed}</div>
      </div>

      {/* Award summary bar */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-white pt-4 -mx-6 px-6 pb-0">
        <AwardSummary
          totalAwarded={totalAwarded}
          remainingAmount={remainingAmount}
          percentageAwarded={percentageAwarded}
          isExactlyHundredPercent={isExactlyHundredPercent}
          isOverAllocated={isOverAllocated}
          isSubmitting={isSubmitting}
          isCommentsLoading={isCommentsLoading}
          handleSubmitAwards={handleSubmitAwards}
        />
      </div>
    </Modal>
  );
};
