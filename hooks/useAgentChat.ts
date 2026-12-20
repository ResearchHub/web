'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { debounce, type DebouncedFunc } from 'lodash-es';
import {
  chatErrorBody,
  chatErrorCode,
  chatErrorDetail,
  chatErrorStatus,
  sendFailureOutcome,
  type SendOutcome,
} from '@/services/notebookChat.service';
import type { ChatCreateInit, ChatTransport } from '@/services/chatTransport';
import { useAgentChatSocket, type ChatSocketStatus } from '@/hooks/useAgentChatSocket';
import {
  isChatStreamSocketEvent,
  isActiveExecutionStatus,
  type ChatArtifactDraftFields,
  type ChatExecution,
  type ChatExecutionStream,
  type ChatStreamDelta,
  type ChatStreamItem,
  type ChatStreamSocketEvent,
  type ExecutionPhase,
  type ChatSocketEvent,
  type AgentChat,
  type AgentChatListItem,
} from '@/types/agentChat';
import { useResearchAI } from '@/hooks/useResearchAI';
import { canSelectAIModel } from '@/types/researchAI';
import type { AgentFile } from '@/types/agentFile';
import type { GenerationRequest } from '@/types/agentModels';

/** Fallback poll cadence while a turn runs; the socket nudge usually wins. */
export const POLL_INTERVAL_MS = 5000;
/** Lifecycle events and stream repair requests collapse into one refetch. */
const NUDGE_DEBOUNCE_MS = 250;
const MAX_STREAM_NARRATION_CHARS = 100_000;
const MAX_STREAM_THINKING_CHARS = 4_000;
/** Matches the server's own cap on a draft's extracted prose. */
const MAX_STREAM_TOOL_DRAFT_CHARS = 20_000;
/** An artifact draft streams its whole content, up to what one version holds. */
const MAX_STREAM_ARTIFACT_CHARS = 100_000;

const STREAM_CHAR_CAPS: Record<ChatStreamDelta['type'], number> = {
  narration: MAX_STREAM_NARRATION_CHARS,
  thinking: MAX_STREAM_THINKING_CHARS,
  tool_draft: MAX_STREAM_TOOL_DRAFT_CHARS,
};

export type ChatAccess = 'loading' | 'ok' | 'not_found' | 'unauthorized' | 'error';

export type { SendOutcome } from '@/services/notebookChat.service';

export interface PendingSend {
  text: string;
  /** Files going out with the message, shown on its optimistic echo. */
  attachments: AgentFile[];
  /** Set once the POST 202s; cleared when the execution shows up in a refetch. */
  executionId: number | null;
}

/**
 * The cached stream when it is newer than what a REST response checkpointed —
 * a higher sequence of the same stream, or a later provider iteration the
 * socket installed while the response was in flight. A checkpoint racing the
 * socket must not rewind it; null whenever the server copy is authoritative:
 * explicit `stream: null`, a same-or-newer server iteration, or a terminal
 * execution.
 */
function newerCachedStream(
  execution: ChatExecution,
  cached: ChatExecution | undefined
): ChatExecutionStream | null {
  if (!isActiveExecutionStatus(execution.status)) return null;
  const serverStream = execution.stream;
  const cachedStream = cached?.stream;
  if (serverStream == null || cachedStream == null) return null;
  if (cachedStream.id !== serverStream.id) {
    return cachedStream.iteration > serverStream.iteration ? cachedStream : null;
  }
  return cachedStream.sequence > serverStream.sequence ? cachedStream : null;
}

/**
 * Merge a `?activity=live` response over the cached chat.
 *
 * `activity` follows the server's omission contract: an absent key means
 * "unchanged — keep the cached copy", while a present key (even `[]`, a turn
 * that used no tools) replaces it. Streams keep whichever of the cached and
 * server copies is newer, per {@link newerCachedStream}.
 */
function mergeLiveChat(prev: AgentChat | null, next: AgentChat): AgentChat {
  const cachedExecutions = new Map<number, ChatExecution>(
    (prev?.executions ?? []).map((execution) => [execution.id, execution])
  );

  return {
    ...next,
    executions: next.executions.map((execution) => {
      const cached = cachedExecutions.get(execution.id);
      const activity = execution.activity ?? cached?.activity ?? [];
      const newerStream = newerCachedStream(execution, cached);
      return {
        ...execution,
        activity,
        ...(newerStream != null ? { stream: newerStream, phase: cached?.phase ?? null } : {}),
      };
    }),
  };
}

