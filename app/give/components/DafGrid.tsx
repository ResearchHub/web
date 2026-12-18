'use client';

import {
  DafProviderLogo,
  dafProviderName,
  VISIBLE_DAF_PROVIDERS,
} from '@/components/Funding/DafProviderPicker';

/** How many DAFs the grid names, the first ones the Fund panel's picker lists. */
const SHOWN = 8;

const PROVIDERS = VISIBLE_DAF_PROVIDERS.filter((provider) => provider !== 'OTHER').slice(0, SHOWN);

/** The DAFs a gift can come from, one flat rectangle each, then "Any other DAF". */
export function DafGrid() {
  return (
    <ul className="grid grid-cols-3 gap-2" aria-label="Donor-advised funds you can give from">
      {PROVIDERS.map((provider) => (
        <li
          key={provider}
          className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-primary-50 p-2 text-center"
        >
          <DafProviderLogo provider={provider} className="h-9 w-9 tablet:!h-10 tablet:!w-10" />
          <span className="text-[11px] font-medium leading-tight text-primary-700 tablet:!text-xs">
            {dafProviderName(provider)}
          </span>
        </li>
      ))}
      <li className="flex aspect-[4/3] items-center justify-center bg-primary-500 p-2 text-center text-sm font-semibold leading-tight text-white tablet:!text-[15px]">
        Any other DAF
      </li>
    </ul>
  );
}
