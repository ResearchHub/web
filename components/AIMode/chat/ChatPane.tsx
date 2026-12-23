'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { CircleAlert, FileText, MessagesSquare, Sparkles } from 'lucide-react';
import { ChatComposer } from '@/components/AgentChat/ChatComposer';
import { ChatPicker } from '@/components/AgentChat/ChatPicker';
import { ChatTranscript } from '@/components/AgentChat/ChatTranscript';
import type { TranscriptAnchor } from '@/components/AgentChat/copilot/CopilotNotebookChat';
import { JumpToLatestButton } from '@/components/AgentChat/JumpToLatestButton';
import { ModelControls } from '@/components/AgentChat/ModelControls';
import { RefusalActions } from '@/components/AgentChat/RefusalActions';
import { useJumpToLatest } from '@/hooks/useJumpToLatest';
import { Button } from '@/components/ui/Button';
import { ChatTranscriptSkeleton } from '@/components/skeletons/AIModeSkeleton';
import { canSelectAIModel } from '@/types/researchAI';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import type { AgentChat, ChatExecution } from '@/types/agentChat';
import { isCopilotKitChatEnabled } from '@/utils/featureFlags';
import { cn } from '@/utils/styles';
import type { AIModeChatState } from '../useAIModeChat';
import { firstBlank } from '../rfpGuide';
import { RfpGuideRow } from '../start/RfpGuidePanel';
import { StartContextChips } from '../start/StartContextChips';
import { StartPresets } from '../start/StartPresets';
import { StartScreen } from '../start/StartScreen';
import { useStartPrompt } from '../start/useStartPrompt';
import { ChatMenu } from './ChatMenu';
import { ChatTitleField } from './ChatTitleField';

// CopilotKit is large; only the flagged chat pays for it.
const CopilotNotebookChat = dynamic(
  () =>
    import('@/components/AgentChat/copilot/CopilotNotebookChat').then(
      (module) => module.CopilotNotebookChat
    ),
  { ssr: false, loading: () => <ChatTranscriptSkeleton /> }
);

interface ChatPaneProps {
  readonly state: AIModeChatState;
  readonly isProposal: boolean;
  /** The open document no longer exists. */
  readonly documentMissing: boolean;
  /**
   * The chat stays on its skeleton even once it has loaded: the document
   * beside it is still coming, and the two show together.
   */
  readonly held?: boolean;
  /** Under a turn, after its answer: the document's card, under the newest turn that wrote to it. */
  readonly renderExecutionExtra?: (execution: ChatExecution) => ReactNode;
  /**
   * The picked RFP's guide goes under the composer, on a start screen too
   * narrow for it to stand beside the chat.
   */
  readonly guideInline?: boolean;
  /**
   * Under the first message of the chat a new RFP or proposal started (on
   * this page, or from the homepage): what that message set off, and where the
   * chat has the screen to itself, the draft's questions. Null elsewhere.
   */
  readonly openingNote?: ReactNode;
}

/**
 * The chat a prompt handed over from the homepage shows in until its own
 * has it: nothing yet but that prompt, on its way.
 */
const HANDOFF_CHAT: AgentChat = { conversation_id: 0, title: null, messages: [], executions: [] };

/** What the chat pane's body shows. */
export type ChatPaneContent =
  /** The assistant is closed to this account, or this chat is someone else's. */
  | 'blocked'
  /** The screen that starts a new draft. */
  | 'start'
  /** The document no longer exists. */
  | 'missing'
  /** The document's chats are closed to this account. */
  | 'list-blocked'
  | 'list-failed'
  | 'chat-failed'
  /** The document's most recent chat is being found, or the open one is loading. */
  | 'loading'
  /** A new chat, or one with nothing in it yet. */
  | 'empty'
  | 'transcript';

/** What the chat pane's body shows, for `state`; the page asks too, to know when it has loaded. */
export function chatPaneContent(state: AIModeChatState, documentMissing: boolean): ChatPaneContent {
  if (state.researchAI.budget?.tier === 'blocked') return 'blocked';
  if (state.target.kind === 'new') return 'start';
  if (documentMissing) return 'missing';
  const listAccess = state.listReady ? state.list.access : 'loading';
  if (listAccess === 'hidden') return 'list-blocked';
  // Never the new-chat state while the most recent chat is being found: it
  // would read as the chat having gone.
  if (state.resolvingChat) return listAccess === 'error' ? 'list-failed' : 'loading';
  if (state.chatId == null) return 'empty';
  return openChatContent(state.chat);
}

