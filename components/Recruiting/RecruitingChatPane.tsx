'use client';

import { useCallback, useEffect, useRef } from 'react';
import { ChatComposer, type ComposerNotice } from '@/components/AgentChat/ChatComposer';
import { ChatTranscript } from '@/components/AgentChat/ChatTranscript';
import { JumpToLatestButton } from '@/components/AgentChat/JumpToLatestButton';
import { RefusalActions } from '@/components/AgentChat/RefusalActions';
import { budgetSpentNotice, isBudgetNotice } from '@/components/AgentChat/chatNotices';
import { ChatTranscriptSkeleton } from '@/components/skeletons/AIModeSkeleton';
import { useJumpToLatest } from '@/hooks/useJumpToLatest';
import type { ChatExecution } from '@/types/agentChat';
import { sendBlockForCode, type RecruitingSendBlock } from '@/types/recruiting';
import { isBudgetExhausted } from '@/types/researchAI';
import { cn } from '@/utils/styles';
import {
  followupsLeftText,
  freeSearchesLeftText,
  noSearchesLeftText,
  sendBlockText,
} from './pass/limitCopy';
import { PassOfferButton, PassOfferLink } from './pass/PassOffer';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import type { RecruitingChatState } from './useRecruitingChat';

/** Roles, not people: a click puts one in the box to finish and send. */
const EXAMPLE_BRIEFS = [
  'Senior machine learning scientist for protein structure prediction, with recent papers on diffusion models. Based in the US or Europe.',
  'Computational chemist experienced in molecular dynamics of membrane proteins, open to a postdoc-level role.',
  'Clinical data scientist with peer-reviewed work on causal inference from electronic health records.',
  'Battery materials researcher focused on solid-state electrolytes, ideally with industry collaborations.',
] as const;

export type ChatPaneVariant =
  /** A new search: the box alone in the middle, with examples. */
  | 'start'
  /** A chat with no list yet: the transcript centred, at reading width. */
  | 'centred'
  /** Beside the table, at a chat's width. */
  | 'docked';

interface RecruitingChatPaneProps {
  readonly state: RecruitingChatState;
  readonly variant: ChatPaneVariant;
}

/**
 * The search's chat: the transcript with the agent's step lines while it
 * works, and the composer (typed briefs, pasted links, uploaded files). The
 * assistant's own pieces, with no model picker: turns run on the default.
 */
