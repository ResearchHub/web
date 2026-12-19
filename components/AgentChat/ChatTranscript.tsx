'use client';

import { Fragment, useMemo, type ReactNode } from 'react';
import type { ChatExecution, ChatMessage, AgentChat } from '@/types/agentChat';
import type { AgentFile } from '@/types/agentFile';
import type { PendingSend } from '@/hooks/useAgentChat';
import { MessageAttachments } from './ChatAttachments';
import { MarkdownMessage } from './MarkdownMessage';
import { answerRevealKey, isRevealable } from '@/hooks/useTextReveal';
import { ExecutionProgress } from './ExecutionProgress';
import { PendingThinkingRow } from './ActivityFeed';
import { RoutedModelNote } from './RoutedModelNote';

type TranscriptEntry =
  | { key: string; kind: 'user'; message: ChatMessage }
  | { key: string; kind: 'execution'; execution: ChatExecution; answer: ChatMessage | null }
  | { key: string; kind: 'assistant'; message: ChatMessage }
  | { key: string; kind: 'pending-user'; text: string; attachments: AgentFile[] };

/** Shared working state threaded through the transcript-building helpers. */
interface TranscriptBuild {
  entries: TranscriptEntry[];
  renderedMessages: Set<number>;
  renderedExecutions: Set<number>;
  answerByExecution: Map<number, ChatMessage>;
  executionsByTrigger: Map<number, ChatExecution[]>;
  executions: ChatExecution[];
}

/** First assistant answer per execution; retries keep the earliest. */
function indexAnswersByExecution(messages: ChatMessage[]): Map<number, ChatMessage> {
  const byExecution = new Map<number, ChatMessage>();
  for (const message of messages) {
    if (
      message.role === 'assistant' &&
      message.execution_id != null &&
      !byExecution.has(message.execution_id)
    ) {
      byExecution.set(message.execution_id, message);
    }
  }
  return byExecution;
}

function indexExecutionsByTrigger(executions: ChatExecution[]): Map<number, ChatExecution[]> {
  const byTrigger = new Map<number, ChatExecution[]>();
  for (const execution of executions) {
    if (execution.trigger_message_id != null) {
      const bucket = byTrigger.get(execution.trigger_message_id) ?? [];
      bucket.push(execution);
      byTrigger.set(execution.trigger_message_id, bucket);
    }
  }
  return byTrigger;
}

/**
 * A user bubble, then — retries can attach several executions to one user
 * message — each triggered execution's progress block in order, followed by
 * its answer when one exists.
 */
function pushUserEntries(build: TranscriptBuild, message: ChatMessage): void {
  build.entries.push({ key: `m-${message.id}`, kind: 'user', message });
  for (const execution of build.executionsByTrigger.get(message.id) ?? []) {
    build.renderedExecutions.add(execution.id);
    const answer = build.answerByExecution.get(execution.id) ?? null;
    if (answer) build.renderedMessages.add(answer.id);
    build.entries.push({ key: `e-${execution.id}`, kind: 'execution', execution, answer });
  }
}

/**
 * An assistant message whose turn's trigger message isn't in the transcript
 * still shows the progress block alongside its answer; otherwise it renders as
 * a plain bubble.
 */
function pushAssistantEntry(build: TranscriptBuild, message: ChatMessage): void {
  const execution =
    message.execution_id != null
      ? build.executions.find((candidate) => candidate.id === message.execution_id)
      : undefined;
  if (execution && !build.renderedExecutions.has(execution.id)) {
    build.renderedExecutions.add(execution.id);
    build.entries.push({ key: `e-${execution.id}`, kind: 'execution', execution, answer: message });
  } else {
    build.entries.push({ key: `m-${message.id}`, kind: 'assistant', message });
  }
}

/**
 * Order the transcript from the data rather than assumed pairings: chats can
 * hold messages with no executions, executions whose trigger message is
 * missing, and user messages whose turn failed. Everything present renders;
 * nothing double-renders.
 */
function buildTranscript(chat: AgentChat, pendingSend: PendingSend | null): TranscriptEntry[] {
  const messages = [...chat.messages].sort((a, b) => a.sequence - b.sequence);
  const build: TranscriptBuild = {
    entries: [],
    renderedMessages: new Set<number>(),
    renderedExecutions: new Set<number>(),
    answerByExecution: indexAnswersByExecution(messages),
    executionsByTrigger: indexExecutionsByTrigger(chat.executions),
    executions: chat.executions, // ordered oldest → newest by the API
  };

  for (const message of messages) {
    if (build.renderedMessages.has(message.id)) continue;
    build.renderedMessages.add(message.id);
    if (message.role === 'user') {
      pushUserEntries(build, message);
    } else {
      pushAssistantEntry(build, message);
    }
  }

  // Executions whose trigger message never made it into `messages`.
  for (const execution of chat.executions) {
    if (!build.renderedExecutions.has(execution.id)) {
      build.entries.push({ key: `e-${execution.id}`, kind: 'execution', execution, answer: null });
    }
  }

  // Optimistic echo of a just-sent message until its execution shows up in a
  // refetch (the hook retires it at that point).
  const pendingExecutionId = pendingSend?.executionId ?? null;
  const echoRetired =
    pendingExecutionId != null &&
    chat.executions.some((execution) => execution.id === pendingExecutionId);
  if (pendingSend && !echoRetired) {
    build.entries.push({
      key: 'pending-user',
      kind: 'pending-user',
      text: pendingSend.text,
      attachments: pendingSend.attachments,
    });
  }

  return build.entries;
}

