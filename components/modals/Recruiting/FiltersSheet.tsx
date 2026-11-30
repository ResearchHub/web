'use client';

import { useRef } from 'react';
import { DialogTitle } from '@headlessui/react';
import { FilterPanel } from '@/components/Recruiting/filters/FilterPanel';
import type { RecruitingFiltersController } from '@/components/Recruiting/filters/useRecruitingFilters';
import { BaseModal } from '@/components/ui/BaseModal';

interface FiltersSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly controller: RecruitingFiltersController;
  readonly onChangeInChat: () => void;
}

/**
 * The filters on a phone: the rail's controls full screen, over the List
 * tab, ending in Apply. A successful Apply closes it; Escape and the close
 * button do too, keeping unapplied edits for the next time it opens.
 *
 * Built on `BaseModal` with no title or footer, which makes it full screen:
 * the panel brings its own header (with the close button) and Apply. The
 * modal keeps focus inside and the page behind it inert.
 */
export function FiltersSheet({ open, onClose, controller, onChangeInChat }: FiltersSheetProps) {
  // Focus lands on the sheet itself, not on its first control.
  const sheetRef = useRef<HTMLDivElement>(null);
  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      initialFocus={sheetRef}
      showCloseButton={false}
      padding="p-0"
      // The dynamic viewport height, so Apply is not under a phone browser's toolbar.
      className="h-dvh"
      contentClassName="flex min-h-0 flex-col overflow-hidden"
    >
      {/* The dialog's name; the panel's own heading shows it on screen. */}
      <DialogTitle as="span" className="sr-only">
        Filters
      </DialogTitle>
      <div ref={sheetRef} tabIndex={-1} className="flex min-h-0 flex-1 flex-col focus:outline-none">
        <FilterPanel
          controller={controller}
          variant="sheet"
          onClose={onClose}
          onApplied={onClose}
          onChangeInChat={onChangeInChat}
        />
      </div>
    </BaseModal>
  );
}
