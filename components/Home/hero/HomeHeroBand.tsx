'use client';

import { X } from 'lucide-react';
import { cn } from '@/utils/styles';
import { HomeHowItWorks } from '../howItWorks/HomeHowItWorks';
import { HOME_COLUMNS, type HomeAudience } from '../homeLayout';
import { HomeHero } from './HomeHero';

/**
 * The band's color and the hairline under it: layers behind the hero, each
 * carried out to both edges of the window by a solid shadow. A shadow adds
 * nothing the page can scroll sideways to, and the clip keeps it to the
 * band's height.
 */
const BAND_COLOR =
  'before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-current before:text-primary-50/70 before:shadow-[0_0_0_100vmax_currentColor] before:[clip-path:inset(0_-100vmax)]';
const BAND_RULE =
  'after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:-z-10 after:h-px after:bg-current after:text-primary-100 after:shadow-[0_0_0_100vmax_currentColor] after:[clip-path:inset(0_-100vmax)]';

/**
 * The top of the homepage, on a pale blue band from edge to edge of the
 * window so it reads apart from the lists under it. A visitor gets the
 * question and the prompt with the ResearchHub Process beside them from 1024px
 * up, the two centered on each other (the Process under them on smaller
 * screens); the Process is the taller one, so it sets the band's height. A
 * member gets the question and a one-line prompt alone, on a shorter band,
 * as wide as the lists under it, with an X that closes it (`onClose`). The X
 * sits in the colored band's top right corner, the top bar's padding in from
 * the window's edge, under the avatar.
 */
export function HomeHeroBand({
  audience,
  onClose,
}: {
  readonly audience: HomeAudience;
  readonly onClose?: () => void;
}) {
  const visitor = audience === 'visitor';
  return (
    <div
      className={cn(
        'relative isolate -mt-6',
        visitor
          ? 'pb-10 pt-8 tablet:!pb-12 tablet:!pt-12'
          : 'pb-8 pt-7 tablet:!pb-10 tablet:!pt-10',
        BAND_COLOR,
        BAND_RULE
      )}
    >
      {onClose && (
        // The band is centered in the window, so half of what the window has
        // beyond it, less the top bar's 16px (32px from 768px up), puts the X
        // under the avatar. Below 1384px that is the band's own edge.
        <button
          type="button"
          onClick={onClose}
          aria-label="Close this section"
          title="Close"
          className="absolute right-[calc(16px_-_(100vw_-_100%)_/_2)] top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900 tablet:!right-[calc(32px_-_(100vw_-_100%)_/_2)] tablet:!top-6"
        >
          <X className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
        </button>
      )}
      <div className={cn('grid grid-cols-1 items-center gap-x-9', HOME_COLUMNS)}>
        <div className="min-w-0">
          <HomeHero compact={!visitor} roomForClose={Boolean(onClose)} />
          {visitor && <HomeHowItWorks layout="row" className="mt-10 tablet:!mt-12 lg:!hidden" />}
        </div>
        {visitor && <HomeHowItWorks layout="stack" className="hidden min-w-0 lg:!block" />}
      </div>
    </div>
  );
}
