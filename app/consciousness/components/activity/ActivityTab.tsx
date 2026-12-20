'use client';

import { useState } from 'react';
import { ActivityFeed } from './ActivityFeed';
import type { ActivityFilter } from './activityKind';

/** The Activity tab on phones, which have no room for the docked column. */
export function ActivityTab({ rfpDocumentId }: { rfpDocumentId: number }) {
  const [filter, setFilter] = useState<ActivityFilter>('all');
  return (
    <div className="mx-auto min-h-[70svh] max-w-[640px] pb-24 pt-2">
      <ActivityFeed filter={filter} onFilter={setFilter} rfpDocumentId={rfpDocumentId} belowTabs />
    </div>
  );
}
