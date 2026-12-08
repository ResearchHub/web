'use client';

import { usePathname } from 'next/navigation';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { useFundTabs } from '@/hooks/useFundTabs';
import { useContentTabsVisibilitySentinel } from '@/hooks/useContentTabsVisibilitySentinel';
import { useUser } from '@/contexts/UserContext';
import { isHubEditorOrModerator } from '@/utils/permissions';
import { ActivityCacheBypassControl } from '@/components/Activity/ActivityCacheBypassControl';
import { IncludePrivateProposalsControl } from '@/components/Funding/IncludePrivateProposalsControl';

/**
 * The feed's tabs. `/activity`, where the homepage's See all activity leads, is
 * the feed alone, under its name instead.
 */
export function HomeTabs() {
  const feedAlone = usePathname() === '/activity';
  const { tabs, highlightedTab, handleTabChange, activeTab } = useFundTabs();
  const tabsSentinelRef = useContentTabsVisibilitySentinel(!feedAlone);
  const { user } = useUser();

  const canUsePrivilegedFeedControls = isHubEditorOrModerator(user);

  const rightContent = !canUsePrivilegedFeedControls ? undefined : activeTab === 'activity' ? (
    <ActivityCacheBypassControl />
  ) : activeTab === 'proposals' ? (
    <IncludePrivateProposalsControl />
  ) : activeTab === 'fund' ? (
    <IncludePrivateProposalsControl locked showAllRfpsToggle />
  ) : undefined;

  if (feedAlone) return <PageHeader title="Activity" className="mb-6" />;

  return (
    <div ref={tabsSentinelRef} className="mb-6 border-b border-gray-200">
      <Tabs
        tabs={tabs}
        activeTab={highlightedTab}
        onTabChange={handleTabChange}
        variant="primary"
        className="!border-b-0"
        rightContent={rightContent}
      />
    </div>
  );
}
