'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useSmartBack } from '@/hooks/useSmartBack';
import { cn } from '@/utils/styles';
import type { ContentWidth } from '../pageWidth';

/**
 * The detail pages, opened from a feed, a list or a link, by address, each
 * with where back leads when it was opened directly, with nothing to go back
 * to. Each opens on a header that holds the way back on narrower screens: a
 * cover (WorkCover) or the gray band (HeroHeader).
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

/**
 * From these window widths the margin left of the page's box has room for
 * the way back: 40px wide, centred under the top bar's menu (22px from the
 * window's edge), and 24px clear of the page, whose content starts 32px
 * inside the box. A wider box needs a wider window. `margin` shows the
 * margin's button from there; `header` hides the header's.
 */
const MARGIN_FROM: Record<ContentWidth, { margin: string; header: string }> = {
  narrow: { margin: 'min-[1072px]:!flex', header: 'min-[1072px]:!hidden' }, // 964px box
  cover: { margin: 'min-[1120px]:!flex', header: 'min-[1120px]:!hidden' }, // 1012px box
  document: { margin: 'min-[1288px]:!flex', header: 'min-[1288px]:!hidden' }, // 1180px box
  default: { margin: 'min-[1428px]:!flex', header: 'min-[1428px]:!hidden' }, // 1320px box
};

interface PageBackValue {
  readonly goBack: () => void;
  /** For the header's button: hides it where the margin's takes over. */
  readonly headerClass: string;
}

const PageBackContext = createContext<PageBackValue | null>(null);

/** The page's way back, for its header to hold; null off a detail page. */
export function usePageBack() {
  return useContext(PageBackContext);
}

/** The way back: a round arrow, white over a cover's image, outlined elsewhere. */
export function PageBackButton({
  onClick,
  onImage = false,
  className,
}: {
  readonly onClick: () => void;
  readonly onImage?: boolean;
  readonly className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Back"
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-800 transition-colors',
        onImage
          ? 'bg-white/90 shadow-sm backdrop-blur hover:bg-white'
          : 'border border-gray-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:border-gray-300 hover:bg-gray-50',
        className
      )}
    >
      <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}

/**
 * A detail page's way back, at its top left under the top bar's menu, and
 * scrolling with it: in the margin beside the page where there's room, else
 * on the page's header (WorkCover and HeroHeader read it here). Wraps the
 * page's content; off a detail page (`fallbackHref` null) it adds nothing.
 */
export function PageBack({
  fallbackHref,
  contentWidth,
  children,
}: {
  readonly fallbackHref: string | null;
  readonly contentWidth: ContentWidth;
  readonly children: ReactNode;
}) {
  if (fallbackHref == null) return children;
  return (
    <DetailPageBack fallbackHref={fallbackHref} contentWidth={contentWidth}>
      {children}
    </DetailPageBack>
  );
}

function DetailPageBack({
  fallbackHref,
  contentWidth,
  children,
}: {
  readonly fallbackHref: string;
  readonly contentWidth: ContentWidth;
  readonly children: ReactNode;
}) {
  const goBack = useSmartBack(fallbackHref);
  const { margin, header } = MARGIN_FROM[contentWidth];
  const value = useMemo(() => ({ goBack, headerClass: header }), [goBack, header]);

  return (
    <PageBackContext.Provider value={value}>
      {/* Level with the top of the header. Takes no room. */}
      <div className="relative h-0">
        <PageBackButton
          onClick={goBack}
          className={cn('absolute left-[22px] top-6 z-10 hidden', margin)}
        />
      </div>
      {children}
    </PageBackContext.Provider>
  );
}
