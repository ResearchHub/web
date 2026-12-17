'use client';

import { createContext, useContext, type CSSProperties } from 'react';
import type { RfpTabId, RfpTabsConfig } from './tabs';

/** Someone behind a tab: a proposal's applicant, a commenter. */
export interface Face {
  name: string;
  avatarUrl: string | null;
}

/**
 * How the tabs dress for the page: its colours, and what a piece drawn
 * outside the page (the activity's side panel, in a portal) needs to wear
 * them too.
 */
export interface RfpTabsLook {
  /** `tabsThemeStyle(theme)`: the `--rt-*` colours. */
  style: CSSProperties;
  /**
   * The page's root class, where its own colour variables are defined
   * ("bpc157"). None for a page whose theme map holds the colours themselves.
   */
  scopeClass?: string;
  /** The whole page is dark: white logo, light rows in the activity. */
  dark: boolean;
  /** The hero is dark where the page is not: the bar and tabs over it wear this class. */
  heroClassName?: string;
}

export interface RfpTabsValue {
  config: RfpTabsConfig;
  look: RfpTabsLook;
  tab: RfpTabId;
  hrefFor: (id: RfpTabId, hash?: string) => string;
  goTo: (id: RfpTabId, hash?: string) => void;
  /** Opens the discussion tab with its box ready to type in. */
  startDiscussion: () => void;
  /** Goes up each time `startDiscussion` is called; the composer watches it. */
  discussionRequests: number;
  /** The discussion once its tab has loaded it: how many, and who wrote. */
  setDiscussion: (discussion: { count: number; faces: Face[] }) => void;
  /** The one comment a link asked for, if any: "#comment-12". A new object each time one is followed. */
  linked: { hash: string } | null;
}

export const RfpTabsContext = createContext<RfpTabsValue | null>(null);

export function useRfpTabs(): RfpTabsValue {
  const ctx = useContext(RfpTabsContext);
  if (!ctx) throw new Error('useRfpTabs must be used within RfpTabs');
  return ctx;
}

/** The tabs, or null on a page shown without them (no live RFP yet). */
export function useOptionalRfpTabs(): RfpTabsValue | null {
  return useContext(RfpTabsContext);
}
