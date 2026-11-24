'use client';

import { useId, useState } from 'react';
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
import type { OpenFunding } from '../useOpenFunding';
import type { HomeSideSwitchKey } from './homeSideSwitches';
import { openFundingTotals } from './openFundingTotals';
import { ChoiceCards, SentenceSwitch, type Side, SwitchLink, UnderlineTabs } from './SideSwitch';

/** The same height as the prompt box, so switching tabs does not move the page. */
const PANEL_BOX = 'min-h-[125px] rounded-2xl border border-gray-200 bg-white';
const BUTTON =
  'h-10 justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13.5px] font-semibold tablet:!gap-2 tablet:!px-4 tablet:!text-[14.5px]';

const START_A_PROPOSAL: UpNextItem = {
  ...STARTER_UP_NEXT.find((item) => item.draft === 'need_funding')!,
  actionLabel: 'Start a proposal',
};

/** What is open now, and the two ways a scientist goes from here. */
function ScientistBox({ openFunding }: { readonly openFunding: OpenFunding }) {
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
        <Link href="#open" className={cn(buttonVariants(), BUTTON)}>
          <span>
            Browse <span className="hidden tablet:!inline">open </span>funding
          </span>
          <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
        </Link>
        <UpNextAction
          item={START_A_PROPOSAL}
          className={cn(buttonVariants({ variant: 'outlined' }), BUTTON)}
        />
      </div>
    </div>
  );
}

/** The switch above the panel, or for `link`, nothing above it. */
function SwitchAbove({
  switchKey,
  side,
  onChange,
  panelId,
}: {
  readonly switchKey: HomeSideSwitchKey;
  readonly side: Side;
  readonly onChange: (side: Side) => void;
  readonly panelId: string;
}) {
  if (switchKey === 'underline')
    return <UnderlineTabs side={side} onChange={onChange} panelId={panelId} className="mt-5" />;
  if (switchKey === 'cards')
    return <ChoiceCards side={side} onChange={onChange} className="mt-5" />;
  if (switchKey === 'sentence')
    return <SentenceSwitch side={side} onChange={onChange} className="mt-4" />;
  return null;
}

/**
 * The visitor's hero, in the left column over the open funding: the question,
 * then a way to pick a side. Funders describe a question and get a drafted
 * RFP; scientists see what is open and start a proposal. `switchKey` picks how
 * the side is switched, while that is being decided.
 */
export function HomeVisitorHero({
  switchKey,
  openFunding,
}: {
  readonly switchKey: HomeSideSwitchKey;
  readonly openFunding: OpenFunding;
}) {
  const [side, setSide] = useState<Side>('funders');
  const panelId = useId();
  const tabbed = switchKey === 'underline';

  return (
    <div>
      <h1 className="text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]">
        What should science <em className="text-primary-600">find out next?</em>
      </h1>

      <SwitchAbove switchKey={switchKey} side={side} onChange={setSide} panelId={panelId} />

      <div
        id={panelId}
        role={tabbed ? 'tabpanel' : undefined}
        aria-labelledby={tabbed ? `${panelId}-${side}` : undefined}
        aria-live={tabbed ? undefined : 'polite'}
      >
        <p className="mb-3 mt-3 text-[14.5px] text-gray-500 tablet:!text-[15px]">
          {side === 'funders' ? HOME_FUNDER_LINE : HOME_SCIENTIST_LINE}
        </p>
        {side === 'funders' ? (
          <HomePromptBox label="Describe a question to fund" />
        ) : (
          <ScientistBox openFunding={openFunding} />
        )}
      </div>

      {switchKey === 'link' && <SwitchLink side={side} onChange={setSide} className="mt-3" />}
    </div>
  );
}
