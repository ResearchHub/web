'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecruitingChatService } from '@/services/recruitingChat.service';
import { ApiError } from '@/services/types/api';
import {
  RECRUITING_EMAIL_LOOKUP_BUSY_CODE,
  RECRUITING_PASS_REQUIRED_CODE,
  type RecruitingEmailStatus,
  type RecruitingFilters,
  type RecruitingRefill,
  type TransformedRecruitingList,
  type TransformedRecruitingPerson,
} from '@/types/recruiting';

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
  /**
   * Start looking up one person's email. They show as `searching` at once;
   * the result arrives with the list refetch the chat's socket nudge brings.
   */
  readonly findEmail: (openalexId: string) => Promise<FindEmailOutcome>;
  /**
   * Replace the search's filters. The new filters show at once, and the list
   * is read again for the people they leave; the refill turn the server
   * starts shows in the chat like any other.
   */
  readonly saveFilters: (filters: RecruitingFilters) => Promise<SaveFiltersOutcome>;
}

export type SaveFiltersOutcome =
  | { readonly ok: true; readonly refill: RecruitingRefill }
  /**
   * `pass_required`: this account may not change filters (403).
   * `turn_running`: the agent is working on this search (409). `invalid`: a
   * value the server does not accept (400, with its message in `detail`).
   */
  | {
      readonly ok: false;
      readonly reason: 'pass_required' | 'turn_running' | 'invalid' | 'not_found' | 'error';
      readonly detail?: string;
    };

/** The codes a refusal for want of the pass may carry: the filters route's, and the email lookup's. */
const PASS_REQUIRED_CODES: ReadonlySet<unknown> = new Set([
  'pass_required',
  RECRUITING_PASS_REQUIRED_CODE,
]);

export type FindEmailOutcome =
  | { readonly ok: true }
  /**
   * `pass_required`: the account is not on the pass (403). `limit`: today's
   * AI budget is used up (429). `busy`: too many of the account's lookups are
   * already running (429). `not_found`: no longer on the list (404).
   */
  | {
      readonly ok: false;
      readonly reason: 'pass_required' | 'limit' | 'busy' | 'not_found' | 'error';
    };

type FindEmailRefusal = Exclude<FindEmailOutcome, { readonly ok: true }>['reason'];

/** Why the server refused to start an email lookup, read from its error. */
function findEmailRefusal(error: unknown): FindEmailRefusal {
  if (!(error instanceof ApiError)) return 'error';
  const code = (error.errors as Record<string, unknown> | undefined)?.code;
  if (error.status === 403 && code === RECRUITING_PASS_REQUIRED_CODE) return 'pass_required';
  if (error.status === 429) return code === RECRUITING_EMAIL_LOOKUP_BUSY_CODE ? 'busy' : 'limit';
  if (error.status === 404) return 'not_found';
  return 'error';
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

  // The open search, for continuations that finish after the user moved on.
  const chatIdRef = useRef(chatId);
  chatIdRef.current = chatId;

  const load = useCallback(async (id: number) => {
    // A save, removal or lookup for a search the user has since left must not
    // start a fetch: it would supersede the open search's own (whose version
    // is already recorded, so nothing would fetch it again) and land the old
    // search's list in its place.
    if (chatIdRef.current !== id) return;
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

  /** Changes one person in the copy on screen, if it is still this chat's. */
  const patchPerson = useCallback(
    (
      id: number,
      openalexId: string,
      update: (person: TransformedRecruitingPerson) => TransformedRecruitingPerson
    ) => {
      setState((prev) =>
        prev.chatId !== id || prev.list == null
          ? prev
          : {
              ...prev,
              list: {
                ...prev.list,
                people: prev.list.people.map((person) =>
                  person.openalexId === openalexId ? update(person) : person
                ),
              },
            }
      );
    },
    []
  );

  const findEmail = useCallback(
    async (openalexId: string): Promise<FindEmailOutcome> => {
      if (chatId == null) return { ok: false, reason: 'error' };
      const id = chatId;
      const before: RecruitingEmailStatus =
        stateRef.current.list?.people.find((person) => person.openalexId === openalexId)
          ?.emailStatus ?? 'none';
      patchPerson(id, openalexId, (person) => ({ ...person, emailStatus: 'searching' }));
      try {
        const found = await RecruitingChatService.findEmail(id, openalexId);
        const current = stateRef.current;
        const onScreen =
          current.chatId === id
            ? current.list?.people.find((person) => person.openalexId === openalexId)?.emailStatus
            : undefined;
        if (onScreen != null && onScreen !== 'searching') {
          // A list read landed while the request was out, and may already hold
          // the finished lookup: read again rather than put this answer, which
          // is from before it, over that one.
          void load(id);
          return { ok: true };
        }
        patchPerson(id, openalexId, (person) =>
          found.emailStatus === 'none'
            ? person
            : {
                ...person,
                email: found.email,
                emailSourceUrl: found.emailSourceUrl,
                emailStatus: found.emailStatus,
              }
        );
        return { ok: true };
      } catch (error) {
        // Not started: put the person back as they were.
        patchPerson(id, openalexId, (person) =>
          person.emailStatus === 'searching' ? { ...person, emailStatus: before } : person
        );
        const reason = findEmailRefusal(error);
        // Not on the list any more: whatever the screen shows is stale.
        if (reason === 'not_found') void load(id);
        return { ok: false, reason };
      }
    },
    [chatId, load, patchPerson]
  );

  const saveFilters = useCallback(
    async (filters: RecruitingFilters): Promise<SaveFiltersOutcome> => {
      if (chatId == null) return { ok: false, reason: 'error' };
      const id = chatId;
      try {
        const saved = await RecruitingChatService.saveFilters(id, filters);
        // Saved, but the user has opened another search meanwhile: leave
        // that one's list alone (this one is read again when it is reopened).
        if (chatIdRef.current !== id) return { ok: true, refill: saved.refill };
        setState((prev) =>
          prev.chatId !== id || prev.list == null
            ? prev
            : {
                ...prev,
                list: {
                  ...prev.list,
                  filters: saved.filters,
                  filtersFromBrief: saved.filtersFromBrief,
                },
              }
        );
        // The people who fail the new filters are gone from the server's
        // list: read it now rather than wait for the chat to report the
        // version. Read even when the version did not move, so a fetch begun
        // before the save cannot land the old filters after it.
        if (requestedRef.current.chatId === id) {
          requestedRef.current = {
            chatId: id,
            version: Math.max(requestedRef.current.version, saved.list.version),
          };
        }
        void load(id);
        return { ok: true, refill: saved.refill };
      } catch (error) {
        if (!(error instanceof ApiError)) return { ok: false, reason: 'error' };
        const code = (error.errors as Record<string, unknown> | undefined)?.code;
        if (error.status === 403 && PASS_REQUIRED_CODES.has(code)) {
          return { ok: false, reason: 'pass_required' };
        }
        if (error.status === 409) return { ok: false, reason: 'turn_running' };
        if (error.status === 400) return { ok: false, reason: 'invalid', detail: error.message };
        if (error.status === 404) return { ok: false, reason: 'not_found' };
        return { ok: false, reason: 'error' };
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

  return { list, status, retry, removePerson, findEmail, saveFilters };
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
