'use client';

import { Avatar } from '@/components/ui/Avatar';
import { useUser } from '@/contexts/UserContext';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import { PenLine, Star, User as UserIcon } from 'lucide-react';
import { CommentType } from '@/types/comment';
import type { CommentEditorProps } from './CommentEditor';

/** Whether an editor opens as this box: a new comment does, until the writer presses it. */
export const startsCollapsed = ({
  isReadOnly,
  editing,
  autoFocus,
  initialContent,
}: Pick<CommentEditorProps, 'isReadOnly' | 'editing' | 'autoFocus' | 'initialContent'>) =>
  !isReadOnly && !editing && !autoFocus && !initialContent;

interface CollapsedCommentEditorProps {
  commentType?: CommentType;
  onExpand: () => void;
  showStars?: boolean;
}

export const CollapsedCommentEditor = ({
  commentType,
  onExpand,
  showStars = true,
}: CollapsedCommentEditorProps) => {
  const { user: reader } = useUser();
  const user = useIsHydrated() ? reader : null;
  const authorProfile = user?.authorProfile;
  const isReview = commentType === 'REVIEW';
  const isAuthorUpdate = commentType === 'AUTHOR_UPDATE';
  const placeholder = isReview
    ? 'Write a peer review…'
    : isAuthorUpdate
      ? 'Post an update…'
      : 'Write a comment…';

  return (
    <div className="flex items-center gap-2">
      {authorProfile ? (
        <Avatar src={authorProfile.profileImage} alt={authorProfile.fullName} size="md" />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-200">
          <UserIcon className="h-5 w-5 text-gray-500" />
        </div>
      )}
      <button
        type="button"
        onClick={onExpand}
        className="group flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full border border-gray-400 px-4 text-left transition-colors hover:border-gray-600 hover:bg-gray-50"
        data-testid="comment-editor-collapsed"
      >
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <span className="text-sm text-gray-600 group-hover:text-gray-800 truncate">
            {user ? placeholder : `Sign in to ${placeholder.toLowerCase()}`}
          </span>
          {isReview && showStars && (
            <div className="flex items-center gap-0.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className="h-3.5 w-3.5 text-gray-300" />
              ))}
            </div>
          )}
        </div>
        <PenLine className="h-4 w-4 text-gray-500" />
      </button>
    </div>
  );
};
