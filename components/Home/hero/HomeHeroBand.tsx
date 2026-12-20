'use client';

import { HomeHero } from './HomeHero';

/**
 * The top of the homepage's main column, over the lists: the hero on a pale
 * blue panel, as wide as the lists, with Latest activity beside it from
 * 1024px up. It is the page's primary action, so nobody can close it.
 */
export function HomeHeroBand() {
  return (
    <div className="rounded-2xl border border-primary-100 bg-primary-50/70 px-4 pb-5 pt-6 tablet:!px-7 tablet:!pb-6 tablet:!pt-7">
      <HomeHero />
    </div>
  );
}
