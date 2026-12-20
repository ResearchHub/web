'use client';

import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import {
  DafProviderLogo,
  dafProviderName,
  VISIBLE_DAF_PROVIDERS,
} from '@/components/Funding/DafProviderPicker';
import { GIVING } from '../visitor/content';
import { Hint } from '../visitor/Hint';
import { FEATURED_RFP } from './fundCopy';

/** One fact after a white check, opening its card on hover, focus or a tap. */
function Fact({
  label,
  title,
  width,
  children,
}: {
  readonly label: string;
  readonly title: string;
  readonly width: string;
  readonly children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-1.5">
      <Check aria-hidden strokeWidth={3} className="h-3.5 w-3.5 shrink-0" />
      <Hint label={label} title={title} centred onColour panelClassName={width}>
        {children}
      </Hint>
    </li>
  );
}

/**
 * The facts under the featured RFP's Fund bar, each with /start's card: tax
 * deductible (why) and supports DAFs (every one the fund panel takes), on a
 * pool that takes DAF gifts, then peer reviewed (how the review works).
 */
export function GivingFacts({ takesDaf }: { readonly takesDaf: boolean }) {
  return (
    <ul className="relative mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[12.5px] font-medium tablet:!gap-x-5 tablet:!text-[13px]">
      {takesDaf && (
        <>
          <Fact label={GIVING.tax} title={GIVING.tax} width="w-[19rem]">
            <span className="block text-navy/70">{GIVING.taxWhy}</span>
            <span className="mt-2 block text-navy/70">{GIVING.taxStrategy}</span>
          </Fact>
          <Fact label={GIVING.daf} title={GIVING.dafTitle} width="w-[22rem]">
            <span className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-4 gap-y-2">
              {VISIBLE_DAF_PROVIDERS.filter((provider) => provider !== 'OTHER').map((provider) => (
                <span key={provider} className="flex min-w-0 items-center gap-2">
                  <DafProviderLogo provider={provider} className="h-4 w-4 rounded-[3px]" />
                  <span className="truncate" title={dafProviderName(provider)}>
                    {dafProviderName(provider)}
                  </span>
                </span>
              ))}
            </span>
            <span className="mt-3 block text-navy/70">{GIVING.dafOther}</span>
          </Fact>
        </>
      )}
      <Fact label={FEATURED_RFP.reviewed} title={FEATURED_RFP.reviewed} width="w-[18rem]">
        <span className="text-navy/70">{FEATURED_RFP.reviewedWhy}</span>
      </Fact>
    </ul>
  );
}
