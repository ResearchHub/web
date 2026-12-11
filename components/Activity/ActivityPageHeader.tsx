'use client';

import { ActivityCacheBypassControl } from '@/components/Activity/ActivityCacheBypassControl';
import { RadiatingDot } from '@/components/ui/RadiatingDot';
import { useUser } from '@/contexts/UserContext';
import { isHubEditorOrModerator } from '@/utils/permissions';

/**
 * /activity's title, after a green dot blinking to say the feed is live, with the
 * moderators' shield menu for the feed's cache on the right.
 */
export function ActivityPageHeader() {
  const { user } = useUser();
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h1 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight text-gray-900 tablet:text-2xl">
        <RadiatingDot color="bg-green-500" className="h-2.5 w-2.5" />
        Latest activity on ResearchHub
      </h1>
      {isHubEditorOrModerator(user) && <ActivityCacheBypassControl />}
    </div>
  );
}
