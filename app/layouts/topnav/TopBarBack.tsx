'use client';

import { ArrowLeft } from 'lucide-react';
import { WORKSPACE_PATH } from '@/components/AIMode/workspaceUrl';
import { useSmartBack } from '@/hooks/useSmartBack';
import { cn } from '@/utils/styles';

/**
 * The pages opened from a feed, a list or a link, by address: the detail
 * pages and the workspace. Each comes with where back leads when it was
 * opened directly, with nothing to go back to; for the workspace, My funding,
 * which lists the drafts. On each, the top bar holds the way back, left of
 * the logo.
 */
const PAGES_WITH_BACK: ReadonlyArray<readonly [prefix: string, fallbackHref: string]> = [
  [WORKSPACE_PATH, '/my-funding'],
  ['/rfp/', '/fund'],
  ['/proposal/', '/proposals'],
  ['/report/', '/'],
  ['/paper/', '/'],
  ['/post/', '/'],
  ['/question/', '/'],
  ['/author/', '/'],
];

/** Where back leads from the page at this address with no history, or null on one without a way back. */
export function backFallbackAt(pathname: string): string | null {
  return PAGES_WITH_BACK.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? null;
}

/** The way back's footprint, its icon in line with the page's left edge. */
const BACK_SPACE = '-ml-2 h-9 w-9 shrink-0';

/**
 * The way back, first in the top bar: a plain arrow like the bar's other icon
 * buttons, its icon in line with the page's left edge. From tablet up it sits
 * 4px down, as Explore does, level with the logo's wordmark, which sits below
 * the logo's middle. Beside the flask alone (on phones, and in the workspace:
 * `flaskAlone`) it stays centred.
 */
export function TopBarBackButton({
  fallbackHref,
  flaskAlone = false,
}: {
  readonly fallbackHref: string;
  readonly flaskAlone?: boolean;
}) {
  const goBack = useSmartBack(fallbackHref);
  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Back"
      title="Back"
      className={cn(
        BACK_SPACE,
        'flex items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100',
        !flaskAlone && 'tablet:translate-y-1'
      )}
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

/**
 * The way back's place, empty, on pages without one, so the logo sits where it
 * does with it. Phones skip it: there the logo starts at the page's left edge,
 * and a way back pushes it over.
 */
export function TopBarBackSpace() {
  return <span aria-hidden className={cn(BACK_SPACE, 'hidden tablet:!block')} />;
}
