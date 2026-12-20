'use client';

import { PendingThinkingRow } from '@/components/AgentChat/ActivityFeed';
import { liveExecutionLabel } from '@/components/AgentChat/ExecutionProgress';
import { isActiveExecutionStatus, type ChatExecution } from '@/types/agentChat';
import { FirstDraftQuestionList } from './FirstDraftQuestions';
import type { FirstDraftQuestions } from './useFirstDraftQuestions';

interface FirstDraftPanelProps {
  readonly questions: FirstDraftQuestions;
  /** The turn writing the first version; null while the message is still on its way. */
  readonly execution: ChatExecution | null;
}

/**
 * A new RFP's or proposal's place until the assistant starts writing it: the
 * Details only the person asking for it knows, to answer while they wait, and
 * under them what the assistant is doing, in the words its row in the chat
 * has. Draws the same
 * before the document exists, so a prompt from the homepage finds it already
 * there, and gives way to the draft as soon as its first words stream.
 */
export function FirstDraftPanel({ questions, execution }: FirstDraftPanelProps) {
  const running = execution != null && isActiveExecutionStatus(execution.status);
  return (
    <div className="flex min-h-full flex-col justify-center bg-white px-6 py-12 tablet:!px-10">
      <div className="mx-auto w-full max-w-[560px]">
        <FirstDraftQuestionList questions={questions} writing canLeave={running} />
        <div className="mt-10 border-t border-gray-200 pt-4">
          <PendingThinkingRow label={liveExecutionLabel(execution) ?? 'Thinking'} />
          <p className="mt-1 pl-6 text-sm leading-relaxed text-gray-500">
            Your draft will appear here as soon as the assistant starts writing it.
          </p>
        </div>
      </div>
    </div>
  );
}
