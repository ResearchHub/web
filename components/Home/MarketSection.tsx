'use client';

import { type ReactNode, useState } from 'react';
import { useCachedState } from '@/hooks/useCachedState';
import { type HomeSection, useHomeAnalytics } from './homeAnalytics';
import { ListHeading, SortButtons } from './ListControls';
import { OpenFundingGrid, RFP_SORTS, type RfpSort } from './OpenFundingGrid';
import type { OpenFunding } from './useOpenFunding';
import { useSeenOnce } from './useSeenOnce';
import { ProposalGrid } from './proposals/ProposalGrid';
import { PROPOSAL_SORTS, type ProposalSort, useOpenProposals } from './proposals/useOpenProposals';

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
  const [rfpSort, setRfpSort] = useCachedState<RfpSort>('home:rfp-sort', 'newest');
  const [proposalSort, setProposalSort] = useCachedState<ProposalSort>(
    'home:proposal-sort',
    'best'
  );
  const [proposalsNear, setProposalsNear] = useState(false);
  const proposalsRef = useSeenOnce<HTMLElement>(() => setProposalsNear(true), '400px 0px');
  const proposals = useOpenProposals(proposalSort, proposalsNear);

  return (
    <>
      <section aria-labelledby="home-rfps" id="open" className="scroll-mt-6">
        <SectionHeading
          id="home-rfps"
          title="Open RFPs"
          section="open_funding"
          sorts={
            <SortButtons
              label="Sort RFPs"
              options={RFP_SORTS}
              value={rfpSort}
              onChange={(key) => {
                setRfpSort(key);
                analytics.sortChanged('rfps', key);
              }}
            />
          }
        />
        <OpenFundingGrid openFunding={openFunding} sort={rfpSort} />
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
            <SortButtons
              label="Sort proposals"
              options={PROPOSAL_SORTS}
              value={proposalSort}
              onChange={(key) => {
                setProposalSort(key);
                analytics.sortChanged('proposals', key);
              }}
            />
          }
        />
        <ProposalGrid proposals={proposals} />
      </section>
    </>
  );
}
