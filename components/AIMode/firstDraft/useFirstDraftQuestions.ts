'use client';

import { useCallback, useMemo, useState } from 'react';
import { GRANT_APPLICATION_VISIBILITY_OPTIONS } from '@/components/Notebook/PublishingForm/components/GrantApplicationVisibilitySection';
import type { PublishingFormData, SelectOption } from '@/components/Notebook/PublishingForm/schema';
import { useUser } from '@/contexts/UserContext';
import { formatAmount } from '../document/masthead/mastheadWidgets';

/**
 * The RFP's Details that only the person asking for it knows, in the order
 * they are asked: what the assistant may fill in only from their word.
 */
export const FIRST_DRAFT_QUESTIONS = ['amount', 'from', 'contact', 'visibility'] as const;
export type FirstDraftQuestion = (typeof FIRST_DRAFT_QUESTIONS)[number];

export type ProposalVisibility = NonNullable<PublishingFormData['applicationVisibility']>;

/** What they said; a question they have not answered is left out. */
export interface FirstDraftAnswers {
  /** Whole US dollars, as digits; empty for "Not sure yet". */
  readonly amount?: string;
  /** An organization's name; empty for "Just me", as an RFP without one is its opener's. */
  readonly from?: string;
  readonly contact?: SelectOption;
  readonly visibility?: ProposalVisibility;
}

/** The RFP's own details, as its header has them, however they got there. */
export interface FirstDraftDetails {
  readonly noteId: number;
  readonly amount: string | null;
  readonly organization: string | null;
}

/** An answer being typed, kept here as the place that asks can change under it. */
interface TypedAnswer {
  readonly question: FirstDraftQuestion;
  readonly text: string;
}

interface QuestionsState {
  readonly noteId: number | null;
  /** The questions have been on screen for this draft. */
  readonly asked: boolean;
  readonly putOff: boolean;
  readonly answers: FirstDraftAnswers;
  /** The answers the RFP's details do not have yet. */
  readonly unsaved: FirstDraftAnswers | null;
  /** An answered question opened again to change it. */
  readonly reopened: FirstDraftQuestion | null;
  readonly typed: TypedAnswer | null;
}

const freshState = (noteId: number | null): QuestionsState => ({
  noteId,
  asked: false,
  putOff: false,
  answers: {},
  unsaved: null,
  reopened: null,
  typed: null,
});

const VISIBILITY_LABELS = Object.fromEntries(
  GRANT_APPLICATION_VISIBILITY_OPTIONS.map((option) => [option.value, option.label])
) as Record<ProposalVisibility, string>;

export interface FirstDraftQuestions {
  readonly asked: boolean;
  /** "Answer later" was pressed. */
  readonly putOff: boolean;
  /** Something has been answered. */
  readonly started: boolean;
  readonly unsaved: FirstDraftAnswers | null;
  /** The unsaved answers have been put into the RFP's details. */
  readonly markSaved: (saved: FirstDraftAnswers) => void;
  /** The person asking, as a contact. */
  readonly me: SelectOption | null;
  /** The answer to show for a question; null while it has none. */
  readonly labelOf: (question: FirstDraftQuestion) => string | null;
  /** The question being asked now; null once all have an answer. */
  readonly current: FirstDraftQuestion | null;
  readonly remaining: number;
  readonly typed: TypedAnswer | null;
  readonly type: (typed: TypedAnswer | null) => void;
  readonly answer: (answer: FirstDraftAnswers) => void;
  readonly reopen: (question: FirstDraftQuestion) => void;
  readonly answerLater: () => void;
  readonly setDetails: (details: FirstDraftDetails) => void;
}

interface UseFirstDraftQuestionsOptions {
  /** The open draft; null before it exists. */
  readonly noteId: number | null;
  /** The draft the prompt on its way has started, if it has. */
  readonly startedNoteId: number | null;
  /** The questions are on screen: the assistant is on its way to a first version. */
  readonly asking: boolean;
}

/**
 * The questions asked while an RFP's first version is drafted, and what has
 * been answered. Held above the document, because they are asked before it
 * exists: what was answered then goes with the draft the prompt starts, and
 * with no other. The answers reach the RFP's saved Details through
 * `FirstDraftAnswersSync`.
 */
export function useFirstDraftQuestions({
  noteId,
  startedNoteId,
  asking,
}: UseFirstDraftQuestionsOptions): FirstDraftQuestions {
  const { user } = useUser();
  const [stored, setState] = useState<QuestionsState>(() => freshState(noteId));
  const [details, setDetails] = useState<FirstDraftDetails | null>(null);

  // Brought in step during the render, so no draft ever shows another's answers.
  let state = stored;
  if (state.noteId !== noteId) {
    const carriesOver = state.noteId == null && noteId != null && noteId === startedNoteId;
    state = carriesOver ? { ...state, noteId } : freshState(noteId);
  }
  if (asking && !state.asked) state = { ...state, asked: true };
  if (state !== stored) setState(state);

  const userId = user?.id;
  const userName = user?.fullName || user?.email || null;
  const me = useMemo<SelectOption | null>(
    () => (userId == null || userName == null ? null : { value: String(userId), label: userName }),
    [userId, userName]
  );

  const { answers, reopened, typed } = state;
  const saved = details != null && details.noteId === noteId ? details : null;
  const labels: Record<FirstDraftQuestion, string | null> = {
    amount:
      formatAmount(saved?.amount ?? undefined) ??
      (answers.amount == null ? null : (formatAmount(answers.amount) ?? 'Not sure yet')),
    from: saved?.organization || (answers.from == null ? null : answers.from || 'Just me'),
    contact:
      answers.contact == null
        ? null
        : answers.contact.value === me?.value
          ? 'Me'
          : answers.contact.label,
    visibility: answers.visibility == null ? null : VISIBILITY_LABELS[answers.visibility],
  };
  const unanswered = FIRST_DRAFT_QUESTIONS.filter((question) => labels[question] == null);

  const type = useCallback(
    (next: TypedAnswer | null) => setState((current) => ({ ...current, typed: next })),
    []
  );
  const answer = useCallback(
    (given: FirstDraftAnswers) =>
      setState((current) => ({
        ...current,
        answers: { ...current.answers, ...given },
        unsaved: { ...current.unsaved, ...given },
        reopened: null,
        typed: null,
      })),
    []
  );
  const markSaved = useCallback(
    (written: FirstDraftAnswers) =>
      setState((current) =>
        current.unsaved === written ? { ...current, unsaved: null } : current
      ),
    []
  );
  const reopen = useCallback(
    (question: FirstDraftQuestion) =>
      setState((current) => ({ ...current, reopened: question, typed: null })),
    []
  );
  const answerLater = useCallback(
    () => setState((current) => ({ ...current, putOff: true, reopened: null, typed: null })),
    []
  );

  return {
    asked: state.asked,
    putOff: state.putOff,
    started: Object.keys(answers).length > 0,
    unsaved: state.unsaved,
    markSaved,
    me,
    labelOf: (question) => labels[question],
    current: reopened ?? unanswered[0] ?? null,
    remaining: unanswered.length,
    typed,
    type,
    answer,
    reopen,
    answerLater,
    setDetails,
  };
}
