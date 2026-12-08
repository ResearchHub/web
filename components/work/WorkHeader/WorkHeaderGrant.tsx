'use client';

import { type ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Work } from '@/types/work';
import { WorkMetadata } from '@/services/metadata.service';
import { useGrantPage } from '@/components/Funding/GrantPageContext';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { useFundPanel } from '@/components/Funding/FundPanelContext';
import { RfpPoolContributePanel } from '@/components/Funding/RfpPoolContributePanel';
import { CoverBadge } from '@/components/work/WorkCover';
import type { FundingPool } from '@/types/grant';
import { WorkHeader } from './WorkHeader';
import { PendingReviewBadge } from './PendingReviewBadge';

interface WorkHeaderGrantProps {
  work: Work;
  metadata: WorkMetadata;
  preTitle?: ReactNode;
}

/**
 * The RFP page's cover. The tabs, byline and pool card live in the page
 * beneath it; this keeps the Add to pool panel the pool card opens. Apply
 * goes to the workspace instead.
 */
export function WorkHeaderGrant({ work, metadata, preTitle }: WorkHeaderGrantProps) {
  const router = useRouter();
  const {
    organization,
    organizationProfile,
    isPending,
    isActive,
    fundingPool,
    setFundingPool,
    fundingMechanism,
  } = useGrantPage();
  const { isFundPanelOpen, resume, closeFundPanel } = useFundPanel();
  const isPrize = isAwardMechanism(fundingMechanism);

  // The panel stays open on its "Added to the pool" screen; the page behind it
  // catches up with the new pool.
  const handleContributeSuccess = useCallback(
    (updatedPool?: FundingPool) => {
      if (updatedPool) setFundingPool(updatedPool);
      router.refresh();
    },
    [router, setFundingPool]
  );

  const badges = isPending ? (
    <PendingReviewBadge />
  ) : !isActive ? (
    <CoverBadge>Closed</CoverBadge>
  ) : null;

  return (
    <>
      <WorkHeader
        work={work}
        metadata={metadata}
        preTitle={preTitle}
        hideVoteWidget
        // The top bar already says it's an RFP; the cover names who funds it.
        cover={{
          imageUrl: work.image,
          eyebrow: organization,
          eyebrowFace: organization
            ? { name: organization, image: organizationProfile?.profileImage }
            : undefined,
          badges,
        }}
        // Its phone page has the pool (byline, action bar) and the activity
        // (Activity tab) already.
        hideInsightsButton
      />

      {fundingPool?.status === 'OPEN' && (
        <RfpPoolContributePanel
          isOpen={isFundPanelOpen}
          resume={resume}
          onClose={closeFundPanel}
          onContributeSuccess={handleContributeSuccess}
          fundingPool={fundingPool}
          title={work.title}
          imageUrl={work.image}
          organization={organization}
          isPrize={isPrize}
        />
      )}
    </>
  );
}
