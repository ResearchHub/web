'use client';

import Image from 'next/image';
import { cn } from '@/utils/styles';
import {
  DafProviderLogo,
  dafProviderName,
  VISIBLE_DAF_PROVIDERS,
} from '@/components/Funding/DafProviderPicker';
import { GIVING } from './content';
import { Hint } from './Hint';
import { useVisitor } from './side';

/** How many logos fit beside "Supports DAFs" in the narrowest desktop column. */
const NARROW_LOGOS = 3;

/** A square in the page's colour, before each fact. */
function Mark() {
  const { tone } = useVisitor();
  return (
    <span aria-hidden className={cn('h-1.5 w-1.5 shrink-0 translate-y-[-0.2em]', tone.fill)} />
  );
}

/**
 * A funder's first screen, on the right: a gift is tax deductible (why, on
 * hover), can come from a donor-advised fund (the largest ones' logos, and on
 * hover every one the fund panel takes), and can be matched. A fact a line:
 * where the desktop column is narrowest, three logos rather than all.
 */
export function Giving() {
  return (
    // The cards open above the whole list, from the marks, so none covers another fact.
    <ul className="relative flex flex-col gap-2 text-[14px] font-medium tablet:gap-2.5 tablet:text-[15px]">
      <li className="flex items-center gap-2.5">
        <Mark />
        <Hint label={GIVING.tax} title={GIVING.tax} aboveParent panelClassName="w-[19rem]">
          <span className="block text-navy/70">{GIVING.taxWhy}</span>
          <span className="mt-2 block text-navy/70">{GIVING.taxStrategy}</span>
        </Hint>
      </li>
      <li className="flex items-center gap-2.5">
        <Mark />
        <Hint
          label={
            <>
              <span className="whitespace-nowrap">{GIVING.daf}</span>
              <span className="flex items-center gap-1">
                {GIVING.sponsors.map(({ name, logo }, i) => (
                  <Image
                    key={name}
                    src={logo ?? ''}
                    alt={name}
                    width={40}
                    height={40}
                    className={cn(
                      'h-5 w-5 rounded-[3px] object-contain',
                      i >= NARROW_LOGOS && 'right-sidebar:hidden xl:block'
                    )}
                  />
                ))}
              </span>
            </>
          }
          title={GIVING.dafTitle}
          aboveParent
          panelClassName="w-[22rem]"
        >
          {/* Two columns where there is room, else one; tighter where the desktop column is narrowest. */}
          <span className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-4 gap-y-2 right-sidebar:gap-y-0.5 right-sidebar:text-[12.5px] right-sidebar:leading-tight xl:gap-y-2 xl:text-[13.5px] xl:leading-[1.4]">
            {VISIBLE_DAF_PROVIDERS.filter((provider) => provider !== 'OTHER').map((provider) => (
              <span key={provider} className="flex min-w-0 items-center gap-2">
                <DafProviderLogo
                  provider={provider}
                  className="h-4 w-4 rounded-[3px] right-sidebar:h-3.5 right-sidebar:w-3.5 xl:h-4 xl:w-4"
                />
                <span className="truncate" title={dafProviderName(provider)}>
                  {dafProviderName(provider)}
                </span>
              </span>
            ))}
          </span>
          <span className="mt-3 block text-navy/70">{GIVING.dafOther}</span>
        </Hint>
      </li>
      <li className="flex items-center gap-2.5">
        <Mark />
        <Hint
          label={GIVING.matching}
          title={GIVING.matching}
          aboveParent
          panelClassName="w-[17rem]"
        >
          <span className="text-navy/70">{GIVING.matchingWhy}</span>
        </Hint>
      </li>
    </ul>
  );
}
