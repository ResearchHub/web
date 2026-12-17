'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { SidePanel } from '@/components/ui/SidePanel';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import type { FeedEntry } from '@/types/feed';
import { cn } from '@/utils/styles';
import type { RfpTabsLook } from '../RfpTabsContext';
import { activityKind, type ActivityFilter } from './activityKind';
import { ActivityFeed } from './ActivityFeed';

interface RfpActivityValue {
  entries: FeedEntry[];
  isLoading: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
  openPanel: (filter?: ActivityFilter) => void;
  closePanel: () => void;
  /** The docked column is folded to its strip of faces. */
  railFolded: boolean;
  setRailFolded: (folded: boolean) => void;
  /** The RFP's own post, so rows about it don't repeat its title. */
  rfpDocumentId: number;
  /** Where comments on the RFP live, and what one is called: "a comment". Null without that tab. */
  discussion: { href: string; noun: string } | null;
  /** Rows on a dark page take its light inks. */
  dark: boolean;
}

const RfpActivityContext = createContext<RfpActivityValue | null>(null);

export function useRfpActivity() {
  const ctx = useContext(RfpActivityContext);
  if (!ctx) throw new Error('useRfpActivity must be used within RfpActivityProvider');
  return ctx;
}

/** The activity, or null on a page shown without its tabs. */
export function useOptionalRfpActivity() {
  return useContext(RfpActivityContext);
}

/** The most the API gives at once, so "Show older" is rarely needed. */
const PAGE_SIZE = 100;

/**
 * The RFP's activity feed, as the RFP page reads it (`GrantPageContext`): one
 * request for the newest page, more on demand. Also owns the side panel, so
 * the folded column and anything else on the page can open it.
 */
export function RfpActivityProvider({
  grantId,
  rfpDocumentId,
  discussion,
  look,
  children,
}: {
  grantId: number | string;
  rfpDocumentId: number;
  discussion: RfpActivityValue['discussion'];
  look: RfpTabsLook;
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

  const value = useMemo(
    (): RfpActivityValue => ({
      entries: feed.entries.filter((e) => activityKind(e) !== 'other'),
      isLoading: feed.isLoading,
      hasMore: feed.hasMore,
      isLoadingMore: feed.isLoadingMore,
      loadMore: feed.loadMore,
      openPanel,
      closePanel,
      railFolded,
      setRailFolded,
      rfpDocumentId,
      discussion,
      dark: look.dark,
    }),
    [
      feed.entries,
      feed.isLoading,
      feed.hasMore,
      feed.isLoadingMore,
      feed.loadMore,
      openPanel,
      closePanel,
      railFolded,
      rfpDocumentId,
      discussion,
      look.dark,
    ]
  );

  return (
    <RfpActivityContext.Provider value={value}>
      {children}
      {/* Everything that has happened on the call, the full height of the
          window (the whole screen on phones, as SidePanel does). It renders
          outside the page, so it wears the page's class for its colours. */}
      <SidePanel isOpen={panel.open} onClose={closePanel} widthClassName="w-full tablet:w-[460px]">
        <div
          style={look.style}
          className={cn(look.scopeClass, 'min-h-full !bg-[var(--rt-panel)] text-[var(--rt-text)]')}
        >
          <div className="flex items-center justify-between px-4 pb-1 pt-5 tablet:px-6">
            <h2 className="text-[19px] font-semibold tracking-[-0.01em]">Activity on this call</h2>
            <button
              type="button"
              onClick={closePanel}
              aria-label="Close"
              className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-[var(--rt-soft)] hover:bg-[rgb(var(--rt-text-rgb)/0.06)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <ActivityFeed
            filter={panel.filter}
            onFilter={(filter) => setPanel((p) => ({ ...p, filter }))}
          />
        </div>
      </SidePanel>
    </RfpActivityContext.Provider>
  );
}
