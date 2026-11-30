'use client';

import { useCallback, useState } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';

/**
 * The window width the filter rail (260px), cards at a readable width (620px)
 * and the chat (400px) need side by side. Below it only one side panel is
 * open at a time.
 */
export const BOTH_PANELS_MIN_WIDTH = 1280;

// Not the first key: what that one remembers was chosen for the table's layout.
const STORAGE_KEY = 'rh-recruiting-panels-2';

interface PanelPrefs {
  readonly chat: boolean;
  readonly rail: boolean;
}

const DEFAULT_PREFS: PanelPrefs = { chat: true, rail: true };

function readPrefs(): PanelPrefs {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    return {
      chat: typeof raw?.chat === 'boolean' ? raw.chat : DEFAULT_PREFS.chat,
      rail: typeof raw?.rail === 'boolean' ? raw.rail : DEFAULT_PREFS.rail,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function writePrefs(prefs: PanelPrefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Private mode or storage full: the choice lasts for this page only.
  }
}

export interface PanelLayout {
  /** The chat shows beside the list (from the tablet width up). */
  readonly chatOpen: boolean;
  /** The filter rail shows beside the list (from the tablet width up). */
  readonly railOpen: boolean;
  /** The window is wide enough for both. */
  readonly wide: boolean;
  readonly setChatOpen: (open: boolean) => void;
  readonly setRailOpen: (open: boolean) => void;
}

/**
 * Which side panels are open, remembered in this browser. Both are open by
 * default; the filters win when there is room for only one, and opening the
 * chat there closes them. Nothing here opens a panel by itself: only the
 * user's own clicks change the choice.
 */
export function usePanelLayout(): PanelLayout {
  // Mounted on the client only (after the user loads), so storage can seed the state.
  const [prefs, setPrefs] = useState<PanelPrefs>(() =>
    typeof window === 'undefined' ? DEFAULT_PREFS : readPrefs()
  );
  const wide = useMediaQuery(`(min-width: ${BOTH_PANELS_MIN_WIDTH}px)`) ?? true;

  const update = useCallback((next: (prev: PanelPrefs) => PanelPrefs) => {
    setPrefs((prev) => {
      const value = next(prev);
      writePrefs(value);
      return value;
    });
  }, []);

  const setChatOpen = useCallback(
    (open: boolean) =>
      update((prev) => ({
        chat: open,
        // No room for both: the filters make way.
        rail: open && !wide ? false : prev.rail,
      })),
    [update, wide]
  );
  const setRailOpen = useCallback(
    (open: boolean) => update((prev) => ({ ...prev, rail: open })),
    [update]
  );

  return {
    // With room for one, open filters hide the chat (without forgetting it).
    chatOpen: prefs.chat && (wide || !prefs.rail),
    railOpen: prefs.rail,
    wide,
    setChatOpen,
    setRailOpen,
  };
}
