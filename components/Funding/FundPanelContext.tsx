'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { holdWelcome } from '@/components/modals/Welcome/openWelcome';
import { type FundPanelResume, takeFundPanelResume } from './fundPanelResume';

interface FundPanelState {
  isFundPanelOpen: boolean;
  /** Set when the page opened the panel to finish a payment started before a redirect. */
  resume: FundPanelResume | null;
  openFundPanel: () => void;
  closeFundPanel: () => void;
}

/**
 * Whether a page's fund panel is open. When a funder comes back to the page from signing in or
 * from connecting Endaoment, it opens the panel on what they were paying (`fundPanelResume.ts`).
 * `canFund` false, for a call that takes no money, leaves it closed whatever the address says.
 */
export function useFundPanelState(canFund = true): FundPanelState {
  const [isFundPanelOpen, setIsFundPanelOpen] = useState(false);
  const [resume, setResume] = useState<FundPanelResume | null>(null);

  useEffect(() => {
    const leftOff = takeFundPanelResume();
    if (!leftOff || !canFund) return;
    holdWelcome();
    setResume(leftOff);
    setIsFundPanelOpen(true);
  }, [canFund]);

  const openFundPanel = useCallback(() => setIsFundPanelOpen(true), []);
  const closeFundPanel = useCallback(() => {
    setIsFundPanelOpen(false);
    setResume(null);
  }, []);

  return useMemo(
    () => ({ isFundPanelOpen, resume, openFundPanel, closeFundPanel }),
    [isFundPanelOpen, resume, openFundPanel, closeFundPanel]
  );
}

const FundPanelContext = createContext<FundPanelState | null>(null);

/**
 * Shares the page's fund panel state. On an RFP or a proposal page the sidebar card, the phone's
 * action bar and the panel itself sit in different parts of the layout.
 */
export function FundPanelProvider({ children }: { children: ReactNode }) {
  return (
    <FundPanelContext.Provider value={useFundPanelState()}>{children}</FundPanelContext.Provider>
  );
}

export function useFundPanel(): FundPanelState {
  const context = useContext(FundPanelContext);
  if (!context) throw new Error('useFundPanel must be used within FundPanelProvider');
  return context;
}
