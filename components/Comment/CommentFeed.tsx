'use client';

import { useCallback, useState, useEffect, memo, useMemo, useRef } from 'react';
import { Comment, CommentType } from '@/types/comment';
import { ContentType, Work } from '@/types/work';
import { CommentItem } from './CommentItem';
import { CommentEditor, CommentEditorProps } from './CommentEditor';
import { Button } from '@/components/ui/Button';
import { CommentProvider, useComments as useCommentsContext } from '@/contexts/CommentContext';
import { cn } from '@/utils/styles';
import { CommentSortAndFilters } from './CommentSortAndFilters';
import { CommentLoader } from './CommentLoader';
import CommentList from './CommentList';
import { toast } from 'react-hot-toast';
import { CommentContent } from './lib/types';
import { CommentService } from '@/services/comment.service';
import { Plus, ChevronDown } from 'lucide-react';
import { CollapsedCommentEditor } from './CollapsedCommentEditor';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { useUser } from '@/contexts/UserContext';
import { CommentEmptyState } from './CommentEmptyState';
import { CreateBountyModal } from '@/components/modals/CreateBountyModal';
import {
  answeredPointsByComment,
  requestedReviewPoints,
  reviewBountyPoints,
} from '@/components/work/KeyInsights/keyInsights';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { PointAnswersEditor } from './PointAnswersEditor';
import { ReviewsWaitingForEditor } from './ReviewsWaitingForEditor';
import { pointAnswersError, type RequestedPoint } from './lib/pointAnswers';
import { useNewKeyInsights } from '@/hooks/useNewKeyInsights';
import { canManageBounties } from '@/components/Bounty/lib/bountyUtil';
import { useShareModalContext } from '@/contexts/ShareContext';
import { isPubliclyShareable } from '@/utils/share';
import { buildWorkUrl } from '@/utils/url';
import { useStorageKey } from '@/utils/storageKeys';

interface CommentFeedProps {
  documentId: number;
  contentType: ContentType;
  className?: string;
  commentType?: CommentType;
  editorProps?: Partial<CommentEditorProps>;
  renderCommentActions?: boolean;
  hideEditor?: boolean;
  debug?: boolean;
  unifiedDocumentId: number | null;
  work?: Work;
  workAuthors?: Work['authors'];
  belowEditor?: React.ReactNode;
  readOnly?: boolean;
  onlyAssessedReviews?: boolean;
}

function CommentFeed({
  documentId,
  contentType,
  className,
  commentType = 'GENERIC_COMMENT',
  editorProps = {},
  renderCommentActions = true,
  hideEditor = false,
  debug = false,
  unifiedDocumentId,
  work,
  workAuthors,
  belowEditor,
  readOnly = false,
  onlyAssessedReviews = false,
}: CommentFeedProps) {
  // Add debugging for mount/unmount if debug is enabled
  useEffect(() => {
    if (debug) {
      console.log(`CommentFeed MOUNTED - type: ${commentType}, docId: ${documentId}`);
      return () => {
        console.log(`CommentFeed UNMOUNTED - type: ${commentType}, docId: ${documentId}`);
      };
    }
  }, [commentType, documentId, debug]);

  const { user } = useUser();
  const canCreateBounty = canManageBounties(user);
  const [isBountyModalOpen, setIsBountyModalOpen] = useState(false);
  const showNewKeyInsights = useNewKeyInsights(work?.aiPeerReview);
  // A review on a bounty with key insight points answers those points.
  const requestedPoints = useMemo(
    () =>
      commentType === 'REVIEW' && showNewKeyInsights
        ? requestedReviewPoints(work?.aiPeerReview)
        : [],
    [commentType, showNewKeyInsights, work?.aiPeerReview]
  );

  // Reviews nobody has awarded yet wait in their own group, with the new views on.
  const groupsWaitingReviews = commentType === 'REVIEW' && showNewKeyInsights;
  const answeredCounts = useMemo(
    () => (groupsWaitingReviews ? answeredPointsByComment(work?.aiPeerReview) : {}),
    [groupsWaitingReviews, work?.aiPeerReview]
  );

  const handleCreateBounty = useCallback(() => {
    setIsBountyModalOpen(true);
  }, []);

  const handleCloseBountyModal = useCallback(() => {
    setIsBountyModalOpen(false);
  }, []);

  return (
    <CommentProvider
      documentId={documentId}
      contentType={contentType}
      commentType={commentType}
      debug={debug}
      work={work}
    >
      <div className={cn('space-y-6', className)}>
        <CommentFeedContent
          className={className}
          editorProps={editorProps}
          renderCommentActions={renderCommentActions}
          hideEditor={hideEditor}
          commentType={commentType}
          contentType={contentType}
          debug={debug}
          onCreateBounty={handleCreateBounty}
          canCreateBounty={canCreateBounty}
          unifiedDocumentId={unifiedDocumentId}
          work={work}
          workAuthors={workAuthors}
          requestedPoints={requestedPoints}
          groupsWaitingReviews={groupsWaitingReviews}
          answeredCounts={answeredCounts}
          belowEditor={belowEditor}
          readOnly={readOnly}
          onlyAssessedReviews={onlyAssessedReviews}
        />
      </div>
      {!readOnly && canCreateBounty && (
        <CreateBountyModal
          isOpen={isBountyModalOpen}
          onClose={handleCloseBountyModal}
          workId={documentId.toString()}
          keyInsightPoints={showNewKeyInsights ? reviewBountyPoints(work?.aiPeerReview) : []}
        />
      )}
    </CommentProvider>
  );
}

