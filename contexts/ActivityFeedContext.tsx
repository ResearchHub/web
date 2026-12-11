'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { useActivityFeed } from '@/hooks/useActivityFeed';

function isDisableCacheParam(value: string | null): boolean {
  return value === 'true' || value === '1';
}

type ActivityFeedHookValue = ReturnType<typeof useActivityFeed>;

interface ActivityFeedContextValue extends ActivityFeedHookValue {
  activate: () => void;
}

const ActivityFeedContext = createContext<ActivityFeedContextValue | null>(null);

/**
 * The /activity feed. Starts with `enabled: false` until `activate()`, then
 * loads unless the feed came back from memory (see useActivityFeed).
 */
export function ActivityFeedProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const disableCache = isDisableCacheParam(searchParams.get('disable_cache'));

  const [enabled, setEnabled] = useState(false);
  const activate = useCallback(() => setEnabled(true), []);
  const feed = useActivityFeed({ enabled, disableCache });

  const value: ActivityFeedContextValue = { ...feed, activate };

  return <ActivityFeedContext.Provider value={value}>{children}</ActivityFeedContext.Provider>;
}

/** The /activity feed (distinct from the parameterized `useActivityFeed` hook). */
export function useActivityFeeds() {
  const context = useContext(ActivityFeedContext);
  if (!context) {
    throw new Error('useActivityFeeds must be used within an ActivityFeedProvider');
  }
  return context;
}
