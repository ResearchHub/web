'use client';

import { useContext, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { openWelcome } from '@/components/modals/Welcome/openWelcome';
import { cn } from '@/utils/styles';
import { TOPIC_POOLS_ON } from '@/utils/topicPools';
import { HomeAudienceContext, useHomeAnalytics } from '../homeAnalytics';
import { HOME_HEADLINE, HOME_LEARN_MORE, HOME_SIDES } from '../homeCopy';
import { HomePromptBox } from '../HomePromptBox';
import { AskPrompt } from '../pools/AskPrompt';
import { usePromptDraft } from '../usePromptDraft';

/** `ask` only while funding pools are on: a question from someone with no budget. */
type HeroTab = FundingIntent | 'ask';
const TABS: readonly HeroTab[] = TOPIC_POOLS_ON
  ? ['ask', 'fund', 'need_funding']
  : ['fund', 'need_funding'];

/**
 * The hero, on the band at the top of the page: one headline for both
 * sides, a tab for each (Fund research, Get funding), and the side's prompt
 * under them. A visitor's headline is a question, with Learn more under it,
 * which opens the welcome card (how ResearchHub works).
 */
export function HomeHero() {
  const [side, setSide] = useState<HeroTab>(TABS[0]);
  const draft = usePromptDraft();
  const analytics = useHomeAnalytics();
  const visitor = useContext(HomeAudienceContext) === 'visitor';
  const headline = visitor ? HOME_HEADLINE.visitor : HOME_HEADLINE.member;
  const scientist = side === 'need_funding';
  // On a phone each of the member's two sentences gets a line of its own and never breaks.
  const sentence = !visitor && 'block whitespace-nowrap tablet:!inline tablet:!whitespace-normal';

  const pick = (next: HeroTab) => {
    if (next === side) return;
    setSide(next);
    if (next === 'ask') return;
    analytics.tabSwitched(next === 'fund' ? 'funders' : 'scientists');
  };

  return (
    <div>
      <h1 className="font-serif text-[min(30px,8.4vw)] font-medium leading-[1.08] text-balance tracking-tight text-gray-900 tablet:!text-[36px]">
        <span className={cn(sentence)}>{headline.start}</span>{' '}
        <em className={cn(sentence, scientist ? 'text-emerald-700' : 'text-primary-600')}>
          {headline.accent}
        </em>
      </h1>
      {visitor && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            analytics.ctaClicked('learn_more');
            openWelcome();
          }}
          className={cn(
            '-mb-1 mt-1.5 inline-flex h-10 items-center gap-1 rounded text-[15px] font-semibold hover:underline tablet:!h-8',
            scientist ? 'text-emerald-700' : 'text-primary-600'
          )}
        >
          {HOME_LEARN_MORE}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      )}
      <div
        role="tablist"
        aria-label="What you are here to do"
        className={cn(
          'mb-3.5 mt-3 flex border-b border-gray-200 tablet:!mt-4',
          TABS.length > 2 ? 'gap-4 mobile:!gap-7' : 'gap-7'
        )}
      >
        {TABS.map((key) => {
          const on = key === side;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => pick(key)}
              className={cn(
                '-mb-px h-11 whitespace-nowrap border-b-2 px-0.5 text-[15px] font-semibold transition-colors tablet:!h-10',
                TABS.length > 2 && 'text-[14px] mobile:!text-[15px]',
                on
                  ? key === 'need_funding'
                    ? 'border-emerald-700 text-gray-900'
                    : 'border-primary-500 text-gray-900'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              )}
            >
              {key === 'ask' ? 'Ask a question' : HOME_SIDES[key].tab}
            </button>
          );
        })}
      </div>
      {side === 'ask' ? <AskPrompt /> : <HomePromptBox side={side} draft={draft} />}
    </div>
  );
}
