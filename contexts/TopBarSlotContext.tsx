'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface TopBarSlotContextValue {
  /** Stands in for the title beside the logo: the workspace's view switch on a phone. */
  leftSlot: ReactNode;
  setLeftSlot: (node: ReactNode) => void;
  /**
   * What the page has open, named beside the logo. Null names nothing; ''
   * means the page is still loading what it names, and the bar shows a
   * placeholder until it does.
   */
  title: string | null;
  setTitle: (title: string | null) => void;
  /** Controls at the bar's right end, before the user's own, such as the workspace's view switch. */
  trailing: ReactNode;
  setTrailing: (node: ReactNode) => void;
}

const TopBarSlotContext = createContext<TopBarSlotContextValue | null>(null);

/**
 * Lets a page put what it has open, and its own controls, in the app's top
 * bar (see TopNav). Used by the workspace for the open document's title and
 * its view switch. Pages that set nothing get the bar's search instead.
 */
export function TopBarSlotProvider({ children }: { children: ReactNode }) {
  const [leftSlot, setLeftSlot] = useState<ReactNode>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [trailing, setTrailing] = useState<ReactNode>(null);
  const value = useMemo(
    () => ({
      leftSlot,
      setLeftSlot,
      title,
      setTitle,
      trailing,
      setTrailing,
    }),
    [leftSlot, title, trailing]
  );
  return <TopBarSlotContext.Provider value={value}>{children}</TopBarSlotContext.Provider>;
}

/** Returns the slot context, or null when rendered outside a provider. */
export function useTopBarSlot(): TopBarSlotContextValue | null {
  return useContext(TopBarSlotContext);
}
