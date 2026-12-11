'use client';

import { cn } from '@/utils/styles';
import { HOME_FUNDER_LINE } from '../homeCopy';
import { HomePromptBox } from '../HomePromptBox';

/**
 * The hero, on the band at the top of the page: the question, then the
 * funder's prompt. A visitor gets it beside the ResearchHub Process; a member
 * gets it alone, with the one-line prompt (`compact`). `roomForClose` keeps
 * the question clear of the band's X, which is over it below 1024px.
 */
export function HomeHero({
  compact = false,
  roomForClose = false,
}: {
  readonly compact?: boolean;
  readonly roomForClose?: boolean;
}) {
  return (
    <div>
      <h1
        className={cn(
          'text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]',
          roomForClose && 'pr-12 lg:!pr-0'
        )}
      >
        What should science <em className="text-primary-600">find out next?</em>
      </h1>
      <p className="mb-4 mt-2 text-[14.5px] text-gray-600 tablet:!mb-[18px] tablet:!text-[15.5px]">
        {HOME_FUNDER_LINE}
      </p>
      <HomePromptBox label="Describe a question to fund" compact={compact} />
    </div>
  );
}
