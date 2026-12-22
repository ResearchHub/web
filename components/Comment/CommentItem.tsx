'use client';

import { useState } from 'react';
import { Comment, CommentType } from '@/types/comment';
import { ContentType } from '@/types/work';
import { LazyCommentEditor } from './LazyCommentEditor';
import { PointAnswersEditor } from './PointAnswersEditor';
import { pointAnswersError, readPointAnswers, type PointAnswers } from './lib/pointAnswers';
import { requestedReviewPoints } from '@/components/work/KeyInsights/keyInsights';
import 'highlight.js/styles/atom-one-dark.css';
import { toast } from 'react-hot-toast';
import { useComments } from '@/contexts/CommentContext';
import LoadMoreReplies from './LoadMoreReplies';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { CommentContent } from './lib/types';
import { AwardBountyModal } from '@/components/Comment/AwardBountyModal';
import { canManageBounties } from '@/components/Bounty/lib/bountyUtil';
import { CommentRow } from '@/components/Comment/CommentRow';
import { transformBountyCommentToFeedItem } from '@/types/feed';
import { FeedItemBountyComment } from '@/components/Feed/items/FeedItemBountyComment';
import { SolutionModal } from '@/components/Comment/SolutionModal';
import { ID } from '@/types/root';
import { useUser } from '@/contexts/UserContext';
import { flattenThread, listReplies } from '@/components/Comment/lib/commentTreeUtils';
import { cn } from '@/utils/styles';

/** The deepest a reply steps in under its comment. */
const MAX_REPLY_DEPTH = 5;

/**
 * The curved line joining the thread to an entry, from under the parent's avatar.
 * The elbow meets a reply at its avatar and the shorter "show more" link at its text.
 */
const ThreadConnector = ({ isLast, isLoadMore }: { isLast: boolean; isLoadMore: boolean }) => (
  <>
    {!isLast && (
      <span aria-hidden="true" className="absolute -left-7 top-0 bottom-0 w-px bg-gray-300" />
    )}
    <span
      aria-hidden="true"
      className={cn(
        'absolute -left-7 top-0 w-6 rounded-bl-[10px] border-b border-l border-gray-300',
        isLoadMore ? 'h-[22px]' : 'h-8'
      )}
    />
  </>
);

// Define the SolutionViewEvent interface (previously in BountyCard)
interface SolutionViewEvent {
  solutionId: ID;
  authorName: string;
  awardedAmount?: string;
}

interface CommentItemProps {
  comment: Comment;
  contentType: ContentType;
  commentType?: CommentType;
  onCommentUpdate?: (newComment: Comment, parentId?: number) => void;
  onCommentDelete?: (commentId: number) => void;
  showTooltips?: boolean;
  includeReplies?: boolean;
  showDebugInfo?: boolean;
  readOnly?: boolean;
  /** The author of the reply this one answers, when it sits flattened beside that reply. */
  replyingTo?: string;
  /** How many replies deep this comment is: 0 for a top-level comment. */
  depth?: number;
}

