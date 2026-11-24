'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, FlaskConical, HandCoins, type LucideIcon } from 'lucide-react';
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
import { HOME_HEADLINES, type HomeHeadlineKey } from './homeHeadlines';
import { openFundingTotals } from './openFundingTotals';

type Side = 'funders' | 'scientists';

const SIDES: readonly { readonly key: Side; readonly label: string; readonly icon: LucideIcon }[] =
  [
    { key: 'funders', label: 'For funders', icon: HandCoins },
    { key: 'scientists', label: 'For scientists', icon: FlaskConical },
  ];

/** The same height as the prompt box, so switching tabs does not move the page. */
const PANEL_BOX = 'min-h-[125px] rounded-2xl border border-gray-200 bg-white';
const BUTTON =
  'h-10 justify-center gap-2 rounded-xl px-3 text-[14px] font-semibold tablet:!px-4 tablet:!text-[14.5px]';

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
          Browse <span className="hidden tablet:!inline">open </span>funding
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

/**
 * The visitor's hero, in the left column over the open funding: who the site
 * is for, then a tab for each side. Funders describe a question and get a
 * drafted RFP; scientists see what is open and start a proposal.
 */
export function HomeVisitorHero({
  headline,
  openFunding,
}: {
  readonly headline: HomeHeadlineKey;
  readonly openFunding: OpenFunding;
}) {
  const [side, setSide] = useState<Side>('funders');
  const id = useId();
  const { lead, em } = HOME_HEADLINES[headline];

  return (
    <div>
      <h1 className="text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]">
        {lead} <em className="text-primary-600">{em}</em>
      </h1>

      <div
        role="tablist"
        aria-label="Who you are"
        className="mt-5 inline-flex rounded-xl bg-gray-100 p-1"
      >
        {SIDES.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${id}-${key}-tab`}
            aria-selected={side === key}
            aria-controls={`${id}-panel`}
            onClick={() => setSide(key)}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[14px] font-semibold transition-colors',
              side === key
                ? 'bg-white text-gray-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                : 'text-gray-500 hover:text-gray-900'
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${side}-tab`}>
        <p className="mb-3 mt-3 text-[14.5px] text-gray-500 tablet:!text-[15px]">
          {side === 'funders' ? HOME_FUNDER_LINE : HOME_SCIENTIST_LINE}
        </p>
        {side === 'funders' ? (
          <HomePromptBox label="Describe a question to fund" />
        ) : (
          <ScientistBox openFunding={openFunding} />
        )}
      </div>
    </div>
  );
}