function UserBubble({
  text,
  attachments = [],
}: {
  readonly text: string;
  readonly attachments?: AgentFile[];
}) {
  return (
    <div className="space-y-1.5">
      <MessageAttachments files={attachments} />
      {/* A message of files alone has no text to draw. */}
      {text && (
        <div className="flex justify-end">
          <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-gray-100 px-3.5 py-2 text-md text-gray-800">
            {text}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Deliberately unbubbled: the assistant's prose reads as the page's own
 * content, which keeps long answers (the common case here) from sitting in a
 * boxed column. Only the user's turns are chrome-wrapped, so the transcript
 * still parses at a glance.
 */
function AssistantBubble({
  content,
  revealKey = null,
}: {
  readonly content: string;
  /** Types the answer out when the turn was watched live; see useTextReveal. */
  readonly revealKey?: string | null;
}) {
  return (
    <div className="px-0.5">
      <MarkdownMessage content={content} revealKey={revealKey} />
    </div>
  );
}

interface ChatTranscriptProps {
  readonly chat: AgentChat;
  readonly pendingSend: PendingSend | null;
  /**
   * Extra content for a turn, rendered after its answer — a host-specific
   * card for something the turn produced (AI Mode's document). A slot so the
   * transcript stays ignorant of what a turn can make.
   */
  readonly renderExecutionExtra?: (execution: ChatExecution) => ReactNode;
  /** What to offer under a failed turn's error, inside its box (see ExecutionProgress). */
  readonly renderFailureActions?: (execution: ChatExecution) => ReactNode;
  /**
   * Under the chat's first message, before its turn: what the host has to say
   * about what that message started. The same from the message's optimistic
   * echo on, so nothing moves as the real one takes its place.
   */
  readonly openingNote?: ReactNode;
}

export function ChatTranscript({
  chat,
  pendingSend,
  renderExecutionExtra,
  renderFailureActions,
  openingNote = null,
}: ChatTranscriptProps) {
  const entries = useMemo(() => buildTranscript(chat, pendingSend), [chat, pendingSend]);
  const openingKey = entries.find(
    (entry) => entry.kind === 'user' || entry.kind === 'pending-user'
  )?.key;
  // The message keeps its place in the list as the server's copy takes over
  // from its echo, so a field in the opening note keeps its focus.
  const keyOf = (entry: TranscriptEntry) => (entry.key === openingKey ? 'opening' : entry.key);

  return (
    // Turns are separated by whitespace alone now that neither the assistant
    // answer nor its tool activity carries a card, so the gap between them has
    // to be larger than the gap within one turn.
    <div className="space-y-5">
      {entries.map((entry) => {
        switch (entry.kind) {
          case 'user':
            return (
              <Fragment key={keyOf(entry)}>
                <UserBubble text={entry.message.content} attachments={entry.message.attachments} />
                {entry.key === openingKey && openingNote}
              </Fragment>
            );
          case 'pending-user':
            // Two siblings, not one wrapper: the echo stands in for a user
            // entry and the execution entry about to follow it, so it has to
            // take the same between-entry gap that pair will. Boxed together
            // they took the within-turn 12px where the real pair takes 20px,
            // and the placeholder dropped 8px the moment the refetch landed.
            return (
              <Fragment key={keyOf(entry)}>
                <UserBubble text={entry.text} attachments={entry.attachments} />
                {entry.key === openingKey && openingNote}
                <PendingThinkingRow />
              </Fragment>
            );
          case 'execution':
            return (
              <div key={entry.key} className="space-y-3">
                <ExecutionProgress
                  execution={entry.execution}
                  failureActions={renderFailureActions?.(entry.execution)}
                />
                {entry.execution.routed_model && (
                  <RoutedModelNote
                    model={entry.execution.model}
                    routedModel={entry.execution.routed_model}
                  />
                )}
                {entry.answer && (
                  <AssistantBubble
                    content={entry.answer.content}
                    revealKey={
                      isRevealable(answerRevealKey(entry.execution.id))
                        ? answerRevealKey(entry.execution.id)
                        : null
                    }
                  />
                )}
                {renderExecutionExtra?.(entry.execution)}
              </div>
            );
          case 'assistant':
            return <AssistantBubble key={entry.key} content={entry.message.content} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