/** What the chat pane's body shows of the open chat. */
function openChatContent(chat: AIModeChatState['chat']): ChatPaneContent {
  if (chat.access === 'unauthorized') return 'blocked';
  // A chat that is gone hands over to the document's most recent one.
  if (chat.chat == null) return chat.access === 'error' ? 'chat-failed' : 'loading';
  const isEmpty =
    chat.chat.messages.length === 0 && chat.chat.executions.length === 0 && !chat.pendingSend;
  return isEmpty ? 'empty' : 'transcript';
}

/**
 * The chat: on a document, its header (the chat's menu and History), the
 * transcript and the composer; on the screen that starts a new draft, the
 * composer under the headline that says what for, and at the page's foot a way
 * to write the draft without the assistant. A prompt handed over from the
 * homepage skips that screen: it shows as sent, in the chat's own layout,
 * until the chat it starts has it.
 */
export function ChatPane({
  state,
  isProposal,
  documentMissing,
  held = false,
  renderExecutionExtra,
  guideInline = false,
  openingNote = null,
}: ChatPaneProps) {
  const {
    chatId,
    list,
    listReady,
    chat,
    modelSelection,
    draft,
    setDraft,
    notice,
    composerBusy,
    canStop,
  } = state;
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const onStart = state.target.kind === 'new';
  const handOff = state.handOffPrompt;
  const startScreen = onStart && handOff == null;
  const startPrompt = useStartPrompt({ state, active: startScreen, composerRef });
  const handOffSend = useMemo(
    () => (handOff == null ? null : { text: handOff, attachments: [], executionId: null }),
    [handOff]
  );
  const resolving = state.resolvingChat;

  // ---- transcript auto-scroll ----
  // Follows new content while the reader is at the bottom; never yanks the
  // view down once they have scrolled up, and offers a jump back instead.
  // The start screen has no transcript to follow: on a phone it is taller
  // than the viewport, and following would scroll the headline away.
  const { scrollRef, handleScroll, isAtBottom, jumpToLatest, follow } =
    useJumpToLatest<HTMLDivElement>({ resetKey: chatId });
  useEffect(() => {
    if (!startScreen) follow();
  }, [chat.chat, chat.pendingSend, follow, startScreen]);
  // Text types out over many frames without the chat changing, so follow the
  // content's own growth too.
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = contentRef.current;
    if (startScreen || !el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => follow());
    observer.observe(el);
    return () => observer.disconnect();
  }, [follow, chatId, startScreen]);

  // ---- title: inline rename from the header menu ----
  const [renaming, setRenaming] = useState(false);
  useEffect(() => {
    setRenaming(false);
  }, [chatId]);

  // The start screen is there to be typed into: the caret is in the box the
  // moment it opens, whichever door it opened from.
  useEffect(() => {
    if (startScreen) composerRef.current?.focus();
  }, [startScreen]);

  /**
   * Loads the composer rather than sending: a suggestion is a starting point
   * the user finishes, a refused message one they reword. Focus follows the
   * text so the caret is already waiting at the end of it.
   */
  const { clearNotice } = state;
  const applyPreset = useCallback(
    (message: string) => {
      clearNotice();
      setDraft(message);
      const textarea = composerRef.current;
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(message.length, message.length);
    },
    [clearNotice, setDraft]
  );

  // ---- the RFP's starter ----
  // Picking an RFP for a proposal (or arriving from its page) loads the box
  // with a start that names it, unsent, with the first [blank] selected so
  // typing replaces it. It never overwrites what the user wrote: only an
  // empty box, or one still holding the previous starter word for word.
  const { starterPrompt } = state;
  const appliedStarterRef = useRef<string | null>(null);
  // On its way into the box, its first blank still to select.
  const incomingStarterRef = useRef<string | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  useEffect(() => {
    if (!onStart) {
      appliedStarterRef.current = null;
      return;
    }
    const previous = appliedStarterRef.current;
    if (starterPrompt === previous) return;
    appliedStarterRef.current = starterPrompt;
    const current = draftRef.current;
    if (current.trim() !== '' && current !== previous) return;
    const next = starterPrompt ?? '';
    incomingStarterRef.current = next;
    setDraft(next);
  }, [onStart, starterPrompt, setDraft]);
  useEffect(() => {
    // Once React has put it in the box: any sooner, on a busy page, there is
    // no text to select yet, and typing would land in front of it.
    if (incomingStarterRef.current !== draft) return;
    incomingStarterRef.current = null;
    const blank = firstBlank(draft);
    const textarea = composerRef.current;
    if (!blank || !textarea) return;
    textarea.focus();
    textarea.setSelectionRange(blank.start, blank.end);
  }, [draft]);

  // A proposal's first message to an RFP, for the funnel: whether it went
  // out as the starter left it, and whether blanks were left unfilled.
  const send = () => {
    const grantId = onStart && state.intent === 'need_funding' ? state.selectedGrant?.id : null;
    if (grantId != null && draft.trim()) {
      AnalyticsService.logEvent(LogEvent.RFP_APPLY_MESSAGE_SENT, {
        grant_id: grantId,
        has_guide: state.rfpGuide != null && !state.rfpGuide.generic,
        starter_unedited: starterPrompt != null && draft === starterPrompt,
        blanks_left: firstBlank(draft) != null,
        signed_in: !state.signedOut,
      });
    }
    startPrompt.hold(draft);
    void state.send();
  };

  // A refusal is about what was asked, so the same message would be refused
  // again: the newest turn's offers a way to reword it, or a new chat.
  const { openChat } = state;
  const renderFailureActions = (execution: ChatExecution) => {
    if (execution.error?.code !== 'content_refused') return null;
    if (execution.id !== chat.latestExecution?.id) return null;
    const refused = chat.chat?.messages.find(
      (message) => message.id === execution.trigger_message_id
    )?.content;
    return (
      <RefusalActions
        onEditMessage={refused ? () => applyPreset(refused) : undefined}
        onNewChat={() => openChat('new')}
      />
    );
  };

  // The CopilotKit transcript streams the chat's messages itself; what the
  // workspace adds under a turn still comes from the session's copy of the chat.
  const renderAfterAnchor = (anchor: TranscriptAnchor): ReactNode => {
    const record = chat.chat;
    if (!record) return null;
    if (anchor.kind === 'answer') {
      const executionId = record.messages.find(
        (message) => message.id === anchor.chatMessageId
      )?.execution_id;
      const execution = record.executions.find((item) => item.id === executionId);
      return execution ? renderExecutionExtra?.(execution) : null;
    }
    const execution = record.executions.find((item) => item.id === anchor.executionId);
    if (!execution) return null;
    // A turn with an answer adds under the answer instead.
    const answered = record.messages.some((message) => message.execution_id === execution.id);
    return (
      <>
        {renderFailureActions(execution)}
        {!answered && renderExecutionExtra?.(execution)}
      </>
    );
  };

  const aiBlocked = state.researchAI.budget?.tier === 'blocked';
  const canSelectModel = canSelectAIModel(state.researchAI.budget?.tier);
  const listBlocked = listReady && list.access === 'hidden';
  const listFailed = listReady && list.access === 'error';
  const chatUnavailable =
    chatId != null && (chat.access === 'not_found' || chat.access === 'unauthorized');
  const composerDisabled =
    aiBlocked ||
    documentMissing ||
    listBlocked ||
    resolving ||
    chatUnavailable ||
    (chatId != null && chat.access === 'loading');

  const title = chatId == null ? 'New chat' : state.chatTitle?.trim() || 'Untitled chat';

  const modelControls = (
    <ModelControls
      models={modelSelection.models}
      model={modelSelection.model}
      pinned={modelSelection.pinned}
      effortPinned={modelSelection.effortPinned}
      options={modelSelection.options}
      onSelectModel={modelSelection.selectModel}
      onChangeOptions={modelSelection.setOptions}
      disabled={composerDisabled}
      multiplierExplanation={modelSelection.multiplierExplanation}
      showIcons={false}
    />
  );

  const composer = (
    <ChatComposer
      textareaRef={composerRef}
      // A handed-over prompt is on its way: it shows above, sent, and the box
      // waits for it to be answered.
      value={handOff == null ? draft : ''}
      onChange={setDraft}
      // Not the handler itself: the button would hand it its click event as the text.
      onSend={send}
      onStop={state.stop}
      busy={composerBusy}
      canStop={canStop}
      disabled={composerDisabled || handOff != null}
      sendDisabled={state.sendBlocked}
      notice={notice}
      // Files upload as they are picked, which needs an account.
      attachments={state.signedOut ? undefined : state.attachments}
      // So does transcribing.
      voiceSessionKey={state.signedOut ? undefined : state.sessionKey}
      dropTargetRef={paneRef}
      className={cn('border-t-0', startScreen ? 'bg-white pt-0' : 'bg-gray-50')}
      toolbar={
        isProposal ? (
          <StartContextChips
            showGrant={startScreen}
            selectedGrant={state.selectedGrant}
            onSelectGrant={state.setSelectedGrant}
          />
        ) : undefined
      }
      // The model and effort sit under the box, at its right, out of the message's
      // way, for those who may choose them; everyone else gets the API's default.
      footer={
        <>
          {startScreen && startPrompt.askFor && (
            // Read out when it appears.
            <p
              role="alert"
              className="mt-2 flex items-center gap-1.5 pl-1 text-sm font-medium text-red-600"
            >
              <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              {startPrompt.askFor}
            </p>
          )}
          {canSelectModel && <div className="mt-1.5 flex justify-end pr-0.5">{modelControls}</div>}
        </>
      }
      {...(startScreen ? startPrompt.composer : {})}
    />
  );

  const content = chatPaneContent(state, documentMissing);
  const body = (): ReactNode => {
    // Until the chat it starts has it (and while that chat opens).
    if (handOffSend && (content === 'start' || content === 'loading' || content === 'empty')) {
      return (
        <ChatTranscript chat={HANDOFF_CHAT} pendingSend={handOffSend} openingNote={openingNote} />
      );
    }
    switch (content) {
      case 'blocked':
        return <AccessBlocked detail={null} />;
      case 'start':
        return (
          <StartScreen
            composer={composer}
            intent={state.intent}
            onIntentChange={startPrompt.switchSide}
            locked={startPrompt.locked}
            guide={
              guideInline && state.rfpGuide && state.selectedGrant ? (
                <RfpGuideRow guide={state.rfpGuide} grant={state.selectedGrant} />
              ) : undefined
            }
            presets={
              // A funder sees what to ask for; a researcher brings their own topic.
              state.intent === 'fund' ? (
                <StartPresets
                  onSelect={(message) => {
                    startPrompt.hold(message);
                    void state.send(message);
                  }}
                  disabled={composerDisabled || composerBusy || state.sendBlocked}
                />
              ) : undefined
            }
          />
        );
      case 'missing':
        return (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-gray-600">This document is no longer available.</p>
            <Link
              href="/my-funding"
              className="text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              Go to My Funding
            </Link>
          </div>
        );
      case 'list-blocked':
        return <AccessBlocked detail={list.accessDetail} />;
      case 'list-failed':
        return <RetryState message="Couldn’t load this document’s chats." onRetry={list.refresh} />;
      case 'chat-failed':
        return <RetryState message="Couldn’t load this chat." onRetry={chat.refetch} />;
      case 'loading':
        return <ChatTranscriptSkeleton />;
    }
    if (held) return <ChatTranscriptSkeleton />;
    if (content === 'empty' || chat.chat == null) {
      // A new chat says what the assistant can do in a line and leaves the
      // rest to the composer: no heading, no suggestions to pick from.
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6">
          <Sparkles className="h-8 w-8 text-primary-500" aria-hidden="true" />
          <p className="max-w-xs text-center text-sm leading-relaxed text-gray-500">
            The assistant can help draft this document, find research to support it, and answer your
            questions along the way.
          </p>
        </div>
      );
    }
    if (isCopilotKitChatEnabled() && state.note != null && chatId != null) {
      return (
        <CopilotNotebookChat
          noteId={String(state.note.id)}
          chatId={chatId}
          renderAfter={renderAfterAnchor}
        />
      );
    }
    return (
      <ChatTranscript
        chat={chat.chat}
        pendingSend={chat.pendingSend}
        renderExecutionExtra={renderExecutionExtra}
        renderFailureActions={renderFailureActions}
        openingNote={openingNote}
      />
    );
  };

  return (
    <div ref={paneRef} className={cn('flex h-full min-h-0 flex-col', startScreen && 'bg-white')}>
      {/* No border or fill: the controls float over the pane, at its right.
          No title: the top bar already names the document, and History
          names the chats. The start screen has no chat yet, so no header;
          a handed-over prompt on its way has the header's room, empty. */}
      {!startScreen && !documentMissing && (
        <header className="flex h-12 shrink-0 items-center gap-1 pl-5 pr-2">
          {renaming && chatId != null ? (
            <ChatTitleField
              initialValue={state.chatTitle ?? ''}
              className="max-w-md flex-1"
              onCancel={() => setRenaming(false)}
              onCommit={(value) => {
                setRenaming(false);
                const next = value.trim();
                if (next && next !== (state.chatTitle ?? '')) void state.rename(next);
              }}
            />
          ) : (
            <div className="flex-1" />
          )}

          {/* This chat's menu, then History of the document's chats. */}
          {!onStart && chatId != null && !renaming && (
            <ChatMenu
              title={title}
              onRename={() => setRenaming(true)}
              onDelete={() => void state.deleteChat(chatId)}
            />
          )}
          {!onStart && !listBlocked && (
            <ChatPicker
              chats={listReady ? list.chats : []}
              activeChatId={chatId}
              activeTitle={state.chatTitle}
              onSelect={(id) => state.openChat(id)}
              onOpen={() => void list.refresh()}
              onNewChat={() => state.openChat('new')}
              failed={listFailed}
              className="flex-none"
              trigger={
                <button
                  type="button"
                  aria-label="Chat history"
                  title="Chat history"
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 data-[state=open]:bg-gray-100 data-[state=open]:text-gray-900"
                >
                  <MessagesSquare className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              }
            />
          )}
        </header>
      )}

      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto">
          <div ref={contentRef} className="mx-auto w-full max-w-[760px] px-4 py-5 tablet:!px-6">
            {body()}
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

      {/* A document's chat keeps the composer docked at the bottom; the start
          screen seats it under its headline. */}
      {!startScreen && !documentMissing && (
        <div className="shrink-0 border-t border-gray-200 bg-gray-50">
          <div className="mx-auto w-full max-w-[760px] px-3 py-3 tablet:!px-5">{composer}</div>
        </div>
      )}

      {/* Quiet, at the foot of the page: the assistant is the way in, but
          not the only one. Also there for those the assistant is closed to. */}
      {startScreen && (
        <p className="flex shrink-0 flex-wrap items-center justify-center gap-x-1.5 gap-y-1 px-4 pb-6 pt-2 text-sm text-gray-600">
          Prefer to write without the assistant?
          <button
            type="button"
            onClick={() => void state.startBlank()}
            disabled={!state.canStartBlank}
            className="inline-flex items-center gap-1.5 font-medium text-gray-900 transition-colors hover:text-primary-700 disabled:cursor-wait disabled:opacity-60"
          >
            <FileText className="h-4 w-4 text-gray-500" aria-hidden="true" />
            <span className="underline decoration-gray-400 underline-offset-[3px]">
              {state.startingBlank ? 'Starting a blank page…' : 'Start with a blank page'}
            </span>
          </button>
        </p>
      )}
    </div>
  );
}

function RetryState({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <p className="text-sm text-gray-600">{message}</p>
      <Button variant="outlined" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function AccessBlocked({ detail }: { readonly detail: string | null }) {
  return (
    <div className="flex flex-col items-center gap-2 py-16 text-center">
      <p className="text-sm font-medium text-gray-800">The assistant isn’t available to you yet.</p>
      <p className="max-w-sm text-sm text-gray-600">
        {detail ?? 'Your account doesn’t have access to this feature.'}
      </p>
    </div>
  );
}
