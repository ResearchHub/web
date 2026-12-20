'use client';

import { type ReactNode, useState } from 'react';
import Image from 'next/image';
import { ImageLightbox } from '@/components/modals/ImageLightbox';
import { DOCUMENT_CONTAINER } from '@/app/layouts/pageWidth';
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
 * and the funding card. On white: the RFP line across the top with Share and
 * the menu at its end; under it the title and the byline on the left and the
 * cover picture on the right, their tops level, the picture's right edge level
 * with the funding card's; a hairline under it all. Below 1024px the picture
 * goes under the text as a 3:1 strip. A click on the picture opens it full
 * screen. Phones keep the cover at the top of the column.
 */
export function ProposalHero({
  work,
  metadata,
  additionalMenuItems,
  badges,
  lead,
}: ProposalHeroProps) {
  const [isImageOpen, setIsImageOpen] = useState(false);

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
              {/* The RFP line runs over the title and the picture both, so the
                  title's top and the picture's line up beneath it. */}
              <div className="flex items-center gap-3 lg:-mr-8">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
                  {lead}
                  {resolvedBadges}
                </div>
                <div className="-my-2 -mr-2 shrink-0">{actions}</div>
              </div>
              <div className="mt-3 lg:-mr-8 lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_480px]">
                <div className="min-w-0 self-start">
                  {/* Trimmed to the capitals' top, where supported, so the
                      letters and the picture start on one line. */}
                  <h1 className="text-pretty text-[28px] font-semibold leading-[1.15] tracking-tight text-gray-900 lg:text-[32px] lg:[text-box:trim-start_cap_alphabetic]">
                    {work.title}
                  </h1>
                  <ProposalByline work={work} metadata={metadata} inHero className="mt-3" />
                </div>
                {work.image && (
                  <button
                    type="button"
                    onClick={() => setIsImageOpen(true)}
                    aria-label="View image full screen"
                    className="relative mt-5 block aspect-[3/1] w-full cursor-zoom-in overflow-hidden rounded-xl bg-white ring-1 ring-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 lg:mt-0 lg:aspect-auto lg:h-full lg:min-h-[180px]"
                  >
                    <Image
                      src={work.image}
                      alt=""
                      fill
                      priority
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="object-cover"
                    />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      />
      {work.image && (
        <ImageLightbox
          isOpen={isImageOpen}
          image={{ src: work.image, alt: work.title }}
          onClose={() => setIsImageOpen(false)}
        />
      )}
    </section>
  );
}
