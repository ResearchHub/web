'use client';

import { ArrowLeft } from 'lucide-react';
import { useSmartBack } from '@/hooks/useSmartBack';
import { cn } from '@/utils/styles';

/**
 * The detail pages, opened from a feed, a list or a link, by address, each
 * with where back leads when it was opened directly, with nothing to go back
 * to. On each, the top bar holds the way back, left of the logo.
 */
const DETAIL_PAGES: ReadonlyArray<readonly [prefix: string, fallbackHref: string]> = [
  ['/rfp/', '/fund'],
  ['/proposal/', '/proposals'],
  ['/report/', '/'],
  ['/paper/', '/'],
  ['/post/', '/'],
  ['/question/', '/'],
  ['/author/', '/'],
];

/** Where back leads from the detail page at this address with no history, or null off one. */
export function backFallbackAt(pathname: string): string | null {
  return DETAIL_PAGES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? null;
}

/** The way back's footprint, its icon in line with the page's left edge. */
const BACK_SPACE = '-ml-2 h-9 w-9 shrink-0';

/**
 * The way back, first in the top bar: a plain arrow like the bar's other icon
 * buttons, its icon in line with the page's left edge. From tablet up it sits
 * 4px down, as Explore does, level with the logo's wordmark, which sits below
 * the logo's middle; phones show the flask alone, so there it stays centred.
 */
export function TopBarBackButton({ fallbackHref }: { readonly fallbackHref: string }) {
  const goBack = useSmartBack(fallbackHref);
  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Back"
      title="Back"
      className={cn(
        BACK_SPACE,
        'flex items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100 tablet:translate-y-1'
      )}
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

/**
 * The way back's place, empty, on pages without one, so the logo sits where it
 * does with it. Phones skip it: there the logo starts at the page's left edge,
 * and a detail page's way back pushes it over.
 */
export function TopBarBackSpace() {
  return <span aria-hidden className={cn(BACK_SPACE, 'hidden tablet:!block')} />;
}
