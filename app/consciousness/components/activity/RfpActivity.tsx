'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import type { FeedEntry } from '@/types/feed';
import { activityKind, type ActivityFilter } from './activityKind';
import { ActivityPanel } from './ActivityPanel';

interface RfpActivityValue {
  entries: FeedEntry[];
  isLoading: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
  /** Entries from the last seven days among those loaded. */
  weekCount: number;
  openPanel: (filter?: ActivityFilter) => void;
  closePanel: () => void;
  /** The docked column is folded to its strip of faces. */
  railFolded: boolean;
  setRailFolded: (folded: boolean) => void;
}

const RfpActivityContext = createContext<RfpActivityValue | null>(null);

export function useRfpActivity() {
  const ctx = useContext(RfpActivityContext);
  if (!ctx) throw new Error('useRfpActivity must be used within RfpActivityProvider');
  return ctx;
}

const WEEK_MS = 7 * 86_400_000;

/** The most the API gives at once, so "Show older" is rarely needed. */
const PAGE_SIZE = 100;

/**
 * The RFP's activity feed, as the RFP page reads it (`GrantPageContext`): one
 * request for the newest page, more on demand from the side panel. Also owns
 * the side panel, so the column and the bottom bar can both open it.
 */
export function RfpActivityProvider({
  grantId,
  rfpDocumentId,
  children,
}: {
  grantId: number | string;
  /** The RFP's own post, so rows about it don't repeat its title. */
  rfpDocumentId?: number | string;
  children: ReactNode;
}) {
  const feed = useActivityFeed({ scope: 'grants', grantId, pageSize: PAGE_SIZE });
  const [panel, setPanel] = useState<{ open: boolean; filter: ActivityFilter }>({
    open: false,
    filter: 'all',
  });

  const [railFolded, setRailFolded] = useState(false);

  const openPanel = useCallback(
    (filter: ActivityFilter = 'all') => setPanel({ open: true, filter }),
    []
  );
  const closePanel = useCallback(() => setPanel((p) => ({ ...p, open: false })), []);

  const value = useMemo((): RfpActivityValue => {
    const now = Date.now();
    const entries = feed.entries.filter((e) => activityKind(e) !== 'other');
    const recent = entries.filter((e) => now - Date.parse(e.timestamp) < WEEK_MS);
    return {
      entries,
      isLoading: feed.isLoading,
      hasMore: feed.hasMore,
      isLoadingMore: feed.isLoadingMore,
      loadMore: feed.loadMore,
      weekCount: recent.length,
      openPanel,
      closePanel,
      railFolded,
      setRailFolded,
    };
  }, [
    feed.entries,
    feed.isLoading,
    feed.hasMore,
    feed.isLoadingMore,
    feed.loadMore,
    openPanel,
    closePanel,
    railFolded,
  ]);

  return (
    <RfpActivityContext.Provider value={value}>
      {children}
      <ActivityPanel
        isOpen={panel.open}
        filter={panel.filter}
        onFilter={(filter) => setPanel((p) => ({ ...p, filter }))}
        onClose={closePanel}
        rfpDocumentId={rfpDocumentId}
      />
    </RfpActivityContext.Provider>
  );
}
