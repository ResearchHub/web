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

/** Where the fund panel picks up after a round trip away, such as connecting Endaoment. */
export interface FundPanelResume {
  method: 'endaoment';
  /** The amount the funder had entered before leaving, when the return link kept it. */
  amountUsd: number | null;
}

interface FundPanelContextValue {
  isFundPanelOpen: boolean;
  /** Set when the page opened the panel to finish a payment started before a redirect. */
  resume: FundPanelResume | null;
  openFundPanel: () => void;
  closeFundPanel: () => void;
}

const FundPanelContext = createContext<FundPanelContextValue | null>(null);

/** The query parameters Endaoment's connect flow returns with, and the amount we add to it. */
export const ENDAOMENT_CONNECTED_PARAM = 'endaoment_connected';
export const FUND_AMOUNT_PARAM = 'fund_amount';

/**
 * Whether the page's fund panel is open. On an RFP or a proposal page the
 * sidebar card, the phone's action bar and the panel itself sit in different
 * parts of the layout; this is what they share.
 *
 * Back from connecting Endaoment (`?endaoment_connected=true`), it opens the
 * panel on Endaoment with the amount from before, then drops those parameters
 * from the address so a reload doesn't do it again.
 */
export function FundPanelProvider({ children }: { children: ReactNode }) {
  const [isFundPanelOpen, setIsFundPanelOpen] = useState(false);
  const [resume, setResume] = useState<FundPanelResume | null>(null);

  useEffect(() => {
    const url = new URL(globalThis.location.href);
    if (url.searchParams.get(ENDAOMENT_CONNECTED_PARAM) !== 'true') return;
    const amountUsd = Number(url.searchParams.get(FUND_AMOUNT_PARAM));
    setResume({ method: 'endaoment', amountUsd: amountUsd > 0 ? amountUsd : null });
    setIsFundPanelOpen(true);
    url.searchParams.delete(ENDAOMENT_CONNECTED_PARAM);
    url.searchParams.delete(FUND_AMOUNT_PARAM);
    globalThis.history.replaceState(globalThis.history.state, '', url.toString());
  }, []);

  const openFundPanel = useCallback(() => setIsFundPanelOpen(true), []);
  const closeFundPanel = useCallback(() => {
    setIsFundPanelOpen(false);
    setResume(null);
  }, []);

  const value = useMemo(
    () => ({ isFundPanelOpen, resume, openFundPanel, closeFundPanel }),
    [isFundPanelOpen, resume, openFundPanel, closeFundPanel]
  );
  return <FundPanelContext.Provider value={value}>{children}</FundPanelContext.Provider>;
}

export function useFundPanel(): FundPanelContextValue {
  const context = useContext(FundPanelContext);
  if (!context) throw new Error('useFundPanel must be used within FundPanelProvider');
  return context;
}
