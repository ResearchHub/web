'use client';

import { SidePanel } from '@/components/ui/SidePanel';
import { X } from 'lucide-react';
import { themeVars } from '../../theme';
import { ACTIVITY_SURFACE, ActivityFeed } from './ActivityFeed';
import type { ActivityFilter } from './activityKind';

/**
 * Everything that has happened on the call, in a right side panel the full
 * height of the window (the whole screen on phones, as SidePanel does).
 */
export function ActivityPanel({
  isOpen,
  filter,
  onFilter,
  onClose,
  rfpDocumentId,
}: {
  isOpen: boolean;
  filter: ActivityFilter;
  onFilter: (f: ActivityFilter) => void;
  onClose: () => void;
  rfpDocumentId?: number | string;
}) {
  return (
    <SidePanel isOpen={isOpen} onClose={onClose} widthClassName="w-full tablet:w-[460px]">
      <div
        style={{ ...themeVars('poster'), ...ACTIVITY_SURFACE }}
        className="min-h-full bg-[var(--o-ink)] text-[var(--o-text)]"
      >
        <div className="flex items-center justify-between px-4 pb-1 pt-5 tablet:px-6">
          <h2 className="text-[19px] font-semibold tracking-[-0.01em]">Activity on this call</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-[var(--o-soft)] hover:bg-[rgb(var(--o-text-rgb)/0.06)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ActivityFeed filter={filter} onFilter={onFilter} rfpDocumentId={rfpDocumentId} />
      </div>
    </SidePanel>
  );
}
