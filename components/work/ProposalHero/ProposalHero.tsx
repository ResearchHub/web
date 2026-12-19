'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import { DOCUMENT_CONTAINER } from '@/app/layouts/pageWidth';
import { PageBackButton, usePageBack } from '@/app/layouts/components/PageBack';
import { WorkHeader } from '@/components/work/WorkHeader/WorkHeader';
import { ProposalByline } from '@/components/work/ProposalByline';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { cn } from '@/utils/styles';

interface ProposalHeroProps {
  work: Work;
  metadata: WorkMetadata;
  /** The proposal's own menu items (share link, make public). */
  additionalMenuItems?: ReactNode;
  /** Beside the RFP line, e.g. "Fundraise closed". */
  badges?: ReactNode;
  /** The RFP it answers, the line over the title. */
  lead: ReactNode;
}

/**
 * A proposal's hero across the page, from tablet up, over the reading column
 * and the funding card. On white: the RFP line with Share and the menu at its
 * end, the title, and the byline on the left; the cover picture on the right,
 * its right edge level with the funding card's; a hairline under it all.
 * Below 1024px the picture goes under the text as a 3:1 strip. Phones keep
 * the cover at the top of the column.
 */
export function ProposalHero({
  work,
  metadata,
  additionalMenuItems,
  badges,
  lead,
}: ProposalHeroProps) {
  const pageBack = usePageBack();
  // Where the margin beside the page has no room for the way back, the hero holds it.
  const back = pageBack ? (
    <PageBackButton onClick={pageBack.goBack} className={pageBack.headerClass} />
  ) : null;

  return (
    <section aria-label="Proposal" className="hidden tablet:block">
      <WorkHeader
        work={work}
        metadata={metadata}
        additionalMenuItems={additionalMenuItems}
        inline={{ badges }}
        hideInsightsButton
        renderHeader={({ actions, badges: resolvedBadges }) => (
          <div className="border-b border-gray-200 bg-white">
            <div className={cn(DOCUMENT_CONTAINER, 'py-6')}>
              <div className="lg:-mr-8 lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_480px]">
                <div className="min-w-0 self-center">
                  <div className="flex items-center gap-3">
                    {back}
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
                      {lead}
                      {resolvedBadges}
                    </div>
                    <div className="-my-2 -mr-2 shrink-0">{actions}</div>
                  </div>
                  <h1 className="mt-2 text-pretty text-[26px] font-semibold leading-[1.15] tracking-tight text-gray-900 lg:text-[28px]">
                    {work.title}
                  </h1>
                  <ProposalByline work={work} metadata={metadata} inHero className="mt-3" />
                </div>
                {work.image && (
                  <div className="relative mt-5 aspect-[3/1] overflow-hidden rounded-xl bg-white ring-1 ring-gray-200 lg:mt-0 lg:aspect-auto lg:h-full lg:min-h-[180px]">
                    <Image
                      src={work.image}
                      alt=""
                      fill
                      priority
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      />
    </section>
  );
}