interface ApplyStreamEventResult {
  chat: AgentChat | null;
  needsRepair: boolean;
}

/**
 * The coarse phase the newest delta puts the turn in. Nothing renders this any
 * more — the sweep on the streaming row is the live signal — but it stays part
 * of the merged execution, so it should describe what is actually happening.
 * A draft's own label is the backend's copy, used verbatim.
 */
function phaseForDelta(delta: ChatStreamDelta | undefined): ExecutionPhase {
  if (delta?.type === 'narration') return { state: 'responding', label: 'Writing a response' };
  if (delta?.type === 'tool_draft') {
    return { state: 'using_tool', label: delta.label, tool: delta.tool };
  }
  return { state: 'thinking', label: 'Thinking' };
}

function streamCharCap(delta: ChatStreamDelta): number {
  if (delta.type === 'tool_draft' && delta.tool === 'create_artifact') {
    return MAX_STREAM_ARTIFACT_CHARS;
  }
  return STREAM_CHAR_CAPS[delta.type];
}

/** The item a delta opens; a draft's identity comes off the frame itself. */
function newStreamItem(delta: ChatStreamDelta, maximum: number): ChatStreamItem {
  const base = { id: delta.id, text: delta.delta.slice(0, maximum), at: delta.at };
  return delta.type === 'tool_draft'
    ? {
        ...base,
        type: 'tool_draft',
        tool: delta.tool,
        label: delta.label,
        blocks: Array.isArray(delta.blocks) ? delta.blocks : undefined,
        artifact: isArtifactDraftFields(delta.artifact) ? delta.artifact : undefined,
      }
    : { ...base, type: delta.type };
}

