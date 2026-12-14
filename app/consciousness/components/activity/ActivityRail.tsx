'use client';

import { useMemo, useState } from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { cn } from '@/utils/styles';
import { useRfpTabs } from '../RfpTabs';
import { useRfpActivity } from './RfpActivity';
import { ACTIVITY_SURFACE, ActivityFeed } from './ActivityFeed';
import { KindAvatar } from './KindMark';
import { LiveDot } from './LiveDot';
import { toActivityView, type ActivityFilter, type ActivityView } from './activityKind';

/** Where the docked column fits beside the page (`sidebar-compact`). */
const DOCK_QUERY = '(min-width: 1240px)';

/**
 * The activity panel docked to the page's right edge: in view the whole way
 * down the call, below the hero, taking its own width instead of covering the
 * page. It folds to a
 * slim strip of the newest faces, which is also what narrower screens show;
 * there the strip opens the side panel. Phones have no room for either and
 * open it from the bottom bar.
 */
export function ActivityRail({ rfpDocumentId }: { rfpDocumentId: number }) {
  const { tab } = useRfpTabs();
  const activity = useRfpActivity();
  const { railFolded: folded, setRailFolded: setFolded } = activity;
  const [filter, setFilter] = useState<ActivityFilter>('all');

  const faces = useMemo(() => {
    const people = new Map<string, ActivityView>();
    for (const entry of activity.entries) {
      const view = toActivityView(entry);
      if (!people.has(view.actorName)) people.set(view.actorName, view);
      if (people.size === 7) break;
    }
    return [...people.values()];
  }, [activity.entries]);

  const unfold = () => {
    if (window.matchMedia(DOCK_QUERY).matches) setFolded(false);
    else activity.openPanel();
  };

  if (tab !== 'call') return null;
  return (
    <aside
      aria-label="Activity on this call"
      className="sticky top-[var(--tabs-h)] z-20 hidden h-[calc(100dvh-var(--tabs-h))] shrink-0 self-start pr-3 pt-3 tablet:block"
    >
      <div
        style={ACTIVITY_SURFACE}
        className="h-full overflow-hidden rounded-t-[20px] border border-b-0 border-[color:var(--o-line-2)] bg-[var(--o-ink)]"
      >
        <div className={cn('hidden h-full w-[340px] flex-col', !folded && 'sidebar-compact:flex')}>
          <div className="flex items-center gap-2.5 px-4 pb-2 pt-5">
            <LiveDot className="h-2 w-2" />
            <h2 className="text-[16px] font-semibold tracking-[-0.01em]">Activity</h2>
            <button
              type="button"
              onClick={() => setFolded(true)}
              aria-label="Fold activity away"
              className="-mr-1.5 ml-auto flex h-8 w-8 items-center justify-center rounded-full text-[var(--o-mute)] hover:bg-[rgb(var(--o-text-rgb)/0.06)] hover:text-[var(--o-text)]"
            >
              <PanelRightClose className="h-[18px] w-[18px]" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
            <ActivityFeed
              filter={filter}
              onFilter={setFilter}
              rfpDocumentId={rfpDocumentId}
              dense
            />
          </div>
        </div>

        <button
          type="button"
          onClick={unfold}
          aria-label="Show activity"
          className={cn(
            'flex h-full w-[68px] flex-col items-center gap-4 pt-5 transition-colors hover:bg-[rgb(var(--o-text-rgb)/0.04)]',
            !folded && 'sidebar-compact:hidden'
          )}
        >
          <PanelRightOpen aria-hidden className="h-[18px] w-[18px] text-[var(--o-mute)]" />
          <span className="flex flex-col gap-3.5">
            {faces.map((v) => (
              <KindAvatar key={v.id} view={v} size={34} />
            ))}
          </span>
        </button>
      </div>
    </aside>
  );
}
