import type { ReactNode } from 'react';
import { cn } from '@/utils/styles';

/** A page's main actions, stuck to the bottom of its column as the page scrolls. */
export function StickyActionBar({ children }: { children: ReactNode }) {
  return (
    // While the page's column fills the screen it runs edge to edge, and on a
    // phone it pads itself clear of the home indicator. From 964px, where the
    // column stops growing (COLUMN_CONTAINER), it lines up with the column.
    <div
      className={cn(
        'sticky bottom-0 z-20 -mx-4 mt-6 flex items-center gap-2 border-t border-gray-200 bg-white px-4 pt-3',
        'pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]',
        'tablet:!-mx-8 tablet:!px-8 tablet:!pb-3 min-[964px]:!mx-0 min-[964px]:!px-0'
      )}
    >
      {children}
    </div>
  );
}
