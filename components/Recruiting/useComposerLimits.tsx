'use client';

import { useEffect } from 'react';
import type { ComposerNotice } from '@/components/AgentChat/ChatComposer';
import { budgetSpentNotice, isBudgetNotice } from '@/components/AgentChat/chatNotices';
import {
  sendBlockForCode,
  type RecruitingChatAccess,
  type RecruitingPlan,
  type RecruitingSendBlock,
} from '@/types/recruiting';
import { isBudgetExhausted } from '@/types/researchAI';
import { sendBlockText } from './pass/limitCopy';
import { PassOfferLink } from './pass/PassOffer';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import type { RecruitingChatState } from './useRecruitingChat';

/** A limit that locks sending, or `unknown` for a reason this client does not know. */
export type ComposerBlock = RecruitingSendBlock | 'unknown';

export interface ComposerLimits {
  /** What stops a send now; null when nothing does. */
  readonly block: ComposerBlock | null;
  /** A new search's screen with no free searches left: the pass instead of the brief box. */
  readonly noSearchesLeft: boolean;
  /** The composer's notice: a limit, the spent daily budget, or the session's own. */
  readonly notice: ComposerNotice | null;
  /** Free searches left, for a free account; null otherwise. */
  readonly searchesLeft: number | null;
}

/**
 * The chat says whether the recruiter may write in it. A send the server
 * refused for a limit (the chat or plan on screen was stale: another tab
 * used the last search, say) refetches the chat, whose `access` then says
 * so; with no chat yet (its creation was refused) the refusal itself counts.
 */
function sendBlock(
  access: RecruitingChatAccess,
  chatId: number | null,
  refusedBlock: RecruitingSendBlock | null
): ComposerBlock | null {
  if (!access.canSend) return access.reason ?? 'unknown';
  return chatId == null ? refusedBlock : null;
}

/**
 * The notice for a spent daily budget, or the session's own. Without the
 * larger allowance, a budget notice also offers the pass.
 */
function budgetOrSessionNotice(
  state: RecruitingChatState,
  plan: RecruitingPlan | null,
  openUpgrade: () => void
): ComposerNotice | null {
  const { session } = state;
  const budget = session.researchAI.budget;
  const spent = budget != null && isBudgetExhausted(budget);
  const base = session.notice ?? (spent ? budgetSpentNotice(budget.resets_at) : null);
  if (base == null || plan == null || plan.extended || !isBudgetNotice(base)) return base;
  return {
    ...base,
    action: (
      <button
        type="button"
        onClick={openUpgrade}
        className="rounded font-medium text-primary-700 underline underline-offset-2 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        Get the pass for a larger daily allowance
      </button>
    ),
  };
}

/**
 * A free account's limits as the composer shows them. The daily limit shows
 * as the assistant's own notice, before a send is even tried; the table
 * beside the chat stays readable and exportable.
 */
export function useComposerLimits(state: RecruitingChatState, onStart: boolean): ComposerLimits {
  const { plan, openUpgrade, recheckPlan } = useRecruitingPass();
  const refusedBlock = sendBlockForCode(state.session.notice?.code);
  const block = sendBlock(state.chatAccess, state.chatId, refusedBlock);

  // A refusal means the plan on screen is out of date (the chat refetches itself).
  useEffect(() => {
    if (refusedBlock != null) void recheckPlan();
  }, [refusedBlock, recheckPlan]);

  const noSearchesLeft =
    onStart && (block === 'search_limit' || (plan != null && !plan.canStartSearch));
  const lockedNotice: ComposerNotice | null =
    block == null
      ? null
      : {
          tone: 'warning',
          text: sendBlockText(block === 'unknown' ? null : block, plan),
          action: <PassOfferLink />,
        };
  const notice = lockedNotice ?? budgetOrSessionNotice(state, plan, openUpgrade);
  const searchesLeft = plan == null || plan.extended ? null : plan.freeSearchesLeft;

  return { block, noSearchesLeft, notice, searchesLeft };
}
