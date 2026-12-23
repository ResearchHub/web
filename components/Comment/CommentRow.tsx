'use client';

import { FC, ReactNode, useId, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  CornerDownRight,
  Flag,
  MoreHorizontal,
  Pen,
  Star,
  Trash2,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AuthorBadge } from '@/components/ui/AuthorBadge';
import { PendingReviewChip } from '@/components/work/ProposalActivity/PendingReviewChip';
import { AuthorTooltip } from '@/components/ui/AuthorTooltip';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EditorBadge } from '@/components/ui/EditorBadge';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { Tooltip } from '@/components/ui/Tooltip';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { FeedItemActions } from '@/components/Feed/FeedItemActions';
import { CommentReadOnly } from '@/components/Comment/CommentReadOnly';
import {
  AiReviewSummary,
  aiReviewAverageScore,
  isAiReviewComment,
} from '@/components/work/AiPeerReviewCard/AiReviewSummary';
import { useNewKeyInsights } from '@/hooks/useNewKeyInsights';
import { LegacyCommentBanner } from '@/components/LegacyCommentBanner';
import { TipContentModal } from '@/components/modals/TipContentModal';
import { tipDecisionPoints } from '@/components/work/KeyInsights/keyInsights';
import { FlagContentModal } from '@/components/modals/FlagContentModal';
import { isFoundationUser } from '@/components/Bounty/lib/bountyUtil';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { useUser } from '@/contexts/UserContext';
import { useFlagModal } from '@/hooks/useFlagging';
import type { Comment } from '@/types/comment';
import type { ContentType, Work } from '@/types/work';
import { formatTimeAgoShort } from '@/utils/date';

interface CommentRowProps {
  comment: Comment;
  /** The signed-in user wrote the comment: they can edit and delete it, not tip or report it. */
  isCurrentUserAuthor: boolean;
  /** The work being discussed, used for the Author badge and vote bookkeeping. */
  work?: Work;
  contentType: ContentType;
  onReply?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Hides the action row and the ⋯ menu. */
  hideActions?: boolean;
  workContentType?: ContentType;
  /** Draw the thread line down from the avatar, joining this comment to its replies below. */
  showThreadLine?: boolean;
  /** The author of the reply this one answers, shown under the byline. */
  replyingTo?: string;
  /** Rendered under the row, inside its text column (the reply editor). */
  children?: ReactNode;
}

/**
 * A comment, reply or peer review laid out like a professional-network thread:
 * avatar, name with headline under it, time and menu on the right, the words,
 * then the vote, reply and tip actions.
 */
