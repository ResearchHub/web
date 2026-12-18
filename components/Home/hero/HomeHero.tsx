'use client';

import { useState } from 'react';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from '../homeAnalytics';
import { HOME_HEADLINE, HOME_SIDES } from '../homeCopy';
import { HomePromptBox } from '../HomePromptBox';

const SIDES: readonly FundingIntent[] = ['fund', 'need_funding'];

/**
 * The hero, on the band at the top of the page: one headline for both
 * sides, a tab for each (Fund research, Get funding), and the side's prompt
 * under them. `roomForClose` keeps the headline clear of the band's X.
 */
export function HomeHero({ roomForClose = false }: { readonly roomForClose?: boolean }) {
  const [side, setSide] = useState<FundingIntent>('fund');
  const analytics = useHomeAnalytics();
  const scientist = side === 'need_funding';

  const pick = (next: FundingIntent) => {
    if (next === side) return;
    setSide(next);
    analytics.tabSwitched(next === 'fund' ? 'funders' : 'scientists');
  };

  return (
    <div>
      <h1
        className={cn(
          // On a phone each sentence gets a line of its own and never breaks.
          'font-serif text-[min(30px,8.4vw)] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-balance tablet:!text-[42px]',
          roomForClose && 'pr-12'
        )}
      >
        <span className="block whitespace-nowrap tablet:!inline tablet:!whitespace-normal">
          {HOME_HEADLINE.start}
        </span>{' '}
        <em
          className={cn(
            'block whitespace-nowrap tablet:!inline tablet:!whitespace-normal',
            scientist ? 'text-emerald-700' : 'text-primary-600'
          )}
        >
          {HOME_HEADLINE.accent}
        </em>
      </h1>
      <div
        role="tablist"
        aria-label="What you are here to do"
        className="mb-4 mt-4 flex gap-7 border-b border-gray-200 tablet:!mt-5"
      >
        {SIDES.map((key) => {
          const on = key === side;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => pick(key)}
              className={cn(
                '-mb-px h-11 border-b-2 px-0.5 text-[15px] font-semibold transition-colors',
                on
                  ? key === 'need_funding'
                    ? 'border-emerald-700 text-gray-900'
                    : 'border-primary-500 text-gray-900'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              )}
            >
              {HOME_SIDES[key].tab}
            </button>
          );
        })}
      </div>
      <HomePromptBox side={side} />
    </div>
  );
}
