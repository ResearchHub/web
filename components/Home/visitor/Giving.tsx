'use client';

import {
  DafProviderLogo,
  dafProviderName,
  VISIBLE_DAF_PROVIDERS,
} from '@/components/Funding/DafProviderPicker';
import { GIVING } from './content';
import { Hint } from './Hint';

/** A small white square before each fact; on a short phone, none, to keep the three on one line. */
function Mark() {
  return (
    <span
      aria-hidden
      className="h-1.5 w-1.5 shrink-0 bg-white [@media(max-width:767px)_and_(max-height:720px)]:hidden"
    />
  );
}

/**
 * A fact's words, or its short words where the three would not fit on one
 * line in a short square (most phones; a short phone, always).
 */
function Words({ full, short }: { readonly full: string; readonly short: string }) {
  return (
    <span className="whitespace-nowrap">
      <span className="[@media(max-width:767px)_and_(max-height:720px)]:hidden [@container_(max-height:309px)_and_(max-width:439px)]:hidden">
        {full}
      </span>
      <span className="hidden [@media(max-width:767px)_and_(max-height:720px)]:inline [@container_(max-height:309px)_and_(max-width:439px)]:inline">
        {short}
      </span>
    </span>
  );
}

/**
 * A funder's first screen, in the square under the button: a gift is tax deductible
 * (why, on hover or tap), can come from a donor-advised fund (every one the
 * fund panel takes, on hover or tap), and can be matched. One line where
 * there is room, else two, centred under the button; where the square is
 * short, one line in short words.
 */
export function Giving() {
  return (
    // The cards open above the whole row, from its left edge, over the sentence.
    <ul className="relative mt-[4cqmin] flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13px] font-medium tablet:text-[14px] right-sidebar:gap-x-5 right-sidebar:text-[15px] [@media(max-width:767px)_and_(max-height:720px)]:mt-[3cqmin] [@media(max-width:767px)_and_(max-height:720px)]:gap-x-3 [@media(max-width:767px)_and_(max-height:720px)]:text-[12px]">
      <li className="flex items-center gap-2 [@media(max-width:767px)_and_(max-height:720px)]:gap-1.5">
        <Mark />
        <Hint label={GIVING.tax} title={GIVING.tax} aboveParent onColour panelClassName="w-[19rem]">
          <span className="block text-navy/70">{GIVING.taxWhy}</span>
          <span className="mt-2 block text-navy/70">{GIVING.taxStrategy}</span>
        </Hint>
      </li>
      <li className="flex items-center gap-2 [@media(max-width:767px)_and_(max-height:720px)]:gap-1.5">
        <Mark />
        <Hint
          label={<Words full={GIVING.daf} short={GIVING.dafShort} />}
          title={GIVING.dafTitle}
          aboveParent
          onColour
          panelClassName="w-[22rem]"
        >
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
        </Hint>
      </li>
      <li className="flex items-center gap-2 [@media(max-width:767px)_and_(max-height:720px)]:gap-1.5">
        <Mark />
        <Hint
          label={<Words full={GIVING.matching} short={GIVING.matchingShort} />}
          title={GIVING.matching}
          aboveParent
          onColour
          panelClassName="w-[17rem]"
        >
          <span className="text-navy/70">{GIVING.matchingWhy}</span>
        </Hint>
      </li>
    </ul>
  );
}
