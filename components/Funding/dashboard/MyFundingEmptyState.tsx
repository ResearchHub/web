'use client';

import { DashboardSection, SeeAllButton } from '@/components/Funding/dashboard/DashboardSection';
import { DraftsCarousel } from '@/components/Funding/dashboard/DraftsCarousel';
import { UpNext } from '@/components/Funding/dashboard/UpNext';
import { STARTER_UP_NEXT } from '@/components/Funding/dashboard/lib/myFundingModel';
import { CardGridSkeleton } from '@/components/Home/OpenFundingCard';
import { OpenFundingGrid } from '@/components/Home/OpenFundingGrid';
import { ProposalGrid } from '@/components/Home/proposals/ProposalGrid';
import { useOpenFunding } from '@/hooks/useOpenFunding';
import type { Note } from '@/types/note';

/** One row of the homepage's two-column grid per list. */
const SAMPLE_SIZE = 2;

/** These samples are not re-sorted or reloaded after a contribution. */
const noRefresh = () => {};

interface MyFundingEmptyStateProps {
  /** The user's drafts. The same carousel the overview shows once they have activity. */
  readonly drafts?: readonly Note[];
}

/**
 * My Funding before the user has done anything: their drafts, if they have
 * started one, then proposals and RFPs open right now to start from, on the
 * homepage's cards in its two-column grid, Contribute and Apply included.
 */
export function MyFundingEmptyState({ drafts = [] }: MyFundingEmptyStateProps) {
  const { proposals, rfps, isLoading } = useOpenFunding(SAMPLE_SIZE);

  return (
    <div className="mb-6 space-y-12">
      <DraftsCarousel drafts={drafts} />
      {isLoading ? (
        <EmptyStateSkeleton />
      ) : (
        <>
          <UpNext items={STARTER_UP_NEXT} />
          {proposals.length > 0 && (
            <DashboardSection
              title="Raising now"
              action={<SeeAllButton href="/proposals">All proposals</SeeAllButton>}
            >
              <ProposalGrid
                page="my_funding"
                proposals={{
                  entries: proposals,
                  isLoading: false,
                  isSorting: false,
                  refresh: noRefresh,
                }}
              />
            </DashboardSection>
          )}
          {rfps.length > 0 && (
            <DashboardSection
              title="RFPs looking for proposals"
              action={<SeeAllButton href="/fund">All open RFPs</SeeAllButton>}
            >
              <OpenFundingGrid
                page="my_funding"
                openFunding={{ entries: rfps, isLoading: false }}
                sort="newest"
              />
            </DashboardSection>
          )}
        </>
      )}
    </div>
  );
}

/** The rest of the empty state while the samples load: Up next, then a row of cards per list. */
function EmptyStateSkeleton() {
  return (
    <div className="space-y-12" aria-hidden="true">
      <div className="animate-pulse">
        <div className="h-5 w-20 rounded bg-gray-200" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="h-[148px] rounded-xl bg-gray-100" />
          <div className="h-[148px] rounded-xl bg-gray-100" />
        </div>
      </div>
      {[0, 1].map((section) => (
        <div key={section}>
          <div className="mb-4 h-6 w-48 animate-pulse rounded bg-gray-200" />
          <CardGridSkeleton count={SAMPLE_SIZE} />
        </div>
      ))}
    </div>
  );
}
