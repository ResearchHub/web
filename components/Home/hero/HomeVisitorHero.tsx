'use client';

import { HOME_FUNDER_LINE } from '../homeCopy';
import { HomePromptBox } from '../HomePromptBox';

/**
 * The visitor's hero, on the band at the top of the page beside the
 * ResearchHub Process: the question, then the funder's prompt.
 */
export function HomeVisitorHero() {
  return (
    <div>
      <h1 className="text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]">
        What should science <em className="text-primary-600">find out next?</em>
      </h1>
      <p className="mb-4 mt-2 text-[14.5px] text-gray-600 tablet:!mb-[18px] tablet:!text-[15.5px]">
        {HOME_FUNDER_LINE}
      </p>
      <HomePromptBox label="Describe a question to fund" />
    </div>
  );
}
