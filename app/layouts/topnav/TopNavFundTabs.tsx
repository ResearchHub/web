'use client';

import { COLUMN_CONTAINER } from '@/app/layouts/pageWidth';
import { Tabs } from '@/components/ui/Tabs';
import { useFeedTabsVisibility } from '@/contexts/FeedTabsVisibilityContext';
import { useFundTabs } from '@/hooks/useFundTabs';

/**
 * The feed's tabs (Activity, RFPs, Proposals) as a row under the top bar once
 * the page's own have scrolled out of sight, so another is a click away
 * anywhere down the feed. Lined up with the feed's column (COLUMN_CONTAINER,
 * the `narrow` page's box).
 */
export function TopNavFundTabs() {
  const { tabs, highlightedTab, handleTabChange, isFundPage } = useFundTabs();
  const { contentTabsHidden } = useFeedTabsVisibility();
  const shown = isFundPage && contentTabsHidden;

  return (
    <div
      aria-hidden={!shown}
      className="overflow-hidden transition-all duration-300 ease-in-out"
      style={{ maxHeight: shown ? '62px' : '0px', opacity: shown ? 1 : 0 }}
    >
      {shown && (
        <div className={COLUMN_CONTAINER}>
          <Tabs
            tabs={tabs}
            activeTab={highlightedTab}
            onTabChange={handleTabChange}
            variant="primary"
            className="!border-b-0"
          />
        </div>
      )}
    </div>
  );
}
