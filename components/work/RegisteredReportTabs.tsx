'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Tabs, type Tab } from '@/components/ui/Tabs';
import type { PeerReview } from '@/types/work';
import { buildRegisteredReportUrl } from '@/utils/registeredReportRoute';
import { cn } from '@/utils/styles';
import { TabFaces, reviewerFaces } from './TabFaces';

interface RegisteredReportTabsProps {
  reportId: number;
  slug: string;
  hasSourceProposal: boolean;
  /** The funded proposal's assessed reviews, which the Reviews tab lists. */
  peerReviews: PeerReview[];
  updateCount: number;
}

/**
 * Report, Reviews and Updates over the reading column, stuck to the top as it
 * scrolls, as a proposal's tabs are. Reviews and Updates are the funded
 * proposal's, so they show only when the reader can open it. Each tab is its
 * own address.
 */
export function RegisteredReportTabs({
  reportId,
  slug,
  hasSourceProposal,
  peerReviews,
  updateCount,
}: Readonly<RegisteredReportTabsProps>) {
  const pathname = usePathname();
  const router = useRouter();
  const reportHref = buildRegisteredReportUrl(reportId, slug);
  const activeTab = pathname.endsWith('/updates')
    ? 'updates'
    : pathname.endsWith('/reviews')
      ? 'reviews'
      : 'report';

  useEffect(() => {
    if (!hasSourceProposal) return;

    router.prefetch(`${reportHref}/updates`);
    router.prefetch(`${reportHref}/reviews`);
  }, [hasSourceProposal, reportHref, router]);

  const tabs: Tab[] = [
    { id: 'report', label: 'Report', href: reportHref },
    ...(hasSourceProposal
      ? [
          {
            id: 'reviews',
            label: 'Reviews',
            href: `${reportHref}/reviews`,
            count: peerReviews.length,
            after: <TabFaces faces={reviewerFaces(peerReviews)} />,
          },
          { id: 'updates', label: 'Updates', href: `${reportHref}/updates`, count: updateCount },
        ]
      : []),
  ];

  return (
    <div
      className={cn(
        'sticky z-20 -mx-4 mt-1 bg-white px-4 transition-[top] duration-300 tablet:!mx-0 tablet:!mt-4 tablet:!px-0',
        // As ProposalTabs: under the phone top bar while it shows, at the very
        // top once it slides away, and at the top from tablet up.
        'top-0 group-data-[top-bar-hidden]/shell:top-[calc(var(--top-bar-height)*-1)]',
        'tablet:!top-0'
      )}
    >
      <Tabs variant="page" activeTab={activeTab} onTabChange={() => {}} tabs={tabs} />
    </div>
  );
}