export const CommentRow: FC<CommentRowProps> = ({
  comment,
  isCurrentUserAuthor,
  work,
  contentType,
  onReply,
  onEdit,
  onDelete,
  hideActions = false,
  workContentType,
  showThreadLine = false,
  replyingTo,
  children,
}) => {
  const { user } = useUser();
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  const { isOpen: isFlagOpen, contentToFlag, openFlagModal, closeFlagModal } = useFlagModal();
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [showLegacyCommentBanner, setShowLegacyCommentBanner] = useState(false);

  const { createdBy } = comment;
  const author = createdBy.authorProfile;
  const authorId = author?.id;
  const isReply = typeof comment.parentId === 'number';
  const isWorkAuthor = !!work?.authors?.some((a) => a.authorProfile.id === authorId);
  const isEditor = !isWorkAuthor && !!author?.editorOfHubs?.length;
  const isVerified = createdBy.isVerified || author?.isVerified;
  const isReview = comment.commentType === 'REVIEW';
  const canTip = isFoundationUser(user?.id) && !isCurrentUserAuthor;
  const showNewKeyInsights = useNewKeyInsights(work?.aiPeerReview);
  // Proposals' reviews count toward the score only once assessed; until then they say so,
  // unless the Unassessed reviews group already does.
  const isPendingAssessment =
    isReview &&
    !comment.isAssessed &&
    !showNewKeyInsights &&
    !comment.isRemoved &&
    (work?.contentType ?? workContentType) === 'preregistration';
  const isAssessedByFoundation =
    isReview &&
    comment.isAssessed &&
    String(createdBy.id) !== process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;
  // With the new key insights, a tip on a review can decide the points it answered.
  const tipDecisionItems =
    canTip && showNewKeyInsights ? tipDecisionPoints(work?.aiPeerReview, comment.id) : [];
  const tipDecisions =
    tipDecisionItems.length > 0 && work?.aiPeerReview?.id
      ? { reviewId: work.aiPeerReview.id, points: tipDecisionItems }
      : undefined;
  // With the new key insights, the AI's review leads with its scores and the
  // long text opens below them.
  const isAiReview = showNewKeyInsights && isAiReviewComment(comment) && !comment.isRemoved;
  const isPaidFromBounty =
    showNewKeyInsights &&
    isReview &&
    !isAssessedByFoundation &&
    (comment.awardedBountyAmount ?? 0) > 0;
  const aiCategories = isAiReview ? (work?.aiPeerReview?.categoryScores ?? []) : [];
  const canCollapseAiReview = aiCategories.length > 0;
  // The AI review shows its category average in the header, as other reviews show their score.
  const headerScore = isAiReview
    ? aiReviewAverageScore(aiCategories, comment.reviewScore)
    : comment.reviewScore;
  const [isFullAiReviewOpen, setIsFullAiReviewOpen] = useState(false);
  const bodyId = useId();
  const relatedDocumentId = comment.thread?.objectId?.toString();
  const canReport = !isCurrentUserAuthor && !!relatedDocumentId;
  const showMenu = !hideActions && (isCurrentUserAuthor || canReport);

  const handleReport = () => {
    executeAuthenticatedAction(() => {
      if (relatedDocumentId) {
        openFlagModal(relatedDocumentId, contentType, comment.id.toString());
      }
    });
  };

  return (
    <div className="flex gap-2" data-testid="comment-row">
      <div className="flex shrink-0 flex-col items-center">
        <Avatar
          src={author?.profileImage}
          alt={createdBy.fullName}
          size={isReply ? 32 : 40}
          authorId={authorId}
        />
        {showThreadLine && <span aria-hidden="true" className="mt-1 w-px flex-1 bg-gray-300" />}
      </div>

      <div className="min-w-0 flex-1">
        {/* Byline: name, badges and headline on the left; time and menu on the right. */}
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              {authorId ? (
                <AuthorTooltip authorId={authorId}>
                  <Link
                    href={`/author/${authorId}`}
                    className="text-sm font-semibold leading-5 text-gray-900 hover:text-primary-600 hover:underline"
                  >
                    {createdBy.fullName}
                  </Link>
                </AuthorTooltip>
              ) : (
                <span className="text-sm font-semibold leading-5 text-gray-900">
                  {createdBy.fullName}
                </span>
              )}
              {isVerified && <VerifiedBadge size="sm" showTooltip />}
              {isWorkAuthor && <AuthorBadge size="sm" />}
              {isPendingAssessment && (
                <PendingReviewChip
                  countsInScore={comment.countsInScore}
                  className="whitespace-nowrap px-2 py-1 text-xs"
                />
              )}
              {isEditor && <EditorBadge hubs={author?.editorOfHubs} size="sm" />}
              {isReview && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <span aria-hidden="true">•</span>
                  Peer review
                  {headerScore > 0 && !comment.isRemoved && (
                    <span className="ml-0.5 flex items-center gap-0.5 font-semibold text-gray-700">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                      {headerScore} / 5
                    </span>
                  )}
                </span>
              )}
              {(isAssessedByFoundation || isPaidFromBounty) && (
                <Tooltip
                  content={
                    <div className="flex items-start gap-3 text-left">
                      <CheckCircle className="h-10 w-10 text-green-600" />
                      <div>
                        {isAssessedByFoundation
                          ? 'Reviewed and approved by the ResearchHub Foundation Editor Team.'
                          : 'Awarded from the review bounty.'}
                      </div>
                    </div>
                  }
                  position="top"
                  width="w-[320px]"
                >
                  <Badge variant="success" className="cursor-pointer gap-1.5 border-green-600 py-1">
                    <CheckCircle className="h-4 w-4" />
                    Awarded
                  </Badge>
                </Tooltip>
              )}
            </div>
            {author?.headline && (
              <p className="truncate text-xs leading-4 text-gray-500">{author.headline}</p>
            )}
            {replyingTo && (
              <p className="flex items-center gap-1 text-xs leading-4 text-gray-500">
                <CornerDownRight className="h-3 w-3" aria-hidden="true" />
                Replying to <span className="font-medium text-gray-700">{replyingTo}</span>
              </p>
            )}
          </div>

          <Tooltip content={new Date(comment.createdDate).toLocaleString()}>
            <time
              dateTime={comment.createdDate}
              className="shrink-0 cursor-default text-xs leading-5 text-gray-500"
            >
              {formatTimeAgoShort(comment.createdDate)}
            </time>
          </Tooltip>

          {showMenu && (
            <BaseMenu
              align="end"
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="More actions"
                  data-testid="feed-item-more-options"
                  className="-my-1.5 -mr-1.5 h-8 w-8 rounded-full text-gray-600 hover:text-gray-900"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              }
            >
              {isCurrentUserAuthor && (
                <BaseMenuItem
                  onClick={() =>
                    comment.contentFormat === 'QUILL_EDITOR'
                      ? setShowLegacyCommentBanner(true)
                      : onEdit?.()
                  }
                >
                  <div className="flex items-center gap-2">
                    <Pen className="h-4 w-4" />
                    <span>Edit</span>
                  </div>
                </BaseMenuItem>
              )}
              {isCurrentUserAuthor && (
                <BaseMenuItem onClick={onDelete}>
                  <div className="flex items-center gap-2 text-red-600">
                    <Trash2 className="h-4 w-4" />
                    <span>Delete</span>
                  </div>
                </BaseMenuItem>
              )}
              {canReport && (
                <BaseMenuItem onClick={handleReport}>
                  <div className="flex items-center gap-2">
                    <Flag className="h-4 w-4" />
                    <span>Report</span>
                  </div>
                </BaseMenuItem>
              )}
            </BaseMenu>
          )}
        </div>

        {showLegacyCommentBanner && (
          <LegacyCommentBanner
            contentType={workContentType}
            onClose={() => setShowLegacyCommentBanner(false)}
          />
        )}

        {isAiReview && (
          <AiReviewSummary
            categories={aiCategories}
            isFullReviewOpen={isFullAiReviewOpen}
            fullReviewId={bodyId}
            onToggleFullReview={
              canCollapseAiReview ? () => setIsFullAiReviewOpen((open) => !open) : undefined
            }
          />
        )}

        <div
          id={bodyId}
          className={isAiReview ? 'mt-3' : 'mt-2'}
          hidden={canCollapseAiReview && !isFullAiReviewOpen}
        >
          <CommentReadOnly
            content={comment.content}
            contentFormat={comment.contentFormat}
            createdDate={comment.createdDate}
            updatedDate={comment.updatedDate}
            className="text-[15px] leading-[22px] text-gray-900"
            showLinkPreviews={false}
            // "Show the full review" already opens the AI review, so its text is never cut
            // and needs no second Read more. A length limit, not initial state, so it holds
            // when the AI view turns on after the first render.
            maxLength={canCollapseAiReview ? Number.POSITIVE_INFINITY : undefined}
          />
        </div>

        {!hideActions && (
          <div className="-ml-1.5 mt-4">
            <FeedItemActions
              metrics={{ votes: comment.score, comments: comment.childrenCount }}
              userVote={comment.userVote}
              feedContentType="COMMENT"
              votableEntityId={comment.id}
              relatedDocumentId={relatedDocumentId}
              relatedDocumentContentType={contentType}
              relatedDocumentTopics={work?.topics}
              actionLabels={{ comment: 'Reply' }}
              onComment={onReply && (() => executeAuthenticatedAction(onReply))}
              onTip={canTip ? () => setIsTipModalOpen(true) : undefined}
              tips={comment.tips}
              awardedBountyAmount={comment.awardedBountyAmount}
              hideMoreMenu
              variant="inline"
            />
          </div>
        )}

        {children}
      </div>

      {canTip && (
        <TipContentModal
          isOpen={isTipModalOpen}
          onClose={() => setIsTipModalOpen(false)}
          contentId={comment.id}
          feedContentType="COMMENT"
          recipientName={createdBy.fullName}
          recipientImage={createdBy.authorProfile?.profileImage}
          pointDecisions={tipDecisions}
        />
      )}

      {isFlagOpen && contentToFlag && (
        <FlagContentModal
          isOpen={isFlagOpen}
          onClose={closeFlagModal}
          documentId={contentToFlag.documentId}
          workType={contentToFlag.contentType}
          commentId={contentToFlag.commentId}
        />
      )}
    </div>
  );
};
