'use client';

import { ActivityCacheBypassControl } from '@/components/Activity/ActivityCacheBypassControl';
import { PageHeader } from '@/components/ui/PageHeader';
import { useUser } from '@/contexts/UserContext';
import { isHubEditorOrModerator } from '@/utils/permissions';

/** /activity's title, with the moderators' shield menu for the feed's cache on the right. */
export function ActivityPageHeader() {
  const { user } = useUser();
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <PageHeader title="Activity" className="mb-0" />
      {isHubEditorOrModerator(user) && <ActivityCacheBypassControl />}
    </div>
  );
}
