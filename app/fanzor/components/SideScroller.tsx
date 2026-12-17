'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useSideScroll } from '@/components/RfpLanding/useSideScroll';
import { cn } from '@/utils/styles';

const ARROW =
  'flex h-11 w-11 items-center justify-center rounded-full border border-[color:var(--fz-line-2)] text-[var(--fz-soft)] transition-colors hover:bg-[rgb(var(--fz-text-rgb)/0.08)] hover:text-[var(--fz-text)] disabled:pointer-events-none disabled:opacity-30';

/**
 * A row to scroll sideways when it does not fit: swiped on a phone, where it
 * snaps to each item, and scrolled or stepped with the arrow buttons on
 * wider screens. The row opens under the headline and runs out to the edge
 * of the window, and whichever edge has more to see fades (`fz-side` in
 * fanzor.css). When everything fits, the hint and the arrows are not shown.
 */
export function SideScroller({
  label,
  hint,
  children,
  className,
}: {
  /** Names the row for assistive technology. */
  label: string;
  /** Shown on phones while there is more to see. */
  hint: string;
  children: ReactNode;
  className?: string;
}) {
  const { ref, edges, step } = useSideScroll<HTMLDivElement>();
  const more = edges.left || edges.right;
  return (
    <div className={className}>
      {more && (
        <div className="flex items-center">
          <p className="flex items-center gap-2 text-[13px] text-[var(--fz-mute)] tablet:hidden">
            {hint}
            {edges.right ? (
              <ArrowRight aria-hidden className="h-3.5 w-3.5" />
            ) : (
              <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
            )}
          </p>
          <div className="ml-auto hidden gap-2 tablet:flex">
            <button
              type="button"
              aria-label="Back"
              disabled={!edges.left}
              onClick={() => step(-1)}
              className={ARROW}
            >
              <ArrowLeft aria-hidden className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="More"
              disabled={!edges.right}
              onClick={() => step(1)}
              className={ARROW}
            >
              <ArrowRight aria-hidden className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        data-fade-left={edges.left || undefined}
        data-fade-right={edges.right || undefined}
        // Positioned, so anything absolute inside (screen-reader text) scrolls
        // with the row instead of widening the page.
        className={cn(
          'fz-side relative snap-x snap-mandatory overflow-x-auto py-1 focus-visible:outline-none tablet:snap-none',
          more ? 'mt-6' : 'mt-2'
        )}
      >
        {children}
      </div>
    </div>
  );
}