export function RecruitingChatPane({ state, variant }: RecruitingChatPaneProps) {
  const { session, chatId } = state;
  const { chat, draft, setDraft, clearNotice } = session;
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const onStart = variant === 'start';

  // ---- transcript auto-scroll, as the workspace's chat does ----
  const { scrollRef, handleScroll, isAtBottom, jumpToLatest, follow } =
    useJumpToLatest<HTMLDivElement>({ resetKey: chatId });
  useEffect(() => {
    if (!onStart) follow();
  }, [chat.chat, chat.pendingSend, follow, onStart]);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = contentRef.current;
    if (onStart || !el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => follow());
    observer.observe(el);
    return () => observer.disconnect();
  }, [follow, chatId, onStart]);

  // A new search is there to be typed into.
  useEffect(() => {
    if (onStart) composerRef.current?.focus();
  }, [onStart, chatId]);

  /** Loads the box rather than sending: the user finishes the brief. */
  const loadDraft = useCallback(
    (text: string) => {
      clearNotice();
      setDraft(text);
      const textarea = composerRef.current;
      if (!textarea) return;
      textarea.focus();
      requestAnimationFrame(() => textarea.setSelectionRange(text.length, text.length));
    },
    [clearNotice, setDraft]
  );

  const renderFailureActions = (execution: ChatExecution) => {
    if (execution.error?.code !== 'content_refused') return null;
    if (execution.id !== chat.latestExecution?.id) return null;
    const refused = chat.chat?.messages.find(
      (message) => message.id === execution.trigger_message_id
    )?.content;
    return (
      <RefusalActions
        onEditMessage={refused ? () => loadDraft(refused) : undefined}
        onNewChat={state.newSearch}
      />
    );
  };

  // ---- a free account's limits ----
  // The chat says whether the recruiter may write in it. A send the server
  // refused for a limit (the chat or plan on screen was stale: another tab
  // used the last search, say) refetches the chat, whose `access` then says
  // so; with no chat yet (its creation was refused) the refusal itself counts.
  const { plan, openUpgrade, recheckPlan } = useRecruitingPass();
  const access = state.chatAccess;
  const refusedBlock = sendBlockForCode(session.notice?.code);
  const block: RecruitingSendBlock | 'unknown' | null = !access.canSend
    ? (access.reason ?? 'unknown')
    : chatId == null
      ? refusedBlock
      : null;
  // A refusal means the plan on screen is out of date (the chat refetches itself).
  useEffect(() => {
    if (refusedBlock != null) void recheckPlan();
  }, [refusedBlock, recheckPlan]);
  const noSearchesLeft =
    onStart && (block === 'search_limit' || (plan != null && !plan.canStartSearch));
  const lockedNotice: ComposerNotice | null =
    block != null
      ? {
          tone: 'warning',
          text: sendBlockText(block === 'unknown' ? null : block, plan),
          action: <PassOfferLink />,
        }
      : null;

  // The daily limit shows as the assistant's own notice, before a send is
  // even tried; the table beside the chat stays readable and exportable.
  // Without the larger allowance, the notice also offers the pass.
  const budget = session.researchAI.budget;
  const baseNotice: ComposerNotice | null =
    session.notice ??
    (budget != null && isBudgetExhausted(budget) ? budgetSpentNotice(budget.resets_at) : null);
  const notice: ComposerNotice | null =
    lockedNotice ??
    (baseNotice != null && plan != null && !plan.extended && isBudgetNotice(baseNotice)
      ? {
          ...baseNotice,
          action: (
            <button
              type="button"
              onClick={openUpgrade}
              className="rounded font-medium text-primary-700 underline underline-offset-2 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Get the pass for a larger daily allowance
            </button>
          ),
        }
      : baseNotice);

  const chatUnavailable =
    chatId != null && (chat.access === 'not_found' || chat.access === 'unauthorized');
  const composerDisabled = chatUnavailable || (chatId != null && chat.access === 'loading');

  const composer = (
    <ChatComposer
      textareaRef={composerRef}
      value={draft}
      onChange={setDraft}
      // Not the handler itself: the button would hand it its click event as the text.
      onSend={() => void session.send()}
      onStop={session.stop}
      busy={session.composerBusy}
      canStop={session.canStop}
      disabled={composerDisabled}
      sendDisabled={session.sendBlocked || block != null || noSearchesLeft}
      // The no-searches-left panel says it already.
      notice={noSearchesLeft ? null : notice}
      attachments={session.attachments}
      dropTargetRef={paneRef}
      className={cn('border-t-0', onStart ? 'bg-white pt-0' : 'bg-gray-50')}
      boxClassName={onStart ? 'rounded-2xl shadow-sm' : undefined}
      minRows={onStart ? 3 : 1}
      placeholder={
        block != null
          ? LOCKED_PLACEHOLDER[block]
          : onStart
            ? 'Describe the role: field, seniority, location, must-haves…'
            : 'Refine the list, or ask about someone…'
      }
    />
  );

  // Free searches left, under a new search's box.
  const searchesLeft =
    plan != null && !plan.extended && plan.freeSearchesLeft != null ? plan.freeSearchesLeft : null;

  if (onStart && noSearchesLeft) {
    // No brief box: the pass is the way on. A brief the server just refused
    // stays in a box below, so it is not lost.
    return (
      <div ref={paneRef} className="flex h-full min-h-0 flex-col overflow-y-auto bg-white">
        <div className="m-auto w-full max-w-[680px] px-4 py-10 tablet:px-6">
          <h1 className="mb-1 text-center text-xl font-semibold text-gray-900">
            No free searches left
          </h1>
          <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-5 py-5 text-center">
            <p className="text-sm text-gray-700">
              {noSearchesLeftText(plan)} The lists you have built stay here to view and export.
            </p>
            <PassOfferButton />
          </div>
          {draft.trim() !== '' && <div className="mt-6">{composer}</div>}
        </div>
      </div>
    );
  }

  if (onStart) {
    return (
      <div ref={paneRef} className="flex h-full min-h-0 flex-col overflow-y-auto bg-white">
        <div className="m-auto w-full max-w-[680px] px-4 py-10 tablet:px-6">
          <h1 className="mb-1 text-center text-xl font-semibold text-gray-900">
            Who are you looking for?
          </h1>
          <p className="mb-5 text-center text-sm text-gray-600">
            Describe the role, paste a job post or a link, or attach a file. The agent builds a
            ranked list of researchers who fit.
          </p>
          {composer}
          {searchesLeft != null && (
            <p className="mt-3 text-center text-xs text-gray-500">
              {freeSearchesLeftText(searchesLeft)} <PassOfferLink />
            </p>
          )}
          <div className="mt-6">
            <p className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-gray-500">
              Examples
            </p>
            <ul className="grid gap-2 tablet:grid-cols-2">
              {EXAMPLE_BRIEFS.map((brief) => (
                <li key={brief}>
                  <button
                    type="button"
                    onClick={() => loadDraft(brief)}
                    disabled={session.composerBusy}
                    className="h-full w-full rounded-lg border border-gray-200 px-3 py-2.5 text-left text-sm leading-snug text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-60"
                  >
                    {brief}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const docked = variant === 'docked';
  const width = docked ? 'px-4' : 'mx-auto max-w-[760px] px-4 tablet:px-6';

  return (
    <div ref={paneRef} className="flex h-full min-h-0 flex-col bg-white">
      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto">
          <div ref={contentRef} className={cn('w-full py-5', width)}>
            {chat.chat == null ? (
              <ChatTranscriptSkeleton />
            ) : (
              <ChatTranscript
                chat={chat.chat}
                pendingSend={chat.pendingSend}
                renderFailureActions={renderFailureActions}
              />
            )}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <JumpToLatestButton
            visible={!isAtBottom}
            onClick={jumpToLatest}
            className="pointer-events-auto"
          />
        </div>
      </div>
      <div className="shrink-0 border-t border-gray-200 bg-gray-50">
        <div
          className={cn('w-full py-3', docked ? 'px-3' : 'mx-auto max-w-[760px] px-3 tablet:px-5')}
        >
          {composer}
          {block == null && access.followupsLeft != null && (
            <p className="mt-1.5 px-1 text-xs text-gray-500">
              {followupsLeftText(access.followupsLeft)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** The composer's placeholder while sending is locked. */
const LOCKED_PLACEHOLDER: Record<RecruitingSendBlock | 'unknown', string> = {
  followup_limit: 'No follow-ups left in this free search',
  pass_ended: 'Your pass has ended',
  search_limit: 'No free searches left',
  unknown: 'Sending is locked for this search',
};
