'use client';

import { useEffect, useRef } from 'react';
import { FilterPanel } from './FilterPanel';
import type { RecruitingFiltersController } from './useRecruitingFilters';

interface FiltersSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly controller: RecruitingFiltersController;
}

/**
 * The filters on a phone: the rail's controls full screen, over the List
 * tab, ending in Apply. A successful Apply closes it; Escape and the close
 * button do too, keeping unapplied edits for the next time it opens.
 */
export function FiltersSheet({ open, onClose, controller }: FiltersSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
      tabIndex={-1}
      className="fixed inset-0 z-50 flex flex-col bg-white workspace-fade-in focus:outline-none tablet:hidden"
    >
      <FilterPanel controller={controller} variant="sheet" onClose={onClose} onApplied={onClose} />
    </div>
  );
}
