'use client';

import { useState } from 'react';
import { cn } from '@/utils/styles';
import { OpenFundingGrid } from '../OpenFundingGrid';
import type { OpenFunding } from '../useOpenFunding';
import { ProposalGrid } from './ProposalGrid';
import type { OpenProposals } from './useOpenProposals';

type Tab = 'rfps' | 'proposals';

const TABS: readonly { readonly key: Tab; readonly label: string; readonly line: string }[] = [
  {
    key: 'rfps',
    label: 'Open RFPs',
    line: 'Questions funders posted. Give to one, or apply if you’re a scientist.',
  },
  {
    key: 'proposals',
    label: 'Proposals',
    line: 'Scientists’ own plans, looking for funders. Give to one directly.',
  },
];

function TabHeading({
  tab,
  onChange,
}: {
  readonly tab: Tab;
  readonly onChange: (tab: Tab) => void;
}) {
  return (
    <div>
      <h2 id="home-open" className="sr-only">
        Open funding
      </h2>
      <div role="tablist" aria-label="Open funding" className="flex items-baseline gap-5">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => onChange(key)}
            className={cn(
              'font-serif text-2xl font-medium leading-[1.1] tracking-tight transition-colors tablet:!text-[27px]',
              tab === key ? 'text-gray-900' : 'text-gray-300 hover:text-gray-500'
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-[3px] text-[13.5px] text-gray-500">
        {TABS.find(({ key }) => key === tab)!.line}
      </p>
    </div>
  );
}

/** Open RFPs and proposals raising now, one at a time under two tabs. */
export function FundingTabs({
  openFunding,
  proposals,
}: {
  readonly openFunding: OpenFunding;
  readonly proposals: OpenProposals;
}) {
  const [tab, setTab] = useState<Tab>('rfps');
  const heading = <TabHeading tab={tab} onChange={setTab} />;

  if (tab === 'rfps') return <OpenFundingGrid openFunding={openFunding} heading={heading} />;
  return (
    <section aria-labelledby="home-open" id="open">
      <div className="mb-3.5">{heading}</div>
      <ProposalGrid proposals={proposals} limit={6} />
    </section>
  );
}
