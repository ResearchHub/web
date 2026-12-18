'use client';

import { X } from 'lucide-react';
import { HomeHero } from './HomeHero';

/**
 * The top of the homepage's main column, over the lists: the hero on a pale
 * blue panel, as wide as the lists, with Latest activity beside it from
 * 1024px up. A member gets an X in its top right corner that closes it
 * (`onClose`); a visitor can't close it.
 */
export function HomeHeroBand({ onClose }: { readonly onClose?: () => void }) {
  return (
    <div className="relative rounded-2xl border border-primary-100 bg-primary-50/70 px-4 pb-6 pt-7 tablet:!px-8 tablet:!pb-8 tablet:!pt-9">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close this section"
          title="Close"
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900 tablet:!right-4 tablet:!top-4"
        >
          <X className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
        </button>
      )}
      <HomeHero roomForClose={Boolean(onClose)} />
    </div>
  );
}
