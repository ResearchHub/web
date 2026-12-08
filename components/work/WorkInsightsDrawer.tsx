'use client';

import { ReactNode, useState } from 'react';
import { SwipeableDrawer } from '@/components/ui/SwipeableDrawer';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';

/**
 * A work's details (journal, versions, peer reviews, DOI, license, formats) in
 * a sheet from the bottom of the screen, opened by the header's Insights
 * button. Edge to edge on phones, a centered sheet from tablet up.
 */
export function WorkInsightsDrawer({ children }: { children: ReactNode }) {
  const { insightsOpen, setInsightsOpen } = useWorkTab();
  // Mounts the first time it opens: mounted from the start, every card in it
  // would load its data on every visit.
  const [hasOpened, setHasOpened] = useState(false);
  if (insightsOpen && !hasOpened) setHasOpened(true);

  return (
    <SwipeableDrawer
      isOpen={insightsOpen}
      onClose={() => setInsightsOpen(false)}
      // As tall as the details; a long list (many peer reviews) scrolls inside.
      height="auto"
      maxHeight="85dvh"
      className="tablet:!mx-auto tablet:!max-w-[640px]"
    >
      {hasOpened && children}
    </SwipeableDrawer>
  );
}
