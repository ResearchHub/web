'use client';

import Link from 'next/link';
import { ArrowRight, Eye, HandCoins, Landmark, ReceiptText } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  DafProviderLogo,
  dafProviderName,
  VISIBLE_DAF_PROVIDERS,
} from '@/components/Funding/DafProviderPicker';
import { DAF_GRANT_PAYEE } from '@/components/Funding/lib/constants';
import { CONCIERGE } from '@/constants/concierge';
import { WHY_GIVE, WHY_GIVE_TITLE, type WhyGiveTile, YEAR_END } from './fundCopy';

const ICONS: Record<WhyGiveTile['key'], LucideIcon> = {
  tax: ReceiptText,
  daf: Landmark,
  fee: HandCoins,
  review: Eye,
};

/** The DAF logos on their tile: the named ones the fund panel takes, not "Other". */
const DAF_LOGOS = VISIBLE_DAF_PROVIDERS.filter((provider) => provider !== 'OTHER').slice(0, 7);

/** December, when a gift can still count toward this year's taxes. */
function yearEnd(now: Date): number | null {
  return now.getMonth() === 11 ? now.getFullYear() : null;
}

/**
 * Why give here, as /give says it, in four pale blue tiles (short rows in
 * one panel on a phone): tax deductible
 * through Endaoment, from any DAF, the fee added on top, and reviewed in
 * public. In December a navy row under them says a gift sent before the 31st
 * can count toward this year's taxes.
 */
export function WhyGive() {
  const year = yearEnd(new Date());
  return (
    <section aria-labelledby="fund-why-give">
      <h2
        id="fund-why-give"
        className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-navy tablet:!text-[30px]"
      >
        {WHY_GIVE_TITLE}
      </h2>
      {/* On a phone, one pale panel of short rows; from a tablet up, a tile each. */}
      <ul className="mt-4 grid grid-cols-1 divide-y divide-white bg-primary-50 tablet:!mt-5 tablet:!grid-cols-2 tablet:!gap-3 tablet:!divide-y-0 tablet:!bg-transparent right-sidebar:!grid-cols-4">
        {WHY_GIVE.map((tile) => {
          const Icon = ICONS[tile.key];
          return (
            <li
              key={tile.key}
              className="flex gap-3 px-4 py-3.5 tablet:!flex-col tablet:!gap-0 tablet:!bg-primary-50 tablet:!p-5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-primary-500 text-white tablet:!h-9 tablet:!w-9">
                <Icon className="h-4 w-4 tablet:!h-[18px] tablet:!w-[18px]" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-navy tablet:!mt-4 tablet:!text-[17px]">
                  {tile.title}
                </h3>
                <p className="mt-0.5 text-[13.5px] leading-snug text-navy/70 tablet:!mt-1.5 tablet:!text-[14px] tablet:!leading-relaxed">
                  {tile.text}
                </p>
                {tile.key === 'tax' && (
                  <p className="mt-auto pt-1.5 font-mono text-[12px] tracking-[-0.03em] text-primary-600 tablet:!pt-3 tablet:!text-[12.5px]">
                    EIN {DAF_GRANT_PAYEE.ein}
                  </p>
                )}
                {tile.key === 'daf' && (
                  <span className="mt-auto flex flex-wrap gap-1 pt-2 tablet:!gap-1.5 tablet:!pt-3">
                    {DAF_LOGOS.map((provider) => (
                      <span key={provider} title={dafProviderName(provider)}>
                        <DafProviderLogo
                          provider={provider}
                          className="h-5 w-5 rounded-[4px] bg-white tablet:!h-6 tablet:!w-6"
                        />
                      </span>
                    ))}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {year != null && (
        <div className="mt-3 flex flex-col gap-3 bg-navy px-5 py-4 text-white tablet:!flex-row tablet:!items-center tablet:!justify-between">
          <p className="text-[14.5px] leading-relaxed text-white/80">
            <strong className="font-semibold text-white">{YEAR_END.title}</strong>{' '}
            {YEAR_END.text(year)}
          </p>
          <span className="flex shrink-0 items-center gap-5 text-[14px] font-semibold">
            <Link href="/give" className="flex items-center gap-1 text-white hover:underline">
              {YEAR_END.waysToGive}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
            <a
              href={CONCIERGE.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-white hover:underline"
            >
              {YEAR_END.talk}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </a>
          </span>
        </div>
      )}
    </section>
  );
}
