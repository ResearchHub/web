'use client';

import { useMemo, useState } from 'react';
import { IncludePrivateProposalsControl } from '@/components/Funding/IncludePrivateProposalsControl';
import { isUnderfundedFoundationRfp } from '@/components/Funding/lib/underfundedFoundationRfp';
import { useUser } from '@/contexts/UserContext';
import { isHubEditorOrModerator } from '@/utils/permissions';
import { ListHeading, ShowMoreButton, SortButtons } from './ListControls';
import { OpenFundingGrid, RFP_SORTS, type RfpSort } from './OpenFundingGrid';
import { type FeedQuery, useFeedPages } from './useFeedPages';
import { useOpenFunding } from './useOpenFunding';
import { useSeenOnce } from './useSeenOnce';

/** RFPs no longer taking proposals, closed or past their deadline, newest first. */
const CLOSED_RFPS: FeedQuery = {
  endpoint: 'grant_feed',
  contentType: 'GRANT',
  status: 'CLOSED',
  ordering: 'newest',
};

/**
 * /fund, where the homepage's See all RFPs leads: the homepage's Open RFPs
 * with its sorts, the same cards in the same two columns, then the closed
 * RFPs, newest first, a page at a time. The closed ones load once their
 * section comes near the screen. A moderator who asked to (`showAllRfps`, from
 * the shield menu) also sees the Foundation's unfunded placeholders.
 */
export function RfpsPage({ showAllRfps = false }: { readonly showAllRfps?: boolean }) {
  const { user } = useUser();
  const isModerator = isHubEditorOrModerator(user);
  const showAll = isModerator && showAllRfps;
  const openFunding = useOpenFunding({ showAll });
  const [sort, setSort] = useState<RfpSort>('newest');
  const [closedNear, setClosedNear] = useState(false);
  const closedRef = useSeenOnce<HTMLElement>(() => setClosedNear(true), '400px 0px');
  const closed = useFeedPages(CLOSED_RFPS, closedNear);
  const closedShown = useMemo(
    () =>
      showAll
        ? closed.entries
        : closed.entries.filter((entry) => !isUnderfundedFoundationRfp(entry)),
    [closed.entries, showAll]
  );

  return (
    <>
      <section aria-labelledby="fund-open-rfps">
        <ListHeading
          level="h1"
          id="fund-open-rfps"
          title="Open RFPs"
          sorts={
            <div className="flex items-center gap-2">
              <SortButtons label="Sort RFPs" options={RFP_SORTS} value={sort} onChange={setSort} />
              {isModerator && <IncludePrivateProposalsControl locked showAllRfpsToggle />}
            </div>
          }
        />
        <OpenFundingGrid openFunding={openFunding} sort={sort} page="fund" />
      </section>

      <section ref={closedRef} aria-labelledby="fund-closed-rfps" className="mt-14 tablet:!mt-16">
        <ListHeading id="fund-closed-rfps" title="Closed RFPs" />
        <OpenFundingGrid
          openFunding={{ entries: closedShown, isLoading: closed.isLoading }}
          sort="newest"
          page="fund"
          empty="No closed RFPs yet."
          coversFirst={false}
        />
        <ShowMoreButton
          hasMore={closed.hasMore}
          isLoadingMore={closed.isLoadingMore}
          onClick={closed.loadMore}
        />
      </section>
    </>
  );
}
