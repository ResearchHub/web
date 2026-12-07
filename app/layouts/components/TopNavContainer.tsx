'use client';

import { cn } from '@/utils/styles';
import { TopNav } from '../topnav/TopNav';

/**
 * Holds TopNav at the top of the window, full width since there is no left
 * column beside it. On phones it slides away on scroll like the usual top bar.
 */
export function TopNavContainer() {
  return (
    <div
      data-top-bar-container
      className={cn(
        'fixed inset-x-0 top-0 z-[60] tablet:!z-50',
        'transition-transform duration-300 ease-in-out tablet:!transform-none translate-y-0',
        'group-data-[top-bar-hidden]/shell:-translate-y-full'
      )}
    >
      <TopNav />
    </div>
  );
}
