'use client';

import { usePeerReviewReward } from '@/components/Bounty/lib/usePeerReviewReward';
import type { WorkMetadata } from '@/services/metadata.service';
import { cn } from '@/utils/styles';
import { useProposalDiscussion } from './ProposalDiscussion';

/**
 * An outlined Review button that opens the Discussion tab at the review editor,
 * naming what a peer review pays while a bounty is open.
 */
export function ProposalReviewButton({
  metadata,
  onNavigate,
  className,
}: {
  metadata: WorkMetadata;
  /** Called before opening the tab, e.g. to close the phone's sheet. */
  onNavigate?: () => void;
  className?: string;
}) {
  const { openDiscussion } = useProposalDiscussion();
  const reviewReward = usePeerReviewReward(metadata.bounties || []);

  return (
    <button
      type="button"
      onClick={() => {
        onNavigate?.();
        openDiscussion({ kind: 'review', write: true });
      }}
      className={cn(
        'flex h-10 w-full items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50',
        className
      )}
    >
      {reviewReward ? `Review for ${reviewReward}` : 'Write a review'}
    </button>
  );
}