function isArtifactDraftFields(value: unknown): value is ChatArtifactDraftFields {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

/** Append one batch's deltas to a copy of `current`; null = corrupt frame. */
function appendStreamDeltas(
  current: readonly ChatStreamItem[],
  deltas: readonly ChatStreamDelta[]
): ChatStreamItem[] | null {
  const items = current.map((item) => ({ ...item }));
  for (const delta of deltas) {
    const maximum = streamCharCap(delta);
    const existing = items.find((item) => item.id === delta.id);
    if (existing == null) {
      items.push(newStreamItem(delta, maximum));
    } else if (existing.type === delta.type) {
      existing.text = `${existing.text}${delta.delta}`.slice(0, maximum);
      if (
        existing.type === 'tool_draft' &&
        delta.type === 'tool_draft' &&
        Array.isArray(delta.blocks)
      ) {
        existing.blocks = delta.blocks;
      }
      if (
        existing.type === 'tool_draft' &&
        delta.type === 'tool_draft' &&
        isArtifactDraftFields(delta.artifact)
      ) {
        existing.artifact = delta.artifact;
      }
    } else {
      // An id changing type indicates an incompatible/corrupt frame. Recover
      // from the server checkpoint instead of combining unlike content.
      return null;
    }
  }
  return items;
}

/**
 * Append one sequenced socket batch. Duplicate/old batches are harmless; a
 * missing batch is never guessed and instead asks REST for its checkpoint.
 */
export function applyStreamEvent(
  chat: AgentChat | null,
  event: ChatStreamSocketEvent
): ApplyStreamEventResult {
  if (chat?.conversation_id !== event.conversation_id) {
    return { chat, needsRepair: true };
  }

  const executionIndex = chat.executions.findIndex(
    (execution) => execution.id === event.execution_id
  );
  if (executionIndex < 0) return { chat, needsRepair: true };

  const execution = chat.executions[executionIndex];
  // A late frame must not resurrect a preview after the turn settled.
  if (!isActiveExecutionStatus(execution.status)) {
    return { chat, needsRepair: false };
  }

  const current = execution.stream;
  const continuing = current?.id === event.stream_id;
  // The socket can trail a REST checkpoint across an iteration boundary; a
  // late frame from an older iteration must not rewind the preview. Drop it —
  // the installed content is already newer, so there is nothing to repair.
  // Known residual race: after a server `stream: null` there is no iteration
  // to compare, so a late seq-1 frame from a dead iteration can briefly
  // resurrect its preview until the next frame or refetch replaces it. Closing
  // it needs the cleared checkpoint to carry its iteration (backend contract).
  if (!continuing && current != null && event.iteration < current.iteration) {
    return { chat, needsRepair: false };
  }
  if (continuing && event.sequence <= current.sequence) {
    return { chat, needsRepair: false };
  }
  const expectedSequence = continuing ? current.sequence + 1 : 1;
  if (event.sequence !== expectedSequence) {
    return { chat, needsRepair: true };
  }

  const items = appendStreamDeltas(continuing ? current.items : [], event.deltas);
  if (items == null) return { chat, needsRepair: true };

  const lastDelta = event.deltas.at(-1);
  const nextExecution: ChatExecution = {
    ...execution,
    stream: {
      id: event.stream_id,
      sequence: event.sequence,
      iteration: event.iteration,
      items,
    },
    phase: phaseForDelta(lastDelta),
  };
  const executions = [...chat.executions];
  executions[executionIndex] = nextExecution;
  return { chat: { ...chat, executions }, needsRepair: false };
}

interface UseAgentChatOptions {
  /**
   * The surface the chat lives on (notebook note, or the research assistant).
   * Must be referentially stable across renders — a new transport resets the
   * hook exactly like a chat switch does.
   */
  transport: ChatTransport | null;
  chatId: number | null;
  /** False while the panel is closed — suspends fetching, polling, and the socket. */
  enabled: boolean;
  /**
   * Seed data for a chat we just created via POST (its full representation) —
   * saves a redundant GET and makes the composer usable immediately.
   */
  initialChat?: AgentChat | null;
}

export interface UseAgentChatResult {
  chat: AgentChat | null;
  access: ChatAccess;
  /** Newest execution (executions are ordered oldest → newest). */
  latestExecution: ChatExecution | null;
  /** Newest execution is PENDING/RUNNING, or a send is in flight. */
  isBusy: boolean;
  /** A turn SUCCEEDED but its answer hasn't been published to `messages` yet. */
  isFinishing: boolean;
  pendingSend: PendingSend | null;
  socketStatus: ChatSocketStatus;
  /**
   * The model this conversation committed to on its first turn, or null while
   * it is still free to take one. Mirrors the server's own rule: the earliest
   * execution carrying a model owns the conversation, and a later turn naming
   * a different one is refused.
   */
  pinnedModelRef: string | null;
  send: (
    text: string,
    generation?: GenerationRequest,
    attachments?: AgentFile[]
  ) => Promise<SendOutcome>;
  cancel: () => Promise<void>;
  rename: (title: string) => Promise<boolean>;
  /** Resolves once the fetch settles; a failed one resolves too. */
  refetch: () => Promise<void>;
}

/**
 * State machine for one open chat. REST is the durable source of truth and
 * carries a bounded transient stream checkpoint. Lifecycle socket events
 * trigger a live refetch; sequenced stream events append immediately. Polling,
 * reconnects, and any detected sequence gap repair from REST.
 */
export function useAgentChat({
  transport,
  chatId,
  enabled,
  initialChat = null,
}: UseAgentChatOptions): UseAgentChatResult {
  const { refreshBudget, refreshCatalog, recordLimit, getSnapshot, isSubmissionBlocked } =
    useResearchAI();
  const [chat, setChat] = useState<AgentChat | null>(null);
  const [access, setAccess] = useState<ChatAccess>('loading');
  const [pendingSend, setPendingSend] = useState<PendingSend | null>(null);

  // Monotonic fetch sequence: any response that isn't the newest request for
  // the current chat is discarded, so slow responses can't clobber fresh data.
  const seqRef = useRef(0);
  // Bumped by the reset effect whenever the target chat changes (or the panel
  // closes). send/cancel/rename capture it before their request and skip state
  // updates if it moved — a continuation bound to the previous chat must not
  // touch the new chat's state or start refetches that outrace its first load.
  const epochRef = useRef(0);
  // Chat id whose `initialChat` seed has been consumed. The creation snapshot
  // is only trustworthy at the moment of creation — any later reset pass
  // (panel reopen, switch-back) must fetch, or the transcript would silently
  // revert to the empty creation state with no poll/socket path to recover.
  const seededChatIdRef = useRef<number | null>(null);
  // Mirror of `chat` for non-reactive reads inside fetchChat.
  const chatRef = useRef<AgentChat | null>(null);
  // A sequence gap can produce more gap frames while its recovery GET runs.
  // Keep one repair in flight; a gap seen mid-flight queues exactly one more,
  // since the running GET may have been snapshotted before that frame.
  const streamRepairRef = useRef<'idle' | 'running' | 'queued'>('idle');
  chatRef.current = chat;

  const fetchChat = useCallback(
    async (mode: 'full' | 'live') => {
      if (transport == null || chatId == null) return;
      // A live fetch may omit activity we're expected to already hold — only
      // safe when we actually hold a cached copy to merge over.
      const live = mode === 'live' && chatRef.current != null;
      const seq = ++seqRef.current;
      try {
        const data = await transport.getChat(chatId, { live });
        if (seq !== seqRef.current) return;
        const previous = chatRef.current;
        const settled = data.executions.filter(
          (execution) =>
            !isActiveExecutionStatus(execution.status) &&
            previous?.executions.find((cached) => cached.id === execution.id)?.status !==
              execution.status
        );
        if (settled.length > 0) void refreshBudget(true);
        setChat((prev) => {
          const merged = mergeLiveChat(live ? prev : null, data);
          chatRef.current = merged;
          return merged;
        });
        setAccess('ok');
      } catch (err) {
        if (seq !== seqRef.current) return;
        const status = chatErrorStatus(err);
        if (status === 404) {
          setAccess('not_found');
          setChat(null);
        } else if (status === 401 || status === 403) {
          setAccess('unauthorized');
          setChat(null);
        } else {
          // Transient/network failure: keep showing cached data if we have it.
          setAccess((prev) => (prev === 'ok' ? 'ok' : 'error'));
        }
      }
    },
    [transport, chatId, refreshBudget]
  );

  // Reset + initial load whenever the target chat changes or the panel opens.
  useEffect(() => {
    seqRef.current += 1; // invalidate any in-flight response for the old chat
    epochRef.current += 1; // …and any pending send/cancel/rename continuation
    streamRepairRef.current = 'idle';
    setPendingSend(null);
    if (!enabled || transport == null || chatId == null) {
      setChat(null);
      setAccess('loading');
      return;
    }
    if (initialChat?.conversation_id === chatId && seededChatIdRef.current !== chatId) {
      seededChatIdRef.current = chatId;
      setChat(mergeLiveChat(null, initialChat));
      setAccess('ok');
      return;
    }
    setChat(null);
    setAccess('loading');
    fetchChat('full');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transport, chatId, enabled, fetchChat]);

  const latestExecution = useMemo(
    () => (chat && chat.executions.length > 0 ? chat.executions[chat.executions.length - 1] : null),
    [chat]
  );

  const pinnedModelRef = useMemo(
    () => (chat?.executions ?? []).find((execution) => execution.model)?.model ?? null,
    [chat]
  );

  const isTurnActive = latestExecution != null && isActiveExecutionStatus(latestExecution.status);
  // Publication can lag a beat behind SUCCEEDED on any execution; keep polling
  // until the repair lands so we never render "done" without the answer.
  const hasPendingAnswer = useMemo(
    () =>
      (chat?.executions ?? []).some(
        (execution) => execution.status === 'SUCCEEDED' && execution.assistant_message_pending
      ),
    [chat]
  );

  const isBusy = isTurnActive || pendingSend !== null;
  const isFinishing = !isTurnActive && hasPendingAnswer;

  // Once the refetched executions include the 202's execution id, the durable
  // transcript owns the user bubble and the optimistic copy retires.
  useEffect(() => {
    if (!pendingSend?.executionId || !chat) return;
    if (chat.executions.some((execution) => execution.id === pendingSend.executionId)) {
      setPendingSend(null);
    }
  }, [chat, pendingSend]);

  // Polling fallback while anything is in flight. With a healthy socket the
  // nudge almost always refetches first; without one this keeps the UI live.
  useEffect(() => {
    if (!enabled || access !== 'ok') return;
    if (!isBusy && !isFinishing) return;
    // Skip ticks while a poll is still in flight: with responses slower than
    // the interval, each new request would bump the fetch sequence and every
    // response would arrive already stale — the UI would sit busy forever.
    let inFlight = false;
    const timer = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      void refreshBudget();
      fetchChat('live').finally(() => {
        inFlight = false;
      });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [enabled, access, isBusy, isFinishing, fetchChat, refreshBudget]);

  // Debounced lifecycle nudge / stream-gap repair → live refetch.
  const nudgeRef = useRef<DebouncedFunc<() => void> | null>(null);
  useEffect(() => {
    const nudge = debounce(() => fetchChat('live'), NUDGE_DEBOUNCE_MS);
    nudgeRef.current = nudge;
    return () => nudge.cancel();
  }, [fetchChat]);

  const repairStream = useCallback(() => {
    if (streamRepairRef.current !== 'idle') {
      streamRepairRef.current = 'queued';
      return;
    }
    // A chat switch resets the repair state machine; a completion from the
    // old chat must neither touch it nor start a fetch that could adopt the
    // newest seq and land the old chat's data in the new one.
    const epoch = epochRef.current;
    const run = (): void => {
      streamRepairRef.current = 'running';
      fetchChat('live').finally(() => {
        if (epochRef.current !== epoch) return;
        if (streamRepairRef.current === 'queued') run();
        else streamRepairRef.current = 'idle';
      });
    };
    run();
  }, [fetchChat]);

  const handleSocketEvent = useCallback(
    (event: ChatSocketEvent) => {
      if (event.conversation_id !== chatId) return;
      if (!isChatStreamSocketEvent(event)) {
        void refreshBudget(['turn_finished', 'turn_failed', 'turn_cancelled'].includes(event.kind));
        nudgeRef.current?.();
        return;
      }

      const current = chatRef.current;
      const applied = applyStreamEvent(current, event);
      if (applied.needsRepair) {
        repairStream();
        return;
      }
      if (applied.chat !== current) {
        // Keep burst frames ordered even when React batches their renders.
        chatRef.current = applied.chat;
        setChat(applied.chat);
      }
    },
    [chatId, repairStream, refreshBudget]
  );

  const handleSocketReconnect = useCallback(() => {
    fetchChat('live');
  }, [fetchChat]);

  const socketStatus = useAgentChatSocket({
    transport,
    chatId,
    // "Connect after the chat exists": wait for the first successful GET.
    enabled: enabled && access === 'ok',
    onEvent: handleSocketEvent,
    onReconnect: handleSocketReconnect,
  });

  const handleSendFailure = useCallback(
    (err: unknown, epoch: number): SendOutcome => {
      const outcome = sendFailureOutcome(err, transport?.refusalCodes);
      if (outcome.reason === 'usage_limit') recordLimit(chatErrorBody(err));
      else void refreshBudget(true);
      if (outcome.reason === 'model_not_allowed') void refreshCatalog(true);

      // Refresh account allowances even after switching chats, but only update
      // the transcript and access state for the chat that sent the message.
      if (epoch !== epochRef.current) return outcome;
      setPendingSend(null);
      // Raced an active turn — refetch so the busy state renders truthfully.
      // Raced an active turn, or refused for a limit the chat on screen did
      // not show yet: refetch so the chat renders what is true now.
      if (
        outcome.reason === 'busy' ||
        outcome.reason === 'account_busy' ||
        outcome.reason === 'refused'
      ) {
        fetchChat('live');
      }
      if (outcome.reason === 'not_found') setAccess('not_found');
      // Session expired or permission revoked mid-chat: mirror a failed GET
      // so the access gate reacts instead of showing generic composer errors.
      if (outcome.reason === 'unauthorized') {
        setChat(null);
        setAccess('unauthorized');
      }
      return outcome;
    },
    [transport, fetchChat, refreshBudget, refreshCatalog, recordLimit]
  );

  const send = useCallback(
    async (
      text: string,
      generation?: GenerationRequest,
      attachments: AgentFile[] = []
    ): Promise<SendOutcome> => {
      if (transport == null || chatId == null) return { ok: false, reason: 'error' };
      if (getSnapshot().budget?.tier === 'blocked') return { ok: false, reason: 'unauthorized' };
      if (isSubmissionBlocked()) return { ok: false, reason: 'usage_limit' };
      const epoch = epochRef.current;
      setPendingSend({ text, attachments, executionId: null });
      try {
        const response = await transport.sendMessage(
          chatId,
          text,
          canSelectAIModel(getSnapshot().budget?.tier) ? generation : undefined,
          attachments.map((file) => file.id)
        );
        if (epoch === epochRef.current) {
          setPendingSend({ text, attachments, executionId: response.execution_id });
          fetchChat('live');
        }
        return { ok: true };
      } catch (err) {
        return handleSendFailure(err, epoch);
      }
    },
    [transport, chatId, fetchChat, handleSendFailure, getSnapshot, isSubmissionBlocked]
  );

  const cancel = useCallback(async () => {
    if (transport == null || chatId == null) return;
    const epoch = epochRef.current;
    try {
      // Idempotent by design — "nothing was running" resolves, not throws.
      await transport.cancelTurn(chatId);
    } catch {
      // Fall through: the refetch below renders whatever actually happened.
    }
    void refreshBudget(true);
    if (epoch === epochRef.current) fetchChat('live');
  }, [transport, chatId, fetchChat, refreshBudget]);

  const rename = useCallback(
    async (title: string): Promise<boolean> => {
      if (transport == null || chatId == null) return false;
      const epoch = epochRef.current;
      try {
        const response = await transport.renameChat(chatId, title);
        if (epoch === epochRef.current) {
          setChat((prev) => (prev ? { ...prev, title: response.title } : prev));
        }
        return true;
      } catch {
        return false;
      }
    },
    [transport, chatId]
  );

  const refetch = useCallback(() => fetchChat('live'), [fetchChat]);

  return {
    chat,
    access,
    latestExecution,
    isBusy,
    isFinishing,
    pendingSend,
    socketStatus,
    pinnedModelRef,
    send,
    cancel,
    rename,
    refetch,
  };
}

export type ChatListAccess = 'loading' | 'ok' | 'hidden' | 'error';

export interface UseAgentChatListResult {
  chats: AgentChatListItem[];
  access: ChatListAccess;
  /**
   * The transport whose listing `chats` and `access` are, once it has
   * answered, with rows or with an error: right after the transport changes,
   * for one render, the previous one's are still here.
   */
  scopeKey: string | null;
  /** The server's `detail` copy behind a `hidden` or `error` access state. */
  accessDetail: string | null;
  /** The server's machine-readable `code` behind a `hidden` access state, if it sent one. */
  accessCode: string | null;
  refresh: () => Promise<void>;
  createChat: (init?: ChatCreateInit) => Promise<AgentChat | null>;
}

/**
 * The chat picker's listing. Uses the cheap listing projection only — never
 * full chat fetches. 401/403/404 collapse to `hidden`: the server-side gate is
 * authoritative and the UI entry point simply disappears.
 */
export function useAgentChatList(
  transport: ChatTransport | null,
  enabled: boolean
): UseAgentChatListResult {
  const [chats, setChats] = useState<AgentChatListItem[]>([]);
  const [access, setAccess] = useState<ChatListAccess>('loading');
  const [accessDetail, setAccessDetail] = useState<string | null>(null);
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [scopeKey, setScopeKey] = useState<string | null>(null);
  const seqRef = useRef(0);
  // Same stale-continuation guard as the chat hook: a createChat bound to a
  // previous note must not refresh (or hide) the current note's listing.
  const epochRef = useRef(0);

  const refresh = useCallback(async () => {
    if (transport == null) return;
    const seq = ++seqRef.current;
    try {
      const items = await transport.listChats();
      if (seq !== seqRef.current) return;
      setChats(items);
      setScopeKey(transport.key);
      setAccess('ok');
      setAccessDetail(null);
      setAccessCode(null);
    } catch (err) {
      if (seq !== seqRef.current) return;
      const status = chatErrorStatus(err);
      // A failed listing is this transport's answer too: without it the
      // surface would wait on the listing forever instead of saying why.
      setScopeKey(transport.key);
      setAccessDetail(chatErrorDetail(err) ?? null);
      if (status === 401 || status === 403 || status === 404) {
        setAccess('hidden');
        setAccessCode(chatErrorCode(err) ?? null);
      } else {
        setAccess((prev) => (prev === 'ok' ? 'ok' : 'error'));
      }
    }
  }, [transport]);

  useEffect(() => {
    seqRef.current += 1;
    epochRef.current += 1;
    setChats([]);
    setScopeKey(null);
    setAccess('loading');
    setAccessDetail(null);
    setAccessCode(null);
    if (enabled && transport != null) {
      refresh();
    }
  }, [transport, enabled, refresh]);

  const createChat = useCallback(
    async (init?: ChatCreateInit): Promise<AgentChat | null> => {
      if (transport == null) return null;
      const epoch = epochRef.current;
      try {
        const chat = await transport.createChat(init);
        if (epoch === epochRef.current) refresh();
        return chat;
      } catch (err) {
        const status = chatErrorStatus(err);
        if ((status === 401 || status === 403) && epoch === epochRef.current) {
          setAccess('hidden');
          setAccessCode(chatErrorCode(err) ?? null);
        }
        return null;
      }
    },
    [transport, refresh]
  );

  return { chats, access, scopeKey, accessDetail, accessCode, refresh, createChat };
}
