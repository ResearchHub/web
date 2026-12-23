'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/**
 * `activity` is a phone-only tab with no route of its own: the dock shows it on
 * wide screens. `insights` is the AI's read of a proposal.
 */
export type TabType =
  | 'paper'
  | 'updates'
  | 'reviews'
  | 'bounties'
  | 'conversation'
  | 'activity'
  | 'insights';

interface WorkTabContextValue {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  insightsOpen: boolean;
  setInsightsOpen: (open: boolean) => void;
}

const NOOP_TAB_CONTEXT: WorkTabContextValue = {
  activeTab: 'paper',
  setActiveTab: () => {},
  insightsOpen: false,
  setInsightsOpen: () => {},
};

const WorkTabContext = createContext<WorkTabContextValue | null>(null);

export function useWorkTab() {
  const ctx = useContext(WorkTabContext);
  return ctx ?? NOOP_TAB_CONTEXT;
}

const ROUTED_TABS: TabType[] = ['updates', 'conversation', 'reviews', 'bounties', 'insights'];

/**
 * Which tab a work's route opens on: `/<type>/<id>/<slug>/<tab>` for each
 * tab, the work's own page for the paper. Only the segment after the slug
 * counts, so a slug like `updates-on-crispr` still opens the paper.
 */
function getTabFromPath(path: string): TabType {
  const segment = path.split('/')[4] as TabType | undefined;
  return segment && ROUTED_TABS.includes(segment) ? segment : 'paper';
}

export function WorkTabProvider({
  children,
  hasInsights = true,
}: {
  children: ReactNode;
  /** Without insights, their address opens the paper. */
  hasInsights?: boolean;
}) {
  const pathname = usePathname();
  const [openTab, setActiveTab] = useState<TabType>(() => getTabFromPath(pathname));
  const activeTab = openTab === 'insights' && !hasInsights ? 'paper' : openTab;
  const [insightsOpen, setInsightsOpen] = useState(false);

  // A link to another of the work's tabs keeps this layout mounted: follow it.
  const [tabPath, setTabPath] = useState(pathname);
  if (pathname !== tabPath) {
    setTabPath(pathname);
    const tabFromPath = getTabFromPath(pathname);
    // Activity has no route: it moves the address to the work's own page as
    // it opens, and that move keeps it open.
    const keepsActivity = tabFromPath === 'paper' && activeTab === 'activity';
    if (!keepsActivity) setActiveTab(tabFromPath);
  }

  return (
    <WorkTabContext.Provider value={{ activeTab, setActiveTab, insightsOpen, setInsightsOpen }}>
      {children}
    </WorkTabContext.Provider>
  );
}
