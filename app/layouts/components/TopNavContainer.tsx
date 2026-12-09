'use client';

import { cn } from '@/utils/styles';
import { TopNav } from '../topnav/TopNav';

/**
 * Holds TopNav at the top of the window, full width. On phones it slides
 * away on scroll and comes back on the way up.
 */
export function TopNavContainer({ variant }: { readonly variant: 'page' | 'home' }) {
  return (
    <div
      data-top-bar-container
      className={cn(
        'fixed inset-x-0 top-0 z-[60] tablet:!z-50',
        'transition-transform duration-300 ease-in-out tablet:!transform-none translate-y-0',
        'group-data-[top-bar-hidden]/shell:-translate-y-full'
      )}
    >
      <TopNav variant={variant} />
    </div>
  );
}
