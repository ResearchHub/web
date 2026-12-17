import type { ReactNode } from 'react';
import { cn } from '@/utils/styles';

interface StickyActionBarProps {
  children: ReactNode;
  /**
   * The page's right sidebar carries these actions from 1024px up, so the bar
   * is only for narrower screens, where the page's column fills the screen.
   */
  besideSidebar?: boolean;
}

/** A page's main actions, stuck to the bottom of its column as the page scrolls. */
export function StickyActionBar({ children, besideSidebar = false }: StickyActionBarProps) {
  return (
    // While the page's column fills the screen it runs edge to edge, and on a
    // phone it pads itself clear of the home indicator, or of whatever covers
    // the bottom of the screen (X's docked post, see XInAppBrowser). From 964px, where a
    // one-column page stops growing (COLUMN_CONTAINER), it lines up with the
    // column. Marked so the help corner's ? rises above it (HelpCorner).
    <div
      data-sticky-action-bar
      className={cn(
        'sticky bottom-0 z-20 -mx-4 mt-6 flex items-center gap-2 border-t border-gray-200 bg-white px-4 pt-3',
        'pb-[max(0.75rem,env(safe-area-inset-bottom,0px),var(--covered-bottom,0px))]',
        'tablet:!-mx-8 tablet:!px-8 tablet:!pb-3',
        besideSidebar ? 'lg:!hidden' : 'min-[964px]:!mx-0 min-[964px]:!px-0'
      )}
    >
      {children}
    </div>
  );
}
