'use client';

import { useCallback, useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { ChatComposer } from '@/components/AgentChat/ChatComposer';
import { ChatTranscript } from '@/components/AgentChat/ChatTranscript';
import { JumpToLatestButton } from '@/components/AgentChat/JumpToLatestButton';
import { RefusalActions } from '@/components/AgentChat/RefusalActions';
import { ChatTranscriptSkeleton } from '@/components/skeletons/AIModeSkeleton';
import { useJumpToLatest } from '@/hooks/useJumpToLatest';
import type { ChatExecution } from '@/types/agentChat';
import { cn } from '@/utils/styles';
import { takeBrief } from './briefHandoff';
import { followupsLeftText, freeSearchesLeftText, noSearchesLeftText } from './pass/limitCopy';
import { PassOfferButton, PassOfferLink } from './pass/PassOffer';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import { useComposerLimits, type ComposerBlock } from './useComposerLimits';
import type { RecruitingChatState } from './useRecruitingChat';

/**
 * Roles life sciences recruiters fill (clinical development, biotech R&D
 * leadership, bench, computational), not people: a click puts one in the box to
 * finish and send. The agent turns a "must" into a filter, so each brief keeps
 * to what it can filter on and leaves the rest as a preference.
 */
const EXAMPLE_BRIEFS = [
  'Clinical development lead in radiation oncology, with papers from patient trials. Must have more than 10 years of research experience; time at a pharma or biotech company is a plus.',
  'Director of antibody discovery for a biotech startup: has led bispecific or T cell engager work as last author. Must be in the US, ideally the San Francisco Bay Area.',
  'Senior scientist for a cell therapy bench team, hands-on with flow cytometry, qPCR and CAR T potency assays. Must have published in the last three years.',
  'Computational biologist for an oncology drug discovery team: single-cell and spatial transcriptomics of patient tumors, ideally has built the analysis methods and not only used them.',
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
  /** The chat's box, for whoever sends the cursor there. */
  readonly composerRef: RefObject<HTMLTextAreaElement | null>;
}

/**
 * The search's chat: the transcript with the agent's step lines while it
 * works, and the composer (typed briefs, pasted links, uploaded files). The
 * assistant's own pieces, with no model picker: turns run on the default.
 */
export function RecruitingChatPane({ state, variant, composerRef }: RecruitingChatPaneProps) {
  const { session, chatId } = state;
  const { chat, draft, setDraft, clearNotice } = session;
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
  }, [onStart, chatId, composerRef]);

  // A brief typed on the landing page, before signing in, opens in the box.
  useEffect(() => {
    if (!onStart) return;
    const brief = takeBrief();
    if (brief) setDraft(brief);
  }, [onStart, setDraft]);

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
    [clearNotice, setDraft, composerRef]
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

  // ---- a free account's limits, and the daily budget ----
  const { block, noSearchesLeft, notice, searchesLeft } = useComposerLimits(state, onStart);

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
      // Speaking spends the daily budget, so not for a message that cannot be sent.
      voiceSessionKey={block != null || noSearchesLeft ? undefined : session.sessionKey}
      dropTargetRef={paneRef}
      className={cn('border-t-0', onStart ? 'bg-white pt-0' : 'bg-gray-50')}
      boxClassName={onStart ? 'rounded-2xl shadow-sm' : undefined}
      minRows={onStart ? 3 : 1}
      placeholder={composerPlaceholder(block, onStart)}
    />
  );

  if (onStart && noSearchesLeft) {
    return (
      <NoSearchesLeftScreen paneRef={paneRef} composer={draft.trim() === '' ? null : composer} />
    );
  }

  if (onStart) {
    return (
      <StartScreen
        paneRef={paneRef}
        composer={composer}
        searchesLeft={searchesLeft}
        examplesDisabled={session.composerBusy}
        onExample={loadDraft}
      />
    );
  }

  const docked = variant === 'docked';
  const { followupsLeft } = state.chatAccess;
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
          {block == null && followupsLeft != null && (
            <p className="mt-1.5 px-1 text-xs text-gray-500">{followupsLeftText(followupsLeft)}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * A new search with no free searches left: no brief box, the pass is the
 * way on. A brief the server just refused stays in a box below, so it is
 * not lost.
 */
function NoSearchesLeftScreen({
  paneRef,
  composer,
}: {
  readonly paneRef: RefObject<HTMLDivElement | null>;
  /** The box, only while it holds a brief; null otherwise. */
  readonly composer: ReactNode;
}) {
  const { plan } = useRecruitingPass();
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
        {composer != null && <div className="mt-6">{composer}</div>}
      </div>
    </div>
  );
}

/** A new search: the box in the middle, free searches left, and example briefs. */
function StartScreen({
  paneRef,
  composer,
  searchesLeft,
  examplesDisabled,
  onExample,
}: {
  readonly paneRef: RefObject<HTMLDivElement | null>;
  readonly composer: ReactNode;
  readonly searchesLeft: number | null;
  readonly examplesDisabled: boolean;
  readonly onExample: (brief: string) => void;
}) {
  return (
    <div ref={paneRef} className="flex h-full min-h-0 flex-col overflow-y-auto bg-white">
      <div className="m-auto w-full max-w-[680px] px-4 py-10 tablet:px-6">
        <h1 className="mb-1 text-center text-xl font-semibold text-gray-900">
          Who are you looking for?
        </h1>
        <p className="mb-5 text-center text-sm text-gray-600">
          Describe the role, paste a job post or a link, or attach a file. The agent builds a ranked
          list of researchers who fit.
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
                  onClick={() => onExample(brief)}
                  disabled={examplesDisabled}
                  className="flex h-full w-full items-start rounded-lg border border-gray-200 px-3 py-2.5 text-left text-sm leading-snug text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-60"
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

/** The box's placeholder: what locks it, or what to type there. */
function composerPlaceholder(block: ComposerBlock | null, onStart: boolean): string {
  if (block != null) return LOCKED_PLACEHOLDER[block];
  return onStart
    ? 'Describe the role: field, seniority, location, must-haves…'
    : 'Refine the list, or ask about someone…';
}

/** The composer's placeholder while sending is locked. */
const LOCKED_PLACEHOLDER: Record<ComposerBlock, string> = {
  followup_limit: 'No follow-ups left in this free search',
  pass_ended: 'Your pass has ended',
  search_limit: 'No free searches left',
  unknown: 'Sending is locked for this search',
};
