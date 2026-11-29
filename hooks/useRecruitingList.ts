'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecruitingChatService } from '@/services/recruitingChat.service';
import { ApiError } from '@/services/types/api';
import type { TransformedRecruitingList } from '@/types/recruiting';

export type RecruitingListStatus =
  /** Nothing to show yet: the chat has not said whether it has a list. */
  | 'unknown'
  /** The list is being fetched and there is no copy of it to show meanwhile. */
  | 'loading'
  /** `list` is the newest copy this page has heard of (or the chat has no list). */
  | 'ready'
  /** The fetch failed; `list` may still hold an older copy. */
  | 'error';

export interface UseRecruitingListResult {
  /** The open search's list; null while unknown or loading, or when the chat has none yet. */
  readonly list: TransformedRecruitingList | null;
  readonly status: RecruitingListStatus;
  /** Fetch the list again after a failure. */
  readonly retry: () => void;
  /** Remove one person for good. Resolves false when it failed. */
  readonly removePerson: (openalexId: string) => Promise<boolean>;
}

interface ListState {
  readonly chatId: number | null;
  readonly list: TransformedRecruitingList | null;
  readonly failed: boolean;
}

const EMPTY: ListState = { chatId: null, list: null, failed: false };

/**
 * The open search's ranked list, fetched only when it exists and only when
 * it is newer than the copy on screen.
 *
 * `serverVersion` is the newest version the chat has reported: its own list
 * summary, or a `set_list` call in a turn's activity, whichever is ahead.
 * The chat refetches on every socket nudge (including the `list_updated` a
 * removal publishes), so following it needs no socket or polling of its own.
 * Null while the chat has not loaded; 0 when it has no list.
 */
export function useRecruitingList(
  chatId: number | null,
  serverVersion: number | null
): UseRecruitingListResult {
  const [state, setState] = useState<ListState>(EMPTY);
  const stateRef = useRef(state);
  stateRef.current = state;
  // Response ordering: only the newest request for the open chat lands.
  const seqRef = useRef(0);
  // The highest version a fetch has been started for, per chat, so a render
  // that repeats the same version does not fetch again (nor retry a failure).
  const requestedRef = useRef<{ chatId: number | null; version: number }>({
    chatId: null,
    version: 0,
  });
  // A removal in flight: the chat's nudge for it may land first, and its
  // version must not start a fetch the removal's own response makes moot.
  const removalsRef = useRef(0);
  const [removalsSettled, setRemovalsSettled] = useState(0);

  const load = useCallback(async (id: number) => {
    const seq = ++seqRef.current;
    try {
      const list = await RecruitingChatService.getList(id);
      if (seq !== seqRef.current) return;
      setState({ chatId: id, list, failed: false });
    } catch {
      if (seq !== seqRef.current) return;
      setState((prev) => ({
        chatId: id,
        list: prev.chatId === id ? prev.list : null,
        failed: true,
      }));
    }
  }, []);

  useEffect(() => {
    if (chatId == null) {
      seqRef.current += 1;
      requestedRef.current = { chatId: null, version: 0 };
      setState(EMPTY);
      return;
    }
    if (serverVersion == null || removalsRef.current > 0) return;
    const current = stateRef.current;
    const sameChat = current.chatId === chatId;
    if (requestedRef.current.chatId !== chatId) {
      requestedRef.current = { chatId, version: 0 };
    }
    if (serverVersion === 0) {
      // No list yet: nothing to fetch, and nothing older to keep.
      if (!sameChat || current.list != null || current.failed) {
        seqRef.current += 1;
        setState({ chatId, list: null, failed: false });
      }
      return;
    }
    if (sameChat && current.list != null && current.list.version >= serverVersion) return;
    if (requestedRef.current.version >= serverVersion) return;
    requestedRef.current = { chatId, version: serverVersion };
    void load(chatId);
  }, [chatId, serverVersion, load, removalsSettled]);

  const retry = useCallback(() => {
    if (chatId != null) void load(chatId);
  }, [chatId, load]);

  const removePerson = useCallback(
    async (openalexId: string): Promise<boolean> => {
      if (chatId == null) return false;
      removalsRef.current += 1;
      try {
        const summary = await RecruitingChatService.removePerson(chatId, openalexId);
        const current = stateRef.current;
        if (current.chatId !== chatId || current.list == null) return true;
        const people = current.list.people
          .filter((person) => person.openalexId !== openalexId)
          // The server renumbers the rest from 1, keeping their order.
          .map((person, index) => ({ ...person, rank: index + 1 }));
        // Every change bumps the version by one, so anything but the next
        // version means the list also changed some other way meanwhile (the
        // agent reranked or replaced it, say), even at the same count: the
        // copy on screen is then not the server's list less one person.
        const soleChange = summary.version === current.list.version + 1;
        if (!soleChange || people.length !== summary.count) {
          void load(chatId);
          return true;
        }
        const list: TransformedRecruitingList = {
          ...current.list,
          version: summary.version,
          updatedDate: summary.updatedDate,
          count: summary.count,
          people,
        };
        setState({ chatId, list, failed: false });
        requestedRef.current = { chatId, version: list.version };
        return true;
      } catch (error) {
        // Not on the list any more: whatever the screen shows is stale.
        if (error instanceof ApiError && error.status === 404) void load(chatId);
        return false;
      } finally {
        removalsRef.current -= 1;
        setRemovalsSettled((count) => count + 1);
      }
    },
    [chatId, load]
  );

  const own = state.chatId === chatId;
  const list = own ? state.list : null;
  let status: RecruitingListStatus;
  if (chatId == null || serverVersion == null) status = 'unknown';
  else if (own && state.failed) status = 'error';
  else if (serverVersion === 0) status = 'ready';
  else if (list == null) status = 'loading';
  else status = 'ready';

  return { list, status, retry, removePerson };
}

/** Saves the open search's list as the server's CSV. */
export function useRecruitingExport(chatId: number | null) {
  const [exporting, setExporting] = useState(false);

  const exportCsv = useCallback(async (): Promise<boolean> => {
    if (chatId == null) return false;
    setExporting(true);
    try {
      const blob = await RecruitingChatService.exportCsv(chatId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `recruiting-list-${chatId}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      return true;
    } catch {
      return false;
    } finally {
      setExporting(false);
    }
  }, [chatId]);

  return { exporting, exportCsv };
}
