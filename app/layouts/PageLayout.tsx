'use client';

import { ReactNode } from 'react';
import { useMobileNavScroll } from '@/hooks/useMobileNavScroll';
import { cn } from '@/lib/utils';
import { ScrollContainerProvider } from '@/contexts/ScrollContainerContext';
import { GrantProvider } from '@/contexts/GrantContext';
import { FundraiseProvider } from '@/contexts/FundraiseContext';
import { FeedTabsVisibilityProvider } from '@/contexts/FeedTabsVisibilityContext';
import { TopBarSlotProvider } from '@/contexts/TopBarSlotContext';
import { usePageLayoutState } from './hooks/usePageLayoutState';
import { TopNavContainer } from './components/TopNavContainer';
import { PullToRefresh } from './components/PullToRefresh';
import { COLUMN_CONTAINER, PAGE_CONTAINER } from './pageWidth';

interface PageLayoutProps {
  children: ReactNode;
  className?: string;
  topBanner?: ReactNode;
  /** Full width under the page, inside the scrollport, as `topBanner` is over it. */
  bottomBanner?: ReactNode;
  /**
   * Tabs under the banner, as wide as the page. A sibling of the page box
   * rather than inside it, so they can stick to the top across the whole page
   * as it scrolls (see WorkPageTabs).
   */
  pageTabs?: ReactNode;
  fundraiseGrantId?: number;
  /**
   * `default` fills the homepage's 1320px box; `narrow` is one centered column,
   * 900px at most, for feeds, lists and documents (see pageWidth.ts).
   */
  contentWidth?: 'default' | 'narrow';
  /**
   * `home`: the homepage's top bar, with no hairline under it, since the
   * page's colored band starts right there, and no search for visitors, whom
   * the page leads to its prompt and Sign up (see TopNav).
   */
  topBar?: 'page' | 'home';
  /**
   * The page is an app surface, not a document: it fills the window under
   * the top bar edge to edge and manages its own scrolling. No page box or
   * padding.
   */
  fullBleed?: boolean;
}

function PageLayoutInner({
  children,
  className,
  topBanner,
  bottomBanner,
  pageTabs,
  contentWidth = 'default',
  fullBleed = false,
  topBar = 'page',
}: PageLayoutProps) {
  const isNarrow = contentWidth === 'narrow';

  const { scrollContainerRef, shellRef } = usePageLayoutState();

  useMobileNavScroll({ scrollContainerRef, shellRef });

  return (
    <ScrollContainerProvider scrollContainerRef={scrollContainerRef}>
      {/* Marked data-top-bar-hidden while the phone top bar is slid away. The
          bar and whatever moves with it follow that in CSS, so a scroll that
          hides or shows the bar re-renders nothing. */}
      <div ref={shellRef} className="group/shell flex app-shell-viewport">
        <TopNavContainer variant={topBar} />

        {fullBleed ? (
          // Offset from the fixed top bar exactly as the scrollport below is,
          // but nothing here scrolls: the page lays out its own panes in the
          // height that is left, so the top bar never hides on a phone.
          <div
            ref={scrollContainerRef}
            className={cn(
              'relative flex min-w-0 flex-1 flex-col overflow-hidden',
              'pt-[var(--top-bar-height)] mt-0',
              'tablet:!pt-0 tablet:!mt-[var(--top-bar-height)]'
            )}
          >
            {children}
          </div>
        ) : (
          /* The scrollport. Padding clears the fixed top bar on phones, where it
             hides on scroll; a margin does from the tablet breakpoint up. */
          <div
            ref={scrollContainerRef}
            className={cn(
              'flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain relative transition-all duration-150',
              'pt-[var(--top-bar-height)] mt-0',
              'tablet:!pt-0 tablet:!mt-[var(--top-bar-height)]'
            )}
          >
            {/* First, so the gap it opens sits above everything on the page. A
                full-bleed page never scrolls, so it has nothing to pull down. */}
            <PullToRefresh scrollContainerRef={scrollContainerRef} />

            {topBanner && <div className="w-full">{topBanner}</div>}
            {pageTabs}

            <div className={isNarrow ? COLUMN_CONTAINER : PAGE_CONTAINER}>
              <main className={cn('min-w-0 pb-4', topBanner ? 'py-3 sm:py-6' : 'py-6')}>
                <div className={cn('w-full max-w-full', className)}>{children}</div>
              </main>
            </div>

            {bottomBanner && <div className="w-full">{bottomBanner}</div>}
          </div>
        )}
      </div>
    </ScrollContainerProvider>
  );
}

export function PageLayout({ fundraiseGrantId, ...props }: PageLayoutProps) {
  return (
    <GrantProvider>
      <FundraiseProvider grantId={fundraiseGrantId}>
        <FeedTabsVisibilityProvider>
          <TopBarSlotProvider>
            <PageLayoutInner {...props} />
          </TopBarSlotProvider>
        </FeedTabsVisibilityProvider>
      </FundraiseProvider>
    </GrantProvider>
  );
}
