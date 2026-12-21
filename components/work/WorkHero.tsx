'use client';

import { type ReactNode, useState } from 'react';
import Image from 'next/image';
import { ImageLightbox } from '@/components/modals/ImageLightbox';
import { DOCUMENT_CONTAINER } from '@/app/layouts/pageWidth';
import { cn } from '@/utils/styles';

interface WorkHeroProps {
  /** The line over the title, e.g. the RFP a proposal answers. */
  lead: ReactNode;
  /** Beside the lead line. */
  badges?: ReactNode;
  /** Share and the menu, at the lead line's end. */
  actions: ReactNode;
  title: ReactNode;
  /** Under the title: who wrote it and its chips. */
  byline: ReactNode;
  image?: string | null;
  imageAlt: string;
}

/**
 * A work page's hero across the page, over the reading column and the
 * sidebar, as on proposals and registered reports. On white: the lead line
 * across the top with Share and the menu at its end; under it the title and
 * the byline on the left and the cover picture on the right, their tops
 * level, the picture's right edge level with the sidebar's; a hairline under
 * it all. Below 1024px the picture goes under the text as a 3:1 strip. A
 * click on the picture opens it full screen.
 */
export function WorkHero({
  lead,
  badges,
  actions,
  title,
  byline,
  image,
  imageAlt,
}: Readonly<WorkHeroProps>) {
  const [isImageOpen, setIsImageOpen] = useState(false);

  return (
    <>
      <div className="border-b border-gray-200 bg-white">
        <div className={cn(DOCUMENT_CONTAINER, 'py-5 tablet:!py-6')}>
          {/* The lead line runs over the title and the picture both, so the
              title's top and the picture's line up beneath it. */}
          <div className="flex items-center gap-3 lg:-mr-8">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
              {lead}
              {badges}
            </div>
            <div className="-my-2 -mr-2 shrink-0">{actions}</div>
          </div>
          <div className="mt-3 lg:-mr-8 lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_480px]">
            <div className="min-w-0 self-start">
              {/* Trimmed to the capitals' top, where supported, so the
                  letters and the picture start on one line. */}
              <h1 className="text-pretty text-[24px] font-semibold leading-[1.15] tracking-tight text-gray-900 sm:text-[28px] lg:text-[32px] lg:[text-box:trim-start_cap_alphabetic]">
                {title}
              </h1>
              {byline}
            </div>
            {image && (
              <button
                type="button"
                onClick={() => setIsImageOpen(true)}
                aria-label="View image full screen"
                className="relative mt-5 block aspect-[3/1] w-full cursor-zoom-in overflow-hidden rounded-xl bg-white ring-1 ring-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 lg:mt-0 lg:aspect-auto lg:h-full lg:min-h-[180px]"
              >
                <Image
                  src={image}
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
      {image && (
        <ImageLightbox
          isOpen={isImageOpen}
          image={{ src: image, alt: imageAlt }}
          onClose={() => setIsImageOpen(false)}
        />
      )}
    </>
  );
}
