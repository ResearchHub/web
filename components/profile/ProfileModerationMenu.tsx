'use client';

import { ChevronDown, Shield, Trash2 } from 'lucide-react';
import { useUserDetailsForModerator } from '@/hooks/useAuthor';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { formatRiskScore } from '@/components/profile/riskScoreEvents.utils';

interface ProfileModerationMenuProps {
  /** Whose risk score to show on the button; none when the author has no user. */
  readonly userId?: string | null;
  /** Opens the profile's Moderation tab. */
  readonly onOpenModeration?: () => void;
  /** Asks to delete the author; the caller confirms first. */
  readonly onDelete?: () => void;
  readonly isDeleting?: boolean;
}

/**
 * A moderator's one menu on someone else's profile. The button shows the
 * person's risk score (or "Moderation" when there is none) and opens a menu
 * with the Moderation tab and Delete author.
 */
export function ProfileModerationMenu({
  userId = null,
  onOpenModeration,
  onDelete,
  isDeleting = false,
}: ProfileModerationMenuProps) {
  const [{ userDetails, isLoading }] = useUserDetailsForModerator(userId);
  const score = userDetails
    ? formatRiskScore(userDetails.riskScore, userDetails.isSuspended)
    : null;

  return (
    <BaseMenu
      align="start"
      trigger={
        <button
          type="button"
          aria-label={
            score
              ? `Moderation: risk score ${score.display}${score.hasScore ? `, ${score.label}` : ''}`
              : 'Moderation'
          }
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 bg-white pl-2.5 pr-2 text-sm text-gray-700 transition-colors hover:bg-gray-50 data-[state=open]:bg-gray-50"
        >
          <Shield className="h-4 w-4 text-gray-500" aria-hidden="true" />
          {isLoading ? (
            <span className="h-3.5 w-10 animate-pulse rounded bg-gray-200" />
          ) : score ? (
            <span className={cn('whitespace-nowrap font-semibold tabular-nums', score.scoreClass)}>
              {score.hasScore ? `${score.display} · ${score.label}` : score.display}
            </span>
          ) : (
            <span className="font-medium">Moderation</span>
          )}
          <ChevronDown className="h-4 w-4 text-gray-400" aria-hidden="true" />
        </button>
      }
    >
      {onOpenModeration && (
        <BaseMenuItem onSelect={onOpenModeration} className="cursor-pointer">
          <Shield className="mr-2 h-4 w-4 text-gray-500" />
          Open Moderation tab
        </BaseMenuItem>
      )}
      {onOpenModeration && onDelete && (
        <div role="separator" className="-mx-1 my-1 h-px bg-gray-100" />
      )}
      {onDelete && (
        <BaseMenuItem
          onSelect={onDelete}
          disabled={isDeleting}
          className="cursor-pointer text-red-600 focus:text-red-700"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          {isDeleting ? 'Deleting...' : 'Delete author'}
        </BaseMenuItem>
      )}
    </BaseMenu>
  );
}
