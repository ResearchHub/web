'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { UpNextAction } from '@/components/Funding/dashboard/UpNext';
import {
  STARTER_UP_NEXT,
  type UpNextItem,
} from '@/components/Funding/dashboard/lib/myFundingModel';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { HOME_FUNDER_LINE, HOME_SCIENTIST_LINE } from '../homeCopy';
import { HomePromptBox } from '../HomePromptBox';
import { usd } from '../OpenFundingCard';
import { useHomeAnalytics } from '../homeAnalytics';
import { DafProviderLine } from './DafProviderLine';
import type { OpenFunding } from '../useOpenFunding';
import { openFundingTotals } from './openFundingTotals';
import { type Side, SwitchLink } from './SideSwitch';

/** The same height as the prompt box, so switching sides does not move the page. */
const PANEL_BOX = 'min-h-[125px] rounded-2xl border border-gray-200 bg-white';
const BUTTON =
  'h-10 justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13.5px] font-semibold tablet:!gap-2 tablet:!px-4 tablet:!text-[14.5px]';

const START_A_PROPOSAL: UpNextItem = {
  ...STARTER_UP_NEXT.find((item) => item.draft === 'need_funding')!,
  actionLabel: 'Start a proposal',
};

/** What is open now, and the two ways a scientist goes from here. */
function ScientistBox({ openFunding }: { readonly openFunding: OpenFunding }) {
  const analytics = useHomeAnalytics();
  const totals = openFundingTotals(openFunding.entries);
  const counted = !openFunding.isLoading && totals.rfps > 0;
  return (
    <div
      className={cn(
        PANEL_BOX,
        'flex flex-wrap items-center justify-between gap-4 px-4 py-4 tablet:!px-5'
      )}
    >
      <div className="min-w-0">
        {openFunding.isLoading ? (
          <div className="h-[46px] w-44 animate-pulse rounded-md bg-gray-100" />
        ) : counted ? (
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
      <div className="grid w-full grid-cols-2 gap-2 tablet:!flex tablet:!w-auto">
        <Link
          href="#open"
          onClick={() => analytics.ctaClicked('browse_funding')}
          className={cn(buttonVariants(), BUTTON)}
        >
          <span>
            Browse <span className="hidden tablet:!inline">open </span>funding
          </span>
          <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
        </Link>
        <UpNextAction
          item={START_A_PROPOSAL}
          onFollow={() => analytics.ctaClicked('start_proposal')}
          className={cn(buttonVariants({ variant: 'outlined' }), BUTTON)}
        />
      </div>
    </div>
  );
}

/**
 * The visitor's hero, in the left column over the open funding: the question,
 * then the funder's prompt. A line under it switches to the scientist's side,
 * what is open and a way to start a proposal, and back.
 */
export function HomeVisitorHero({ openFunding }: { readonly openFunding: OpenFunding }) {
  const [side, setSide] = useState<Side>('funders');
  const analytics = useHomeAnalytics();
  const switchTo = (next: Side) => {
    setSide(next);
    analytics.sideSwitched(next);
  };

  return (
    <div>
      <h1 className="text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]">
        What should science <em className="text-primary-600">find out next?</em>
      </h1>

      <div aria-live="polite">
        <p className="mb-4 mt-2 text-[14.5px] text-gray-500 tablet:!mb-[18px] tablet:!text-[15.5px]">
          {side === 'funders' ? HOME_FUNDER_LINE : HOME_SCIENTIST_LINE}
        </p>
        {side === 'funders' ? (
          <>
            <HomePromptBox label="Describe a question to fund" />
            <DafProviderLine className="mt-3 text-xs leading-5" />
          </>
        ) : (
          <ScientistBox openFunding={openFunding} />
        )}
      </div>

      <SwitchLink side={side} onChange={switchTo} className="mt-3" />
    </div>
  );
}
