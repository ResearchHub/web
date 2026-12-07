'use client';

import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { AwardProposalCard } from './AwardProposalCard';
import { LinkedRfpCard } from './LinkedRfpCard';
import { ProposalFundingCard } from './ProposalFundingCard';
import { ProposalKeyInsights } from './KeyInsights/ProposalKeyInsights';
import { ProposalReviewsCard } from './ProposalReviewsCard';
import { AiPeerReviewSection } from './components/AiPeerReviewSection';
import { useNewKeyInsights } from '@/hooks/useNewKeyInsights';
import { NonprofitSection } from './components/NonprofitSection';

interface ProposalSidebarProps {
  work: Work;
  metadata: WorkMetadata;
  /** The authors' updates, counted from the layout's fetch of them. */
  updatesCount?: number;
  /** When the newest update was posted. */
  latestUpdateDate?: string;
}

/**
 * The proposal page's right sidebar, in the RFP sidebar's style: the funding
 * card, the RFP it answers, who reviewed it, then the AI's key insights and the
 * nonprofit the money goes to, where it has them. With the new key insights, the
 * Proposal tab has them at the top instead of here.
 */
export function ProposalSidebar({
  work,
  metadata,
  updatesCount,
  latestUpdateDate,
}: ProposalSidebarProps) {
  const fundraise = metadata.fundraising;
  const isAward = isAwardMechanism(work.linkedGrant?.fundingMechanism);
  const showNewKeyInsights = useNewKeyInsights(work.aiPeerReview);

  return (
    <div className="flex flex-col gap-3">
      {fundraise && isAward && work.linkedGrant && (
        <AwardProposalCard
          work={work}
          fundraise={fundraise}
          linkedGrant={work.linkedGrant}
          publishedDate={work.publishedDate || work.createdDate}
          updatesCount={updatesCount}
          latestUpdateDate={latestUpdateDate}
        />
      )}
      {fundraise && !isAward && <ProposalFundingCard fundraise={fundraise} />}
      <LinkedRfpCard work={work} />
      <ProposalReviewsCard work={work} />
      {showNewKeyInsights ? (
        <ProposalKeyInsights work={work} bounties={metadata.bounties || []} place="sidebar" />
      ) : (
        <AiPeerReviewSection aiPeerReview={work.aiPeerReview} />
      )}
      {fundraise && <NonprofitSection fundraiseId={fundraise.id} />}
    </div>
  );
}
