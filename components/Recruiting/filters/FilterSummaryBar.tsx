'use client';

import type { RefObject } from 'react';
import { Lock, SlidersHorizontal } from 'lucide-react';
import { useRecruitingFilterOptions } from '@/hooks/useRecruitingFilterOptions';
import type { RecruitingFilters } from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { filtersSummary, hasFilters } from './filterFormat';

interface FilterSummaryBarProps {
  /** The filters in force; null until the list has loaded. */
  readonly filters: RecruitingFilters | null;
  readonly locked: boolean;
  /** Opens the rail (or, on a phone, the filters sheet). */
  readonly onOpen: () => void;
  readonly className?: string;
  /** Where focus goes back to when the rail or sheet closes. */
  readonly buttonRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * One line above the cards while the rail is hidden: a Filters button that
 * says whether any are set, then the filters in force in words.
 */
export function FilterSummaryBar({
  filters,
  locked,
  onOpen,
  className,
  buttonRef,
}: FilterSummaryBarProps) {
  const active = filters != null && hasFilters(filters);
  // Region labels and country names come from the filter options: asked for
  // only when there are countries to name.
  const { options } = useRecruitingFilterOptions((filters?.countries.length ?? 0) > 0);
  const summary = active ? filtersSummary(filters, options) : 'No filters';
  return (
    <div
      className={cn(
        'flex shrink-0 items-center gap-2.5 border-b border-gray-200 bg-white px-4 py-1.5',
        className
      )}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={onOpen}
        aria-label={active ? 'Filters (some set)' : 'Filters'}
        className="relative flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        Filters
        {active && <span className="h-1.5 w-1.5 rounded-full bg-primary-600" aria-hidden="true" />}
        {locked && <Lock className="h-3 w-3 text-gray-400" aria-hidden="true" />}
      </button>
      <p
        className={cn(
          'min-w-0 flex-1 truncate text-xs',
          active ? 'text-gray-700' : 'text-gray-400'
        )}
        title={active ? summary : undefined}
      >
        {summary}
      </p>
    </div>
  );
}

/** Focuses `ref` once the next frame has rendered (the control it names may only show then). */
export function focusNextFrame(ref: RefObject<HTMLElement | null>) {
  requestAnimationFrame(() => ref.current?.focus());
}
