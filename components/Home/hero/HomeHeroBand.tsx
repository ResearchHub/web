'use client';

import { cn } from '@/utils/styles';
import { HomeHowItWorks } from '../howItWorks/HomeHowItWorks';
import { HOME_COLUMNS } from '../homeLayout';
import { HomeVisitorHero } from './HomeVisitorHero';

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
 * window so it reads apart from the lists under it: the question and the
 * prompt, with the ResearchHub Process beside them from 1024px up, the two
 * centered on each other (the Process under them on smaller screens). The
 * Process is the taller one, so it sets the band's height.
 */
export function HomeHeroBand() {
  return (
    <div
      className={cn(
        'relative isolate -mt-6 pb-10 pt-8 tablet:!pb-12 tablet:!pt-12',
        BAND_COLOR,
        BAND_RULE
      )}
    >
      <div className={cn('grid grid-cols-1 items-center gap-x-9', HOME_COLUMNS)}>
        <div className="min-w-0">
          <HomeVisitorHero />
          <HomeHowItWorks layout="row" className="mt-10 tablet:!mt-12 lg:!hidden" />
        </div>
        <HomeHowItWorks layout="stack" className="hidden min-w-0 lg:!block" />
      </div>
    </div>
  );
}