// Remove memo wrapper but keep useCallback optimizations
function CommentFeedContent({
  className,
  editorProps = {},
  renderCommentActions = true,
  hideEditor = false,
  commentType,
  contentType,
  debug = false,
  unifiedDocumentId,
  onCreateBounty,
  canCreateBounty = false,
  work,
  workAuthors,
  belowEditor,
  readOnly = false,
  onlyAssessedReviews = false,
  requestedPoints = [],
  groupsWaitingReviews = false,
  answeredCounts = {},
}: Omit<CommentFeedProps, 'documentId'> & {
  onCreateBounty: () => void;
  canCreateBounty?: boolean;
  requestedPoints?: RequestedPoint[];
  groupsWaitingReviews?: boolean;
  answeredCounts?: Record<number, number>;
}) {
  // Add debugging for content component if debug is enabled
  useEffect(() => {
    if (debug) {
      console.log(`CommentFeedContent MOUNTED - type: ${commentType}`);
      return () => {
        console.log(`CommentFeedContent UNMOUNTED - type: ${commentType}`);
      };
    }
  }, [commentType, debug]);

  const { filteredComments, count, loading, error, createComment, loadMore } = useCommentsContext();
  const [isLoadingAssessedReviews, setIsLoadingAssessedReviews] = useState(false);
  const isLoadingAssessedReviewsRef = useRef(false);
  const displayedComments = onlyAssessedReviews
    ? filteredComments.filter((comment) => comment.isAssessed)
    : filteredComments;
  const listedComments = groupsWaitingReviews
    ? displayedComments.filter(isAwardedReview)
    : displayedComments;
  const waitingReviews = groupsWaitingReviews
    ? displayedComments.filter((comment) => !isAwardedReview(comment))
    : [];
  const hasMoreComments = filteredComments.length < count;
  const remainingComments = count - filteredComments.length;
  const moreCommentsLabel = `See ${remainingComments} more ${
    remainingComments === 1 ? 'comment' : 'comments'
  }`;
  const shouldShowEmptyState =
    displayedComments.length === 0 && (!onlyAssessedReviews || !hasMoreComments);
  const shouldLoadAssessedReviews =
    onlyAssessedReviews && !error && displayedComments.length === 0 && hasMoreComments;

  const { executeAuthenticatedAction } = useAuthenticatedAction();
  const { user } = useUser();
  const { showShareModal } = useShareModalContext();

  const docId = unifiedDocumentId || work?.unifiedDocumentId || work?.id || 'unknown';
  const baseStorageKey = `${(commentType || 'generic_comment').toLowerCase()}-editor-draft-${docId}`;
  const storageKey = useStorageKey(baseStorageKey);

  // Check if current user is an author
  const isCurrentUserAuthor = useMemo(() => {
    if (!user?.id || !workAuthors) return false;
    return workAuthors.some(
      (authorship) => authorship.authorProfile.id === user?.authorProfile?.id
    );
  }, [user?.id, user?.authorProfile?.id, workAuthors]);
  // The proposal's authors cannot answer its points; they write an ordinary review.
  const answersPoints =
    !!user &&
    requestedPoints.length > 0 &&
    !isCurrentUserAuthor &&
    !(
      work &&
      (isWorkAuthor(work.authors, user.authorProfile?.id) || work.createdByUserId === user.id)
    );

  const handleSubmit = useCallback(
    async ({ content, rating: overallRating }: { content: CommentContent; rating?: number }) => {
      const toastId = toast.loading('Submitting comment...');

      try {
        const result = await createComment(content, overallRating);

        if (!result) {
          toast.error('Failed to submit comment. Please try again.', { id: toastId });
          return false;
        }

        if (commentType === 'REVIEW' && overallRating !== undefined && result) {
          try {
            await CommentService.createCommunityReview({
              unifiedDocumentId: unifiedDocumentId,
              commentId: result.id,
              score: overallRating,
            });

            result.score = overallRating;
            result.reviewScore = overallRating;
            toast.success('Review submitted successfully!', { id: toastId });
            if (work && isPubliclyShareable(work)) {
              showShareModal({
                url: `${window.location.origin}${buildWorkUrl({
                  id: work.id,
                  contentType: work.contentType,
                  slug: work.slug,
                  tab: 'reviews',
                })}#comment-${result.id}`,
                docTitle: work.title || 'the document',
                action: 'USER_PEER_REVIEWED',
              });
            }
          } catch (reviewError) {
            console.error('Error creating community review:', reviewError);
            toast.success('Comment submitted, but review data could not be saved.', {
              id: toastId,
            });
          }
        } else {
          toast.success('Comment submitted successfully!', { id: toastId });
        }

        return true;
      } catch (error) {
        console.error('Error creating comment:', error);
        toast.error(pointAnswersError(error) ?? 'Failed to submit comment. Please try again.', {
          id: toastId,
        });
        return false;
      }
    },
    [commentType, createComment, showShareModal, unifiedDocumentId, work]
  );

  const handleLoadMore = useCallback(async () => {
    try {
      await loadMore();
    } catch (error) {
      console.error('Error loading more comments:', error);
    }
  }, [loadMore]);

  useEffect(() => {
    if (
      !shouldLoadAssessedReviews ||
      loading ||
      isLoadingAssessedReviews ||
      isLoadingAssessedReviewsRef.current
    ) {
      return;
    }

    isLoadingAssessedReviewsRef.current = true;
    setIsLoadingAssessedReviews(true);
    void handleLoadMore().finally(() => {
      isLoadingAssessedReviewsRef.current = false;
      setIsLoadingAssessedReviews(false);
    });
  }, [handleLoadMore, isLoadingAssessedReviews, loading, shouldLoadAssessedReviews]);

  // Browser hash scroll runs before async comments mount; scroll once the target exists.
  const hasScrolledToHashRef = useRef(false);
  useEffect(() => {
    if (loading || shouldLoadAssessedReviews || hasScrolledToHashRef.current) {
      return;
    }

    const hash = window.location.hash;
    if (!hash.startsWith('#comment-')) {
      return;
    }

    const target = document.getElementById(hash.slice(1));
    if (!target) {
      return;
    }

    hasScrolledToHashRef.current = true;
    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [displayedComments, loading, shouldLoadAssessedReviews]);

  // Handle bounty creation
  const handleCreateBounty = useCallback(() => {
    onCreateBounty();
  }, [onCreateBounty]);

  // AuthenticatedCommentEditor component
  const AuthenticatedCommentEditor = useCallback(
    ({ onSubmit, commentType, ...props }: CommentEditorProps) => {
      const { user: currentUser } = useUser();

      if (currentUser) {
        return (
          <CommentEditor
            onSubmit={onSubmit}
            commentType={commentType}
            isAuthor={isCurrentUserAuthor}
            {...props}
          />
        );
      }

      return (
        <CollapsedCommentEditor
          commentType={commentType}
          onExpand={() => executeAuthenticatedAction(() => {})}
        />
      );
    },
    [executeAuthenticatedAction, isCurrentUserAuthor]
  );

  return (
    <div className={cn('space-y-6', className)}>
      {!hideEditor && (
        <div className="mt-4 mb-6">
          {!readOnly && answersPoints && work && (
            <RequestedPointsReview
              work={work}
              points={requestedPoints}
              onSubmit={handleSubmit}
              storageKey={storageKey}
            />
          )}
          {!readOnly && !answersPoints && (
            <AuthenticatedCommentEditor
              onSubmit={handleSubmit}
              placeholder="Add a comment..."
              commentType={commentType}
              storageKey={storageKey}
              {...editorProps}
            />
          )}
          {belowEditor && <div className="mt-6">{belowEditor}</div>}
          <div className="mt-4">
            {commentType !== 'BOUNTY' && (
              <CommentSortAndFilters commentType={commentType} commentCount={count} />
            )}
          </div>
        </div>
      )}

      {commentType === 'BOUNTY' && (loading || filteredComments.length > 0) && (
        <>
          <div className="flex justify-between items-center mb-4">
            <CommentSortAndFilters commentType={commentType} commentCount={count} />
            {!readOnly && canCreateBounty && (
              <Button
                onClick={() => executeAuthenticatedAction(handleCreateBounty)}
                variant="outlined"
                size="sm"
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Create Bounty
              </Button>
            )}
          </div>
          <div className="h-px bg-gray-200 my-4" />
        </>
      )}

      <div className="comment-list-container">
        {loading || shouldLoadAssessedReviews ? (
          <CommentLoader count={3} commentType={commentType} />
        ) : shouldShowEmptyState ? (
          <CommentEmptyState
            commentType={commentType || 'GENERIC_COMMENT'}
            onCreateBounty={handleCreateBounty}
            canCreateBounty={canCreateBounty}
            work={work}
            readOnly={readOnly}
          />
        ) : (
          <>
            <CommentList
              commentType={commentType}
              comments={listedComments}
              isRootList={true}
              contentType={contentType}
              readOnly={readOnly}
            />
            <ReviewsWaitingForEditor
              comments={waitingReviews}
              answeredCounts={answeredCounts}
              contentType={contentType}
              readOnly={readOnly}
            />

            {hasMoreComments && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loading}
                  className="group flex items-center gap-3 rounded-full pr-3 text-[13px] font-semibold text-gray-700 hover:text-gray-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 group-hover:bg-gray-200">
                    <ChevronDown className="h-4 w-4" />
                  </span>
                  {loading ? 'Loading...' : moreCommentsLabel}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * A review counts as awarded once the Foundation assessed it, or when it was
 * paid from a bounty (a moderator's bounty does not set `isAssessed`).
 */
function isAwardedReview(comment: Comment): boolean {
  return !!comment.isAssessed || (comment.awardedBountyAmount ?? 0) > 0;
}

/** The review form for a bounty with key insight points, on a proposal's Reviews tab. */
function RequestedPointsReview({
  work,
  points,
  onSubmit,
  storageKey,
}: {
  work: Work;
  points: RequestedPoint[];
  onSubmit: (params: { content: CommentContent; rating?: number }) => Promise<boolean>;
  storageKey: string;
}) {
  const showTab = useShowProposalTab(work);
  return (
    <PointAnswersEditor
      points={points}
      onSubmit={onSubmit}
      storageKey={storageKey}
      onOpenConversation={() => showTab('conversation')}
    />
  );
}

export { CommentFeed };
