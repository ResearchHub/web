'use client';

import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { AwardProposalCard } from './AwardProposalCard';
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
      {fundraise && !isAward && (
        <ProposalFundingCard
          fundraise={fundraise}
          updatesCount={updatesCount}
          registeredReportId={work.registeredReportId}
          actions={review}
        />
      )}
      {!fundraise && review}
      <section
        aria-label="Activity on this proposal"
        className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
      >
        <h2 className="px-4 pb-2.5 pt-3.5 text-[15px] font-semibold text-gray-900">Activity</h2>
        <ProposalActivityFeed work={work} metadata={metadata} className="flex-1" />
      </section>
    </div>
  );
}
