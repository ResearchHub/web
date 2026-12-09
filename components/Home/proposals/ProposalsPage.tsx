'use client';

import { useState } from 'react';
import { IncludePrivateProposalsControl } from '@/components/Funding/IncludePrivateProposalsControl';
import { useUser } from '@/contexts/UserContext';
import { isHubEditorOrModerator } from '@/utils/permissions';
import { ListHeading, ShowMoreButton, SortButtons } from '../ListControls';
import { useFeedPages } from '../useFeedPages';
import { useSeenOnce } from '../useSeenOnce';
import { ProposalGrid } from './ProposalGrid';
import { PROPOSAL_SORTS, type ProposalSort } from './useOpenProposals';

/**
 * /proposals, where the homepage's See all proposals leads: the
 * homepage's Proposals with its sorts, the same cards in the same two
 * columns, a page at a time, then the proposals that reached their goal,
 * newest first. The funded ones load once their section comes near the
 * screen. A moderator who asked to (`includePrivate`, from the shield menu)
 * also sees private proposals.
 */
export function ProposalsPage({ includePrivate = false }: { readonly includePrivate?: boolean }) {
  const { user } = useUser();
  const isModerator = isHubEditorOrModerator(user);
  // Left out unless asked for, so the query stays the one the feed caches.
  const privateToo = isModerator && includePrivate ? { includePrivate: true } : {};
  const [sort, setSort] = useState<ProposalSort>('best');
  const open = useFeedPages({
    endpoint: 'funding_feed',
    contentType: 'PREREGISTRATION',
    fundraiseStatus: 'OPEN',
    ordering: sort,
    ...privateToo,
  });
  const [fundedNear, setFundedNear] = useState(false);
  const fundedRef = useSeenOnce<HTMLElement>(() => setFundedNear(true), '400px 0px');
  // The feed's CLOSED is the proposals that reached their goal.
  const funded = useFeedPages(
    {
      endpoint: 'funding_feed',
      contentType: 'PREREGISTRATION',
      fundraiseStatus: 'CLOSED',
      ordering: 'newest',
      ...privateToo,
    },
    fundedNear
  );

  return (
    <>
      <section aria-labelledby="fund-proposals">
        <ListHeading
          level="h1"
          id="fund-proposals"
          title="Proposals"
          sorts={
            <div className="flex items-center gap-2">
              <SortButtons
                label="Sort proposals"
                options={PROPOSAL_SORTS}
                value={sort}
                onChange={setSort}
              />
              {isModerator && <IncludePrivateProposalsControl />}
            </div>
          }
        />
        <ProposalGrid proposals={open} page="fund" />
        <ShowMoreButton
          hasMore={open.hasMore}
          isLoadingMore={open.isLoadingMore}
          onClick={open.loadMore}
        />
      </section>

      <section
        ref={fundedRef}
        aria-labelledby="fund-funded-proposals"
        className="mt-14 tablet:!mt-16"
      >
        <ListHeading id="fund-funded-proposals" title="Funded proposals" />
        <ProposalGrid proposals={funded} page="fund" empty="No funded proposals yet." />
        <ShowMoreButton
          hasMore={funded.hasMore}
          isLoadingMore={funded.isLoadingMore}
          onClick={funded.loadMore}
        />
      </section>
    </>
  );
}
