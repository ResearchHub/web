'use client';

import { useState } from 'react';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { useDeleteAuthor } from '@/hooks/useAuthor';
import { Button } from '@/components/ui/Button';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { ProfileModerationScore } from './ProfileModerationScore';

interface ProfileActionsProps {
  readonly authorId: number;
  readonly authorName: string;
  /** The author's own: Edit profile. */
  readonly canEdit: boolean;
  /** A moderator on someone else's profile: the menu with Delete author. */
  readonly canDelete: boolean;
  readonly onEditClick: () => void;
  /** For moderators: whose risk score to show, and how to open the Moderation tab. */
  readonly moderation?: { readonly userId: string; readonly onOpen: () => void };
}

/**
 * The viewer's actions on a profile, beside its photo: Edit profile for the
 * author; for a moderator on someone else's, their risk score (opening the
 * Moderation tab) and a menu with Delete author. Nothing for anyone else.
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
        {moderation && <ProfileModerationScore {...moderation} />}

        {canEdit && (
          <Button onClick={onEditClick} variant="outlined" size="md" className="gap-1.5">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit profile
          </Button>
        )}

        {canDelete && (
          <BaseMenu
            trigger={
              <Button variant="outlined" size="icon" className="h-9 w-9" aria-label="More actions">
                <MoreHorizontal className="h-[18px] w-[18px]" />
              </Button>
            }
            align="end"
          >
            <BaseMenuItem
              onSelect={() => setIsConfirmOpen(true)}
              disabled={isDeleting}
              className="cursor-pointer text-red-600 focus:text-red-700"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {isDeleting ? 'Deleting...' : 'Delete author'}
            </BaseMenuItem>
          </BaseMenu>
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