export const CommentItem = ({
  comment,
  contentType,
  commentType = 'GENERIC_COMMENT',
  onCommentUpdate,
  onCommentDelete,
  showTooltips = true,
  includeReplies = true,
  showDebugInfo = false,
  readOnly = false,
  replyingTo,
  depth = 0,
}: CommentItemProps) => {
  const {
    updateComment,
    deleteComment,
    createReply,
    editingCommentId,
    replyingToCommentId,
    setEditingCommentId,
    setReplyingToCommentId,
    loading,
    forceRefresh,
    updateCommentVote,
    bountyFilter,
    workContentType,
    work,
  } = useComments();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAwardModal, setShowAwardModal] = useState(false);
  const [selectedBountyId, setSelectedBountyId] = useState<number | undefined>(undefined);
  const [selectedSolution, setSelectedSolution] = useState<SolutionViewEvent | null>(null);

  const { user } = useUser();
  // Check if the current user is the author of the comment
  const isAuthor = user?.authorProfile?.id === comment?.createdBy?.authorProfile?.id;
  const canAwardBounty = canManageBounties(user);

  // Determine if this comment is being edited or replied to
  const isEditing = editingCommentId === comment.id;
  const isReplying = replyingToCommentId === comment.id;
  // Bounties keep their own card and a plain indented thread.
  const isBountyComment =
    comment.commentType === 'BOUNTY' ||
    (!!comment.bounties && Array.isArray(comment.bounties) && comment.bounties.length > 0);
  const isReply = typeof comment.parentId === 'number';
  // Each reply steps in one level, down to the deepest; replies past it sit flattened beside it.
  const listThreadEntries = depth < MAX_REPLY_DEPTH - 1 ? listReplies : flattenThread;
  const threadEntries = includeReplies && depth < MAX_REPLY_DEPTH ? listThreadEntries(comment) : [];
  const threadIndent = isReply ? 'ml-11' : 'ml-12';

  // Handle editing a comment
  const handleEdit = async (params: {
    content: CommentContent;
    rating?: number;
    sectionRatings?: Record<string, number>;
  }): Promise<boolean> => {
    const loadingToastId = toast.loading('Saving your changes...');
    try {
      // Make the API call through the context
      const updatedComment = await updateComment(
        comment.id,
        params.content,
        typeof comment.parentId === 'number' ? comment.parentId : undefined
      );

      // Only clear the editing state after the API call completes
      setEditingCommentId(null);

      if (updatedComment) {
        // Call the onCommentUpdate callback if provided
        if (onCommentUpdate) {
          onCommentUpdate(
            updatedComment,
            typeof comment.parentId === 'number' ? comment.parentId : undefined
          );
        }

        // Show success toast
        toast.success('Comment updated successfully', { id: loadingToastId });
        return true;
      } else {
        // Show error toast
        toast.error('Failed to update comment', { id: loadingToastId });
        return false;
      }
    } catch (error) {
      console.error('Error updating comment:', error);
      toast.error(pointAnswersError(error) ?? 'Failed to update comment', { id: loadingToastId });
      return false;
    }
  };

  // Handle replying to a comment
  const handleReply = async (params: {
    content: CommentContent;
    rating?: number;
    sectionRatings?: Record<string, number>;
  }): Promise<boolean> => {
    try {
      // Show loading toast
      const loadingToastId = toast.loading('Posting your reply...');

      // Make the API call through the context
      const newReply = await createReply(comment.id, params.content);

      // Only clear the replying state after the API call completes
      setReplyingToCommentId(null);

      if (newReply) {
        // Call the onCommentUpdate callback if provided
        if (onCommentUpdate) {
          onCommentUpdate(newReply, comment.id);
        }

        // Show success toast
        toast.success('Reply posted successfully', { id: loadingToastId });
        return true;
      } else {
        // Show error toast
        toast.error('Failed to post reply', { id: loadingToastId });
        return false;
      }
    } catch (error) {
      console.error('Error posting reply:', error);
      toast.error('Failed to post reply');
      return false;
    }
  };

  // Handle deleting a comment
  const handleDelete = async () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      // Show loading toast
      const loadingToastId = toast.loading('Deleting comment...');

      // Make the API call through the context
      await deleteComment(comment.id);

      // Call the onCommentDelete callback
      if (onCommentDelete) {
        onCommentDelete(comment.id);
      }

      // Show success toast
      toast.success('Comment deleted successfully!', { id: loadingToastId });
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error('Failed to delete comment. Please try again.');
    }
  };

  // Render the comment content based on whether it's being edited
  const renderContent = () => {
    const isLegacyComment = comment.contentFormat === 'QUILL_EDITOR';

    // If we're editing and the comment is not a legacy comment(QUILL_EDITOR), show the editor
    if (isEditing && !isLegacyComment && !readOnly) {
      // A review that answers key insight points is edited in the same cards it was written in.
      const pointAnswers =
        comment.commentType === 'REVIEW' ? readPointAnswers(comment.content) : null;
      if (pointAnswers) {
        // Points still in review that the review skipped open as skipped, so they can be answered.
        const saved = new Set(pointAnswers.points.map((p) => p.id));
        const skipped = requestedReviewPoints(work?.aiPeerReview).filter((p) => !saved.has(p.id));
        const answers: PointAnswers = { ...pointAnswers.answers };
        skipped.forEach((p) => {
          answers[p.id] = { verdict: null, note: '', skipped: true };
        });
        return (
          <PointAnswersEditor
            points={[
              ...pointAnswers.points.map((point) => {
                const item = work?.aiPeerReview?.keyInsight?.items.find((i) => i.id === point.id);
                return item ? { ...point, kind: item.itemType } : point;
              }),
              ...skipped,
            ]}
            initialAnswers={answers}
            savedScore={comment.reviewScore}
            onSubmit={({ content }) => handleEdit({ content })}
            onCancel={() => setEditingCommentId(null)}
            editing
          />
        );
      }
      return (
        <LazyCommentEditor
          initialContent={comment.content}
          commentType={comment.commentType}
          onSubmit={handleEdit}
          onCancel={() => setEditingCommentId(null)}
          autoFocus={true}
          initialRating={comment.reviewScore}
          editing={isEditing}
        />
      );
    }

    if (isBountyComment && comment.bounties) {
      try {
        const feedEntry = transformBountyCommentToFeedItem(comment, contentType, work);

        const customHref = undefined; // Setting to undefined to prevent navigation

        return (
          <div className="space-y-4">
            <FeedItemBountyComment
              entry={feedEntry}
              showSolutions={true}
              showRelatedWork={false}
              href={customHref}
              hideActions={readOnly || comment.isRemoved}
              showTooltips={showTooltips}
              isAuthor={isAuthor}
              showCreatorActions={!readOnly && isAuthor}
              canAwardBounty={!readOnly && canAwardBounty}
              showContributeButton={false}
              showSupportAndCTAButtons={!readOnly}
              onAward={
                readOnly
                  ? undefined
                  : (bountyId) => {
                      setSelectedBountyId(bountyId);
                      setShowAwardModal(true);
                    }
              }
              onEdit={readOnly ? undefined : () => setEditingCommentId(comment.id)}
              onReply={readOnly ? undefined : () => setReplyingToCommentId(comment.id)}
              onContributeSuccess={() => {
                // After successful contribution, refresh the comments
                forceRefresh();

                // Also call the parent's onCommentUpdate if provided
                if (onCommentUpdate) {
                  onCommentUpdate(comment);
                }
              }}
              actionLabels={{
                comment: 'Reply',
              }}
              onViewSolution={(event) => {
                setSelectedSolution({
                  solutionId: event.solutionId,
                  authorName: event.authorName,
                  awardedAmount: event.awardedAmount,
                });
              }}
            />

            {/* If we're replying, show the reply editor */}
            {isReplying && !readOnly && (
              <div className="mt-4 border-t pt-4 px-4 pb-4">
                <h4 className="text-sm font-medium mb-2">Your reply:</h4>
                <LazyCommentEditor
                  onSubmit={handleReply}
                  onCancel={() => setReplyingToCommentId(null)}
                  placeholder="Write your reply..."
                  autoFocus={true}
                  isBountyReply={true}
                />
              </div>
            )}
          </div>
        );
      } catch (error) {
        console.error('Error transforming bounty comment to feed item:', error);

        // Fallback to a simple error message
        return (
          <div className="p-4 border border-red-200 rounded-md bg-red-50 text-red-700">
            <p>There was an error displaying this bounty. Please refresh the page and try again.</p>
          </div>
        );
      }
    }

    return (
      <CommentRow
        comment={comment}
        isCurrentUserAuthor={isAuthor}
        work={work}
        contentType={contentType}
        onReply={readOnly ? undefined : () => setReplyingToCommentId(comment.id)}
        onEdit={readOnly ? undefined : () => setEditingCommentId(comment.id)}
        onDelete={readOnly ? undefined : () => handleDelete()}
        hideActions={readOnly || !includeReplies || comment.isRemoved}
        workContentType={workContentType}
        showThreadLine={threadEntries.length > 0}
        replyingTo={replyingTo}
      >
        {isReplying && !readOnly && (
          <div className="mt-3" data-testid="comment-reply-editor">
            <LazyCommentEditor
              onSubmit={handleReply}
              onCancel={() => setReplyingToCommentId(null)}
              placeholder="Write your reply..."
              autoFocus={true}
              isBountyReply={false}
            />
          </div>
        )}
      </CommentRow>
    );
  };

  return (
    // Clear of the top bar and the tabs stuck under it when linked to.
    <div id={`comment-${comment.id}`} data-testid="comment-item" className="scroll-mt-[120px]">
      {/* Debug information for comment ID */}
      {showDebugInfo && (
        <div className="bg-gray-100 p-2 mb-2 rounded-md border border-gray-300">
          <span className="text-lg font-bold text-gray-700">Comment ID: {comment.id}</span>
          {comment.parentId && (
            <span className="ml-3 text-sm text-gray-500">(Reply to: {comment.parentId})</span>
          )}
        </div>
      )}

      <style jsx global>{`
        /* Comment Content Styles */
        .prose blockquote {
          border-left: 4px solid #e5e7eb;
          padding-left: 1rem;
          margin: 1rem 0;
          font-style: italic;
          color: #4b5563;
        }

        .prose blockquote p {
          margin: 0;
        }

        .prose blockquote blockquote {
          border-left-color: #d1d5db;
          margin-left: 0.5rem;
        }

        /* List styles */
        .prose ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin: 1rem 0;
        }

        .prose ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin: 1rem 0;
        }

        .prose li {
          margin: 0.5rem 0;
        }

        .prose li > ul,
        .prose li > ol {
          margin: 0.5rem 0;
        }

        /* Code block styles */
        .prose pre {
          background-color: rgb(40, 44, 52);
          color: rgb(171, 178, 191);
          padding: 1rem;
          border-radius: 0.5rem;
          margin: 1rem 0;
          overflow-x: auto;
        }

        .prose pre code {
          font-family:
            ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
            monospace;
          font-size: 0.875rem;
          line-height: 1.5;
          background: none;
          padding: 0;
          margin: 0;
          border-radius: 0;
          box-shadow: none;
        }

        /* Import highlight.js theme */
        @import 'highlight.js/styles/atom-one-dark.css';
      `}</style>

      {/* Comment content */}
      {renderContent()}

      {/* The thread: replies one level in, joined by a curved line from under this avatar. */}
      {threadEntries.length > 0 && (
        <div className={isBountyComment ? 'ml-6 mt-2 border-l border-gray-200 pl-6' : threadIndent}>
          {threadEntries.map((entry, index) => {
            const isLast = index === threadEntries.length - 1;
            if (entry.kind === 'more') {
              return (
                <div key={`more-${entry.parentId}`} className="relative pt-3">
                  {!isBountyComment && <ThreadConnector isLast={isLast} isLoadMore />}
                  <LoadMoreReplies
                    commentId={entry.parentId}
                    remainingCount={entry.remaining}
                    isLoading={loading}
                  />
                </div>
              );
            }
            return (
              <div key={`reply-${entry.comment.id}`} className="relative pt-4">
                {!isBountyComment && <ThreadConnector isLast={isLast} isLoadMore={false} />}
                <CommentItem
                  comment={entry.comment}
                  contentType={contentType}
                  commentType={commentType}
                  onCommentUpdate={onCommentUpdate}
                  onCommentDelete={onCommentDelete}
                  showTooltips={showTooltips}
                  includeReplies={includeReplies}
                  readOnly={readOnly}
                  replyingTo={entry.replyingTo}
                  depth={depth + 1}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        title="Delete Comment"
        message="Are you sure you want to delete this comment? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
      />

      {/* Award Bounty Modal for bounty comments */}
      {showAwardModal && (
        <AwardBountyModal
          isOpen={showAwardModal}
          onClose={() => {
            setShowAwardModal(false);
            setSelectedBountyId(undefined);
          }}
          comment={comment}
          contentType={contentType}
          bountyId={selectedBountyId}
          work={work}
          onBountyUpdated={() => {
            // Refresh the comments using the context
            forceRefresh();

            // Also call the parent's onCommentUpdate if provided
            if (onCommentUpdate) {
              onCommentUpdate(comment);
            }
          }}
        />
      )}

      {/* Solution Modal */}
      {selectedSolution && (
        <SolutionModal
          isOpen={!!selectedSolution}
          onClose={() => setSelectedSolution(null)}
          commentId={selectedSolution.solutionId}
          documentId={comment.thread?.objectId || 0}
          contentType={contentType || 'paper'} // Default to paper for compatibility
          solutionAuthorName={selectedSolution.authorName}
          awardedAmount={selectedSolution.awardedAmount}
        />
      )}
    </div>
  );
};
