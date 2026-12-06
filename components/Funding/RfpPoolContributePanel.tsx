'use client';

import type { FundPanelResume } from '@/components/Funding/FundPanelContext';
import { ContributeToFundraiseModal } from '@/components/modals/ContributeToFundraiseModal';
import { WorkCoverCard } from '@/components/work/WorkCoverCard';
import type { FundingPool } from '@/types/grant';

interface RfpPoolContributePanelProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /** An open pool: the panel adds to it. */
  readonly fundingPool: FundingPool;
  readonly title: string;
  readonly imageUrl?: string | null;
  /** Who funds the RFP, for the cover's eyebrow and the success line. */
  readonly organization?: string;
  /** A prize RFP: its pool is the prize. */
  readonly isPrize: boolean;
  /** The panel stays open on its "Added to the pool" screen; the page behind catches up. */
  readonly onContributeSuccess?: (updatedPool?: FundingPool) => void;
  /** Opens on this method and amount, e.g. back from connecting Endaoment. */
  readonly resume?: FundPanelResume | null;
}

/**
 * Adding to an RFP's pool, in the side panel, opened on the RFP's cover. The
 * RFP page's Add to pool and the homepage cards' Contribute open this.
 */
export function RfpPoolContributePanel({
  isOpen,
  onClose,
  fundingPool,
  title,
  imageUrl,
  organization,
  isPrize,
  onContributeSuccess,
  resume,
}: RfpPoolContributePanelProps) {
  const eyebrow = organization ? `RFP · ${organization}` : 'RFP';

  return (
    <ContributeToFundraiseModal
      mode="fundingPool"
      isOpen={isOpen}
      resume={resume}
      onClose={onClose}
      onContributeSuccess={onContributeSuccess}
      fundingPool={fundingPool}
      proposalTitle={title}
      variant="panel"
      topContent={
        <WorkCoverCard title={title} eyebrow={eyebrow} imageUrl={imageUrl ?? undefined} />
      }
      isAward={isPrize}
      successText={`Every dollar in the pool goes to the proposals ${
        organization || 'the funder'
      } ${isPrize ? 'awards' : 'picks'}.`}
    />
  );
}
