import type { ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * Where the footer is pinned, which sets how far it reaches out past the
 * container's padding to sit flush with its edges: SwipeableDrawer pads its
 * content by 16px, and the side panels pad theirs by 24px.
 *
 * A sticky element stops at its scroll container's padding, so in the drawer,
 * whose scroll area is the padded box, it sticks 16px further down to meet the
 * edge. The side panel's padding is inside its scroll area, so it needs none.
 */
export type PinnedFooterContainer = 'drawer' | 'panel';

const EDGE_TO_EDGE: Record<PinnedFooterContainer, string> = {
  drawer: '-bottom-4 -mx-4 -mb-4 px-4 pb-4',
  panel: 'bottom-0 -mx-6 -mb-6 px-6 pb-6',
};

/**
 * A drawer's or side panel's actions, stuck to its bottom edge while the rest
 * scrolls. It sits last in a flex column and pushes itself down. A drawer as
 * tall as its content leaves it nothing to push into, so a spacer keeps at
 * least 24px between it and what is above.
 */
export function PinnedFooter({
  container,
  className,
  children,
}: {
  container: PinnedFooterContainer;
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <div aria-hidden="true" className="h-6 shrink-0" />
      <div
        className={cn(
          'sticky z-10 mt-auto border-t border-gray-100 bg-white pt-4',
          EDGE_TO_EDGE[container],
          className
        )}
      >
        {children}
      </div>
    </>
  );
}
