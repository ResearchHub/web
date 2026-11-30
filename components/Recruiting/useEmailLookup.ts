'use client';

import { useCallback, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { budgetSpentNotice } from '@/components/AgentChat/chatNotices';
import type { FindEmailOutcome } from '@/hooks/useRecruitingList';
import { useResearchAI } from '@/hooks/useResearchAI';
import type { RecruitingPerson } from '@/types/recruiting';
import { EMAIL_LOOKUP_MAX } from './CandidateListToolbar';
import { useRecruitingPass } from './pass/RecruitingPassContext';

export type EmailLookupResult =
  | { readonly ok: true }
  /**
   * `message` is what to tell the recruiter, null when the upgrade dialog says
   * it. `stop`: the next person's lookup would be refused for the same reason.
   */
  | { readonly ok: false; readonly message: string | null; readonly stop: boolean };

/**
 * Starting an email lookup, for the panel, a card and a selection: whether
 * the plan allows it, and what a refusal means.
 */
export function useEmailLookup(findEmail: (openalexId: string) => Promise<FindEmailOutcome>) {
  const { plan, openUpgrade, recheckPlan } = useRecruitingPass();
  const { budget, refreshBudget } = useResearchAI(false);
  const resetsAt = budget?.resets_at ?? null;

  const lookUp = useCallback(
    async (openalexId: string): Promise<EmailLookupResult> => {
      const outcome = await findEmail(openalexId);
      if (outcome.ok) return { ok: true };
      switch (outcome.reason) {
        case 'pass_required':
          // The plan on screen was out of date (a pass that just ended, say).
          void recheckPlan();
          openUpgrade();
          return { ok: false, message: null, stop: true };
        case 'limit':
          void refreshBudget(true);
          return { ok: false, message: budgetSpentNotice(resetsAt).text, stop: true };
        case 'busy':
          return {
            ok: false,
            message: 'Several email lookups are already running. Try again when one finishes.',
            stop: true,
          };
        case 'not_found':
          return { ok: false, message: 'They’re no longer on this list.', stop: false };
        default:
          return {
            ok: false,
            message: 'Couldn’t start the email lookup. Please try again.',
            stop: false,
          };
      }
    },
    [findEmail, recheckPlan, openUpgrade, refreshBudget, resetsAt]
  );

  // Unknown plan: the lookup is offered, and the server's answer decides.
  return { lookUp, locked: plan != null && !plan.extended, openUpgrade };
}

/** Looking up emails from the cards: for one person, or for those ticked. */
export function useFindEmails(
  chatId: number,
  findEmail: (openalexId: string) => Promise<FindEmailOutcome>
) {
  const { lookUp, locked, openUpgrade } = useEmailLookup(findEmail);
  // The open search, for a lookup that finishes after the user moved on.
  const chatIdRef = useRef(chatId);
  chatIdRef.current = chatId;

  /** One request per person, in turn, until one is refused for a reason the rest share. */
  const findEmails = async (people: readonly RecruitingPerson[]) => {
    if (locked) {
      openUpgrade();
      return;
    }
    const failures = new Set<string>();
    for (const person of people.slice(0, EMAIL_LOOKUP_MAX)) {
      const result = await lookUp(person.openalexId);
      if (chatIdRef.current !== chatId) return;
      if (result.ok) continue;
      if (result.message) failures.add(result.message);
      if (result.stop) break;
    }
    failures.forEach((message) => toast.error(message));
  };

  return { findEmails, locked };
}
