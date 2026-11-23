'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { PillTabs } from '@/components/ui/PillTabs';
import { cn } from '@/utils/styles';
import { HomePromptBox } from '../HomePromptBox';
import { usd } from '../OpenFundingCard';
import type { OpenFunding } from '../useOpenFunding';
import { AUDIENCES, HERO_TITLE } from './heroParts';
import { openFundingTotals } from './openFundingTotals';

type Side = 'fund' | 'apply';

const TABS = [
  { id: 'fund', label: 'Fund research', icon: AUDIENCES.funders.icon },
  { id: 'apply', label: 'Get funded', icon: AUDIENCES.scientists.icon },
];

/** What is open, in the prompt box's place, for a scientist. */
function OpenNow({ openFunding }: { readonly openFunding: OpenFunding }) {
  const totals = openFundingTotals(openFunding.entries);
  const counted = !openFunding.isLoading && totals.rfps > 0;
  return (
    <div className="flex min-h-[125px] flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white px-4 py-4 tablet:!px-5">
      <div className="min-w-0">
        {counted ? (
          <>
            <p className="text-[24px] font-semibold leading-none tracking-tight text-gray-900">
              {usd(totals.usd)}
            </p>
            <p className="mt-1.5 text-[13.5px] text-gray-500">
              open across {totals.rfps} funding opportunities
            </p>
          </>
        ) : (
          <p className="text-[15px] text-gray-600">Send a proposal to an open RFP.</p>
        )}
      </div>
      <Link
        href="#open"
        className={cn(buttonVariants(), 'h-10 gap-2 rounded-xl px-4 text-[14.5px] font-semibold')}
      >
        Browse open funding
        <ArrowDown className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
}

/** Fund or apply: the question, then a choice of side; each side gets one box. */
export function HeroToggle({ openFunding }: { readonly openFunding: OpenFunding }) {
  const [side, setSide] = useState<Side>('fund');
  return (
    <div>
      <h1 className={HERO_TITLE}>
        What should science <em className="text-primary-600">find out next?</em>
      </h1>
      <PillTabs
        tabs={TABS}
        activeTab={side}
        onTabChange={(id) => setSide(id as Side)}
        size="lg"
        className="mb-3 mt-4"
      />
      {side === 'fund' ? (
        <HomePromptBox label="Describe a question to fund" />
      ) : (
        <OpenNow openFunding={openFunding} />
      )}
    </div>
  );
}
