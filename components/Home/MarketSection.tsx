'use client';

import { type ReactNode, useState } from 'react';
import { useCachedState } from '@/hooks/useCachedState';
import { type HomeSection, useHomeAnalytics } from './homeAnalytics';
import { ListHeading, SortButtons } from './ListControls';
import { HOME_RFP_SORTS, type HomeRfpSort, OpenFundingGrid } from './OpenFundingGrid';
import { type OpenFunding, useFeaturedRfps } from './useOpenFunding';
import { useSeenOnce } from './useSeenOnce';
import { ProposalGrid } from './proposals/ProposalGrid';
import {
  HOME_PROPOSAL_SORTS,
  type ProposalSort,
  useOpenProposals,
} from './proposals/useOpenProposals';

/** A homepage list's heading, reporting the section seen once the title is wholly on screen. */
function SectionHeading({
  id,
  title,
  section,
  sorts,
}: {
  readonly id: string;
  readonly title: string;
  readonly section: HomeSection;
  readonly sorts: ReactNode;
}) {
  const analytics = useHomeAnalytics();
  const ref = useSeenOnce<HTMLHeadingElement>(() => analytics.sectionViewed(section));
  return <ListHeading id={id} title={title} sorts={sorts} headingRef={ref} />;
}

/**
 * Both sides of the market under the hero, one section each: open requests
 * for proposals (funders asking, scientists apply), then proposals raising now
 * (scientists asking, funders give). RFPs are all loaded and sorted here.
 * Proposals are sorted by the server and load once their section comes near
 * the screen, not with the page.
 */
export function MarketSection({ openFunding }: { readonly openFunding: OpenFunding }) {
  const analytics = useHomeAnalytics();
  // Back to the homepage keeps the orders picked.
  // Both lists open on Featured: the moderators' picks, in their order.
  const [rfpSort, setRfpSort] = useCachedState<HomeRfpSort>('home:rfp-sort', 'featured');
  const [proposalSort, setProposalSort] = useCachedState<ProposalSort>(
    'home:proposal-sort',
    'featured'
  );
  const featuredRfps = useFeaturedRfps();
  // Nothing featured: no Featured option, and the list shows Newest as before.
  const noFeaturedRfps = !featuredRfps.isLoading && featuredRfps.entries.length === 0;
  const shownRfpSort = rfpSort === 'featured' && noFeaturedRfps ? 'newest' : rfpSort;
  const rfpSorts = noFeaturedRfps
    ? HOME_RFP_SORTS.filter((option) => option.key !== 'featured')
    : HOME_RFP_SORTS;
  const [proposalsNear, setProposalsNear] = useState(false);
  const proposalsRef = useSeenOnce<HTMLElement>(() => setProposalsNear(true), '400px 0px');
  const proposals = useOpenProposals(proposalSort, proposalsNear);
  // Until Featured is known to have items or not, no sorts: the grid shows its
  // skeleton, then the sorts appear once, with Featured or without it.
  const rfpSortsReady = !featuredRfps.isLoading;
  const proposalSortsReady = proposalSort !== 'featured' || proposals.featuredKnown;
  const proposalSorts = proposals.featuredEmpty
    ? HOME_PROPOSAL_SORTS.filter((option) => option.key !== 'featured')
    : HOME_PROPOSAL_SORTS;

  return (
    <>
      <section aria-labelledby="home-rfps" id="open" className="scroll-mt-6">
        <SectionHeading
          id="home-rfps"
          title="Open RFPs"
          section="open_funding"
          sorts={
            rfpSortsReady && (
              <SortButtons
                label="Sort RFPs"
                options={rfpSorts}
                value={shownRfpSort}
                onChange={(key) => {
                  setRfpSort(key);
                  analytics.sortChanged('rfps', key);
                }}
              />
            )
          }
        />
        {shownRfpSort === 'featured' ? (
          // Already in the moderators' order: the grid must not sort it again.
          <OpenFundingGrid openFunding={featuredRfps} sort="newest" />
        ) : (
          <OpenFundingGrid openFunding={openFunding} sort={shownRfpSort} />
        )}
      </section>

      <section
        ref={proposalsRef}
        aria-labelledby="home-proposals"
        className="mt-14 scroll-mt-6 tablet:!mt-16"
      >
        <SectionHeading
          id="home-proposals"
          title="Proposals"
          section="proposals"
          sorts={
            proposalSortsReady && (
              <SortButtons
                label="Sort proposals"
                options={proposalSorts}
                value={proposals.sort}
                onChange={(key) => {
                  setProposalSort(key);
                  analytics.sortChanged('proposals', key);
                }}
              />
            )
          }
        />
        <ProposalGrid proposals={proposals} />
      </section>
    </>
  );
}
