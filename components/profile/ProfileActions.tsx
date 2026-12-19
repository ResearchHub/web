'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { useDeleteAuthor } from '@/hooks/useAuthor';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { ProfileModerationMenu } from './ProfileModerationMenu';

interface ProfileActionsProps {
  readonly authorId: number;
  readonly authorName: string;
  /** The author's own: Edit profile. */
  readonly canEdit: boolean;
  /** A moderator on someone else's profile: Delete author in the Moderation menu. */
  readonly canDelete: boolean;
  readonly onEditClick: () => void;
  /** For moderators: whose risk score to show, and how to open the Moderation tab. */
  readonly moderation?: { readonly userId: string; readonly onOpen: () => void };
}

/**
 * The viewer's actions on a profile, under its photo: Edit profile for the
 * author; for a moderator on someone else's, one Moderation menu showing the
 * risk score, with the Moderation tab and Delete author. Nothing for anyone
 * else.
 */
export function ProfileActions({
  authorId,
  authorName,
  canEdit,
  canDelete,
  onEditClick,
  moderation,
}: ProfileActionsProps) {
  const router = useRouter();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [{ isLoading: isDeleting }, deleteAuthor] = useDeleteAuthor();

  if (!canEdit && !canDelete && !moderation) return null;

  const handleDelete = async () => {
    try {
      await deleteAuthor(authorId);
      toast.success('Author has been deleted');
      router.replace('/');
    } catch {
      toast.error('Failed to delete author');
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-center gap-2">
        {canEdit && (
          <Button onClick={onEditClick} variant="outlined" size="md" className="gap-1.5">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit profile
          </Button>
        )}

        {(moderation || canDelete) && (
          <ProfileModerationMenu
            userId={moderation?.userId}
            onOpenModeration={moderation?.onOpen}
            onDelete={canDelete ? () => setIsConfirmOpen(true) : undefined}
            isDeleting={isDeleting}
          />
        )}
      </div>

      {canDelete && (
        <ConfirmModal
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          onConfirm={handleDelete}
          title="Delete author"
          message={`Are you sure you want to delete ${authorName}? Their profile will be hidden and any linked user account will be deactivated. Related records will be preserved.`}
          confirmText="Delete author"
        />
      )}
    </>
  );
}
