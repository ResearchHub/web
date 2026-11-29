'use client';

import { useState } from 'react';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/utils/styles';
import { type HomeTab, useHomeAnalytics } from './homeAnalytics';
import { OpenFundingGrid, RFP_SORTS, type RfpSort } from './OpenFundingGrid';
import type { OpenFunding } from './useOpenFunding';
import { useSeenOnce } from './useSeenOnce';
import { ProposalGrid } from './proposals/ProposalGrid';
import { PROPOSAL_SORTS, type ProposalSort, useOpenProposals } from './proposals/useOpenProposals';

const TABS = [
  { id: 'rfps', label: 'RFPs' },
  { id: 'proposals', label: 'Proposals' },
];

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
 * Both sides of the market under the hero, one tab each: RFPs (funders
 * asking, scientists apply; closed ones last) and proposals raising now
 * (scientists asking, funders give). Each tab keeps its own order. RFPs are
 * all loaded and sorted here; proposals are sorted by the server and load when
 * their tab is opened.
 */
export function MarketSection({ openFunding }: { readonly openFunding: OpenFunding }) {
  const analytics = useHomeAnalytics();
  const [tab, setTab] = useState<HomeTab>('rfps');
  const [rfpSort, setRfpSort] = useState<RfpSort>('newest');
  const [proposalSort, setProposalSort] = useState<ProposalSort>('best');
  // Proposals load when their tab first opens. From then on both tabs stay
  // mounted, so switching back is instant and keeps totals a contribution moved.
  const [proposalsOpened, setProposalsOpened] = useState(false);
  const showProposals = proposalsOpened || tab === 'proposals';
  const proposals = useOpenProposals(proposalSort, showProposals);
  const headingRef = useSeenOnce<HTMLDivElement>(() => analytics.sectionViewed('open_funding'));

  const switchTab = (id: string) => {
    const next = id as HomeTab;
    if (next === tab) return;
    if (next === 'proposals') setProposalsOpened(true);
    setTab(next);
    analytics.tabSwitched(next);
  };

  return (
    <section aria-labelledby="home-market" id="open" className="scroll-mt-6">
      <h2 id="home-market" className="sr-only">
        RFPs and proposals
      </h2>
      <div ref={headingRef}>
        <Tabs variant="page" tabs={TABS} activeTab={tab} onTabChange={switchTab} />
      </div>

      <div className="mb-4 mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {tab === 'proposals' && (
          <p className="text-[13.5px] text-gray-500">
            Scientists’ own plans, looking for funders. Give to one directly.
          </p>
        )}
        <div className="tablet:!ml-auto">
          {tab === 'rfps' ? (
            <SortButtons
              label="Sort RFPs"
              options={RFP_SORTS}
              value={rfpSort}
              onChange={(key) => {
                setRfpSort(key);
                analytics.sortChanged('rfps', key);
              }}
            />
          ) : (
            <SortButtons
              label="Sort proposals"
              options={PROPOSAL_SORTS}
              value={proposalSort}
              onChange={(key) => {
                setProposalSort(key);
                analytics.sortChanged('proposals', key);
              }}
            />
          )}
        </div>
      </div>

      <div hidden={tab !== 'rfps'}>
        <OpenFundingGrid openFunding={openFunding} sort={rfpSort} />
      </div>
      {showProposals && (
        <div hidden={tab !== 'proposals'}>
          <ProposalGrid proposals={proposals} />
        </div>
      )}
    </section>
  );
}
