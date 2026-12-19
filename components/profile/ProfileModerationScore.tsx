'use client';

import { Shield } from 'lucide-react';
import { useUserDetailsForModerator } from '@/hooks/useAuthor';
import { cn } from '@/utils/styles';
import { formatRiskScore } from '@/components/profile/riskScoreEvents.utils';

interface ProfileModerationScoreProps {
  readonly userId: string;
  /** Opens the profile's Moderation tab. */
  readonly onOpen: () => void;
}

/**
 * The person's risk score, for moderators, as a button beside the profile
 * photo that opens the Moderation tab.
 */
export function ProfileModerationScore({ userId, onOpen }: ProfileModerationScoreProps) {
  const [{ userDetails, isLoading }] = useUserDetailsForModerator(userId);
  const score = userDetails
    ? formatRiskScore(userDetails.riskScore, userDetails.isSuspended)
    : null;

  return (
    <button
      type="button"
      onClick={onOpen}
      title="Risk score: open Moderation"
      aria-label={
        score
          ? `Risk score ${score.display}${score.hasScore ? `, ${score.label}` : ''}: open Moderation`
          : 'Open Moderation'
      }
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 text-sm text-gray-700 transition-colors hover:bg-gray-50"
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
    </button>
  );
}
