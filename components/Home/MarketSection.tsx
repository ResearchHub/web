'use client';

import { type ReactNode, useState } from 'react';
import { cn } from '@/utils/styles';
import { type HomeSection, useHomeAnalytics } from './homeAnalytics';
import { OpenFundingGrid, RFP_SORTS, type RfpSort } from './OpenFundingGrid';
import type { OpenFunding } from './useOpenFunding';
import { useSeenOnce } from './useSeenOnce';
import { ProposalGrid } from './proposals/ProposalGrid';
import { PROPOSAL_SORTS, type ProposalSort, useOpenProposals } from './proposals/useOpenProposals';

/** A quiet row of sort buttons, the picked one on a grey chip. */
function SortButtons<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly { readonly key: K; readonly label: string }[];
  readonly value: K;
  readonly onChange: (key: K) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-ml-2 flex flex-wrap items-center gap-0.5 tablet:!ml-0"
    >
      {options.map(({ key, label: optionLabel }) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            'rounded-md px-2 py-1 text-[13px] font-medium transition-colors',
            value === key ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-900'
          )}
        >
          {optionLabel}
        </button>
      ))}
    </div>
  );
}

/**
 * A list's heading: a bold title on a black rule as wide as the list, and the
 * list's sort buttons on the right (under the title on phones). Reports the
 * section seen once the title is wholly on screen.
 */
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
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-gray-900 pb-4">
      <h2
        ref={ref}
        id={id}
        className="min-w-0 text-[26px] font-semibold leading-tight tracking-[-0.025em] text-gray-900 tablet:!text-[30px]"
      >
        {title}
      </h2>
      {sorts}
    </div>
  );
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
  const [rfpSort, setRfpSort] = useState<RfpSort>('newest');
  const [proposalSort, setProposalSort] = useState<ProposalSort>('best');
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
