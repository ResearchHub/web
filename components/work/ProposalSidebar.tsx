'use client';

import { useNewKeyInsights } from '@/hooks/useNewKeyInsights';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { AwardProposalCard } from './AwardProposalCard';
import { ProposalKeyInsights } from './KeyInsights/ProposalKeyInsights';
import { ProposalFundingCard } from './ProposalFundingCard';
import { ProposalActivityFeed } from './ProposalActivity/ProposalActivityFeed';
import { ProposalReviewButton } from './ProposalActivity/ProposalReviewButton';

interface ProposalSidebarProps {
  work: Work;
  metadata: WorkMetadata;
  /** The authors' updates, counted from the layout's fetch of them. */
  updatesCount?: number;
  /** When the newest update was posted. */
  latestUpdateDate?: string;
}

/**
 * The proposal page's dock, from 1024px up, the height of the screen: the
 * funding card, with Review under Fund, then everything that
 * happened on the proposal (money given, reviews, comments, updates) in one
 * list. Below 1024px the same list is the Activity tab.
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
  const review = <ProposalReviewButton metadata={metadata} />;

  return (
    <div className="flex h-full flex-col gap-3 pb-4">
      {fundraise && isAward && work.linkedGrant && (
        <AwardProposalCard
          work={work}
          fundraise={fundraise}
          linkedGrant={work.linkedGrant}
          publishedDate={work.publishedDate || work.createdDate}
          updatesCount={updatesCount}
          latestUpdateDate={latestUpdateDate}
          actions={review}
        />
      )}
      {/* Under the hero, its top edge level with the tabs. */}
      {fundraise && !isAward && (
        <div className="shrink-0">
          <ProposalFundingCard
            work={work}
            metadata={metadata}
            fundraise={fundraise}
            updatesCount={updatesCount}
          />
        </div>
      )}
      {!fundraise && review}
      {showNewKeyInsights && (
        <ProposalKeyInsights work={work} bounties={metadata.bounties || []} place="sidebar" />
      )}
      {/* On the page itself, no box: a heading over the list. */}
      <section
        aria-label="Activity on this proposal"
        className="mt-3 flex min-h-[360px] flex-1 flex-col overflow-hidden"
      >
        <h2 className="pb-2 text-[15px] font-semibold text-gray-900">Activity</h2>
        <ProposalActivityFeed work={work} metadata={metadata} flush className="flex-1" />
      </section>
    </div>
  );
}
