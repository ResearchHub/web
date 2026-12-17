import type { CSSProperties } from 'react';
import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { IDEAS, IDEAS_HEAD, IDEAS_LEAD } from '../data/content';
import { Cited, Lead, Section, SectionHead } from './Parts';
import { IdeaIcon } from './Pictures';
import { SideScroller } from './SideScroller';

export function Ideas() {
  return (
    <Section
      id="ideas"
      labelledBy="ideas-title"
      className="border-y border-[color:var(--fz-line)] bg-[var(--fz-ground-2)]"
    >
      <SectionHead id="ideas-title" head={IDEAS_HEAD} />
      <Lead className="max-w-[41em]">
        <Cited text={IDEAS_LEAD} />
      </Lead>
      <div className="fz-reveal mt-7">
        <SideScroller label="Proposed grant milestones" hint="Swipe to see them all">
          <ol className="fz-milestones flex w-max gap-x-7">
            {IDEAS.map((idea, i) => (
              <li
                key={idea.id}
                style={{ '--n': i } as CSSProperties}
                className="w-[228px] shrink-0 snap-start tablet:w-[244px]"
              >
                <div className="flex items-end justify-between gap-2 border-b border-[color:var(--fz-line-2)] pb-3">
                  <span className="whitespace-nowrap pb-1 font-[family-name:var(--fz-label)] text-[13px] text-[var(--fz-soft)]">
                    {idea.when}
                  </span>
                  <IdeaIcon id={idea.id} />
                </div>
                <p className="fz-display mt-5 text-[44px] italic leading-none text-[var(--fz-mark)] lining-nums">
                  {formatUsd(idea.usd)}
                </p>
                <h3 className="fz-display mt-4 text-[26px] leading-[1.1]">{idea.name}</h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--fz-soft)]">
                  {idea.says}
                </p>
              </li>
            ))}
          </ol>
        </SideScroller>
      </div>
    </Section>
  );
}
