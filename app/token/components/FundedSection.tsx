'use client';

import { FundedWall } from '@/components/Home/FundedWall';
import { cn } from '@/utils/styles';
import { FRAME, SECTION_TITLE, SectionMark } from './parts';

/** The scientists ResearchHub has funded: their faces, then their universities. */
export function FundedSection() {
  return (
    <section aria-labelledby="funded-people" className={cn(FRAME, 'py-16 tablet:py-24')}>
      <SectionMark>Funded on ResearchHub</SectionMark>
      <h2 id="funded-people" className={cn(SECTION_TITLE, 'mt-3')}>
        The scientists we fund.
      </h2>
      <p className="mt-4 max-w-[40ch] text-lg leading-snug text-gray-600">
        At universities and institutes around the world.
      </p>
      <FundedWall className="mt-12" />
    </section>
  );
}
