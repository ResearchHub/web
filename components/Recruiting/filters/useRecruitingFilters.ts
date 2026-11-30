'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { budgetSpentNotice } from '@/components/AgentChat/chatNotices';
import { POLL_INTERVAL_MS } from '@/hooks/useAgentChat';
import {
  EMPTY_RECRUITING_FILTERS,
  type RecruitingFilterKey,
  type RecruitingFilters,
} from '@/types/recruiting';
import { useRecruitingPass } from '../pass/RecruitingPassContext';
import type { RecruitingChatState } from '../useRecruitingChat';
import { filtersKey, inDisplayOrder } from './filterState';

export interface FilterNote {
  readonly tone: 'warning' | 'error' | 'info';
  readonly text: string;
}

export interface RecruitingFiltersController {
  /** The filters in force; null until the list has loaded. */
  readonly saved: RecruitingFilters | null;
  /** What the rail shows: the saved filters with any unapplied edits. */
  readonly draft: RecruitingFilters;
  readonly setDraft: (update: (draft: RecruitingFilters) => RecruitingFilters) => void;
  /** The draft differs from the saved filters. */
  readonly dirty: boolean;
  readonly fromBrief: ReadonlySet<RecruitingFilterKey>;
  /** This account may change the filters. False until the list has loaded. */
  readonly editable: boolean;
  /** An agent turn is running (or a message is on its way): Apply waits. */
  readonly turnRunning: boolean;
  /**
   * The list is being worked on: a save is in flight, its refill turn has
   * started but is not in the chat yet, or a turn is running.
   */
  readonly listWorking: boolean;
  /** The PUT is in flight. */
  readonly applying: boolean;
  /** Saves the draft. Resolves true when the filters were saved. */
  readonly apply: () => Promise<boolean>;
  /** Puts the draft back to the saved filters. */
  readonly discard: () => void;
  /** What the last Apply, or a change from the chat, has to say; null for nothing. */
  readonly note: FilterNote | null;
}

const DISCARDED_NOTE: FilterNote = {
  tone: 'info',
  text: 'The agent changed the filters, so your unapplied edits were cleared.',
};

/**
 * The note once the draft has started again from new saved filters: say the
 * user's edits went, keep what it said within the same search, else nothing.
 */
function noteAfterReset(
  hadEdits: boolean,
  sameSearch: boolean,
  note: FilterNote | null
): FilterNote | null {
  if (hadEdits) return DISCARDED_NOTE;
  return sameSearch ? note : null;
}

/**
 * The filter rail's state for the open search: a local draft over the saved
 * filters, applied with one PUT. When the saved filters change underneath
 * (the agent set one during a turn), unapplied edits give way to them.
 */
