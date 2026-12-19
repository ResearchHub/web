'use client';

import { FirstDraftQuestionList } from './FirstDraftQuestions';
import type { FirstDraftQuestions } from './useFirstDraftQuestions';

interface FirstDraftInChatProps {
  readonly questions: FirstDraftQuestions;
  /** The assistant is still on the first version. */
  readonly writing: boolean;
  /** The server has the turn, so leaving the page would not lose it. */
  readonly canLeave: boolean;
}

/**
 * A first draft's questions inside the chat, where it has the screen to
 * itself: on a phone, or in the Chat view. The turn's own progress shows
 * under it, as for any turn. The card stays with its answers once the draft
 * is there, as part of the conversation.
 */
export function FirstDraftInChat({ questions, writing, canLeave }: FirstDraftInChatProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-4 pb-1 pt-4">
      <FirstDraftQuestionList questions={questions} writing={writing} canLeave={canLeave} compact />
    </div>
  );
}
