'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useMobileNavScroll } from '@/hooks/useMobileNavScroll';
import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { cn } from '@/lib/utils';
import { ScrollContainerProvider } from '@/contexts/ScrollContainerContext';
import { GrantProvider } from '@/contexts/GrantContext';
import { FundraiseProvider } from '@/contexts/FundraiseContext';
import { TopBarSlotProvider } from '@/contexts/TopBarSlotContext';
import { usePageLayoutState } from './hooks/usePageLayoutState';
import { TopNavContainer } from './components/TopNavContainer';
import { PullToRefresh } from './components/PullToRefresh';
import { PageBack, backFallbackAt } from './components/PageBack';
import { HelpCorner } from './components/HelpCorner';
import { SiteFooter } from './components/SiteFooter';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { EDGE_SIDEBAR_COLUMNS, PAGE_BOX, PAGE_COLUMNS, type ContentWidth } from './pageWidth';

interface PageLayoutProps {
  children: ReactNode;
  className?: string;
  topBanner?: ReactNode;
  /** Full width under the page, inside the scrollport, as `topBanner` is over it. */
  bottomBanner?: ReactNode;
  /**
   * The page's last row, under `bottomBanner`, at the bottom of the screen
   * when the page is shorter: the site's footer (SiteFooter) unless the page
   * brings its own, as the homepage does on its closing band.
   */
  footer?: ReactNode;
  /**
   * Tabs under the banner, as wide as the page. A sibling of the page box
   * rather than inside it, so they can stick to the top across the whole page
   * as it scrolls (see WorkPageTabs).
   */
  pageTabs?: ReactNode;
  fundraiseGrantId?: number;
  /**
   * `default` fills the homepage's 1320px box; `narrow` is one centered column,
   * 900px at most, for feeds and documents. `document` (1180px, the registered
   * report) and `cover` (1012px, an RFP under its cover) give the main column
   * what a sidebar against the box's right edge leaves (see pageWidth.ts).
   */
  contentWidth?: ContentWidth;
  /**
   * A narrow column beside the main one from 1024px up (300px, 320px from
   * 1200px), stuck under the top bar, or under `pageTabs`, as the page
   * scrolls. It shares the page's box, so a `narrow` page stays 900px wide
   * with it; on a `document` or `cover` page it's 320px against the box's
   * right edge and runs to the bottom of the screen. Narrower screens don't
   * get it, so the page shows what it holds some other way there.
   */
  rightSidebar?: ReactNode;
  /** The sidebar is cards of its own: no gray panel around it. */
  rightSidebarBare?: boolean;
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

/**
 * Where the sidebar sticks, and how tall it is. Against the box's edge it
 * runs to the bottom of the screen from 16px under the page's tabs stuck at
 * the top (55px with their rule), or 16px under the top bar when it's cards
 * of its own, or else right under the bar. Elsewhere it sits 24px under the
 * bar or the tabs and stops 24px over the bottom when it's taller than the
 * screen.
 */
function sidebarStick({
  atEdge,
  hasPageTabs,
  bare,
}: {
  atEdge: boolean;
  hasPageTabs: boolean;
  bare: boolean;
}) {
  if (atEdge) {
    if (hasPageTabs) {
      return 'top-[calc(55px+1rem)] h-[calc(100dvh-var(--top-bar-height)-55px-1rem)]';
    }
    return bare
      ? 'top-4 h-[calc(100dvh-var(--top-bar-height)-1rem)]'
      : 'top-0 h-[calc(100dvh-var(--top-bar-height))]';
  }
  return hasPageTabs
    ? 'top-[calc(55px+1.5rem)] max-h-[calc(100dvh-var(--top-bar-height)-55px-3rem)]'
    : 'top-6 max-h-[calc(100dvh-var(--top-bar-height)-3rem)]';
}

function PageLayoutInner({
  children,
  className,
  topBanner,
  bottomBanner,
  footer = <SiteFooter />,
  pageTabs,
  contentWidth = 'default',
  rightSidebar,
  rightSidebarBare = false,
  fullBleed = false,
  topBar = 'page',
}: PageLayoutProps) {
  // A document's or a cover page's sidebar sits against the box's right edge.
  const atEdge = contentWidth === 'document' || contentWidth === 'cover';
  const hasSidebar = Boolean(rightSidebar);
  // Once it's known the screen is too narrow for the sidebar, it isn't
  // rendered at all, so its cards don't load their data there.
  const isWide = useMediaQuery('(min-width: 1024px)');

  const { scrollContainerRef, shellRef } = usePageLayoutState();
  // A detail page (an RFP, a proposal, a paper...) gets a way back at its top
  // left, under the top bar's menu.
  const backFallback = backFallbackAt(usePathname());

  useMobileNavScroll({ scrollContainerRef, shellRef });
  // Back to this page lands where the reader left it.
  useScrollRestoration(scrollContainerRef);

  const main = (
    <main className={cn('min-w-0 pb-4', topBanner ? 'py-3 sm:py-6' : 'py-6')}>
      <div
        className={cn(
          'w-full max-w-full',
          // Until the sidebar shows, a cover page's column stops at 860px.
          contentWidth === 'cover' && 'tablet:!max-w-[860px]',
          className
        )}
      >
        {children}
      </div>
    </main>
  );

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

            {/* At least as tall as the screen, so a short page's footer sits at
                its bottom. The page itself is in a block of its own, laid out
                as it would be without the footer. */}
            <div className="flex min-h-full flex-col">
              <div className="flex-1">
                <PageBack fallbackHref={backFallback} contentWidth={contentWidth}>
                  {topBanner && <div className="w-full">{topBanner}</div>}
                  {pageTabs}

                  <div className={PAGE_BOX[contentWidth]}>
                    {hasSidebar ? (
                      <div
                        className={cn(
                          'lg:grid',
                          atEdge ? EDGE_SIDEBAR_COLUMNS : cn('lg:gap-x-9', PAGE_COLUMNS)
                        )}
                      >
                        {main}
                        {/* As tall as the main column, so what's in it can stick.
                            Its top lines up with the main column's content, or on
                            a document page sits 40px down. */}
                        <aside
                          className={cn(
                            'hidden min-w-0 lg:block',
                            contentWidth === 'document' ? 'pt-10' : 'pt-6'
                          )}
                        >
                          <div
                            className={cn(
                              'sticky overflow-y-auto scrollbar-on-hover',
                              sidebarStick({
                                atEdge,
                                hasPageTabs: Boolean(pageTabs),
                                bare: rightSidebarBare,
                              }),
                              !rightSidebarBare && 'rounded-xl bg-gray-50/80 p-4'
                            )}
                          >
                            {isWide !== false && rightSidebar}
                          </div>
                        </aside>
                      </div>
                    ) : (
                      main
                    )}
                  </div>
                </PageBack>

                {bottomBanner && <div className="w-full">{bottomBanner}</div>}
              </div>
              {footer}
            </div>
          </div>
        )}

        {/* Help and Contact us. The workspace has its ? in the top bar instead. */}
        {!fullBleed && <HelpCorner />}
      </div>
    </ScrollContainerProvider>
  );
}

export function PageLayout({ fundraiseGrantId, ...props }: PageLayoutProps) {
  return (
    <GrantProvider>
      <FundraiseProvider grantId={fundraiseGrantId}>
        <TopBarSlotProvider>
          <PageLayoutInner {...props} />
        </TopBarSlotProvider>
      </FundraiseProvider>
    </GrantProvider>
  );
}