export function useRecruitingFilters(state: RecruitingChatState): RecruitingFiltersController {
  const { chatId, list, session } = state;
  const { openUpgrade, recheckPlan } = useRecruitingPass();
  const current = list.list;
  const saved = current?.filters ?? null;
  const savedKey = saved == null ? null : filtersKey(saved);

  const [draft, setDraft] = useState<RecruitingFilters>(saved ?? EMPTY_RECRUITING_FILTERS);
  // The saved filters the draft started from, and whose search they were.
  const [base, setBase] = useState<{ chatId: number | null; key: string | null }>({
    chatId,
    key: savedKey,
  });
  const [applying, setApplying] = useState(false);
  const [note, setNote] = useState<FilterNote | null>(null);
  // A save started a refill turn: the chat's newest turn as it was before the
  // save, until the chat shows a newer one.
  const [refillAfter, setRefillAfter] = useState<{
    chatId: number | null;
    executionId: number | null;
  } | null>(null);

  // The saved filters moved (another search, a save, or the agent): the
  // draft starts again from them. Set during render, so no frame shows the
  // old draft over the new filters.
  if (base.chatId !== chatId || base.key !== savedKey) {
    const sameSearch = base.chatId === chatId && base.key != null && savedKey != null;
    const draftKey = filtersKey(draft);
    // Edits of the user's own that the new filters do not already hold.
    const hadEdits = sameSearch && draftKey !== base.key && draftKey !== savedKey;
    setBase({ chatId, key: savedKey });
    setDraft(saved ?? EMPTY_RECRUITING_FILTERS);
    setNote(noteAfterReset(hadEdits, sameSearch, note));
  }

  const updateDraft = useCallback((update: (draft: RecruitingFilters) => RecruitingFilters) => {
    setDraft((prev) => inDisplayOrder(update(prev)));
    setNote((prev) => (prev?.tone === 'info' ? null : prev));
  }, []);

  const dirty = savedKey != null && filtersKey(draft) !== savedKey;
  const editable = current?.filtersEditable === true;
  const turnRunning = session.chat.isBusy || session.messagePending;
  const latestExecutionId = session.chat.latestExecution?.id ?? null;
  const refillPending =
    refillAfter?.chatId === chatId && refillAfter.executionId === latestExecutionId;

  // The open search, for an Apply that finishes after the user moved on.
  const chatIdRef = useRef(chatId);
  chatIdRef.current = chatId;

  const { saveFilters } = list;
  const { refetch, access } = session.chat;

  // The chat polls only once it knows a turn is running, so a failed refetch
  // after a save, with no socket, would leave the refill turn unseen for good.
  // Ask again until it is in the chat. Like the chat's own poll, one request
  // at a time: a newer one makes the response before it stale.
  const awaitingRefill = refillPending && access === 'ok';
  useEffect(() => {
    if (!awaitingRefill) return;
    let inFlight = false;
    const timer = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      void refetch().finally(() => {
        inFlight = false;
      });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [awaitingRefill, refetch]);

  const { budget, refreshBudget } = session.researchAI;
  const apply = useCallback(async (): Promise<boolean> => {
    if (!dirty || !editable || turnRunning || applying) return false;
    setApplying(true);
    setNote(null);
    const id = chatId;
    // Taken before the save: the socket's nudge can bring the refill turn
    // into the chat before the save answers.
    const executionId = latestExecutionId;
    const outcome = await saveFilters(draft);
    setApplying(false);
    // Another search is open now. This `refetch` still reads the old one,
    // and would put its transcript, and a note about it, under the new one.
    if (chatIdRef.current !== id) return outcome.ok;
    if (outcome.ok) {
      setRefillAfter(outcome.refill === 'started' ? { chatId: id, executionId } : null);
      // The chat's "Filters changed" line and the refill turn, without
      // waiting for the socket's nudge.
      void refetch();
      if (outcome.refill === 'skipped_budget') {
        setNote({ tone: 'warning', text: budgetSpentNotice(budget?.resets_at ?? null).text });
        // The composer's own limit notice reads the budget.
        void refreshBudget(true);
      }
      return true;
    }
    switch (outcome.reason) {
      case 'pass_required':
        // The plan on screen was out of date (a pass that just ended, say).
        void recheckPlan();
        openUpgrade();
        setNote({ tone: 'warning', text: 'Changing filters comes with the pass.' });
        break;
      case 'turn_running':
        void refetch();
        setNote({
          tone: 'warning',
          text: 'The agent is working on this search. Apply again once it finishes.',
        });
        break;
      case 'invalid':
        setNote({ tone: 'error', text: outcome.detail || 'Those filters can’t be saved.' });
        break;
      case 'not_found':
        setNote({ tone: 'error', text: 'This search is no longer available.' });
        break;
      default:
        setNote({ tone: 'error', text: 'Couldn’t apply the filters. Please try again.' });
    }
    return false;
  }, [
    dirty,
    editable,
    turnRunning,
    applying,
    chatId,
    latestExecutionId,
    saveFilters,
    draft,
    refetch,
    budget,
    refreshBudget,
    recheckPlan,
    openUpgrade,
  ]);

  const discard = useCallback(() => {
    setDraft(saved ?? EMPTY_RECRUITING_FILTERS);
    setNote(null);
  }, [saved]);

  const fromBrief = new Set(current?.filtersFromBrief ?? []);

  return {
    saved,
    draft,
    setDraft: updateDraft,
    dirty,
    fromBrief,
    editable,
    turnRunning,
    listWorking: applying || refillPending || turnRunning,
    applying,
    apply,
    discard,
    note,
  };
}
