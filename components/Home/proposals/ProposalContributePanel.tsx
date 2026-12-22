'use client';

import { ContributeToFundraiseModal } from '@/components/modals/ContributeToFundraiseModal';
import { WorkCoverCard } from '@/components/work/WorkCoverCard';
import type { Fundraise } from '@/types/funding';

/** Funding a proposal from its homepage card, in the side panel the RFP cards' Contribute opens. */
export function ProposalContributePanel({
  isOpen,
  onClose,
  fundraise,
  title,
  imageUrl,
  author,
  returnPath,
  onContributeSuccess,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly fundraise: Fundraise;
  readonly title: string;
  readonly imageUrl?: string;
  readonly author?: string;
  /** The proposal's own page, which reopens the panel after a sign-in that leaves this one. */
  readonly returnPath: string;
  readonly onContributeSuccess: () => void;
}) {
  return (
    <ContributeToFundraiseModal
      isOpen={isOpen}
      onClose={onClose}
      onContributeSuccess={onContributeSuccess}
      fundraise={fundraise}
      proposalTitle={title}
      returnPath={returnPath}
      variant="panel"
      topContent={
        <WorkCoverCard
          title={title}
          eyebrow={author ? `Proposal · ${author}` : 'Proposal'}
          imageUrl={imageUrl}
        />
      }
    />
  );
}
