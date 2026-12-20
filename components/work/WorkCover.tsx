'use client';

import { type ReactNode, useState } from 'react';
import Image from 'next/image';
import { COVER_ROW, COVER_ROW_BOX } from '@/app/layouts/pageWidth';
import { ImageLightbox } from '@/components/modals/ImageLightbox';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/utils/styles';

/** The face beside the eyebrow: the funder's, or the lead author's. */
export interface CoverEyebrowFace {
  name: string;
  image?: string | null;
}

interface WorkCoverProps {
  title: string;
  /** The small line over the title: who funds an RFP, who proposes a proposal. */
  eyebrow?: string;
  /** A small face before the eyebrow; without an image, the name's initials. */
  eyebrowFace?: CoverEyebrowFace;
  imageUrl?: string;
  /** A click on the image opens it full screen. */
  zoomable?: boolean;
  /** Badges pinned to the cover's top-left corner (pending review, closed). */
  badges?: ReactNode;
  /** Share and the menu, pinned to the top-right corner. */
  actions?: ReactNode;
  /** Above the cover, e.g. the registered-report stage tracker. */
  preTitle?: ReactNode;
  className?: string;
}

const COVER_BADGE_TONES = {
  light: 'bg-white/95 text-gray-700',
  dark: 'bg-gray-900/85 text-white',
} as const;

/** A chip for a cover's corner, e.g. "Closed"; dark to stand out on a washed-out cover, e.g. "Completed". */
export function CoverBadge({
  children,
  tone = 'light',
}: {
  children: ReactNode;
  tone?: keyof typeof COVER_BADGE_TONES;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold shadow-sm',
        COVER_BADGE_TONES[tone]
      )}
    >
      {children}
    </span>
  );
}

/** The small line over a cover's title: who funds an RFP, who proposes a proposal. */
export function CoverEyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('truncate font-bold uppercase tracking-[0.08em] text-white/80', className)}>
      {children}
    </p>
  );
}

// Edge to edge on phones. From tablet, a cover page's row (COVER_ROW in
// app/layouts/pageWidth.ts): the main column and the sidebar together from
// lg, 860px at most below that. The page tabs under the cover share it.
const COVER_BOX_CLASS = 'tablet:!min-h-[280px] tablet:!rounded-lg lg:!min-h-[300px]';

/**
 * A work's large cover, for the RFP and proposal pages: its image with the
 * title on a frosted bar along the bottom. Without an image the bar sits on a
 * plain navy ground. A long title is never cut short: the bar grows up over
 * the image, and past the cover's height the cover grows with it.
 *
 * On phones a fixed-height box would crop most of a wide banner (a 3:1 image
 * in a square), so there the image keeps its own shape, uncut, and the title
 * sits on a navy band under it instead of over it.
 */
export function WorkCover({
  title,
  eyebrow,
  eyebrowFace,
  imageUrl,
  zoomable = false,
  badges,
  actions,
  preTitle,
  className,
}: WorkCoverProps) {
  const [isImageOpen, setIsImageOpen] = useState(false);

  return (
    <div className={cn(COVER_ROW, 'tablet:!pt-6', className)}>
      {/* The tracker renders nothing for most works; empty:hidden drops its spacing then. */}
      {preTitle && (
        <div className="mb-3 px-4 pt-4 empty:hidden tablet:!px-0 tablet:!pt-0">{preTitle}</div>
      )}
      <div
        className={cn(
          'relative isolate overflow-hidden bg-navy',
          // The bar sits at the bottom; the top keeps clear of the actions.
          'tablet:flex tablet:flex-col tablet:justify-end tablet:pt-16',
          COVER_BOX_CLASS,
          COVER_ROW_BOX
        )}
      >
        {imageUrl && (
          // Sized by its own width and height: full width at its natural shape
          // on phones, stretched over the whole box from tablet up. The
          // width and height here only reserve room until it loads.
          <Image
            src={imageUrl}
            alt=""
            width={1200}
            height={630}
            priority
            className="block h-auto w-full tablet:absolute tablet:inset-0 tablet:!h-full tablet:object-cover"
            sizes="(min-width: 1012px) 980px, 100vw"
          />
        )}
        {/* Over the picture, under the badges, actions and title band, which
            keep their own taps. */}
        {imageUrl && zoomable && (
          <button
            type="button"
            onClick={() => setIsImageOpen(true)}
            aria-label="View image full screen"
            className="absolute inset-0 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
          />
        )}

        {/* Badges on the left, actions on the right. Where both don't fit
            across, the actions keep the top and the badges wrap under them.
            Above the title band, which comes later and would otherwise take
            their taps. A phone's cover without an image has the row in the
            flow, over the band. */}
        {(badges || actions) && (
          <div
            className={cn(
              'pointer-events-none z-10 flex flex-wrap-reverse items-end gap-2',
              imageUrl
                ? 'absolute inset-x-3 top-3'
                : 'relative px-3 pt-3 tablet:absolute tablet:inset-x-3 tablet:top-3 tablet:p-0'
            )}
          >
            {badges && (
              <div className="pointer-events-auto flex items-center gap-1.5">{badges}</div>
            )}
            {actions && (
              <div className="pointer-events-auto ml-auto rounded-xl bg-white/90 p-1 shadow-sm backdrop-blur">
                {actions}
              </div>
            )}
          </div>
        )}

        <div
          className={cn(
            'relative px-4 pb-3.5 pt-3 sm:px-6 sm:pb-[18px] sm:pt-4',
            'tablet:border-t tablet:border-white/5 tablet:bg-black/50',
            'tablet:backdrop-blur-xl tablet:backdrop-saturate-150'
          )}
        >
          {eyebrow && (
            <div className="flex min-w-0 items-center gap-2">
              {eyebrowFace && (
                <Avatar
                  src={eyebrowFace.image}
                  alt={eyebrowFace.name}
                  size={22}
                  className="ring-1 ring-white/40"
                />
              )}
              <CoverEyebrow className="text-[10.5px] sm:text-xs">{eyebrow}</CoverEyebrow>
            </div>
          )}
          <h1 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
            {title}
          </h1>
        </div>
      </div>
      {imageUrl && zoomable && (
        <ImageLightbox
          isOpen={isImageOpen}
          image={{ src: imageUrl, alt: title }}
          onClose={() => setIsImageOpen(false)}
        />
      )}
    </div>
  );
}

/** The cover's place while the page loads; on phones, about a wide image's height. */
export function WorkCoverSkeleton() {
  return (
    <div className={cn(COVER_ROW, 'tablet:!pt-6')}>
      <div className={cn('h-[280px] animate-pulse bg-gray-100', COVER_BOX_CLASS, COVER_ROW_BOX)} />
    </div>
  );
}
